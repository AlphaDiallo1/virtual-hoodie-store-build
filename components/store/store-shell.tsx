'use client'

import { Activity, useRef, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import type { Hoodie } from '@/lib/products'
import { cn } from '@/lib/utils'
import { BagProvider, useBag } from './bag-provider'
import { StoreRoom } from './store-room'
import { HoodieGrid } from './hoodie-grid'
import { ComingSoon } from './coming-soon'
import { ProductPanel } from './product-panel'
import { BagDrawer } from './bag-drawer'

const TABS = [
  { id: 'store', label: 'Store' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'sweatpants', label: 'Sweatpants' },
] as const
type TabId = (typeof TABS)[number]['id']

export function StoreShell() {
  return (
    <BagProvider>
      <Store />
    </BagProvider>
  )
}

function Store() {
  const [tab, setTab] = useState<TabId>('store')
  const [selected, setSelected] = useState<Hoodie | null>(null)
  const [bagOpen, setBagOpen] = useState(false)
  const { count } = useBag()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const onTabKey = (e: React.KeyboardEvent, index: number) => {
    let next = -1
    if (e.key === 'ArrowRight') next = (index + 1) % TABS.length
    if (e.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = TABS.length - 1
    if (next < 0) return
    e.preventDefault()
    setTab(TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="z-20 flex shrink-0 flex-col border-b border-border bg-background">
        <div className="flex h-14 items-center justify-between gap-4 px-4 md:px-6">
          <h1 className="font-serif text-xl font-semibold uppercase tracking-[0.2em]">
            Excelsior <span className="text-muted-foreground">Sportswear</span>
          </h1>
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="relative flex h-11 items-center gap-2 rounded-full px-3 text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ShoppingBag className="size-5" aria-hidden />
            <span className="text-sm">Bag</span>
            <span
              className={cn(
                'min-w-6 rounded-full px-1.5 text-center text-sm tabular-nums',
                count > 0 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground',
              )}
            >
              {count}
              <span className="sr-only"> {count === 1 ? 'item' : 'items'}</span>
            </span>
          </button>
        </div>
        <div role="tablist" aria-label="Shop sections" className="flex gap-1 px-2 md:px-4">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el
              }}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cn(
                'relative h-11 px-3 font-serif text-base font-semibold uppercase tracking-widest transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                tab === t.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-3 bottom-0 h-0.5 bg-primary transition-transform duration-300 motion-reduce:transition-none',
                  tab === t.id ? 'scale-x-100' : 'scale-x-0',
                )}
              />
            </button>
          ))}
        </div>
      </header>

      <main className="relative min-h-0 flex-1">
        <Activity mode={tab === 'store' ? 'visible' : 'hidden'}>
          <div role="tabpanel" id="panel-store" aria-labelledby="tab-store" className="h-full overflow-y-auto">
            <StoreRoom onSelect={setSelected} />
            <HoodieGrid onSelect={setSelected} />
          </div>
        </Activity>
        {tab === 'hoodies' ? (
          <div role="tabpanel" id="panel-hoodies" aria-labelledby="tab-hoodies" className="h-full overflow-y-auto">
            <HoodieGrid onSelect={setSelected} />
          </div>
        ) : null}
        {tab === 'sweatpants' ? (
          <div role="tabpanel" id="panel-sweatpants" aria-labelledby="tab-sweatpants" className="flex h-full overflow-y-auto">
            <ComingSoon />
          </div>
        ) : null}
      </main>

      <ProductPanel
        hoodie={selected}
        onClose={() => setSelected(null)}
        onChange={setSelected}
        onAdded={() => {
          setSelected(null)
          setBagOpen(true)
        }}
      />
      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
    </div>
  )
}
