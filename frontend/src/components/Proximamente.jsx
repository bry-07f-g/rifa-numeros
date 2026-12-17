// Marca de lugar para las pantallas que se construyen en las siguientes fases.
function Proximamente({ titulo, texto }) {
  return (
    <section className="tarjeta proximamente">
      <h2 className="titulo titulo--md">{titulo}</h2>
      <p className="texto-suave">{texto}</p>
    </section>
  )
}

export default Proximamente