'use client'

import Image from 'next/image'
import { Minus, Plus } from 'lucide-react'
import { PRODUCTS_BY_ID, formatPrice } from '@/lib/products'
import { MAX_QTY, useBag } from './bag-provider'
import { Modal } from './modal'

export function BagDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lines, count, subtotal, setQty, remove } = useBag()

  return (
    <Modal open={open} onClose={onClose} labelledBy="bag-title" variant="drawer">
      <header className="flex items-center gap-3 border-b border-border px-4 py-5 sm:pl-6 pr-16">
        <h2 id="bag-title" className="text-xl font-semibold">
          Bag
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {count} {count === 1 ? 'item' : 'items'}
        </span>
      </header>

      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <p className="text-xl font-medium">Your bag is empty</p>
          <p className="text-sm text-muted-foreground">Choose a piece from the rack</p>
        </div>
      ) : (
        <ul className="flex flex-1 flex-col overflow-y-auto">
          {lines.map((line) => {
            const h = PRODUCTS_BY_ID.get(line.productId)
            if (!h) return null
            return (
              <li key={line.key} className="flex gap-3 sm:gap-4 border-b border-border last:border-b-0 px-4 py-5 sm:px-6">
                <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-md bg-[#f3f3f1] max-[360px]:w-16">
                  <Image src={h.image} alt={h.name} fill sizes="80px" className="object-contain p-2" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                      <p className="text-base font-medium leading-5">{h.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Size {line.size} &middot; {formatPrice(h.price)} each
                      </p>
                    </div>
                    <p className="font-medium tabular-nums">{formatPrice(h.price * line.qty)}</p>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="group"
                      aria-label={`Quantity for ${h.name}, size ${line.size}`}
                      className="flex h-11 items-center rounded-md border border-border"
                    >
                      <button
                        type="button"
                        onClick={() => setQty(line.key, line.qty - 1)}
                        disabled={line.qty <= 1}
                        className="flex size-11 items-center justify-center disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <Minus className="size-4" aria-hidden />
                        <span className="sr-only">Decrease quantity</span>
                      </button>
                      <output aria-live="polite" className="w-6 text-center text-sm tabular-nums">
                        {line.qty}
                      </output>
                      <button
                        type="button"
                        onClick={() => setQty(line.key, line.qty + 1)}
                        disabled={line.qty >= MAX_QTY}
                        className="flex size-11 items-center justify-center disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <Plus className="size-4" aria-hidden />
                        <span className="sr-only">Increase quantity</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(line.key)}
                      className="h-11 text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      Remove<span className="sr-only"> {h.name}, size {line.size}</span>
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <footer className="flex flex-col gap-3 border-t border-border px-4 pt-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Subtotal</span>
          <span className="text-xl font-medium tabular-nums">{formatPrice(subtotal)}</span>
        </div>
        <button
          type="button"
          disabled
          aria-describedby="checkout-note"
          className="h-12 w-full cursor-not-allowed rounded-md bg-[#ededeb] text-sm font-medium text-muted-foreground"
        >
          Checkout unavailable
        </button>
        <p id="checkout-note" className="text-center text-sm text-muted-foreground">
          Orders and payments are currently unavailable.
        </p>
      </footer>
    </Modal>
  )
}
