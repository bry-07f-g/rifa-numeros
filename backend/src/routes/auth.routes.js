// Rutas de sesión. Todas empiezan con /api/auth (así se monta en app.js).
const { Router } = require('express')
const { autenticar } = require('../middlewares/auth')
const { limiteLogin, limiteRegistro } = require('../middlewares/limites')
const controlador = require('../controllers/auth.controller')

const router = Router()

// Estas dos NO piden token: todavía no lo tienes
router.post('/registro', limiteRegistro, controlador.registro)
router.post('/login', limiteLogin, controlador.login)

// Estas sí piden haber iniciado sesión
router.get('/yo', autenticar, controlador.yo)
router.put('/perfil', autenticar, controlador.actualizarPerfil)
router.put('/contrasena', autenticar, controlador.cambiarContrasena)

module.exports = router