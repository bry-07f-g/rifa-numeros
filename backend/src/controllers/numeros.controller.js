// Estado de los 1.000 números para las cuadrículas.
// Solo se envían los OCUPADOS: los que no aparecen están libres.
const pool = require('../config/database')

// "en_revision" o "monto_faltante" -> apartado; "aprobada" -> vendido
function estadoNumero(estadoCompra) {
  return estadoCompra === 'aprobada' ? 'vendido' : 'revision'
}

// ---------------------------------------------------------------------
// GET /api/numeros  (comprador)
// Al comprador NO se le dice de quién es cada número (privacidad):
// solo si está ocupado y si es suyo.
// ---------------------------------------------------------------------
async function ocupados(req, res) {
  const [filas] = await pool.query(
    `SELECT cn.numero, c.estado, c.usuario_id
       FROM compra_numeros cn JOIN compras c ON c.id = cn.compra_id`,
  )
  res.json(
    filas.map((f) => ({
      numero: f.numero,
      estado: estadoNumero(f.estado),
      mio: f.usuario_id === req.usuario.id,
    })),
  )
}

// ---------------------------------------------------------------------
// GET /api/numeros/detalle  (solo administradora): con el dueño
// ---------------------------------------------------------------------
async function detalle(req, res) {
  const [filas] = await pool.query(
    `SELECT cn.numero, c.id AS compra_id, c.estado, c.nombre, c.celular
       FROM compra_numeros cn JOIN compras c ON c.id = cn.compra_id`,
  )
  res.json(
    filas.map((f) => ({
      numero: f.numero,
      estado: estadoNumero(f.estado),
      compraId: f.compra_id,
      nombre: f.nombre,
      celular: f.celular,
    })),
  )
}

module.exports = { ocupados, detalle }