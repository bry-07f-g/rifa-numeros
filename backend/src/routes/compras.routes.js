// Rutas de compras. Empiezan con /api/compras (así se monta en app.js).
const { Router } = require('express')
const { autenticar, soloAdmin } = require('../middlewares/auth')
const { recibirImagenes } = require('../middlewares/upload')
const { limiteCompras } = require('../middlewares/limites')
const controlador = require('../controllers/compras.controller')

const router = Router()

// Todas piden haber iniciado sesión
router.use(autenticar)

// ----- Comprador -----
router.post('/', limiteCompras, recibirImagenes(['comprobante']), controlador.comprar)
router.get('/mias', controlador.mias)
router.post('/:id/comprobante', limiteCompras, recibirImagenes(['comprobante']), controlador.agregarComprobante)

// ----- Administradora -----
// OJO: '/venta' va ANTES de '/:id', o Express creería que "venta" es un id
router.post('/venta', soloAdmin, controlador.venta)
router.get('/', soloAdmin, controlador.listar)
router.get('/:id', soloAdmin, controlador.detalle)
router.put('/:id/aprobar', soloAdmin, controlador.aprobar)
router.put('/:id/faltante', soloAdmin, controlador.faltante)
router.put('/:id/rechazar', soloAdmin, controlador.rechazar)

module.exports = router