// Guardar y borrar imágenes (QR, imagen del hero y comprobantes de pago).
//
// Hay DOS lugares posibles donde viven las imágenes:
//   1) En tu computador: la carpeta backend/uploads (cuando NO hay Cloudinary).
//   2) En la nube, en Cloudinary (cuando existe la variable CLOUDINARY_URL).
//      Se usa al desplegar, porque el disco de Render gratis se borra
//      cada vez que el servidor se reinicia.
//
// En la base de datos se guarda siempre un texto:
//   - local:      "uploads/1732200000-a1b2c3.jpg"
//   - Cloudinary: "https://res.cloudinary.com/.../rifa/comprobantes/abc.jpg"
const crypto = require('crypto')
const fs = require('fs/promises')
const path = require('path')
const { ErrorHttp } = require('./errores')

// __dirname es la carpeta de este archivo (backend/src/utils).
// Con ".." subimos dos niveles hasta llegar a backend/.
const CARPETA_BACKEND = path.join(__dirname, '..', '..')
const CARPETA_UPLOADS = path.join(CARPETA_BACKEND, 'uploads')

// Carpeta (dentro de Cloudinary) donde quedan todas las imágenes de la rifa
const CARPETA_NUBE = process.env.CLOUDINARY_CARPETA || 'rifa'

function usaNube() {
  return Boolean(process.env.CLOUDINARY_URL)
}

// Cargamos la librería de Cloudinary solo cuando hace falta. Ella lee sola
// la variable CLOUDINARY_URL, así que no hay que configurar nada más.
function cloudinary() {
  return require('cloudinary').v2
}

// ---------------------------------------------------------------------
// ¿Qué tipo de imagen es DE VERDAD? (seguridad: "web shell en foto")
// No confiamos en el nombre del archivo ni en lo que dice el navegador:
// miramos los primeros bytes del archivo, su "firma". Un archivo .php
// renombrado a .jpg no tiene la firma de un JPG y se rechaza.
// ---------------------------------------------------------------------
function tipoReal(buffer) {
  if (!buffer || buffer.length < 12) return null
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return '.jpg'
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png'
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp'
  return null
}

// Deja la imagen guardada y devuelve el texto que va a la base de datos.
// "subcarpeta" separa las imágenes en la nube: 'ajustes' o 'comprobantes'.
async function guardarImagen(archivo, subcarpeta) {
  const extension = tipoReal(archivo?.buffer)
  if (!extension) {
    throw new ErrorHttp(400, 'El archivo no es una imagen JPG, PNG o WEBP válida')
  }

  if (!usaNube()) {
    // Nombre al azar: nunca usamos el nombre original del archivo, porque
    // podría traer trucos (como "../../algo").
    const nombre = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extension}`
    await fs.mkdir(CARPETA_UPLOADS, { recursive: true })
    await fs.writeFile(path.join(CARPETA_UPLOADS, nombre), archivo.buffer)
    return `uploads/${nombre}`
  }

  try {
    return await new Promise((resolve, reject) => {
      const flujo = cloudinary().uploader.upload_stream(
        { folder: `${CARPETA_NUBE}/${subcarpeta}`, resource_type: 'image' },
        (error, resultado) => (error ? reject(error) : resolve(resultado.secure_url)),
      )
      flujo.end(archivo.buffer)
    })
  } catch (error) {
    console.error('No se pudo subir la imagen a Cloudinary:', error.message)
    throw new ErrorHttp(502, 'No se pudo guardar la imagen. Intenta de nuevo.')
  }
}

// Borra una imagen a partir del texto guardado en la base de datos.
// Si falla, solo se anota: no debe tumbar la petición.
async function borrarImagen(valor) {
  if (!valor) return

  // Una dirección web: la imagen vive en Cloudinary
  if (/^https?:\/\//.test(valor)) {
    if (!usaNube()) return
    let url
    try {
      url = new URL(valor)
    } catch {
      return
    }
    const coincidencia = url.pathname.match(/\/image\/upload\/(?:v\d+\/)?(.+)\.[A-Za-z0-9]+$/)
    // Seguridad: solo borramos imágenes de NUESTRA carpeta en Cloudinary
    if (url.hostname !== 'res.cloudinary.com' || !coincidencia) return
    const publicId = decodeURIComponent(coincidencia[1])
    if (!publicId.startsWith(`${CARPETA_NUBE}/`)) return
    try {
      await cloudinary().uploader.destroy(publicId, { resource_type: 'image' })
    } catch (error) {
      console.error('No se pudo borrar la imagen de Cloudinary:', error.message)
    }
    return
  }

  // Seguridad: solo borramos archivos que estén DIRECTAMENTE dentro de
  // uploads. Así, una ruta rara como "../.env" nunca borraría nada fuera.
  const ruta = path.resolve(CARPETA_BACKEND, valor)
  if (path.dirname(ruta) !== CARPETA_UPLOADS) return
  try {
    await fs.unlink(ruta)
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('No se pudo borrar el archivo:', error.message)
  }
}

module.exports = { CARPETA_UPLOADS, usaNube, guardarImagen, borrarImagen, tipoReal }