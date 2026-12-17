// Comunicación con el backend y la SESIÓN de la persona.
//
// La sesión (el token) se guarda en localStorage para no perderla al
// recargar la página. El token NO dice si eres administradora: eso lo
// decide el servidor en cada petición.

// Dirección del backend (en Vercel apunta a Render; si no existe, la local)
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const CLAVE_TOKEN = 'rifa_token'

function leerToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN)
  } catch {
    return null
  }
}

let tokenActual = leerToken()

export function haySesion() {
  return Boolean(tokenActual)
}

export function guardarToken(token) {
  tokenActual = token
  try {
    if (token) localStorage.setItem(CLAVE_TOKEN, token)
    else localStorage.removeItem(CLAVE_TOKEN)
  } catch {
    // Sin localStorage: la sesión vive solo mientras la página esté abierta
  }
}

// App registra aquí qué hacer cuando la sesión deja de servir (401)
let alVencerSesion = () => {}
export function cuandoVenzaLaSesion(funcion) {
  alVencerSesion = funcion
}

// ---------------------------------------------------------------------
// Petición al servidor. Si todo sale bien devuelve los datos. Si el
// servidor responde con un error, lanza un Error con su mensaje y con
// error.estado (400, 404, 409...) y error.datos (lo demás que mandó).
// ---------------------------------------------------------------------
async function pedir(ruta, opciones = {}) {
  const encabezados = { ...opciones.headers }
  if (tokenActual) encabezados.Authorization = `Bearer ${tokenActual}`

  let respuesta
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers: encabezados })
  } catch {
    throw new Error('No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.')
  }

  let datos
  try {
    datos = await respuesta.json()
  } catch {
    datos = null // la respuesta no traía JSON
  }

  // 401 con token = la sesión ya no sirve: se avisa a App (vuelve al login)
  if (respuesta.status === 401 && tokenActual) {
    alVencerSesion(datos?.mensaje || 'Tu sesión terminó. Inicia sesión de nuevo.')
  }

  if (!respuesta.ok) {
    const error = new Error(datos?.mensaje || 'Ocurrió un error inesperado')
    error.estado = respuesta.status
    error.datos = datos
    throw error
  }
  return datos
}

function enviarJson(ruta, metodo, cuerpo) {
  return pedir(ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
}

// Convierte { campo: valor } en FormData (para enviar con imágenes).
// Los campos vacíos se mandan como "" para que el servidor sepa que se
// borraron (por ejemplo, la fecha del sorteo "por definir").
function aFormulario(campos) {
  const formulario = new FormData()
  for (const [campo, valor] of Object.entries(campos)) {
    if (valor === undefined || valor === null) continue
    if (valor instanceof File) formulario.append(campo, valor, valor.name)
    else formulario.append(campo, String(valor))
  }
  return formulario
}

// Dirección completa de una imagen guardada (local o Cloudinary)
export function urlImagen(valor) {
  if (!valor) return null
  if (/^https?:\/\//.test(valor)) return valor
  return `${API_URL}/${valor}`
}

export const api = {
  // Sesión
  registro: (datos) => enviarJson('/api/auth/registro', 'POST', datos),
  login: (celular, password) => enviarJson('/api/auth/login', 'POST', { celular, password }),
  yo: () => pedir('/api/auth/yo'),
  actualizarPerfil: (nombre) => enviarJson('/api/auth/perfil', 'PUT', { nombre }),
  cambiarContrasena: (actual, nueva) => enviarJson('/api/auth/contrasena', 'PUT', { actual, nueva }),

  // Ajustes de la rifa
  ajustes: () => pedir('/api/ajustes'),
  guardarAjustes: (campos) => pedir('/api/ajustes', { method: 'PUT', body: aFormulario(campos) }),

  // Números (cuadrícula)
  numeros: () => pedir('/api/numeros'),
  numerosDetalle: () => pedir('/api/numeros/detalle'),

  // Compras del comprador
  comprar: (numeros, comprobante) =>
    pedir('/api/compras', { method: 'POST', body: aFormulario({ numeros: JSON.stringify(numeros), comprobante }) }),
  misCompras: () => pedir('/api/compras/mias'),
  agregarComprobante: (id, comprobante) =>
    pedir(`/api/compras/${id}/comprobante`, { method: 'POST', body: aFormulario({ comprobante }) }),

  // Compras (administradora)
  compras: (estado) => pedir(`/api/compras?estado=${encodeURIComponent(estado)}`),
  compra: (id) => pedir(`/api/compras/${id}`),
  aprobar: (id) => enviarJson(`/api/compras/${id}/aprobar`, 'PUT', {}),
  faltante: (id, recibido) => enviarJson(`/api/compras/${id}/faltante`, 'PUT', { recibido }),
  rechazar: (id, nota) => enviarJson(`/api/compras/${id}/rechazar`, 'PUT', { nota }),
  venta: (datos) => enviarJson('/api/compras/venta', 'POST', datos),

  // Panel: dashboard, sorteo y usuarios (administradora)
  resumen: () => pedir('/api/panel/resumen'),
  guardarGanador: (numero) => enviarJson('/api/panel/sorteo', 'PUT', { numero }),
  usuarios: () => pedir('/api/panel/usuarios'),
  usuario: (celular) => pedir(`/api/panel/usuarios/${encodeURIComponent(celular)}`),
  cambiarCelular: (id, celular) => enviarJson(`/api/panel/usuarios/${id}/celular`, 'PUT', { celular }),
  restablecerContrasena: (id) => enviarJson(`/api/panel/usuarios/${id}/contrasena`, 'PUT', {}),
}