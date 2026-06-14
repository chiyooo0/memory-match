'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface LoadingScreenProps {
  isLoaded: boolean
}

export function LoadingScreen({ isLoaded }: LoadingScreenProps) {
  const [hidden, setHidden] = useState(false)

  /* Remove from DOM after the fade-out finishes (700ms) */
  useEffect(() => {
    if (isLoaded) {
      const t = setTimeout(() => setHidden(true), 700)
      return () => clearTimeout(t)
    }
  }, [isLoaded])

  if (hidden) return null

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0f0f1a] transition-opacity duration-700',
        isLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
      )}
    >
      {/* Ambient glow blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-purple-700/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-cyan-700/15 rounded-full blur-3xl" />
      </div>

      {/* Animated card stack logo */}
      <div className="relative flex gap-2 mb-10">
        {['bg-purple-600', 'bg-cyan-500', 'bg-emerald-500'].map((color, i) => (
          <div
            key={i}
            className={cn(
              'w-9 h-12 rounded-lg shadow-lg',
              color,
              'animate-bounce'
            )}
            style={{ animationDelay: `${i * 0.15}s`, animationDuration: '1.1s' }}
          />
        ))}
      </div>

      {/* Title */}
      <h1 className="text-2xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-100 to-neutral-400 mb-2">
        Memory Match
      </h1>

      {/* Progress bar */}
      <div className="w-48 h-[3px] bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-purple-500 via-violet-400 to-cyan-500 rounded-full animate-loading-bar" />
      </div>
    </div>
  )
}
