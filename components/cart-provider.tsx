'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

export type CartLine = {
  id: number
  qty: number
  title: string
  price: number
  stock: number
  image: string
  /** Set by the store check when the line cannot be bought (missing / pending / declined / own). */
  off?: string
}

export type CartItemInput = Omit<CartLine, 'qty' | 'off'>
export type FreshItem = (CartItemInput & { off?: string }) | { id: number; off: string; blank: true }
type AddResult = 'added' | 'max' | 'soldout'

type CartValue = {
  lines: CartLine[]
  count: number
  total: number
  hydrated: boolean
  add: (item: CartItemInput, qty?: number) => AddResult
  setQty: (id: number, qty: number) => void
  remove: (id: number) => void
  clear: () => void
  /** Replace stale price/stock with fresh data; drops items that are no longer for sale. */
  sync: (fresh: FreshItem[], requestedIds: number[]) => void
}

const STORAGE_KEY = 'rigmarket-cart-v1'
const CartContext = createContext<CartValue | null>(null)

/** localStorage first; sessionStorage as a fallback for browsers that block it. */
function getStores(): Storage[] {
  const stores: Storage[] = []
  try {
    stores.push(window.localStorage)
  } catch {
    /* blocked */
  }
  try {
    stores.push(window.sessionStorage)
  } catch {
    /* blocked */
  }
  return stores
}

function write(lines: CartLine[]) {
  // `off` is only the result of the latest store check. It is never saved: a saved "missing"
  // would keep showing even after the ad is live again, or when the next check cannot run.
  const json = JSON.stringify(lines.map(({ off: _off, ...rest }) => rest))
  for (const store of getStores()) {
    try {
      store.setItem(STORAGE_KEY, json)
    } catch {
      /* storage full or blocked: try the next one, the cart still works for this tab */
    }
  }
}

function read(): CartLine[] {
  try {
    let raw: string | null = null
    for (const store of getStores()) {
      try {
        raw = store.getItem(STORAGE_KEY)
      } catch {
        raw = null
      }
      if (raw) break
    }
    if (!raw) return []
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data
      // Ids saved as text ("12") by an older build are turned back into numbers.
      .map((l) => (l && typeof l === 'object' ? { ...l, id: Number((l as { id: unknown }).id) } : l))
      .filter(
        (l): l is CartLine =>
          l && Number.isInteger(l.id) && Number.isInteger(l.qty) && l.qty > 0 && typeof l.title === 'string',
      )
      // Carts saved by older versions may still hold a stale "unavailable" flag: drop it, the next check decides.
      .map(({ off: _off, ...rest }) => rest as CartLine)
      .slice(0, 30)
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([])
  const [hydrated, setHydrated] = useState(false)
  // The ref always holds the latest cart so add() can report the result synchronously.
  const linesRef = useRef<CartLine[]>([])
  const loadedRef = useRef(false)

  // The cart is saved to the browser the moment it changes (not after the next render),
  // so a page change right after "add to cart" can never lose it.
  const commit = useCallback((next: CartLine[]) => {
    linesRef.current = next
    setLines(next)
    if (loadedRef.current) write(next)
  }, [])

  // Make sure the saved cart has been read before any change is applied on top of it.
  const ensureLoaded = useCallback(() => {
    if (!loadedRef.current) {
      linesRef.current = read()
      loadedRef.current = true
    }
  }, [])

  useEffect(() => {
    ensureLoaded()
    setLines(linesRef.current)
    setHydrated(true)
    const reload = () => commit(read())
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) reload()
    }
    // Back/forward cache restores the page without re-running effects.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) reload()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [commit, ensureLoaded])

  const add = useCallback<CartValue['add']>(
    (raw, qty = 1) => {
      const item = { ...raw, id: Number(raw.id) }
      if (item.stock <= 0) return 'soldout'
      ensureLoaded()
      const prev = linesRef.current
      const existing = prev.find((l) => l.id === item.id)
      const wanted = (existing?.qty ?? 0) + qty
      const next = Math.min(wanted, item.stock)
      commit(
        existing
          ? prev.map((l) => (l.id === item.id ? { ...l, ...item, off: undefined, qty: next } : l))
          : [...prev, { ...item, qty: next }],
      )
      return next < wanted ? 'max' : 'added'
    },
    [commit, ensureLoaded],
  )

  const setQty = useCallback(
    (id: number, qty: number) => {
      ensureLoaded()
      commit(
        linesRef.current.map((l) =>
          l.id === id ? { ...l, qty: Math.max(1, Math.min(qty, Math.max(1, l.stock))) } : l,
        ),
      )
    },
    [commit, ensureLoaded],
  )

  const remove = useCallback(
    (id: number) => {
      ensureLoaded()
      commit(linesRef.current.filter((l) => l.id !== id))
    },
    [commit, ensureLoaded],
  )
  const clear = useCallback(() => {
    ensureLoaded()
    commit([])
  }, [commit, ensureLoaded])

  const sync = useCallback<CartValue['sync']>(
    (fresh, requestedIds) => {
      const byId = new Map<number, FreshItem>(fresh.map((f) => [f.id, f]))
      const asked = new Set(requestedIds)
      commit(
        linesRef.current.map((l) => {
          // Items added while the check was running are left alone.
          if (!asked.has(l.id)) return l
          const f = byId.get(l.id)
          // The store did not return it (sold out, taken down...): keep it in the cart marked as
          // unavailable so the customer sees it and can remove it. Never delete items silently.
          // The last known stock is kept so that the line comes back to normal as soon as the ad is live again.
          if (!f) return { ...l, off: 'missing' }
          if ('blank' in f) return { ...l, off: f.off }
          const { off, ...data } = f
          return { ...l, ...data, off, qty: Math.max(1, Math.min(l.qty, Math.max(1, f.stock))) }
        }),
      )
    },
    [commit],
  )

  const value = useMemo<CartValue>(
    () => ({
      lines,
      hydrated,
      count: lines.reduce((n, l) => n + l.qty, 0),
      total: lines.reduce((n, l) => n + l.qty * l.price, 0),
      add,
      setQty,
      remove,
      clear,
      sync,
    }),
    [lines, hydrated, add, setQty, remove, clear, sync],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
