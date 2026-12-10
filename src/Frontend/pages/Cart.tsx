import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { checkout, getCart, removeCartItem, updateCartItem } from '../services/api.ts'
import type { OutletContext } from '../types/auth.ts'
import type { CartItem, CartResult } from '../types/events.ts'
import { getErrorMessage } from '../utils/errors.ts'
import { formatEventDate, formatPrice } from '../utils/format.ts'

type LoadStatus = 'loading' | 'ready' | 'error'

export default function Cart() {
  const { user } = useOutletContext<OutletContext>()
  const navigate = useNavigate()
  const [cart, setCart] = useState<CartResult>({ items: [], total: 0 })
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const token = user?.token
  usePageMeta('Carrito | Entradas UCB', 'Revisa tus entradas seleccionadas antes de confirmar.')

  const refreshCart = useCallback(async (): Promise<void> => {
    if (!token) return
    try {
      const result = await getCart(token)
      setCart(result)
      setStatus('ready')
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
      setStatus('error')
    }
  }, [token])

  useEffect(() => {
    void refreshCart()
  }, [refreshCart])

  async function changeQuantity(item: CartItem, quantity: number): Promise<void> {
    if (!token) return
    setError('')
    try {
      if (quantity < 1) {
        await removeCartItem(token, item.cartItemId)
      } else {
        await updateCartItem(token, item.eventId, quantity)
      }
      await refreshCart()
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    }
  }

  async function completeOrder(): Promise<void> {
    if (!token) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await checkout(token)
      setMessage(`Compra de demostración confirmada: ${result.tickets.length} entrada(s) emitida(s). No se realizó ningún cobro.`)
      await refreshCart()
      navigate('/mis-entradas', { state: { confirmation: result.tickets.length } })
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  if (!user) return null

  return (
    <main className="page page--cart">
      <p className="eyebrow">Tu selección</p>
      <h1>Tu carrito</h1>
      {status === 'loading' && <p className="notice" role="status">Cargando carrito…</p>}
      {status === 'error' && <p className="notice notice--error" role="alert">{error}</p>}
      {status === 'ready' && cart.items.length === 0 && (
        <p className="notice">Tu carrito está vacío. <Link to="/">Explora los eventos</Link></p>
      )}
      {status === 'ready' && cart.items.length > 0 && (
        <>
          <ul className="cart-list">
            {cart.items.map((item) => (
              <li className="cart-list__item" key={item.eventId}>
                <article className="cart-item">
                  <div className="cart-item__details">
                    <h2><Link to={`/eventos/${item.eventId}`}>{item.name}</Link></h2>
                    <p>{formatEventDate(item.dateOfEvent)}</p>
                    <p>{formatPrice(item.priceForTicket)} por entrada</p>
                    <p>Cantidad: {item.quantity}</p>
                    <p>Subtotal: {formatPrice(item.subtotal)}</p>
                  </div>
                  <div className="cart-item__actions">
                    <button className="button button--secondary" type="button" onClick={() => void changeQuantity(item, item.quantity - 1)} aria-label={`Quitar una entrada de ${item.name}`}>
                      Reducir cantidad
                    </button>
                    <button className="button button--secondary" type="button" onClick={() => void changeQuantity(item, item.quantity + 1)} aria-label={`Agregar una entrada de ${item.name}`} disabled={item.quantity >= item.available}>
                      Aumentar cantidad
                    </button>
                    <button className="button button--danger" type="button" onClick={() => void changeQuantity(item, 0)}>
                      Eliminar artículo
                    </button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          <section className="cart-summary" aria-label="Resumen del carrito">
            <p className="cart-summary__total">Total: {formatPrice(cart.total)}</p>
            <p>El checkout de esta versión es de demostración y no procesa pagos.</p>
            <button className="button" type="button" onClick={() => void completeOrder()} disabled={busy}>
              {busy ? 'Confirmando…' : 'Confirmar compra de demostración'}
            </button>
          </section>
        </>
      )}
      {message && <p className="notice notice--success" role="status">{message}</p>}
      {error && status !== 'error' && <p className="notice notice--error" role="alert">{error}</p>}
    </main>
  )
}
