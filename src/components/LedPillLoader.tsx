import React, { useEffect, useMemo, useRef } from 'react'

export type WavePattern =
  | 'circle-ripple'
  | 'circle-pingpong'
  | 'circle-up'
  | 'circle-pulse'
  | 'spiral-ripple'

export interface LedPillLoaderProps {
  /** Texte affiché à droite de la grille LED */
  text?: string
  /** Durée d'un cycle complet d'expansion en secondes (ex: 1.6s) */
  cycleDuration?: number
  /** Épaisseur / longueur de la traînée lumineuse derrière l'anneau (0.2 = fine, 1.0 = longue) */
  trailLength?: number
  /** Durée du balayage lumineux sur le texte en secondes */
  shimmerDuration?: number
  /** Couleur des points éteints (bleu nuit très discret) */
  offColor?: string
  /** Couleur principale des points actifs dans la traînée (cyan) */
  activeColor?: string
  /** Couleur du coeur des points à pleine intensité (blanc) */
  peakColor?: string
  /** Multiplicateur d'intensité de l'effet de glow (0.5 à 2.0) */
  glowIntensity?: number
  /** Motif d'expansion circulaire depuis le centre (4,4) */
  pattern?: WavePattern
  /** Échelle globale du composant (1 = taille fidèle à l'image) */
  scale?: number
  /** Classes utilitaires additionnelles */
  className?: string
}

const GRID_SIZE = 9
const CENTER_ROW = 4
const CENTER_COL = 4
// Distance maximale du centre (4,4) jusqu'aux 4 coins (0,0), (0,8), (8,0), (8,8) = sqrt(4^2 + 4^2) ≈ 5.657
const MAX_RADIUS = Math.hypot(CENTER_ROW, CENTER_COL)

interface HexRgb {
  r: number
  g: number
  b: number
}

function parseHexColor(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return { r, g, b }
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return { r, g, b }
    }
  }
  return fallback
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function mixRgb(c1: HexRgb, c2: HexRgb, t: number): string {
  const clamped = Math.max(0, Math.min(1, t))
  const r = Math.round(lerp(c1.r, c2.r, clamped))
  const g = Math.round(lerp(c1.g, c2.g, clamped))
  const b = Math.round(lerp(c1.b, c2.b, clamped))
  return `rgb(${r}, ${g}, ${b})`
}

/**
 * Évalue l'intensité d'une onde circulaire de rayon `waveRadius` pour un point situé à `pointRadius`.
 * - À t=0, `waveRadius = 0` : seul le point central (r=0) s'allume.
 * - Puis `waveRadius` grandit : l'anneau circulaire s'élargit tout autour du centre
 *   avec un front blanc/cyan et une traînée intérieure qui s'estompe doucement.
 */
function evaluateRingWave(
  pointRadius: number,
  waveRadius: number,
  trailSigma: number,
  frontSigma: number,
): number {
  // delta > 0 : l'onde a déjà dépassé ce point (le point est dans la traînée à l'intérieur du cercle)
  // delta < 0 : l'onde n'a pas encore atteint ce point (le point est juste devant le bord extérieur du cercle)
  const delta = waveRadius - pointRadius

  // Atténuation naturelle très douce quand le cercle atteint les bords/coins extérieurs
  const edgeFade = Math.max(0, 1 - Math.max(0, waveRadius - (MAX_RADIUS + 0.4)) / (trailSigma * 1.4))

  if (delta < 0) {
    // Bord avant extérieur du cercle (allumage progressif ultra-fluide)
    const ahead = -delta
    if (ahead > frontSigma * 2.4) return 0
    return Math.exp(-(ahead * ahead) / (2 * frontSigma * frontSigma)) * edgeFade
  } else {
    // Traînée lumineuse derrière l'anneau (vers l'intérieur du cercle) qui s'estompe doucement
    const expDecay = Math.exp(-delta / trailSigma)
    const gaussianCore = Math.exp(-(delta * delta) / (2 * (trailSigma * 0.85) ** 2))
    return (gaussianCore * 0.55 + expDecay * 0.45) * edgeFade
  }
}

/**
 * Calcule l'intensité [0..1] d'une LED (row, col) à l'instant normalisé `phase` [0..1].
 * - `row = 4, col = 4` est le point central (r = 0).
 */
function computeDotIntensity(
  row: number,
  col: number,
  phase: number,
  trailLength: number,
  pattern: WavePattern,
): number {
  const dx = col - CENTER_COL
  const dy = row - CENTER_ROW
  const r = Math.hypot(dx, dy)

  // Largeur de la traînée de l'anneau (en unités de distance LED)
  const trailSigma = 0.55 + trailLength * 1.65
  const frontSigma = 0.42

  // Amplitude totale du rayon au cours d'un cycle (part de -0.25 pour un allumage franc du point central
  // et s'étend jusqu'au-delà des coins pour que la traînée s'éteigne complètement)
  const maxWaveSpan = MAX_RADIUS + trailSigma * 2.1

  if (pattern === 'circle-ripple') {
    // 1. Onde circulaire pure (Point central -> Cercle qui grandit tout autour jusqu'aux bords)
    const waveRadius = phase * maxWaveSpan - 0.15
    const primary = evaluateRingWave(r, waveRadius, trailSigma, frontSigma)

    // Si la traînée de la vague précédente finit de s'éteindre sur les coins au début du nouveau cycle (wrap-around continu)
    const prevWaveRadius = (phase + 1) * maxWaveSpan - 0.15
    const wrapAround = evaluateRingWave(r, prevWaveRadius, trailSigma, frontSigma)

    return Math.min(1, Math.max(primary, wrapAround))
  }

  if (pattern === 'circle-pingpong') {
    // Aller-retour 100% continu sans aucune coupure (Respiration harmonique) :
    // On calcule l'intensité à partir de l'historique continu de la trajectoire r(t) = R_max * (0.5 - 0.5 * cos(2*PI*t))
    // Au lieu de basculer d'une formule "aller" à une formule "retour" à t=0.5 (ce qui créait une coupure),
    // on intègre la persistance lumineuse (afterglow) le long du mouvement continu de l'anneau.
    const maxPingPongRadius = 4.35 // Rayon inscrit doux qui rebondit harmonieusement dans la grille 9x9
    const coreWidth = 0.42 + trailLength * 0.28
    const persistenceSteps = 14
    const maxTimeLag = 0.14 + trailLength * 0.24 // Durée de persistance de la traînée

    let maxIntensity = 0
    for (let s = 0; s <= persistenceSteps; s++) {
      const frac = s / persistenceSteps // 0 = position actuelle de l'anneau, 1 = queue de la traînée
      const tPast = phase - frac * maxTimeLag
      // Position exacte du cercle à l'instant tPast (fonction cosinus périodique C∞ sans aucune discontinuité en 0 ni en 0.5)
      const ringRadiusAtPast =
        maxPingPongRadius * (0.5 - 0.5 * Math.cos(tPast * Math.PI * 2))

      const distToRing = Math.abs(r - ringRadiusAtPast)
      const spatialGlow = Math.exp(
        -(distToRing * distToRing) / (2 * coreWidth * coreWidth),
      )
      // Décroissance temporelle douce de la traînée (afterglow)
      const temporalFade = Math.exp(-frac * 2.4)

      const sampleIntensity = spatialGlow * temporalFade
      if (sampleIntensity > maxIntensity) {
        maxIntensity = sampleIntensity
      }
    }

    return Math.min(1, maxIntensity)
  }

  if (pattern === 'circle-pulse') {
    // 2. Double onde circulaire concentrique (comme une goutte d'eau / radar continu)
    // Dès que le premier cercle atteint la moitié de la grille, un nouveau point naît au centre
    const span = MAX_RADIUS + trailSigma * 1.6
    const r1 = phase * span - 0.15
    const r2 = ((phase + 0.5) % 1) * span - 0.15

    const w1 = evaluateRingWave(r, r1, trailSigma * 0.78, frontSigma)
    const w2 = evaluateRingWave(r, r2, trailSigma * 0.78, frontSigma)

    return Math.min(1, Math.max(w1, w2))
  }

  if (pattern === 'circle-up') {
    // 3. Cercle qui naît au centre (4,4) et dont le centre s'élève légèrement vers le haut en grandissant
    const waveProgress = phase
    // Le centre du cercle commence en (4,4) et monte progressivement vers la ligne 1.5
    const dynamicCenterY = CENTER_ROW - waveProgress * 2.4
    const distFromDynamicCenter = Math.hypot(dx, row - dynamicCenterY)

    const waveRadius = waveProgress * (MAX_RADIUS + trailSigma * 1.8) - 0.15
    const primary = evaluateRingWave(
      distFromDynamicCenter,
      waveRadius,
      trailSigma,
      frontSigma,
    )

    // Continuité inter-cycle
    const prevCenterY = CENTER_ROW - (waveProgress + 1) * 2.4
    const prevDist = Math.hypot(dx, row - prevCenterY)
    const prevRadius = (waveProgress + 1) * (MAX_RADIUS + trailSigma * 1.8) - 0.15
    const wrap = evaluateRingWave(prevDist, prevRadius, trailSigma, frontSigma)

    return Math.min(1, Math.max(primary, wrap))
  }

  // 4. 'spiral-ripple' : Cercle qui part du point central avec une légère modulation angulaire tournante
  const angle = Math.atan2(dy, dx) // [-PI, PI]
  const normalizedAngle = (angle + Math.PI) / (2 * Math.PI) // [0, 1]
  const waveRadius = phase * maxWaveSpan - 0.15
  const ring = evaluateRingWave(r, waveRadius, trailSigma, frontSigma)

  // Modulation lumineuse le long de la circonférence du cercle (effet vivant sur l'anneau)
  const angularBoost =
    r < 0.5
      ? 1
      : 0.72 + 0.28 * Math.cos((phase * 2 - normalizedAngle) * Math.PI * 2)

  return Math.min(1, ring * angularBoost)
}

export function LedPillLoader({
  text = 'Searching',
  cycleDuration = 1.65,
  trailLength = 0.55,
  shimmerDuration = 2.2,
  offColor = '#0a222e',
  activeColor = '#00e5ff',
  peakColor = '#ffffff',
  glowIntensity = 1.2,
  pattern = 'circle-ripple',
  scale = 1,
  className = '',
}: LedPillLoaderProps) {
  const dotsRef = useRef<Array<HTMLDivElement | null>>([])

  const parsedColors = useMemo(() => {
    const off = parseHexColor(offColor, { r: 10, g: 34, b: 46 })
    const active = parseHexColor(activeColor, { r: 0, g: 229, b: 255 })
    const peak = parseHexColor(peakColor, { r: 255, g: 255, b: 255 })
    // Couleur intermédiaire bleu-cyan profond pour la fin de traînée
    const deepCyan: HexRgb = {
      r: Math.round(lerp(off.r, active.r, 0.36)),
      g: Math.round(lerp(off.g, active.g, 0.44)),
      b: Math.round(lerp(off.b, active.b, 0.54)),
    }
    return { off, deepCyan, active, peak }
  }, [offColor, activeColor, peakColor])

  useEffect(() => {
    let animationFrameId: number
    const startTime = performance.now()

    const renderFrame = (now: number) => {
      const elapsedSeconds = (now - startTime) / 1000
      const safeDuration = Math.max(0.3, cycleDuration)
      const phase = (elapsedSeconds % safeDuration) / safeDuration

      const { off, deepCyan, active, peak } = parsedColors

      for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
          const idx = row * GRID_SIZE + col
          const el = dotsRef.current[idx]
          if (!el) continue

          const rawIntensity = computeDotIntensity(
            row,
            col,
            phase,
            trailLength,
            pattern,
          )
          const intensity = Math.max(0, Math.min(1, rawIntensity))

          // Interpolation multi-étapes des couleurs :
          // 0.00 -> 0.28 : Bleu nuit discret (off) -> Bleu-cyan profond (deepCyan)
          // 0.28 -> 0.72 : Bleu-cyan profond -> Cyan électrique (active)
          // 0.72 -> 1.00 : Cyan électrique -> Blanc pur éclatant sur le front du cercle (peak)
          let bgColor: string
          if (intensity <= 0.02) {
            bgColor = `rgb(${off.r}, ${off.g}, ${off.b})`
          } else if (intensity < 0.28) {
            bgColor = mixRgb(off, deepCyan, intensity / 0.28)
          } else if (intensity < 0.72) {
            bgColor = mixRgb(deepCyan, active, (intensity - 0.28) / 0.44)
          } else {
            bgColor = mixRgb(active, peak, (intensity - 0.72) / 0.28)
          }

          el.style.backgroundColor = bgColor

          // Effet de glow progressif sur les points actifs (cyan & blanc)
          if (intensity > 0.14 && glowIntensity > 0) {
            const glowAlpha1 = Math.min(0.95, intensity * 0.85 * glowIntensity)
            const glowAlpha2 = Math.min(0.75, intensity * 0.5 * glowIntensity)
            const spread1 = (3 + intensity * 7 * glowIntensity).toFixed(1)
            const spread2 = (6 + intensity * 14 * glowIntensity).toFixed(1)

            const coreGlow =
              intensity > 0.75
                ? `0 0 ${(2 + intensity * 3).toFixed(1)}px rgba(${peak.r}, ${peak.g}, ${peak.b}, ${(intensity * 0.9).toFixed(2)}), `
                : ''

            el.style.boxShadow = `${coreGlow}0 0 ${spread1}px rgba(${active.r}, ${active.g}, ${active.b}, ${glowAlpha1.toFixed(2)}), 0 0 ${spread2}px rgba(${active.r}, ${active.g}, ${active.b}, ${glowAlpha2.toFixed(2)})`
            el.style.transform = `scale(${(1 + intensity * 0.12).toFixed(3)})`
            el.style.zIndex = intensity > 0.5 ? '2' : '1'
          } else {
            el.style.boxShadow = 'none'
            el.style.transform = 'scale(1)'
            el.style.zIndex = '0'
          }
        }
      }

      animationFrameId = requestAnimationFrame(renderFrame)
    }

    animationFrameId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(animationFrameId)
  }, [cycleDuration, trailLength, parsedColors, glowIntensity, pattern])

  const cells = useMemo(
    () =>
      Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => ({
        index,
        row: Math.floor(index / GRID_SIZE),
        col: index % GRID_SIZE,
      })),
    [],
  )

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={text}
      style={{
        transform: scale !== 1 ? `scale(${scale})` : undefined,
      }}
      className={`group relative inline-flex select-none items-center gap-8 rounded-full bg-[#020305] px-11 py-7 shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_1px_1px_rgba(34,211,238,0.08),inset_0_1px_1px_rgba(255,255,255,0.05)] transition-transform duration-300 ${className}`}
    >
      {/* Halo ambiant interne très subtil derrière la grille LED */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full opacity-25 blur-2xl"
        style={{
          background: `radial-gradient(circle, ${activeColor} 0%, transparent 72%)`,
        }}
      />

      {/* Grille LED 9x9 à gauche */}
      <div
        aria-hidden="true"
        className="relative grid grid-cols-9 gap-[4.5px] p-1"
      >
        {cells.map(({ index, row, col }) => (
          <div
            key={index}
            ref={(el) => {
              dotsRef.current[index] = el
            }}
            data-row={row}
            data-col={col}
            className="h-[9.5px] w-[9.5px] rounded-full will-change-[background-color,box-shadow,transform]"
            style={{
              backgroundColor: offColor,
            }}
          />
        ))}
      </div>

      {/* Texte avec effet de balayage lumineux à droite */}
      <div className="relative flex items-center pr-4">
        <span
          className="led-shimmer-text text-[42px] font-medium tracking-[-0.02em] leading-none"
          style={
            {
              '--shimmer-duration': `${shimmerDuration}s`,
              '--shimmer-peak': peakColor,
              '--shimmer-cyan': activeColor,
            } as React.CSSProperties
          }
        >
          {text}
        </span>
      </div>
    </div>
  )
}
