'use client'

import { StoreIntro } from './store-intro'
import { useCallback, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import type { Hoodie } from '@/lib/products'
import { BagProvider, useBag } from './bag-provider'
import { StoreRoom } from './store-room'
import { ProductPanel } from './product-panel'
import { BagDrawer } from './bag-drawer'

export function StoreShell() {
  return (
    <BagProvider>
      <Store />
    </BagProvider>
  )
}

function Store() {
  const [intro, setIntro] = useState(true)
  const [ready, setReady] = useState(false)
  const reveal = useCallback(() => setIntro(false), [])
  const roomReady = useCallback(() => setReady(true), [])
  const [selected, setSelected] = useState<Hoodie | null>(null)
  const [bagOpen, setBagOpen] = useState(false)
  const { count } = useBag()
  return (
    <div className="h-dvh overflow-hidden">
      {intro && <StoreIntro ready={ready} onExit={reveal} />}
      <main className="h-full" inert={intro}>
        <StoreRoom onReady={roomReady} onSelect={setSelected} />
        {count > 0 && (
          <button
            aria-label={`Shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`}
            onClick={() => setBagOpen(true)}
            className="fixed bottom-5 right-5 flex min-h-11 items-center gap-2 rounded-md bg-[#181818] px-4 text-white tabular-nums"
          >
            <ShoppingBag size={20} />
            {count}
          </button>
        )}
      </main>

      {selected && (
        <ProductPanel
          hoodie={selected}
          onClose={() => setSelected(null)}
          onChange={setSelected}
          onAdded={() => {
            setSelected(null)
            setBagOpen(true)
          }}
        />
      )}
      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
    </div>
  )
}
