import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'

export default function NotFound() {
  usePageMeta('Página no encontrada | Entradas UCB', 'La dirección solicitada no existe. Vuelve al catálogo de eventos.')
  return (
    <main className="page page--not-found">
      <section className="not-found-card" aria-labelledby="not-found-title">
        <p className="not-found-card__code">404</p>
        <h1 id="not-found-title">No encontramos esta página</h1>
        <p>La dirección puede ser incorrecta o la página ya no está disponible.</p>
        <Link className="button" to="/">Volver al inicio</Link>
      </section>
    </main>
  )
}
