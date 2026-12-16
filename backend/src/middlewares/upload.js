// Recibe las imágenes que envían los formularios (QR, imagen del hero y
// comprobantes). Usa "multer", la librería que lee formularios con
// archivos (formato multipart/form-data).
//
// Las imágenes se quedan en la MEMORIA un momento: así podemos revisar
// sus primeros bytes (su tipo real) ANTES de guardarlas en algún lado.
// Esa revisión la hace guardarImagen (utils/archivos.js).
const multer = require('multer')
const { ErrorHttp } = require('../utils/errores')

// Solo estos tipos de imagen. SVG no está permitido a propósito: puede
// contener código.
const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const TAMANO_MAXIMO = 5 * 1024 * 1024 // 5 MB

// Crea un middleware que acepta los campos de archivo indicados.
// Ejemplo: recibirImagenes(['qr', 'imagen'])
function recibirImagenes(campos) {
  const lector = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: TAMANO_MAXIMO, files: campos.length, fields: 20 },
    fileFilter: (req, archivo, siguiente) => {
      if (!TIPOS.includes(archivo.mimetype)) {
        return siguiente(new ErrorHttp(400, 'Solo se permiten imágenes JPG, PNG o WEBP'))
      }
      siguiente(null, true)
    },
  }).fields(campos.map((name) => ({ name, maxCount: 1 })))

  // Envolvemos a multer para convertir sus errores en mensajes claros
  return function revisarImagenes(req, res, siguiente) {
    lector(req, res, (error) => {
      if (!error) return siguiente()
      if (error instanceof multer.MulterError) {
        const mensajes = {
          LIMIT_FILE_SIZE: 'La imagen supera el máximo de 5 MB',
          LIMIT_UNEXPECTED_FILE: 'Se envió un archivo que no se esperaba',
          LIMIT_FILE_COUNT: 'Se enviaron demasiados archivos',
        }
        return siguiente(new ErrorHttp(400, mensajes[error.code] || 'No se pudo procesar la imagen'))
      }
      siguiente(error)
    })
  }
}

// Devuelve el archivo de un campo, o null si no se envió
function archivoDe(req, campo) {
  return req.files?.[campo]?.[0] || null
}

module.exports = { recibirImagenes, archivoDe }