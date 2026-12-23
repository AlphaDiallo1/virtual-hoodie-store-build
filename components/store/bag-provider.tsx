'use client'

import { createContext, use, useMemo, useReducer } from 'react'
import { PRODUCTS_BY_ID, type HoodieSize } from '@/lib/products'

export const MAX_QTY = 10

export type BagLine = { key: string; productId: string; size: HoodieSize; qty: number }

type Action =
  | { type: 'add'; productId: string; size: HoodieSize; qty: number }
  | { type: 'setQty'; key: string; qty: number }
  | { type: 'remove'; key: string }

const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n)))

function reducer(lines: BagLine[], action: Action): BagLine[] {
  switch (action.type) {
    case 'add': {
      const key = `${action.productId}:${action.size}`
      const existing = lines.find((l) => l.key === key)
      if (existing) {
        return lines.map((l) => (l.key === key ? { ...l, qty: clampQty(l.qty + action.qty) } : l))
      }
      return [...lines, { key, productId: action.productId, size: action.size, qty: clampQty(action.qty) }]
    }
    case 'setQty':
      return lines.map((l) => (l.key === action.key ? { ...l, qty: clampQty(action.qty) } : l))
    case 'remove':
      return lines.filter((l) => l.key !== action.key)
  }
}

type BagContextValue = {
  lines: BagLine[]
  count: number
  subtotal: number
  add: (productId: string, size: HoodieSize, qty: number) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
}

const BagContext = createContext<BagContextValue | null>(null)

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, [])

  const value = useMemo<BagContextValue>(() => {
    const count = lines.reduce((sum, l) => sum + l.qty, 0)
    return {
      lines,
      count,
      subtotal: lines.reduce((sum, line) => sum + PRODUCTS_BY_ID.get(line.productId)!.price * line.qty, 0),
      add: (productId, size, qty) => dispatch({ type: 'add', productId, size, qty }),
      setQty: (key, qty) => dispatch({ type: 'setQty', key, qty }),
      remove: (key) => dispatch({ type: 'remove', key }),
    }
  }, [lines])

  return <BagContext value={value}>{children}</BagContext>
}

export function useBag() {
  const ctx = use(BagContext)
  if (!ctx) throw new Error('useBag must be used inside BagProvider')
  return ctx
}
