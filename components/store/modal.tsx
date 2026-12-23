'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ModalProps = {
  open: boolean
  onClose: () => void
  labelledBy: string
  variant: 'panel' | 'drawer'
  children: React.ReactNode
}

export function Modal({ open, onClose, labelledBy, variant, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className={cn(
        'es-dialog m-0 max-h-none max-w-none bg-card p-0 text-card-foreground',
        variant === 'drawer'
          ? 'es-drawer ml-auto h-dvh w-full sm:w-[420px] sm:border-l sm:border-border'
          : 'es-panel mt-auto h-auto max-h-[92dvh] w-full rounded-t-2xl md:m-auto md:max-h-[88dvh] md:w-[min(960px,92vw)] md:rounded-2xl md:border md:border-border',
      )}
    >
      {open ? (
        <div className="relative flex h-full flex-col">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 flex size-11 items-center justify-center rounded-full bg-background/70 text-foreground backdrop-blur transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-5" aria-hidden />
            <span className="sr-only">Close</span>
          </button>
          {children}
        </div>
      ) : null}
    </dialog>
  )
}
