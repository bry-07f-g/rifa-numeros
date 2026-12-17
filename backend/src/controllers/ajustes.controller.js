// Ajustes de la rifa: premio, precio, fecha del sorteo, QR, imagen, etc.
// Es una sola fila (id = 1) en la tabla "ajustes".
const pool = require('../config/database')
const { ErrorHttp } = require('../utils/errores')
const { conTransaccion } = require('../utils/transaccion')
const { guardarImagen, borrarImagen } = require('../utils/archivos')
const { archivoDe } = require('../middlewares/upload')
const { textoObligatorio, textoOpcional, celularOpcional, pesos, fechaOpcional } = require('../utils/validar')
const { anotar } = require('../utils/registro')

const TOTAL_NUMEROS = 1000

// Convierte la fila de la base en lo que ve el frontend.
// MySQL devuelve los DECIMAL como texto ("6000000.00"): los pasamos a número.
function publico(fila, ocupados) {
  return {
    titulo: fila.titulo,
    premio: Number(fila.premio),
    precioNumero: Number(fila.precio_numero),
    fechaSorteo: fila.fecha_sorteo, // null = por definir
    whatsapp: fila.whatsapp,
    banco: fila.banco, // ej. "Nu"
    llave: fila.llave, // llave de pago, ej. "@ARE851"
    terminos: fila.terminos,
    qrUrl: fila.qr_url,
    imagenUrl: fila.imagen_url,
    numeroGanador: fila.numero_ganador,
    totalNumeros: TOTAL_NUMEROS,
    ocupados, // apartados + vendidos
  }
}

async function leerAjustes() {
  const [[fila]] = await pool.query('SELECT * FROM ajustes WHERE id = 1')
  const [[{ ocupados }]] = await pool.query('SELECT COUNT(*) AS ocupados FROM compra_numeros')
  return publico(fila, Number(ocupados))
}

// ---------------------------------------------------------------------
// GET /api/ajustes  -> datos públicos de la rifa (no pide sesión: los
// muestra el login y el hero)
// ---------------------------------------------------------------------
async function obtener(req, res) {
  res.json(await leerAjustes())
}

// ---------------------------------------------------------------------
// PUT /api/ajustes  (solo administradora)
// Formulario con archivos: titulo, premio, precioNumero, fechaSorteo,
// whatsapp, banco, llave, terminos, y opcionales "qr" e "imagen".
// ---------------------------------------------------------------------
async function actualizar(req, res) {
  const c = req.body || {}
  const datos = {
    titulo: textoObligatorio(c.titulo, 'título', 100),
    premio: pesos(c.premio, 'premio', 99999999999),
    precio: pesos(c.precioNumero, 'precio por número', 9999999999),
    fecha: fechaOpcional(c.fechaSorteo, 'fecha del sorteo'),
    whatsapp: celularOpcional(c.whatsapp, 'WhatsApp'),
    banco: textoOpcional(c.banco, 'banco', 50),
    llave: textoOpcional(c.llave, 'llave de pago', 60),
    terminos: textoOpcional(c.terminos, 'términos', 5000),
  }
  if (datos.precio < 1) {
    throw new ErrorHttp(400, 'El precio por número debe ser mayor a 0')
  }

  // Primero subimos las imágenes nuevas (si llegaron). guardarImagen
  // revisa que sean imágenes de verdad.
  const qrNuevo = archivoDe(req, 'qr') ? await guardarImagen(archivoDe(req, 'qr'), 'ajustes') : null
  const imagenNueva = archivoDe(req, 'imagen') ? await guardarImagen(archivoDe(req, 'imagen'), 'ajustes') : null

  // Leemos las imágenes viejas y guardamos todo junto
  const viejas = await conTransaccion(async (conexion) => {
    const [[actual]] = await conexion.query('SELECT qr_url, imagen_url FROM ajustes WHERE id = 1 FOR UPDATE')
    await conexion.query(
      `UPDATE ajustes SET titulo = ?, premio = ?, precio_numero = ?, fecha_sorteo = ?,
              whatsapp = ?, banco = ?, llave = ?, terminos = ?, qr_url = COALESCE(?, qr_url),
              imagen_url = COALESCE(?, imagen_url)
        WHERE id = 1`,
      [datos.titulo, datos.premio, datos.precio, datos.fecha, datos.whatsapp, datos.banco, datos.llave, datos.terminos, qrNuevo, imagenNueva],
    )
    return actual
  })

  // Las imágenes reemplazadas ya no sirven: se borran
  if (qrNuevo) await borrarImagen(viejas.qr_url)
  if (imagenNueva) await borrarImagen(viejas.imagen_url)

  await anotar(req, 'ajustes', `Premio ${datos.premio}, precio ${datos.precio}${qrNuevo ? ', QR nuevo' : ''}${imagenNueva ? ', imagen nueva' : ''}`)
  res.json(await leerAjustes())
}

module.exports = { obtener, actualizar, leerAjustes, TOTAL_NUMEROS }