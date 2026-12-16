// Middlewares de seguridad. Un "middleware" es una función que se ejecuta
// ANTES del controlador y decide si la petición sigue o se detiene.
//
//   autenticar  -> ¿quién eres? (exige haber iniciado sesión)
//   soloAdmin   -> solo deja pasar a la administradora
const pool = require('../config/database')
const { ErrorHttp } = require('../utils/errores')
const { leerToken } = require('../utils/sesion')

// ---------------------------------------------------------------------
// autenticar: lee el token del encabezado "Authorization: Bearer <token>",
// comprueba que sea válido y deja al usuario en req.usuario.
// ---------------------------------------------------------------------
async function autenticar(req, res, next) {
  const encabezado = req.get('Authorization') || ''
  const [tipo, token] = encabezado.split(' ')

  // 401 = "no sé quién eres": falta iniciar sesión (o hay que repetirla)
  if (tipo !== 'Bearer' || !token) {
    throw new ErrorHttp(401, 'Debes iniciar sesión')
  }

  const datos = leerToken(token)
  if (!datos) {
    throw new ErrorHttp(401, 'Tu sesión venció. Inicia sesión de nuevo')
  }

  // Buscamos al usuario en la base EN CADA petición. Así, si cambia su
  // contraseña o lo desactivan, el cambio vale de inmediato. El rol
  // también sale de aquí, nunca de lo que diga el navegador.
  const [filas] = await pool.query(
    'SELECT id, nombre, celular, rol, activo, version_sesion FROM usuarios WHERE id = ?',
    [Number(datos.sub)],
  )
  const usuario = filas[0]

  if (!usuario || !usuario.activo || usuario.version_sesion !== datos.v) {
    throw new ErrorHttp(401, 'Tu sesión ya no es válida. Inicia sesión de nuevo')
  }

  req.usuario = {
    id: usuario.id,
    nombre: usuario.nombre,
    celular: usuario.celular,
    esAdmin: usuario.rol === 'admin',
  }
  next()
}

// ---------------------------------------------------------------------
// soloAdmin: va DESPUÉS de autenticar. Protege TODAS las rutas del panel
// en el servidor (seguridad: "entrar a /admin"). Ocultar el menú en la
// página no basta: alguien podría llamar la ruta directo.
// ---------------------------------------------------------------------
function soloAdmin(req, res, next) {
  // 403 = "sé quién eres, pero no tienes permiso"
  if (!req.usuario?.esAdmin) {
    throw new ErrorHttp(403, 'Solo la administradora puede hacer esto')
  }
  next()
}

module.exports = { autenticar, soloAdmin }