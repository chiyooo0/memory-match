'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { SplineScene } from '@/components/ui/splite'
import { Card } from '@/components/ui/card'
import { Spotlight } from '@/components/ui/spotlight'
import { LoadingScreen } from '@/components/ui/loading-screen'
import { Brain, Gamepad2, Trophy, Timer } from 'lucide-react'

const FEATURES = [
  { icon: Brain,    label: 'Memory Training',   desc: 'Sharpen your recall' },
  { icon: Gamepad2, label: '3 Difficulty Modes', desc: 'Easy · Medium · Hard' },
  { icon: Trophy,   label: 'Score & Stars',      desc: 'Beat your personal best' },
  { icon: Timer,    label: 'Live Timer',         desc: 'Race against the clock' },
]

export function SplineLanding() {
  const router = useRouter()
  const [sceneLoaded, setSceneLoaded] = useState(false)
  const [transitioning, setTransitioning] = useState(false)

  function handlePlayNow() {
    if (transitioning) return
    setTransitioning(true)
    /* Let the wipe animation play (600ms) then navigate */
    setTimeout(() => router.push('/game'), 600)
  }

  return (
    <>
      {/* Spline loading overlay */}
      <LoadingScreen isLoaded={sceneLoaded} />

      {/* Play-Now wipe curtain — slides DOWN to cover the screen */}
      <div
        className="fixed inset-0 z-40 bg-[#0f0f1a] pointer-events-none"
        style={{
          transform: transitioning ? 'translateY(0%)' : 'translateY(-100%)',
          transition: 'transform 600ms cubic-bezier(0.76,0,0.24,1)',
        }}
      >
        {/* Centred "Loading…" shown mid-wipe */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-5 transition-opacity duration-200"
          style={{ opacity: transitioning ? 1 : 0 }}
        >
          <div className="flex gap-2">
            {['bg-purple-600', 'bg-cyan-500', 'bg-emerald-500'].map((c, i) => (
              <div
                key={i}
                className={`w-8 h-10 rounded-lg ${c} animate-bounce`}
                style={{ animationDelay: `${i * 0.12}s`, animationDuration: '0.9s' }}
              />
            ))}
          </div>
          <p className="text-neutral-400 text-sm tracking-wide">Loading game…</p>
        </div>
      </div>

      <main className="min-h-screen bg-[#0f0f1a] flex flex-col items-center justify-center p-4">

        {/* School branding header */}
        <div className="flex items-center gap-1 mb-8 w-full max-w-5xl px-2">
          <Image
            src="/ieti-logo.png"
            alt="IETI Logo"
            width={110}
            height={110}
            className="rounded-full object-contain shrink-0"
            priority
          />
          <div className="flex flex-col gap-1">
            <span className="text-4xl font-extrabold tracking-widest text-white leading-none">IETI</span>
            <span className="text-base text-neutral-400 leading-snug tracking-wide">
              College of Science and Technology, Inc.
            </span>
          </div>
        </div>

        <Card className="w-full max-w-5xl bg-black/96 border-purple-900/40 relative overflow-hidden">
          <Spotlight className="-top-40 left-0 md:left-60 md:-top-20" fill="white" />

          <div className="flex flex-col md:flex-row">

            {/* Left — text */}
            <div className="flex-1 p-8 relative z-10 flex flex-col justify-center gap-6 min-h-80">
              <div>
                <p className="text-xs font-semibold tracking-widest text-purple-400 uppercase mb-3">
                  Memory Match Game
                </p>
                <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-linear-to-b from-neutral-50 to-neutral-400 leading-tight">
                  Train Your<br />Memory
                </h1>
                <p className="mt-4 text-neutral-400 max-w-sm text-sm leading-relaxed">
                  Flip cards, find pairs, beat the clock. A beautiful card-matching
                  game with smooth animations and three difficulty levels.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {FEATURES.map(({ icon: Icon, label, desc }) => (
                  <div
                    key={label}
                    className="flex items-start gap-2.5 bg-white/4 border border-white/7 rounded-xl p-3"
                  >
                    <Icon className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-neutral-200">{label}</p>
                      <p className="text-xs text-neutral-500">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Play Now — triggers wipe then navigates */}
              <button
                onClick={handlePlayNow}
                disabled={transitioning}
                className="inline-flex items-center justify-center gap-2 self-start px-6 py-3 rounded-xl bg-linear-to-r from-purple-600 to-violet-700 text-white text-sm font-semibold shadow-lg shadow-purple-900/40 hover:opacity-90 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Gamepad2 className="w-4 h-4" />
                Play Now
              </button>
            </div>

            {/* Right — 3D Spline */}
            <div className="flex-1 relative" style={{ minHeight: '520px' }}>
              <SplineScene
                scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
                className="w-full h-full"
                onLoad={() => setSceneLoaded(true)}
              />
            </div>

          </div>
        </Card>

      </main>
    </>
  )
}
