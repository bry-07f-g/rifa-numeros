// Punto de entrada del backend: lee el .env, revisa que todo esté bien,
// comprueba la conexión a la base de datos y enciende el servidor.
const path = require('path')

// 1) Cargar el archivo .env. IMPORTANTE: debe ser lo primero, porque los
//    demás archivos leen estas variables apenas se cargan.
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true })

// 2) Revisar que no falte ninguna variable obligatoria
const obligatorias = ['FRONTEND_URL', 'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET']
const faltantes = obligatorias.filter((nombre) => process.env[nombre] === undefined)
if (faltantes.length > 0) {
  console.error('Faltan variables en backend/.env:', faltantes.join(', '))
  console.error('Copia .env.example como .env y completa los valores.')
  process.exit(1)
}

// El JWT_SECRET firma las sesiones: si es corto, se puede adivinar
if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET debe tener al menos 32 caracteres (usa uno largo y al azar).')
  process.exit(1)
}

// 3) Solo ahora cargamos la app, porque ya existen las variables
const app = require('./app')
const pool = require('./config/database')
const { asegurarAdmin, reiniciarContrasena } = require('./utils/admin')

const PORT = Number(process.env.PORT) || 3000

// Explicaciones en español para los errores de conexión más comunes
const ayudas = {
  ECONNREFUSED: 'La base de datos no responde. Revisa DB_HOST y DB_PORT (si usas "localhost" y falla, prueba con 127.0.0.1).',
  ENOTFOUND: 'No se encontró el servidor. Revisa DB_HOST en backend/.env.',
  ETIMEDOUT: 'La base de datos tardó demasiado en responder. Revisa DB_HOST y DB_PORT.',
  ER_ACCESS_DENIED_ERROR: 'Usuario o contraseña incorrectos. Revisa DB_USER y DB_PASSWORD en backend/.env.',
  ER_BAD_DB_ERROR: `La base de datos "${process.env.DB_NAME}" no existe. Créala y ejecuta backend/database/schema.sql.`,
}

async function iniciar() {
  // 4) Probar la conexión ANTES de abrir el servidor, para fallar rápido
  try {
    const conexion = await pool.getConnection()
    conexion.release()
    console.log(`Conectado a la base de datos "${process.env.DB_NAME}"`)
  } catch (error) {
    console.error('No se pudo conectar a la base de datos:', error.code || error.message)
    console.error(ayudas[error.code] || 'Revisa los datos de conexión en backend/.env')
    process.exit(1)
  }

  // 5) Crear a la administradora si todavía no existe
  try {
    await asegurarAdmin()
    // Recuperar la contraseña SIN terminal (útil en Render): se pone la
    // nueva en ADMIN_PASSWORD y ADMIN_REINICIAR=true. Después hay que
    // BORRAR ADMIN_REINICIAR, o cerraría sus sesiones en cada reinicio.
    if (process.env.ADMIN_REINICIAR === 'true') {
      await reiniciarContrasena()
      console.warn('Contraseña de la administradora reiniciada. Borra la variable ADMIN_REINICIAR.')
    }
  } catch (error) {
    console.error('No se pudo revisar la administradora:', error.code || error.message)
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.error('Ejecuta backend/database/schema.sql en tu base de datos.')
    }
    process.exit(1)
  }

  // 6) Encender el servidor
  const servidor = app.listen(PORT)
  servidor.on('listening', () => console.log(`Servidor listo en http://localhost:${PORT}`))
  servidor.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`El puerto ${PORT} ya está en uso. Cambia PORT en backend/.env.`)
    } else {
      console.error('Error al encender el servidor:', error.message)
    }
    process.exit(1)
  })
}

iniciar()