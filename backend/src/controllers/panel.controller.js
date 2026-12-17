// Panel de la administradora: resumen del Dashboard, sorteo y usuarios.
const crypto = require('crypto')
const pool = require('../config/database')
const { ErrorHttp } = require('../utils/errores')
const { celular: leerCelular, leerId } = require('../utils/validar')
const { hashearContrasena } = require('../utils/sesion')
const { anotar } = require('../utils/registro')

const TOTAL_NUMEROS = 1000
const ZONA = 'America/Bogota'

// "2026-12-17" en hora de Colombia (para agrupar las ventas por día)
const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' })
function diaColombia(fecha) {
  return formatoDia.format(new Date(fecha))
}

// ---------------------------------------------------------------------
// ¿Quién tiene el número ganador? (o null si no se vendió)
// ---------------------------------------------------------------------
async function buscarGanador(numero) {
  if (numero === null) return null
  const [[fila]] = await pool.query(
    `SELECT c.id, c.nombre, c.celular, c.estado
       FROM compra_numeros cn JOIN compras c ON c.id = cn.compra_id
      WHERE cn.numero = ?`,
    [numero],
  )
  if (!fila) return { numero, estado: 'libre' }
  return {
    numero,
    // Solo los aprobados participan (términos). Si estaba en revisión,
    // la administradora debe decidir con los términos de la rifa.
    estado: fila.estado === 'aprobada' ? 'vendido' : 'revision',
    compraId: fila.id,
    nombre: fila.nombre,
    celular: fila.celular,
  }
}

// ---------------------------------------------------------------------
// GET /api/panel/resumen  -> números del Dashboard y gráficas por día
// ---------------------------------------------------------------------
async function resumen(req, res) {
  const [[ajustes]] = await pool.query('SELECT premio, numero_ganador FROM ajustes WHERE id = 1')
  const premio = Number(ajustes.premio)

  // Cuántos números hay en cada estado
  const [estados] = await pool.query(
    `SELECT c.estado, COUNT(*) AS cantidad
       FROM compra_numeros cn JOIN compras c ON c.id = cn.compra_id
      GROUP BY c.estado`,
  )
  let vendidos = 0
  let enRevision = 0
  for (const fila of estados) {
    if (fila.estado === 'aprobada') vendidos += Number(fila.cantidad)
    else enRevision += Number(fila.cantidad)
  }

  // Dinero: confirmado (aprobadas) y por verificar (pendientes)
  const [[dinero]] = await pool.query(
    `SELECT
        COALESCE(SUM(CASE WHEN estado = 'aprobada' THEN total END), 0) AS recaudado,
        COALESCE(SUM(CASE WHEN estado IN ('en_revision', 'monto_faltante') THEN total - pagado END), 0) AS porVerificar,
        SUM(estado IN ('en_revision', 'monto_faltante')) AS comprasPendientes
       FROM compras`,
  )

  // Ventas aprobadas agrupadas por día (en hora de Colombia)
  const [aprobadas] = await pool.query(
    "SELECT creado_en, cantidad, total FROM compras WHERE estado = 'aprobada' ORDER BY creado_en",
  )
  const porDia = new Map()
  for (const c of aprobadas) {
    const dia = diaColombia(c.creado_en)
    const actual = porDia.get(dia) || { dia, numeros: 0, ingresos: 0 }
    actual.numeros += c.cantidad
    actual.ingresos += Number(c.total)
    porDia.set(dia, actual)
  }
  // Los últimos 14 días, con 0 en los días sin ventas
  const dias = []
  const hoy = new Date()
  for (let i = 13; i >= 0; i--) {
    const dia = diaColombia(new Date(hoy.getTime() - i * 86400000))
    dias.push(porDia.get(dia) || { dia, numeros: 0, ingresos: 0 })
  }

  res.json({
    totalNumeros: TOTAL_NUMEROS,
    vendidos,
    enRevision,
    libres: TOTAL_NUMEROS - vendidos - enRevision,
    recaudado: Number(dinero.recaudado),
    porVerificar: Number(dinero.porVerificar),
    comprasPendientes: Number(dinero.comprasPendientes || 0),
    premio,
    // Premio proporcional: premio × números vendidos (aprobados) ÷ 1.000
    premioProporcional: Math.round((premio * vendidos) / TOTAL_NUMEROS),
    dias,
    ganador: await buscarGanador(ajustes.numero_ganador),
  })
}

// ---------------------------------------------------------------------
// PUT /api/panel/sorteo   { numero }  -> guarda el número ganador
// (las 3 últimas cifras de la Lotería de Medellín). Al guardarlo se
// cierran las ventas. Con { numero: null } se borra (por si se equivocó).
// ---------------------------------------------------------------------
async function sorteo(req, res) {
  const valor = req.body?.numero
  let numero = null
  if (valor !== null && valor !== undefined && String(valor).trim() !== '') {
    const texto = String(valor).trim()
    if (!/^\d{1,3}$/.test(texto)) throw new ErrorHttp(400, 'Escribe las 3 últimas cifras (de 000 a 999)')
    numero = Number(texto)
  }
  await pool.query('UPDATE ajustes SET numero_ganador = ? WHERE id = 1', [numero])
  await anotar(req, 'sorteo', numero === null ? 'Número ganador borrado' : `Número ganador: ${String(numero).padStart(3, '0')}`)
  res.json({ numeroGanador: numero, ganador: await buscarGanador(numero) })
}

// =====================================================================
// Usuarios
// =====================================================================

// GET /api/panel/usuarios  -> compradores con cuenta y SIN cuenta
async function usuarios(req, res) {
  // Con cuenta: todos los compradores registrados (aunque no hayan comprado)
  const [conCuenta] = await pool.query(
    `SELECT u.id, u.nombre, u.celular, u.creado_en,
            COUNT(DISTINCT c.id) AS compras,
            COUNT(cn.numero) AS numeros,
            COUNT(DISTINCT CASE WHEN c.estado IN ('en_revision','monto_faltante') THEN c.id END) AS pendientes
       FROM usuarios u
       LEFT JOIN compras c ON c.usuario_id = u.id
       LEFT JOIN compra_numeros cn ON cn.compra_id = c.id
      WHERE u.rol = 'comprador'
      GROUP BY u.id
      ORDER BY u.nombre`,
  )
  // Sin cuenta: ventas de la administradora a celulares sin registrar
  const [sinCuenta] = await pool.query(
    `SELECT MAX(c.nombre) AS nombre, c.celular, MIN(c.creado_en) AS creado_en,
            COUNT(DISTINCT c.id) AS compras, COUNT(cn.numero) AS numeros
       FROM compras c
       LEFT JOIN compra_numeros cn ON cn.compra_id = c.id
      WHERE c.usuario_id IS NULL
      GROUP BY c.celular
      ORDER BY nombre`,
  )
  const lista = [
    ...conCuenta.map((u) => ({
      id: u.id, tieneCuenta: true, nombre: u.nombre, celular: u.celular, desde: u.creado_en,
      compras: Number(u.compras), numeros: Number(u.numeros), pendientes: Number(u.pendientes),
    })),
    ...sinCuenta.map((u) => ({
      id: null, tieneCuenta: false, nombre: u.nombre, celular: u.celular, desde: u.creado_en,
      compras: Number(u.compras), numeros: Number(u.numeros), pendientes: 0,
    })),
  ].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  res.json(lista)
}

// GET /api/panel/usuarios/:celular  -> perfil con sus compras y números
async function perfilUsuario(req, res) {
  const cel = leerCelular(req.params.celular)
  const [[cuenta]] = await pool.query(
    "SELECT id, nombre, celular, creado_en FROM usuarios WHERE celular = ? AND rol = 'comprador'",
    [cel],
  )
  const [compras] = await pool.query(
    `SELECT c.*, GROUP_CONCAT(cn.numero ORDER BY cn.numero) AS numeros
       FROM compras c LEFT JOIN compra_numeros cn ON cn.compra_id = c.id
      WHERE c.celular = ? ${cuenta ? 'OR c.usuario_id = ?' : ''}
      GROUP BY c.id ORDER BY c.creado_en DESC`,
    cuenta ? [cel, cuenta.id] : [cel],
  )
  if (!cuenta && compras.length === 0) throw new ErrorHttp(404, 'No hay ningún comprador con ese celular')

  const lista = compras.map((c) => ({
    id: c.id,
    estado: c.estado,
    origen: c.origen,
    cantidad: c.cantidad,
    total: Number(c.total),
    pagado: Number(c.pagado),
    creadoEn: c.creado_en,
    numeros: c.numeros ? String(c.numeros).split(',').map(Number) : [],
  }))
  const pagado = lista.filter((c) => c.estado === 'aprobada').reduce((s, c) => s + c.total, 0)
  const porVerificar = lista
    .filter((c) => c.estado === 'en_revision' || c.estado === 'monto_faltante')
    .reduce((s, c) => s + c.total - c.pagado, 0)

  res.json({
    id: cuenta?.id ?? null,
    tieneCuenta: Boolean(cuenta),
    nombre: cuenta?.nombre ?? compras[0].nombre,
    celular: cel,
    desde: cuenta?.creado_en ?? compras[compras.length - 1].creado_en,
    pagado,
    porVerificar,
    compras: lista,
  })
}

// ---------------------------------------------------------------------
// PUT /api/panel/usuarios/:id/celular   { celular }
// El comprador no puede cambiar su celular solo (es su usuario): lo hace
// la administradora. Sus compras pasan al celular nuevo.
// ---------------------------------------------------------------------
async function cambiarCelular(req, res) {
  const id = leerId(req.params.id)
  const nuevo = leerCelular(req.body?.celular)
  const [[usuario]] = await pool.query("SELECT celular FROM usuarios WHERE id = ? AND rol = 'comprador'", [id])
  if (!usuario) throw new ErrorHttp(404, 'Ese comprador no existe')
  try {
    // version_sesion + 1: debe volver a entrar con el celular nuevo
    await pool.query('UPDATE usuarios SET celular = ?, version_sesion = version_sesion + 1 WHERE id = ?', [nuevo, id])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new ErrorHttp(409, 'Ya existe otra cuenta con ese celular')
    throw error
  }
  await pool.query('UPDATE compras SET celular = ? WHERE usuario_id = ?', [nuevo, id])
  await anotar(req, 'cambio_celular', `Usuario #${id}: ${usuario.celular} -> ${nuevo}`)
  res.json({ celular: nuevo })
}

// ---------------------------------------------------------------------
// PUT /api/panel/usuarios/:id/contrasena  -> contraseña temporal
// Para quien olvidó su contraseña (no hay correo para recuperarla).
// Se muestra UNA sola vez a la administradora para que se la envíe.
// ---------------------------------------------------------------------
async function restablecerContrasena(req, res) {
  const id = leerId(req.params.id)
  const [[usuario]] = await pool.query("SELECT id FROM usuarios WHERE id = ? AND rol = 'comprador'", [id])
  if (!usuario) throw new ErrorHttp(404, 'Ese comprador no existe')
  // 8 caracteres fáciles de dictar (sin 0/O ni 1/l)
  const letras = 'abcdefghjkmnpqrstuvwxyz23456789'
  const temporal = Array.from(crypto.randomBytes(8), (b) => letras[b % letras.length]).join('')
  await pool.query(
    'UPDATE usuarios SET password_hash = ?, version_sesion = version_sesion + 1 WHERE id = ?',
    [await hashearContrasena(temporal), id],
  )
  await anotar(req, 'restablecer_contrasena', `Usuario #${id}`)
  res.json({ temporal })
}

module.exports = { resumen, sorteo, usuarios, perfilUsuario, cambiarCelular, restablecerContrasena }