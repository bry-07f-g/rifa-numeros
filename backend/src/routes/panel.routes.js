// Rutas del panel. Empiezan con /api/panel y son SOLO de la administradora.
const { Router } = require('express')
const { autenticar, soloAdmin } = require('../middlewares/auth')
const controlador = require('../controllers/panel.controller')

const router = Router()

// Todas: primero quién es, y que sea la administradora
router.use(autenticar, soloAdmin)

router.get('/resumen', controlador.resumen)
router.put('/sorteo', controlador.sorteo)
router.get('/usuarios', controlador.usuarios)
router.get('/usuarios/:celular', controlador.perfilUsuario)
router.put('/usuarios/:id/celular', controlador.cambiarCelular)
router.put('/usuarios/:id/contrasena', controlador.restablecerContrasena)

module.exports = router