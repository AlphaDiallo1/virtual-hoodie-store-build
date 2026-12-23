'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Minus, Plus } from 'lucide-react'
import {
  HOODIES,
  HOODIE_PRICE,
  HOODIE_SIZES,
  describeHoodie,
  formatPrice,
  type Hoodie,
  type HoodieSize,
} from '@/lib/products'
import { cn } from '@/lib/utils'
import { MAX_QTY, useBag } from './bag-provider'
import { Modal } from './modal'

type Props = {
  hoodie: Hoodie | null
  onClose: () => void
  onChange: (h: Hoodie) => void
  onAdded: () => void
}

export function ProductPanel({ hoodie, onClose, onChange, onAdded }: Props) {
  return (
    <Modal open={hoodie !== null} onClose={onClose} labelledBy="product-title" variant="panel">
      {hoodie ? <ProductBody key={hoodie.id} hoodie={hoodie} onChange={onChange} onAdded={onAdded} /> : null}
    </Modal>
  )
}

function ProductBody({
  hoodie,
  onChange,
  onAdded,
}: {
  hoodie: Hoodie
  onChange: (h: Hoodie) => void
  onAdded: () => void
}) {
  const { add } = useBag()
  const [size, setSize] = useState<HoodieSize | null>(null)
  const [qty, setQty] = useState(1)
  const [error, setError] = useState(false)

  const submit = () => {
    if (!size) {
      setError(true)
      return
    }
    add(hoodie.id, size, qty)
    onAdded()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:grid md:grid-cols-2">
      <div className="relative aspect-[4/5] w-full shrink-0 bg-[#000] md:aspect-auto md:min-h-[560px]">
        <Image
          src={hoodie.image}
          alt={`${hoodie.name}, front view, ES logo embroidered in ${hoodie.logo} on the left chest`}
          fill
          sizes="(max-width: 768px) 100vw, 480px"
          className="object-contain"
          priority
        />
      </div>

      <div className="flex flex-col gap-6 p-6 md:p-8">
        <div className="flex flex-col gap-2 pr-10">
          <p className="text-sm uppercase tracking-widest text-muted-foreground">Excelsior Sportswear</p>
          <h2 id="product-title" className="font-serif text-4xl font-semibold uppercase leading-none tracking-wide text-balance">
            {hoodie.name}
          </h2>
          <p className="text-xl tabular-nums text-primary">{formatPrice(HOODIE_PRICE)}</p>
        </div>

        <p className="leading-relaxed text-muted-foreground text-pretty">{describeHoodie(hoodie)}</p>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm">
            Color <span className="text-muted-foreground">{hoodie.color}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {HOODIES.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onChange(h)}
                aria-pressed={h.id === hoodie.id}
                className={cn(
                  'flex size-11 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  h.id === hoodie.id ? 'border-primary' : 'border-border hover:border-foreground/50',
                )}
              >
                <span className="size-7 rounded-full border border-foreground/15" style={{ backgroundColor: h.glow }} />
                <span className="sr-only">{h.color}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm">Size</legend>
          <div role="radiogroup" aria-label="Size" className="flex gap-2">
            {HOODIE_SIZES.map((s) => (
              <label
                key={s}
                className={cn(
                  'flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-md border px-1 text-base font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
                  size === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-foreground/50',
                )}
              >
                <input
                  type="radio"
                  name="size"
                  value={s}
                  checked={size === s}
                  onChange={() => {
                    setSize(s)
                    setError(false)
                  }}
                  className="sr-only"
                />
                {s}
              </label>
            ))}
          </div>
          {error ? (
            <p role="alert" className="text-sm text-primary">
              Choose a size to continue.
            </p>
          ) : null}
        </fieldset>

        <div className="flex flex-col gap-3">
          <span id="qty-label" className="text-sm">
            Quantity
          </span>
          <div role="group" aria-labelledby="qty-label" className="flex h-12 w-fit items-center rounded-md border border-border">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              className="flex size-12 items-center justify-center text-foreground disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Minus className="size-4" aria-hidden />
              <span className="sr-only">Decrease quantity</span>
            </button>
            <output aria-live="polite" className="w-10 text-center tabular-nums">
              {qty}
            </output>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
              disabled={qty >= MAX_QTY}
              className="flex size-12 items-center justify-center text-foreground disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Plus className="size-4" aria-hidden />
              <span className="sr-only">Increase quantity</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={submit}
          className="mt-auto flex h-14 w-full items-center justify-between rounded-md bg-primary px-6 text-base font-semibold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="font-serif text-lg">Add to Bag</span>
          <span className="tabular-nums">{formatPrice(HOODIE_PRICE * qty)}</span>
        </button>
      </div>
    </div>
  )
}
