'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Minus, Plus, X } from 'lucide-react'
import {
  HOODIES,
  PANTS,
  HOODIE_SIZES,
  describeHoodie,
  formatPrice,
  type Hoodie,
  type HoodieSize,
} from '@/lib/products'
import { MAX_QTY, useBag } from './bag-provider'

type Props = {
  hoodie: Hoodie
  onClose: () => void
  onChange: (item: Hoodie) => void
  onAdded: () => void
}

export function ProductPanel({ hoodie, onClose, onChange, onAdded }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const initial = useRef(hoodie.id)
  const [size, setSize] = useState<HoodieSize | null>(null)
  const [qty, setQty] = useState(1)
  const [error, setError] = useState(false)
  const { add } = useBag()
  useLayoutEffect(() => {
    const sheet = dialog.current!
    const source = document.getElementById('rack-' + initial.current)
    const from = source?.querySelector('.garment')?.getBoundingClientRect()
    source?.classList.add('lifted')
    sheet.showModal()
    const item = preview.current!
    const to = item.getBoundingClientRect()
    if (from && to.width && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const x = from.left + from.width / 2 - to.left - to.width / 2
      const y = from.top + from.height / 2 - to.top - to.height / 2
      item.animate(
        [{ transform: `translate(${x}px,${y}px) scale(${from.height / to.height})` }, { transform: 'none' }],
        { duration: 460, easing: 'cubic-bezier(.2,.78,.15,1)' },
      )
    }
    return () => {
      source?.classList.remove('lifted')
      sheet.close()
    }
  }, [])
  const submit = () => {
    if (!size) {
      setError(true)
      return
    }
    add(hoodie.id, size, qty)
    onAdded()
  }
  return (
    <dialog
      ref={dialog}
      className="fitting"
      aria-labelledby="product-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="floating-piece" ref={preview}>
        <Image
          key={hoodie.id}
          src={hoodie.image}
          alt={describeHoodie(hoodie)}
          fill
          unoptimized
          className="object-contain"
        />
      </div>
      <div className="selection">
        <div className="selection-top">
          <h2 id="product-title" aria-live="polite">
            {hoodie.name}
          </h2>
          <span>{formatPrice(hoodie.price)}</span>
          <button aria-label="Close" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        <div role="group" aria-label="Color" className="tones">
          {(hoodie.kind === 'pants' ? PANTS : HOODIES).map((h) => (
            <button
              key={h.id}
              title={h.color}
              aria-label={h.color}
              aria-pressed={hoodie.id === h.id}
              onClick={() => onChange(h)}
            >
              <i
                style={{
                  backgroundColor: h.id === 'black' ? '#101011' : h.id === 'navy' ? '#1b2757' : h.glow,
                }}
              />
            </button>
          ))}
        </div>
        <fieldset className="measure">
          <legend className="sr-only">Size</legend>
          {HOODIE_SIZES.map((s) => (
            <label key={s}>
              <input
                type="radio"
                className="sr-only"
                name="size"
                checked={size === s}
                onChange={() => {
                  setSize(s)
                  setError(false)
                }}
              />
              {s}
            </label>
          ))}
        </fieldset>
        <div className="purchase">
          <div>
            <button aria-label="Decrease quantity" disabled={qty === 1} onClick={() => setQty(qty - 1)}>
              <Minus size={15} />
            </button>
            <span>{qty}</span>
            <button aria-label="Increase quantity" disabled={qty === MAX_QTY} onClick={() => setQty(qty + 1)}>
              <Plus size={15} />
            </button>
          </div>
          <button onClick={submit} aria-live="polite">
            {error ? 'Select a size' : 'Add to Bag'} · {formatPrice(hoodie.price * qty)}
          </button>
        </div>
      </div>
    </dialog>
  )
}
