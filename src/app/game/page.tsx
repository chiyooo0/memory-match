'use client'

import { useEffect, useState } from 'react'

export default function GamePage() {
  const [visible, setVisible] = useState(false)

  /* Trigger the slide-up reveal after mount */
  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(t)
  }, [])

  return (
    <div className="fixed inset-0 bg-[#0f0f1a]">

      {/* Wipe-in curtain: slides up to reveal the game */}
      <div
        className="absolute inset-0 z-10 bg-[#0f0f1a] pointer-events-none transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)]"
        style={{ transform: visible ? 'translateY(-100%)' : 'translateY(0%)' }}
      />

      {/* Game iframe — fills the whole viewport */}
      <iframe
        src="/game.html"
        title="Memory Match Game"
        className="w-full h-full border-0"
        allow="autoplay"
      />
    </div>
  )
}
