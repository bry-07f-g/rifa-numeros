// Compras de números: comprar, ver las propias, subir el comprobante que
// falta y, para la administradora, verificar, rechazar y registrar ventas.
const pool = require('../config/database')
const { ErrorHttp } = require('../utils/errores')
const { conTransaccion } = require('../utils/transaccion')
const { guardarImagen, borrarImagen } = require('../utils/archivos')
const { archivoDe } = require('../middlewares/upload')
const { textoObligatorio, textoOpcional, celular, pesos, leerId } = require('../utils/validar')
const { anotar } = require('../utils/registro')

const MAXIMO_POR_COMPRA = 100 // números en una sola compra
const MAXIMO_PENDIENTES = 5 // compras sin verificar al tiempo, por comprador
const ESTADOS = ['en_revision', 'monto_faltante', 'aprobada', 'rechazada']

// ---------------------------------------------------------------------
// Lee la lista de números que llega del navegador. Puede venir como
// lista [3, 7, 12] (JSON) o como texto "[3,7,12]" (formulario con foto).
// Revisa que sean enteros del 0 al 999 y que no se repitan.
// ---------------------------------------------------------------------
function leerNumeros(valor) {
  let lista = valor
  if (typeof valor === 'string') {
    try {
      lista = JSON.parse(valor)
    } catch {
      lista = null
    }
  }
  if (!Array.isArray(lista) || lista.length === 0) {
    throw new ErrorHttp(400, 'Escoge al menos un número')
  }
  if (lista.length > MAXIMO_POR_COMPRA) {
    throw new ErrorHttp(400, `Puedes comprar máximo ${MAXIMO_POR_COMPRA} números por compra`)
  }
  const numeros = lista.map(Number)
  if (numeros.some((n) => !Number.isInteger(n) || n < 0 || n > 999)) {
    throw new ErrorHttp(400, 'Los números deben estar entre 000 y 999')
  }
  if (new Set(numeros).size !== numeros.length) {
    throw new ErrorHttp(400, 'Hay números repetidos en la compra')
  }
  return numeros.sort((a, b) => a - b)
}

// ¿Todavía se puede vender? No, si ya hay ganador o si ya pasó la hora
// del sorteo.
async function revisarVentasAbiertas(conexion) {
  const [[ajustes]] = await conexion.query('SELECT precio_numero, fecha_sorteo, numero_ganador FROM ajustes WHERE id = 1')
  if (ajustes.numero_ganador !== null) {
    throw new ErrorHttp(409, 'La rifa ya se sorteó. No se pueden comprar más números.')
  }
  if (ajustes.fecha_sorteo && new Date(ajustes.fecha_sorteo) <= new Date()) {
    throw new ErrorHttp(409, 'Las ventas ya cerraron: llegó la hora del sorteo.')
  }
  return Number(ajustes.precio_numero)
}

// ---------------------------------------------------------------------
// Guarda una compra con sus números dentro de una transacción.
// Si OTRA persona tomó alguno de los números un instante antes, la base
// de datos rechaza la compra entera (la llave primaria de compra_numeros
// no deja repetir un número) y avisamos cuáles se ocuparon.
// (Seguridad: "cupón usado x100 a la vez")
// ---------------------------------------------------------------------
async function guardarCompra({ usuarioId, nombre, cel, numeros, estado, origen, revisadoPor, imagenUrl }) {
  try {
    return await conTransaccion(async (conexion) => {
      // El precio SIEMPRE sale de la base de datos, nunca del navegador
      // (seguridad: "editar el precio")
      const precio = await revisarVentasAbiertas(conexion)
      const total = precio * numeros.length
      const aprobada = estado === 'aprobada'

      const [resultado] = await conexion.query(
        `INSERT INTO compras (usuario_id, nombre, celular, cantidad, precio_numero, total, pagado,
                              estado, origen, revisado_por, revisado_en)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [usuarioId, nombre, cel, numeros.length, precio, total, aprobada ? total : 0,
          estado, origen, revisadoPor, aprobada ? new Date() : null],
      )
      const compraId = resultado.insertId

      // Varios números de una sola vez: VALUES (n1, id), (n2, id), ...
      await conexion.query('INSERT INTO compra_numeros (numero, compra_id) VALUES ?', [numeros.map((n) => [n, compraId])])

      if (imagenUrl) {
        await conexion.query('INSERT INTO comprobantes (compra_id, imagen_url) VALUES (?, ?)', [compraId, imagenUrl])
      }
      return { id: compraId, total }
    })
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') throw error
    const [filas] = await pool.query('SELECT numero FROM compra_numeros WHERE numero IN (?)', [numeros])
    const ocupados = filas.map((f) => f.numero)
    throw new ErrorHttp(409, 'Alguien acaba de tomar uno o más de tus números. Escoge otros.', { ocupados })
  }
}

// ---------------------------------------------------------------------
// POST /api/compras   (comprador, formulario con foto)
//   numeros: "[3,7,12]"   comprobante: la foto del pago
// ---------------------------------------------------------------------
async function comprar(req, res) {
  const numeros = leerNumeros(req.body?.numeros)
  const foto = archivoDe(req, 'comprobante')
  if (!foto) throw new ErrorHttp(400, 'Sube la foto del comprobante de pago')

  // Nadie puede apartar toda la rifa con comprobantes falsos
  const [[{ pendientes }]] = await pool.query(
    "SELECT COUNT(*) AS pendientes FROM compras WHERE usuario_id = ? AND estado IN ('en_revision', 'monto_faltante')",
    [req.usuario.id],
  )
  if (pendientes >= MAXIMO_PENDIENTES) {
    throw new ErrorHttp(409, `Tienes ${pendientes} compras esperando verificación. Espera a que las revisen para comprar más.`)
  }

  const imagenUrl = await guardarImagen(foto, 'comprobantes')
  let compra
  try {
    compra = await guardarCompra({
      usuarioId: req.usuario.id,
      nombre: req.usuario.nombre,
      cel: req.usuario.celular,
      numeros,
      estado: 'en_revision',
      origen: 'web',
      revisadoPor: null,
      imagenUrl,
    })
  } catch (error) {
    await borrarImagen(imagenUrl) // la compra no se hizo: la foto sobra
    throw error
  }

  await anotar(req, 'compra', `Compra #${compra.id}: ${numeros.length} números, total ${compra.total}`)
  res.status(201).json({ id: compra.id, total: compra.total, numeros, estado: 'en_revision' })
}

// Convierte una fila de compra en lo que ve el frontend
function compraPublica(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    celular: fila.celular,
    tieneCuenta: fila.usuario_id !== null,
    cantidad: fila.cantidad,
    precioNumero: Number(fila.precio_numero),
    total: Number(fila.total),
    pagado: Number(fila.pagado),
    estado: fila.estado,
    origen: fila.origen,
    nota: fila.nota,
    creadoEn: fila.creado_en,
    revisadoEn: fila.revisado_en,
    // GROUP_CONCAT devuelve "3,7,12": lo volvemos lista de números
    numeros: fila.numeros ? String(fila.numeros).split(',').map(Number).sort((a, b) => a - b) : [],
  }
}

// Consulta base: la compra con sus números juntos en un solo texto.
// GROUP_CONCAT tiene un límite de largo; 100 números de 3 cifras caben.
const SELECT_COMPRA = `
  SELECT c.*, GROUP_CONCAT(cn.numero ORDER BY cn.numero) AS numeros
    FROM compras c
    LEFT JOIN compra_numeros cn ON cn.compra_id = c.id`

// ---------------------------------------------------------------------
// GET /api/compras/mias  -> las compras del comprador de la sesión
// Las rechazadas ya no tienen números (se liberaron), pero se muestran
// con la nota de la administradora.
// ---------------------------------------------------------------------
async function mias(req, res) {
  const [filas] = await pool.query(
    `${SELECT_COMPRA} WHERE c.usuario_id = ? GROUP BY c.id ORDER BY c.creado_en DESC`,
    [req.usuario.id],
  )
  res.json(filas.map(compraPublica))
}

// ---------------------------------------------------------------------
// POST /api/compras/:id/comprobante  (comprador, formulario con foto)
// Para cuando la administradora marcó "monto faltante".
// ---------------------------------------------------------------------
async function agregarComprobante(req, res) {
  const id = leerId(req.params.id)
  const foto = archivoDe(req, 'comprobante')
  if (!foto) throw new ErrorHttp(400, 'Sube la foto del comprobante de pago')

  // Solo SUS compras: si el id es de otra persona, responde "no existe"
  // (seguridad: "ID ajeno en la URL")
  const [[compra]] = await pool.query('SELECT estado FROM compras WHERE id = ? AND usuario_id = ?', [id, req.usuario.id])
  if (!compra) throw new ErrorHttp(404, 'Esa compra no existe')
  if (compra.estado !== 'monto_faltante') {
    throw new ErrorHttp(409, 'Esta compra no está esperando un comprobante')
  }

  const imagenUrl = await guardarImagen(foto, 'comprobantes')
  try {
    await conTransaccion(async (conexion) => {
      // FOR UPDATE: "bloquea" la fila mientras la cambiamos, por si la
      // administradora la está revisando en ese mismo instante
      const [[actual]] = await conexion.query('SELECT estado FROM compras WHERE id = ? FOR UPDATE', [id])
      if (actual.estado !== 'monto_faltante') throw new ErrorHttp(409, 'Esta compra ya cambió de estado')
      await conexion.query('INSERT INTO comprobantes (compra_id, imagen_url) VALUES (?, ?)', [id, imagenUrl])
      await conexion.query("UPDATE compras SET estado = 'en_revision' WHERE id = ?", [id])
    })
  } catch (error) {
    await borrarImagen(imagenUrl)
    throw error
  }
  await anotar(req, 'comprobante', `Compra #${id}: comprobante adicional`)
  res.json({ ok: true })
}

// =====================================================================
// Panel de la administradora
// =====================================================================

// GET /api/compras?estado=todas  -> lista y cuántas hay de cada estado
// "todas" (o sin estado) trae todas las compras.
async function listar(req, res) {
  const estado = ESTADOS.includes(req.query.estado) ? req.query.estado : 'todas'
  // Las pendientes: primero las más viejas (que nadie espere de más).
  // Las demás: primero las más recientes.
  const orden = estado === 'en_revision' || estado === 'monto_faltante' ? 'ASC' : 'DESC'
  const filtro = estado === 'todas' ? '' : 'WHERE c.estado = ?'
  const [filas] = await pool.query(
    `${SELECT_COMPRA} ${filtro} GROUP BY c.id ORDER BY c.creado_en ${orden} LIMIT 300`,
    estado === 'todas' ? [] : [estado],
  )
  const [conteo] = await pool.query('SELECT estado, COUNT(*) AS total FROM compras GROUP BY estado')
  const conteos = Object.fromEntries(ESTADOS.map((e) => [e, 0]))
  for (const fila of conteo) conteos[fila.estado] = Number(fila.total)
  conteos.todas = Object.values(conteos).reduce((a, b) => a + b, 0)
  res.json({ compras: filas.map(compraPublica), conteos })
}

// GET /api/compras/:id  -> detalle con comprobantes
async function detalle(req, res) {
  const id = leerId(req.params.id)
  const [[fila]] = await pool.query(`${SELECT_COMPRA} WHERE c.id = ? GROUP BY c.id`, [id])
  if (!fila) throw new ErrorHttp(404, 'Esa compra no existe')
  const [comprobantes] = await pool.query(
    'SELECT id, imagen_url, creado_en FROM comprobantes WHERE compra_id = ? ORDER BY id',
    [id],
  )
  const [[revisor]] = fila.revisado_por
    ? await pool.query('SELECT nombre FROM usuarios WHERE id = ?', [fila.revisado_por])
    : [[null]]
  res.json({
    ...compraPublica(fila),
    revisadoPor: revisor?.nombre || null,
    comprobantes: comprobantes.map((c) => ({ id: c.id, imagenUrl: c.imagen_url, creadoEn: c.creado_en })),
  })
}

// Cambia el estado de una compra revisando ANTES en qué estado está.
// "cambiar" recibe la conexión y la compra, y hace los UPDATE.
async function cambiarEstado(req, permitidos, cambiar) {
  const id = leerId(req.params.id)
  await conTransaccion(async (conexion) => {
    const [[compra]] = await conexion.query('SELECT * FROM compras WHERE id = ? FOR UPDATE', [id])
    if (!compra) throw new ErrorHttp(404, 'Esa compra no existe')
    if (!permitidos.includes(compra.estado)) {
      throw new ErrorHttp(409, 'Esta compra ya fue revisada. Recarga la página.')
    }
    await cambiar(conexion, compra)
  })
  return id
}

// PUT /api/compras/:id/aprobar
async function aprobar(req, res) {
  const id = await cambiarEstado(req, ['en_revision', 'monto_faltante'], (conexion, compra) =>
    conexion.query(
      "UPDATE compras SET estado = 'aprobada', pagado = total, nota = NULL, revisado_por = ?, revisado_en = NOW() WHERE id = ?",
      [req.usuario.id, compra.id],
    ),
  )
  await anotar(req, 'aprobar_compra', `Compra #${id}`)
  res.json({ ok: true })
}

// PUT /api/compras/:id/faltante   { recibido }  -> cuánto pagó hasta ahora
async function faltante(req, res) {
  const recibido = pesos(req.body?.recibido, 'valor recibido', 99999999999)
  let falta = 0
  const id = await cambiarEstado(req, ['en_revision'], async (conexion, compra) => {
    const total = Number(compra.total)
    if (recibido >= total) {
      throw new ErrorHttp(400, 'Si recibiste el total, aprueba la compra')
    }
    falta = total - recibido
    const nota = `Faltan $${falta.toLocaleString('es-CO')}`
    await conexion.query(
      "UPDATE compras SET estado = 'monto_faltante', pagado = ?, nota = ?, revisado_por = ?, revisado_en = NOW() WHERE id = ?",
      [recibido, nota, req.usuario.id, compra.id],
    )
  })
  await anotar(req, 'monto_faltante', `Compra #${id}: recibido ${recibido}, faltan ${falta}`)
  res.json({ ok: true })
}

// PUT /api/compras/:id/rechazar   { nota }  -> libera los números
async function rechazar(req, res) {
  const nota = textoOpcional(req.body?.nota, 'motivo', 300) || 'Pago no verificado'
  const id = await cambiarEstado(req, ['en_revision', 'monto_faltante'], async (conexion, compra) => {
    await conexion.query(
      "UPDATE compras SET estado = 'rechazada', nota = ?, revisado_por = ?, revisado_en = NOW() WHERE id = ?",
      [nota, req.usuario.id, compra.id],
    )
    // Los números vuelven a quedar libres para otras personas
    await conexion.query('DELETE FROM compra_numeros WHERE compra_id = ?', [compra.id])
  })
  await anotar(req, 'rechazar_compra', `Compra #${id}: ${nota}`)
  res.json({ ok: true })
}

// ---------------------------------------------------------------------
// POST /api/compras/venta   { nombre, celular, numeros }
// Venta en persona: queda aprobada de una vez, sin comprobante. Si ese
// celular ya tiene cuenta, la compra queda en su "Mis números".
// ---------------------------------------------------------------------
async function venta(req, res) {
  const nombre = textoObligatorio(req.body?.nombre, 'nombre', 100)
  const cel = celular(req.body?.celular)
  const numeros = leerNumeros(req.body?.numeros)

  const [[cuenta]] = await pool.query("SELECT id FROM usuarios WHERE celular = ? AND rol = 'comprador'", [cel])
  const compra = await guardarCompra({
    usuarioId: cuenta?.id ?? null,
    nombre,
    cel,
    numeros,
    estado: 'aprobada',
    origen: 'admin',
    revisadoPor: req.usuario.id,
    imagenUrl: null,
  })
  await anotar(req, 'venta', `Compra #${compra.id}: ${nombre} (${cel}), ${numeros.length} números`)
  res.status(201).json({ id: compra.id, total: compra.total, numeros })
}

module.exports = { comprar, mias, agregarComprobante, listar, detalle, aprobar, faltante, rechazar, venta, leerNumeros }