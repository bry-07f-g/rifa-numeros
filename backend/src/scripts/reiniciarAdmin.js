// Reinicia la contraseña de la administradora con la de ADMIN_PASSWORD.
// Uso (en la carpeta backend):  npm run reiniciar-admin
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true })
const pool = require('../config/database')
const { reiniciarContrasena } = require('../utils/admin')

reiniciarContrasena()
  .then(() => console.log('Listo: la contraseña de la administradora es la de ADMIN_PASSWORD.'))
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => pool.end())