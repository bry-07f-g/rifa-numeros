// La administradora se crea DESDE EL CÓDIGO, con los datos del .env
// (en Render: con las variables de Environment). Nadie puede volverse
// administradora desde la página: el registro público SOLO crea
// compradores. (Seguridad: "registro como admin".)
//
//   ADMIN_NOMBRE    nombre para mostrar
//   ADMIN_CELULAR   celular con el que inicia sesión
//   ADMIN_PASSWORD  contraseña inicial (mínimo 8 caracteres)
const pool = require('../config/database')
const { hashearContrasena } = require('./sesion')
const { MINIMO_CONTRASENA } = require('./validar')

function leerVariables() {
  const nombre = (process.env.ADMIN_NOMBRE || 'Administradora').trim()
  const celular = (process.env.ADMIN_CELULAR || '').replace(/\D/g, '')
  const password = process.env.ADMIN_PASSWORD || ''
  return { nombre, celular, password }
}

// ---------------------------------------------------------------------
// Se ejecuta cada vez que arranca el servidor (server.js):
//  - Si el celular del .env NO existe: crea a la administradora.
//  - Si YA existe: se asegura de que sea admin y esté activa, pero NO
//    toca su contraseña (para eso está reiniciarContrasena).
//  - Solo hay UNA administradora: la del .env. Si había otra (porque se
//    cambió ADMIN_CELULAR), pasa a ser compradora y se cierran sus sesiones.
// ---------------------------------------------------------------------
async function asegurarAdmin() {
  const { nombre, celular, password } = leerVariables()

  if (!/^3\d{9}$/.test(celular)) {
    console.warn('AVISO: ADMIN_CELULAR debe ser un celular de 10 dígitos. No se revisó la administradora.')
    return
  }

  const [filas] = await pool.query('SELECT id FROM usuarios WHERE celular = ?', [celular])

  if (filas.length > 0) {
    await pool.query("UPDATE usuarios SET rol = 'admin', activo = TRUE WHERE id = ?", [filas[0].id])
  } else {
    // Si la contraseña no sirve NO se cambia nada: nunca debe quedar el
    // sistema sin administradora.
    if (password.length < MINIMO_CONTRASENA) {
      console.warn(`AVISO: ADMIN_PASSWORD debe tener al menos ${MINIMO_CONTRASENA} caracteres. No se creó la administradora.`)
      return
    }
    await pool.query(
      "INSERT INTO usuarios (nombre, celular, password_hash, rol) VALUES (?, ?, ?, 'admin')",
      [nombre, celular, await hashearContrasena(password)],
    )
    console.log(`Administradora creada con el celular ${celular}`)
  }

  // Quitar el rol a cualquier OTRA administradora (la anterior)
  const [resultado] = await pool.query(
    `UPDATE usuarios SET rol = 'comprador', version_sesion = version_sesion + 1
      WHERE rol = 'admin' AND celular <> ?`,
    [celular],
  )
  if (resultado.affectedRows > 0) {
    console.log('La administradora anterior ahora es compradora.')
  }
}

// ---------------------------------------------------------------------
// Para cuando la administradora olvida su contraseña: la cambia por la
// del .env y cierra todas sus sesiones abiertas.
// ---------------------------------------------------------------------
async function reiniciarContrasena() {
  const { celular, password } = leerVariables()
  if (!/^3\d{9}$/.test(celular) || password.length < MINIMO_CONTRASENA) {
    throw new Error(`Revisa ADMIN_CELULAR y ADMIN_PASSWORD (mínimo ${MINIMO_CONTRASENA} caracteres) en el .env`)
  }
  const [resultado] = await pool.query(
    `UPDATE usuarios SET password_hash = ?, rol = 'admin', activo = TRUE,
            version_sesion = version_sesion + 1
      WHERE celular = ?`,
    [await hashearContrasena(password), celular],
  )
  if (resultado.affectedRows === 0) {
    throw new Error(`No existe un usuario con el celular ${celular}. Arranca el servidor para crearlo.`)
  }
}

module.exports = { asegurarAdmin, reiniciarContrasena }