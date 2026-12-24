'use client'

import { useEffect, useRef, useState } from 'react'

export function StoreIntro({ ready, onExit }: { ready: boolean; onExit: () => void }) {
  const tagline = useRef<HTMLSpanElement>(null)
  const [finished, setFinished] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    // CSS can start before hydration. Wait only for the remaining animation.
    let active = true
    const animations = tagline.current?.getAnimations() ?? []
    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (active) setFinished(true)
    })
    const timeout = window.setTimeout(() => setLeaving(true), 10000)
    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [])

  useEffect(() => {
    if (ready && finished) setLeaving(true)
  }, [ready, finished])

  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(onExit, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650)
    return () => window.clearTimeout(timer)
  }, [leaving, onExit])

  return (
    <button
      type="button"
      className="store-intro"
      data-leaving={leaving}
      aria-label="Excelsior Sportswear. The future is now. Skip introduction"
      onClick={() => setFinished(true)}
    >
      <span className="intro-name">Excelsior Sportswear</span>
      <span ref={tagline} className="intro-line">The future is now</span>
    </button>
  )
}
