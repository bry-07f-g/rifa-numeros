// Rutas de ajustes. Empiezan con /api/ajustes (así se monta en app.js).
const { Router } = require('express')
const { autenticar, soloAdmin } = require('../middlewares/auth')
const { recibirImagenes } = require('../middlewares/upload')
const controlador = require('../controllers/ajustes.controller')

const router = Router()

// Ver los datos de la rifa: público
router.get('/', controlador.obtener)

// Cambiarlos: solo la administradora. El orden importa: primero se
// comprueba quién es, y solo después se reciben las imágenes.
router.put('/', autenticar, soloAdmin, recibirImagenes(['qr', 'imagen']), controlador.actualizar)

module.exports = router