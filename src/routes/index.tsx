import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { LedPillLoader, type WavePattern } from '../components/LedPillLoader'

export const Route = createFileRoute('/')({ component: Home })

const PRESETS = [
  {
    name: 'Point → Cercle (Onde Pure)',
    cycleDuration: 1.65,
    trailLength: 0.55,
    shimmerDuration: 2.2,
    offColor: '#0a222e',
    activeColor: '#00e5ff',
    peakColor: '#ffffff',
    glowIntensity: 1.2,
    pattern: 'circle-ripple' as WavePattern,
  },
  {
    name: 'Aller-Retour (Point ⇄ Cercle)',
    cycleDuration: 2.2,
    trailLength: 0.5,
    shimmerDuration: 2.2,
    offColor: '#0a222e',
    activeColor: '#00e5ff',
    peakColor: '#ffffff',
    glowIntensity: 1.25,
    pattern: 'circle-pingpong' as WavePattern,
  },
  {
    name: 'Double Cercle Continu',
    cycleDuration: 2.1,
    trailLength: 0.45,
    shimmerDuration: 2.2,
    offColor: '#0a222e',
    activeColor: '#00e5ff',
    peakColor: '#ffffff',
    glowIntensity: 1.25,
    pattern: 'circle-pulse' as WavePattern,
  },
  {
    name: 'Cercle Ascendant',
    cycleDuration: 1.65,
    trailLength: 0.55,
    shimmerDuration: 2.2,
    offColor: '#0a222e',
    activeColor: '#22d3ee',
    peakColor: '#ffffff',
    glowIntensity: 1.2,
    pattern: 'circle-up' as WavePattern,
  },
  {
    name: 'Anneau Vivant (Halo)',
    cycleDuration: 1.75,
    trailLength: 0.6,
    shimmerDuration: 2.4,
    offColor: '#091e2a',
    activeColor: '#00f0ff',
    peakColor: '#ffffff',
    glowIntensity: 1.3,
    pattern: 'spiral-ripple' as WavePattern,
  },
]

function Home() {
  const [text, setText] = useState('Searching')
  const [cycleDuration, setCycleDuration] = useState(1.65)
  const [trailLength, setTrailLength] = useState(0.55)
  const [shimmerDuration, setShimmerDuration] = useState(2.2)
  const [offColor, setOffColor] = useState('#0a222e')
  const [activeColor, setActiveColor] = useState('#00e5ff')
  const [peakColor, setPeakColor] = useState('#ffffff')
  const [glowIntensity, setGlowIntensity] = useState(1.2)
  const [pattern, setPattern] = useState<WavePattern>('circle-ripple')
  const [showControls, setShowControls] = useState(true)

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setCycleDuration(preset.cycleDuration)
    setTrailLength(preset.trailLength)
    setShimmerDuration(preset.shimmerDuration)
    setOffColor(preset.offColor)
    setActiveColor(preset.activeColor)
    setPeakColor(preset.peakColor)
    setGlowIntensity(preset.glowIntensity)
    setPattern(preset.pattern)
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-[radial-gradient(ellipse_at_center,#16222a_0%,#0c1318_55%,#060a0d_100%)] px-6 py-10 text-slate-100">
      {/* Barre supérieure discrète */}
      <header className="z-10 flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          <span className="text-xs font-medium tracking-widest text-slate-400 uppercase">
            LED Pill Loader • 9×9 Matrix
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowControls((v) => !v)}
          className="rounded-full border border-slate-700/70 bg-slate-900/70 px-4 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-md transition hover:border-cyan-500/50 hover:text-white"
        >
          {showControls ? 'Masquer les réglages' : 'Afficher les réglages'}
        </button>
      </header>

      {/* Zone de prévisualisation centrale du composant isolé */}
      <section className="relative my-auto flex flex-col items-center justify-center py-14">
        <LedPillLoader
          text={text}
          cycleDuration={cycleDuration}
          trailLength={trailLength}
          shimmerDuration={shimmerDuration}
          offColor={offColor}
          activeColor={activeColor}
          peakColor={peakColor}
          glowIntensity={glowIntensity}
          pattern={pattern}
        />
      </section>

      {/* Panneau de contrôle en direct pour ajuster vitesse, motif et couleurs */}
      {showControls && (
        <section className="z-10 w-full max-w-4xl rounded-2xl border border-slate-800/80 bg-slate-950/75 p-6 shadow-2xl backdrop-blur-xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-200">
                Studio de calibration (Temps réel)
              </h2>
              <p className="text-xs text-slate-400">
                Point central (4,4) → Expansion en cercle tout autour avec traînée lumineuse
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    pattern === preset.pattern
                      ? 'border-cyan-500/60 bg-cyan-950/50 text-cyan-200'
                      : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Colonne 1 : Vitesse & Mouvement */}
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label htmlFor="cycle-speed" className="text-slate-300">
                    Vitesse d'expansion (Cycle)
                  </label>
                  <span className="font-mono text-cyan-400">{cycleDuration.toFixed(2)}s</span>
                </div>
                <input
                  id="cycle-speed"
                  type="range"
                  min="0.5"
                  max="3.5"
                  step="0.05"
                  value={cycleDuration}
                  onChange={(e) => setCycleDuration(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label htmlFor="trail-length" className="text-slate-300">
                    Épaisseur de la traînée du cercle
                  </label>
                  <span className="font-mono text-cyan-400">
                    {Math.round(trailLength * 100)}%
                  </span>
                </div>
                <input
                  id="trail-length"
                  type="range"
                  min="0.15"
                  max="1.0"
                  step="0.05"
                  value={trailLength}
                  onChange={(e) => setTrailLength(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="wave-pattern"
                  className="mb-1.5 block text-xs text-slate-300"
                >
                  Mode d'expansion circulaire
                </label>
                <select
                  id="wave-pattern"
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value as WavePattern)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
                >
                  <option value="circle-ripple">Point → Cercle (Onde concentrique)</option>
                  <option value="circle-pingpong">Aller-Retour (Point → Cercle → Point)</option>
                  <option value="circle-pulse">Double Cercle Continu (Goutte d'eau)</option>
                  <option value="circle-up">Cercle Ascendant (Centre → Haut)</option>
                  <option value="spiral-ripple">Anneau Circulaire Vivant</option>
                </select>
              </div>
            </div>

            {/* Colonne 2 : Texte & Balayage */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="loader-text"
                  className="mb-1.5 block text-xs text-slate-300"
                >
                  Texte du loader
                </label>
                <input
                  id="loader-text"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label htmlFor="shimmer-speed" className="text-slate-300">
                    Vitesse du balayage texte
                  </label>
                  <span className="font-mono text-cyan-400">
                    {shimmerDuration.toFixed(1)}s
                  </span>
                </div>
                <input
                  id="shimmer-speed"
                  type="range"
                  min="0.8"
                  max="4.5"
                  step="0.1"
                  value={shimmerDuration}
                  onChange={(e) => setShimmerDuration(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label htmlFor="glow-power" className="text-slate-300">
                    Intensité du Glow LED
                  </label>
                  <span className="font-mono text-cyan-400">
                    {Math.round(glowIntensity * 100)}%
                  </span>
                </div>
                <input
                  id="glow-power"
                  type="range"
                  min="0.3"
                  max="2.0"
                  step="0.05"
                  value={glowIntensity}
                  onChange={(e) => setGlowIntensity(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>

            {/* Colonne 3 : Palette de couleurs */}
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-slate-800/90 bg-slate-900/60 px-3 py-2">
                <div>
                  <span className="block text-xs font-medium text-slate-200">
                    Points éteints
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {offColor}
                  </span>
                </div>
                <input
                  type="color"
                  aria-label="Couleur des points éteints"
                  value={offColor}
                  onChange={(e) => setOffColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-800/90 bg-slate-900/60 px-3 py-2">
                <div>
                  <span className="block text-xs font-medium text-slate-200">
                    Traînée active (Cyan)
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {activeColor}
                  </span>
                </div>
                <input
                  type="color"
                  aria-label="Couleur des points actifs"
                  value={activeColor}
                  onChange={(e) => setActiveColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-800/90 bg-slate-900/60 px-3 py-2">
                <div>
                  <span className="block text-xs font-medium text-slate-200">
                    Cœur lumineux (Blanc)
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {peakColor}
                  </span>
                </div>
                <input
                  type="color"
                  aria-label="Couleur du coeur lumineux"
                  value={peakColor}
                  onChange={(e) => setPeakColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
