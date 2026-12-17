// Rutas de números. Empiezan con /api/numeros (así se monta en app.js).
const { Router } = require('express')
const { autenticar, soloAdmin } = require('../middlewares/auth')
const controlador = require('../controllers/numeros.controller')

const router = Router()

router.get('/', autenticar, controlador.ocupados)
router.get('/detalle', autenticar, soloAdmin, controlador.detalle)

module.exports = router