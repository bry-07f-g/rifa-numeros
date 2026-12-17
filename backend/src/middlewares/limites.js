// Límites de intentos (seguridad: "fuerza bruta").
// Como la página es pública, alguien podría probar miles de contraseñas o
// crear miles de cuentas. Estos límites lo frenan.
const { rateLimit, ipKeyGenerator } = require('express-rate-limit')

// Respuesta en el mismo formato que los demás errores (429 = demasiados intentos)
function responder(mensaje) {
  return (req, res) => res.status(429).json({ mensaje })
}

// Login: después de 10 intentos FALLIDOS con el mismo celular desde la
// misma conexión, hay que esperar 15 minutos. Los correctos no cuentan.
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const celular = typeof req.body?.celular === 'string' ? req.body.celular.replace(/\D/g, '') : ''
    return `${ipKeyGenerator(req.ip)}|${celular}`
  },
  handler: responder('Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.'),
})

// Registro: máximo 10 cuentas por hora desde la misma conexión
const limiteRegistro = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  handler: responder('Se crearon demasiadas cuentas desde esta conexión. Intenta más tarde.'),
})

// Compras y comprobantes: máximo 20 por hora por persona. Evita que
// alguien llene la rifa de compras falsas a toda velocidad.
const limiteCompras = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => `usuario-${req.usuario?.id ?? ipKeyGenerator(req.ip)}`,
  handler: responder('Hiciste demasiadas compras seguidas. Espera un rato e intenta de nuevo.'),
})

module.exports = { limiteLogin, limiteRegistro, limiteCompras }