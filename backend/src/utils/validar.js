// Funciones para revisar lo que llega de afuera ANTES de tocar la base de datos.
//
// Nunca se debe confiar en los datos que envía el navegador: las revisiones
// del formulario (required, maxLength) se pueden saltar fácilmente.
// Por eso el servidor repite todas las comprobaciones.
const { ErrorHttp } = require('./errores')

// Texto que no puede faltar. Devuelve el texto sin espacios sobrantes.
// "etiqueta" es el nombre del campo, para armar el mensaje de error.
function textoObligatorio(valor, etiqueta, maximo) {
  // Si un campo llega repetido, multer lo entrega como lista: no es texto
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ErrorHttp(400, `El campo "${etiqueta}" es obligatorio`)
  }
  const texto = valor.trim()
  if (texto.length > maximo) {
    throw new ErrorHttp(400, `El campo "${etiqueta}" no puede pasar de ${maximo} caracteres`)
  }
  return texto
}

// Texto que puede faltar. Si falta o está vacío devuelve null.
function textoOpcional(valor, etiqueta, maximo) {
  if (valor === undefined || valor === null) return null
  if (typeof valor !== 'string') {
    throw new ErrorHttp(400, `El campo "${etiqueta}" no es válido`)
  }
  const texto = valor.trim()
  if (texto === '') return null
  if (texto.length > maximo) {
    throw new ErrorHttp(400, `El campo "${etiqueta}" no puede pasar de ${maximo} caracteres`)
  }
  return texto
}

// Celular colombiano: 10 dígitos que empiezan por 3 (ej. 3001234567).
// Se aceptan espacios, guiones o el +57 al escribirlo, y se guardan solo
// los 10 dígitos. Así "300 123 4567" y "3001234567" son el MISMO celular.
function celular(valor, etiqueta = 'celular') {
  if (typeof valor !== 'string') {
    throw new ErrorHttp(400, `El campo "${etiqueta}" es obligatorio`)
  }
  let digitos = valor.replace(/[\s\-()+]/g, '')
  if (digitos.length === 12 && digitos.startsWith('57')) digitos = digitos.slice(2)
  if (!/^3\d{9}$/.test(digitos)) {
    throw new ErrorHttp(400, 'Escribe un celular de 10 dígitos que empiece por 3')
  }
  return digitos
}

// Celular que puede faltar (por ejemplo, el WhatsApp en Ajustes)
function celularOpcional(valor, etiqueta) {
  if (valor === undefined || valor === null || String(valor).trim() === '') return null
  return celular(String(valor), etiqueta)
}

// Contraseña nueva: entre 8 y 100 caracteres
const MINIMO_CONTRASENA = 8
function contrasenaNueva(valor) {
  if (typeof valor !== 'string' || valor.length < MINIMO_CONTRASENA) {
    throw new ErrorHttp(400, `La contraseña debe tener al menos ${MINIMO_CONTRASENA} caracteres`)
  }
  if (valor.length > 100) throw new ErrorHttp(400, 'La contraseña es demasiado larga')
  return valor
}

// Valor en pesos: número entero desde 0 (los pesos no llevan centavos).
// Acepta "10000", "10.000" o "10,000" (como se escribe en Colombia).
function pesos(valor, etiqueta, maximo) {
  const texto = String(valor ?? '').trim().replace(/[.,\s$]/g, '')
  if (!/^\d{1,13}$/.test(texto)) {
    throw new ErrorHttp(400, `El campo "${etiqueta}" debe ser un valor en pesos, sin decimales`)
  }
  const numero = Number(texto)
  if (numero > maximo) throw new ErrorHttp(400, `El campo "${etiqueta}" es demasiado alto`)
  return numero
}

// Fecha y hora que puede faltar (vacía = "por definir")
function fechaOpcional(valor, etiqueta) {
  if (valor === undefined || valor === null || String(valor).trim() === '') return null
  const fecha = new Date(String(valor))
  if (Number.isNaN(fecha.getTime())) {
    throw new ErrorHttp(400, `El campo "${etiqueta}" no es una fecha válida`)
  }
  return fecha
}

// El id que viene en la dirección (/api/compras/7). Siempre llega como
// texto, así que lo revisamos y lo convertimos a número.
function leerId(valor) {
  if (typeof valor !== 'string' || !/^[1-9]\d{0,9}$/.test(valor) || Number(valor) > 2147483647) {
    throw new ErrorHttp(400, 'El id no es válido')
  }
  return Number(valor)
}

module.exports = {
  textoObligatorio,
  textoOpcional,
  celular,
  celularOpcional,
  contrasenaNueva,
  MINIMO_CONTRASENA,
  pesos,
  fechaOpcional,
  leerId,
}