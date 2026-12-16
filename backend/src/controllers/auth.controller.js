// Controlador de sesión: registrarse, iniciar sesión, "¿quién soy?" y
// cambiar los datos del propio perfil.
const bcrypt = require('bcryptjs')
const pool = require('../config/database')
const { ErrorHttp } = require('../utils/errores')
const { textoObligatorio, celular, contrasenaNueva } = require('../utils/validar')
const { hashearContrasena, compararContrasena, crearToken } = require('../utils/sesion')
const { anotar } = require('../utils/registro')

// Hash de una contraseña inventada. Se usa cuando el celular NO existe,
// para gastar el mismo tiempo que con uno real. Si respondiéramos más
// rápido, un atacante podría descubrir qué celulares están registrados
// midiendo cuánto tarda el servidor.
const HASH_FALSO = bcrypt.hashSync('contrasena-que-nadie-usa', 10)

// Lo que el frontend necesita saber del usuario (nunca el hash)
function publico(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    celular: fila.celular,
    esAdmin: fila.rol === 'admin',
  }
}

// ---------------------------------------------------------------------
// POST /api/auth/registro   { nombre, celular, password }
// Crea SIEMPRE un comprador: el rol no se puede elegir desde afuera.
// ---------------------------------------------------------------------
async function registro(req, res) {
  const cuerpo = req.body || {}
  const nombre = textoObligatorio(cuerpo.nombre, 'nombre', 100)
  const cel = celular(cuerpo.celular)
  const password = contrasenaNueva(cuerpo.password)

  let id
  try {
    const [resultado] = await pool.query(
      "INSERT INTO usuarios (nombre, celular, password_hash, rol) VALUES (?, ?, ?, 'comprador')",
      [nombre, cel, await hashearContrasena(password)],
    )
    id = resultado.insertId
  } catch (error) {
    // La regla UNIQUE del celular lo impide: ya hay una cuenta
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ErrorHttp(409, 'Ya existe una cuenta con ese celular. Inicia sesión.')
    }
    throw error
  }

  // Si la administradora ya le había vendido números a este celular (sin
  // cuenta), ahora esas compras quedan a su nombre y las ve en "Mis números".
  await pool.query('UPDATE compras SET usuario_id = ? WHERE usuario_id IS NULL AND celular = ?', [id, cel])

  const [filas] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [id])
  await anotar(req, 'registro', `Cuenta nueva: ${cel}`, id)
  res.status(201).json({ token: crearToken(filas[0]), usuario: publico(filas[0]) })
}

// ---------------------------------------------------------------------
// POST /api/auth/login   { celular, password }  ->  { token, usuario }
// ---------------------------------------------------------------------
async function login(req, res) {
  const cuerpo = req.body || {}
  const password = textoObligatorio(cuerpo.password, 'contraseña', 200)

  // Un celular mal escrito se trata igual que uno que no existe
  let cel = ''
  try {
    cel = celular(cuerpo.celular)
  } catch {
    cel = ''
  }

  const [filas] = cel ? await pool.query('SELECT * FROM usuarios WHERE celular = ?', [cel]) : [[]]
  const fila = filas[0]

  // Siempre comparamos (con el hash real o con el falso) y siempre damos
  // el MISMO mensaje: no decimos si falló el celular o la contraseña.
  const coincide = await compararContrasena(password, fila ? fila.password_hash : HASH_FALSO)
  if (!fila || !coincide) {
    await anotar(req, 'login_fallido', `Celular: ${cel || 'inválido'}`, fila?.id ?? null)
    throw new ErrorHttp(401, 'Celular o contraseña incorrectos')
  }
  if (!fila.activo) {
    throw new ErrorHttp(403, 'Tu cuenta está desactivada. Habla con la administradora')
  }

  await anotar(req, 'login', null, fila.id)
  res.json({ token: crearToken(fila), usuario: publico(fila) })
}

// ---------------------------------------------------------------------
// GET /api/auth/yo  ->  datos del usuario de la sesión
// ---------------------------------------------------------------------
function yo(req, res) {
  res.json(req.usuario)
}

// ---------------------------------------------------------------------
// PUT /api/auth/perfil   { nombre }
// El celular NO se cambia aquí: es el usuario para entrar y lo que
// identifica al ganador. Si hace falta, lo cambia la administradora.
// ---------------------------------------------------------------------
async function actualizarPerfil(req, res) {
  const nombre = textoObligatorio(req.body?.nombre, 'nombre', 100)
  // Se usa SIEMPRE el id de la sesión, nunca uno que llegue en la
  // petición (seguridad: "ID ajeno en la URL")
  await pool.query('UPDATE usuarios SET nombre = ? WHERE id = ?', [nombre, req.usuario.id])
  res.json({ ...req.usuario, nombre })
}

// ---------------------------------------------------------------------
// PUT /api/auth/contrasena   { actual, nueva }
// Pide la contraseña actual: si alguien deja la sesión abierta en otro
// celular, no le pueden cambiar la contraseña sin saberla.
// ---------------------------------------------------------------------
async function cambiarContrasena(req, res) {
  const actual = textoObligatorio(req.body?.actual, 'contraseña actual', 200)
  const nueva = contrasenaNueva(req.body?.nueva)

  const [filas] = await pool.query('SELECT password_hash FROM usuarios WHERE id = ?', [req.usuario.id])
  if (!(await compararContrasena(actual, filas[0].password_hash))) {
    throw new ErrorHttp(400, 'La contraseña actual no es correcta')
  }

  // Sube version_sesion: se cierran las sesiones abiertas en otros lados
  await pool.query(
    'UPDATE usuarios SET password_hash = ?, version_sesion = version_sesion + 1 WHERE id = ?',
    [await hashearContrasena(nueva), req.usuario.id],
  )
  const [usuario] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.usuario.id])
  await anotar(req, 'cambio_contrasena')
  // Token nuevo para que ESTA sesión siga abierta
  res.json({ token: crearToken(usuario[0]), usuario: publico(usuario[0]) })
}

module.exports = { registro, login, yo, actualizarPerfil, cambiarContrasena }