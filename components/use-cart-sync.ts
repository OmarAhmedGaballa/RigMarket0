'use client'

import { useEffect, useState } from 'react'
import { refreshCart } from '@/app/actions/orders'
import { resolveImage } from '@/lib/listing-image'
import { useCart, type FreshItem } from '@/components/cart-provider'

/** Once the cart is loaded from the browser, replace stale prices and stock with the server's numbers. */
export function useCartSync() {
  const { lines, hydrated, sync } = useCart()
  const [checking, setChecking] = useState(false)
  const [failed, setFailed] = useState(false)
  // Raw answer of the store check. Only shown on /cart?debug=1.
  const [debug, setDebug] = useState<unknown>(null)

  useEffect(() => {
    if (!hydrated) return
    const ids = lines.map((l) => l.id)
    if (ids.length === 0) return
    let cancelled = false
    setChecking(true)
    refreshCart(ids)
      .then((fresh) => {
        if (cancelled) return
        setDebug({ asked: ids, answer: fresh })
        if (!Array.isArray(fresh)) return setFailed(true)
        setFailed(false)
        sync(
          fresh.map((f): FreshItem =>
            f.off && f.off !== 'own'
              ? { id: f.id, off: f.off, blank: true }
              : { id: f.id, title: f.title, price: f.price, stock: f.stock, image: resolveImage(f), off: f.off },
          ),
          ids,
        )
      })
      .catch((err) => {
        if (!cancelled) {
          setFailed(true)
          setDebug({ asked: ids, error: String(err) })
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })
    return () => {
      cancelled = true
    }
    // Run once per page visit, right after the cart is read from the browser.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  return { checking, failed, debug }
}
