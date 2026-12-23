import Image from 'next/image'
import { HOODIES, HOODIE_PRICE, formatPrice, type Hoodie } from '@/lib/products'

export function HoodieGrid({ onSelect }: { onSelect: (h: Hoodie) => void }) {
  return (
    <section aria-labelledby="hoodies-title" className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 md:px-8 md:py-12">
      <div className="flex items-end justify-between gap-4">
        <h2 id="hoodies-title" className="font-serif text-4xl font-semibold uppercase tracking-wide md:text-5xl">
          Hoodies
        </h2>
        <p className="text-sm text-muted-foreground">9 colorways &middot; {formatPrice(HOODIE_PRICE)}</p>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6">
        {HOODIES.map((h) => (
          <li key={h.id}>
            <button
              type="button"
              onClick={() => onSelect(h)}
              className="group flex w-full flex-col gap-3 text-left focus-visible:outline-none"
            >
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#000] ring-primary ring-offset-2 ring-offset-background group-focus-visible:ring-2">
                <Image
                  src={h.image}
                  alt={`${h.name}, front view`}
                  fill
                  sizes="(max-width: 768px) 50vw, 360px"
                  className="object-contain transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </span>
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-serif text-lg font-semibold uppercase tracking-wide">{h.name}</span>
                <span className="tabular-nums text-primary">{formatPrice(HOODIE_PRICE)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
