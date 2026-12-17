// Aquí se arma la aplicación Express: sus "reglas" y sus rutas.
// (Encender el servidor se hace en server.js; aquí solo se configura.)
const express = require('express')
const cors = require('cors')
const pool = require('./config/database')
const { CARPETA_UPLOADS } = require('./utils/archivos')
const { ErrorHttp } = require('./utils/errores')
const authRoutes = require('./routes/auth.routes')
const ajustesRoutes = require('./routes/ajustes.routes')
const comprasRoutes = require('./routes/compras.routes')
const numerosRoutes = require('./routes/numeros.routes')
const panelRoutes = require('./routes/panel.routes')

const app = express()

// En Render, las peticiones llegan a través de un "proxy" (un intermediario).
// Esto le dice a Express que confíe en él para saber la IP real de quien
// se conecta (la usan los límites de intentos y la bitácora).
app.set('trust proxy', 1)

// CORS: el navegador bloquea que una página (el frontend) hable con otro
// servidor (este backend). Con esto SOLO el frontend tiene permiso.
app.use(cors({ origin: process.env.FRONTEND_URL }))

// Permite leer el cuerpo de las peticiones cuando viene en formato JSON
app.use(express.json({ limit: '100kb' }))

// Imágenes guardadas en el computador (cuando no hay Cloudinary)
app.use(
  '/uploads',
  express.static(CARPETA_UPLOADS, {
    index: false, // no mostrar listado de la carpeta
    maxAge: '7d',
    // Le dice al navegador que NO adivine el tipo del archivo
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }),
)

// Ruta de prueba: comprueba que el servidor y la base de datos responden.
// Ábrela en el navegador: http://localhost:3000/api/salud
app.get('/api/salud', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true, mensaje: 'Servidor y base de datos funcionando' })
  } catch (error) {
    console.error('Falló la base de datos:', error.message)
    res.status(503).json({ ok: false, mensaje: 'No hay conexión con la base de datos' })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/ajustes', ajustesRoutes)
app.use('/api/compras', comprasRoutes)
app.use('/api/numeros', numerosRoutes)
app.use('/api/panel', panelRoutes)

// Si ninguna ruta anterior respondió, esta atrapa la petición (error 404)
app.use((req, res) => {
  res.status(404).json({ mensaje: `La ruta ${req.method} ${req.originalUrl} no existe` })
})

// Manejador de errores: recibe cualquier error que no se haya controlado.
// Express lo reconoce por tener CUATRO parámetros, aunque "next" no se use.
// En Express 5, si una función async falla, el error llega aquí solo.
app.use((error, req, res, next) => {
  const estado = error.status || error.statusCode || 500

  // Los ErrorHttp traen un mensaje escrito para la persona
  if (error instanceof ErrorHttp) {
    const cuerpo = { mensaje: error.message }
    if (error.extra) Object.assign(cuerpo, error.extra)
    return res.status(estado).json(cuerpo)
  }

  // Otros errores 4xx (por ejemplo, un JSON mal escrito)
  if (estado >= 400 && estado < 500) {
    return res.status(estado).json({ mensaje: 'Petición inválida' })
  }

  // Cualquier otro error SÍ es nuestro: el detalle técnico se queda en la
  // terminal y a la persona solo se le muestra un mensaje general.
  console.error(error)
  res.status(500).json({ mensaje: 'Error interno del servidor' })
})

module.exports = app