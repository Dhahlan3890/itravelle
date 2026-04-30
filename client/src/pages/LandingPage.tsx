import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import type { User } from '../lib/types'

interface LoginResponse {
  user: User
  tokens: { access: string; refresh: string }
}

type Role = 'admin' | 'supplier' | 'client'

/* ---------- Diverse cinematic travel imagery (Unsplash) ---------- */
const u = (id: string, w = 1600, q = 85) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`

const IMG = {
  hero:         u('1436491865332-7a61a109cc05', 2400, 90), // vintage plane wing above golden clouds
  collage1:     u('1540541338287-41700207dee6', 900),      // luxury resort infinity pool
  collage2:     u('1566073771259-6a8506099945', 900),      // luxury hotel exterior
  collage3:     u('1582719508461-905c673771fd', 900),      // tropical luxury resort
  valueProp:    u('1540541338287-41700207dee6', 2000),     // retro cinematic luxury resort (infinity pool)
  agency:       u('1431274172761-fca41d930114', 1600),     // Paris vintage street
  supplier:     u('1455587734955-081b22074882', 1600),     // Santorini cinematic
  client:       u('1507525428034-b723cf961d3e', 1600),     // sun-bleached coastline
  feature:      u('1520250497591-112f2f40a3f4', 1600),     // retro cinematic luxury hotel
  stats:        u('1488646953014-85cb44e25828', 2400),     // retro traveler flatlay - map, camera, leather bag
  testimonial:  u('1540339832862-474599807836', 2000),     // retro cinematic private jet interior
  security:     u('1445019980597-93fa8acb246c', 2000),     // retro cinematic high-rich hotel room
  cta:          u('1476514525535-07fb3b4ae5f1', 2400, 90), // ocean sunset golden
  dest1:        u('1431274172761-fca41d930114', 1000),     // Paris
  dest2:        u('1512453979798-5ea266f8880c', 1000),     // Dubai
  dest3:        u('1533105079780-92b9be482077', 1000),     // Bali
  dest4:        u('1444723121867-7a241cacace9', 1000),     // Tulum
  dest5:        u('1540541338287-41700207dee6', 1000),     // Maldives
  dest6:        u('1534008897995-27a23e859048', 1000),     // New York
  dest7:        u('1540959733332-eab4deabeeaf', 1000),     // Tokyo neon
  dest8:        u('1515859005217-8a1f08870f59', 1000),     // Reykjavik aurora
  admin:        u('1497366216548-37526070297c', 1200),     // office workspace
  supplierCard: u('1582719508461-905c673771fd', 1200),     // pool & sky
  clientCard:   u('1488646953014-85cb44e25828', 1200),     // traveler with suitcase
}

const DEMO: Record<Role, { username: string; password: string; label: string; blurb: string; img: string }> = {
  admin: {
    username: 'admin',
    password: 'Itravelle!2026#Dev',
    label: 'Admin',
    blurb: 'Platform-level access - manage orgs, users, FX, prompts.',
    img: IMG.admin,
  },
  supplier: {
    username: 'supplier_demo',
    password: 'Itravelle!2026#Dev',
    label: 'Supplier',
    blurb: 'Oceanic Hotels - upload quotes, manage availability.',
    img: IMG.supplierCard,
  },
  client: {
    username: 'client_demo',
    password: 'Itravelle!2026#Dev',
    label: 'Client',
    blurb: 'Globe Trotters - view itineraries, approve trips.',
    img: IMG.clientCard,
  },
}

/* ---------- Reveal (text / blocks) ---------- */
function Reveal({
  children, delay = 0, as: Tag = 'div', className = '',
}: {
  children: ReactNode; delay?: number; as?: 'div' | 'section' | 'header' | 'article'; className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { setShown(true); io.disconnect() } }),
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <Tag
      ref={ref as never}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-[1100ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] will-change-transform ${
        shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      } ${className}`}
    >
      {children}
    </Tag>
  )
}

/* ---------- ImageReveal: clip-path sweep + slow zoom (flyward-style) ---------- */
function ImageReveal({
  src, alt = '', className = '', overlay = '', parallax = 0, delay = 0, children,
}: {
  src: string
  alt?: string
  className?: string
  overlay?: string
  parallax?: number // 0..0.5
  delay?: number
  children?: ReactNode
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { setShown(true); io.disconnect() } }),
      { threshold: 0.12 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!parallax) return
    const onScroll = () => {
      const el = wrapRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const mid = rect.top + rect.height / 2 - window.innerHeight / 2
      setOffset(-mid * parallax)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [parallax])

  // If caller supplied their own position class (absolute/fixed/sticky), don't force relative
  const hasOwnPosition = /\b(absolute|fixed|sticky|static)\b/.test(className)
  const wrapperPos = hasOwnPosition ? '' : 'relative'

  return (
    <div ref={wrapRef} className={`${wrapperPos} overflow-hidden ${className}`}>
      <div
        style={{
          transitionDelay: `${delay}ms`,
          clipPath: shown ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)',
        }}
        className="absolute inset-0 transition-[clip-path] duration-[1400ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          style={{
            transitionDelay: `${delay}ms`,
            transform: `translate3d(0, ${offset}px, 0) scale(${shown ? 1 : 1.18})`,
          }}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1800ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        />
        {overlay && <div className={`absolute inset-0 ${overlay}`} />}
      </div>
      {children && <div className="relative z-10 h-full">{children}</div>}
    </div>
  )
}

/* ---------- MountainEdge: realistic torn-paper divider -----------------------
   Each section ends in a torn-paper bottom edge, revealing the next section.
   Effects layered (bottom-up inside the filter group so they move together):
     1. `toColor` rect with a displaced top edge → the ragged tear
     2. Soft dark gradient band at the very top of that rect → shadow cast by
        the torn-away upper paper onto the lower section
     3. Thin bright sliver along the torn edge → paper thickness catching light
   `feTurbulence` (fine fractal noise) + `feDisplacementMap` (shallow scale)
   generate fibrous, paper-like raggedness (not rocky peaks). Animating
   `baseFrequency` subtly morphs the edge - paper "breathes".
------------------------------------------------------------------------------- */
function MountainEdge({
  fromColor,
  toColor,
  height = 'h-20 md:h-28',
}: {
  fromColor: string
  toColor: string
  height?: string
}) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '')
  const fTear = `tear-${uid}`
  const gShadow = `tearShadow-${uid}`

  return (
    <div
      className={`relative w-full ${height} overflow-hidden -mb-px pointer-events-none select-none`}
      style={{ backgroundColor: fromColor }}
      aria-hidden
    >
      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full block"
      >
        <defs>
          {/* Fractal noise - fine paper-fibre detail (high freq, low amplitude). */}
          <filter id={fTear} x="-3%" y="-20%" width="106%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.022 0.08"
              numOctaves="4"
              seed="9"
              result="noise"
            >
              <animate
                attributeName="baseFrequency"
                values="0.022 0.08;0.027 0.09;0.022 0.08"
                dur="30s"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" />
          </filter>

          {/* Drop-shadow band - dark at the torn edge, fading into the lower paper */}
          <linearGradient id={gShadow} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"  stopColor="#1c1917" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#1c1917" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#1c1917" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g className="animate-[tearSway_38s_ease-in-out_infinite]">
          {/* Lower paper - solid toColor with displaced (torn) top edge */}
          <rect
            x="-60"
            y="56"
            width="1560"
            height="220"
            fill={toColor}
            filter={`url(#${fTear})`}
          />

          {/* Shadow cast by the torn-away upper paper - inset on top of toColor.
             Uses the SAME turbulence filter so the shadow follows the tear. */}
          <rect
            x="-60"
            y="56"
            width="1560"
            height="36"
            fill={`url(#${gShadow})`}
            filter={`url(#${fTear})`}
          />

          {/* Paper-edge highlight - a hairline along the torn edge where the
             upper paper's thickness catches light (tiny white sliver). */}
          <rect
            x="-60"
            y="54"
            width="1560"
            height="1.2"
            fill="rgba(255,255,255,0.55)"
            filter={`url(#${fTear})`}
          />
        </g>
      </svg>

      <style>{`
        @keyframes tearSway {
          0%,100% { transform: translate3d(0,0,0); }
          50%     { transform: translate3d(-8px,0,0); }
        }
      `}</style>
    </div>
  )
}

/* ---------- TransparentGlobe: a decorative, low-opacity wireframe globe
   Used by WorldAtlas as a recurring background motif along the page.
------------------------------------------------------------------------------ */
function TransparentGlobe({ seed = 0 }: { seed?: number }) {
  const uid = `globe-${seed}`
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <defs>
        <radialGradient id={`${uid}-sphere`} cx="35%" cy="28%" r="75%">
          <stop offset="0%"   stopColor="#faecb8" />
          <stop offset="60%"  stopColor="#c9901c" />
          <stop offset="100%" stopColor="#3c2709" />
        </radialGradient>
        <clipPath id={`${uid}-clip`}>
          <circle cx="100" cy="100" r="92" />
        </clipPath>
      </defs>

      {/* Sphere fill */}
      <circle cx="100" cy="100" r="92" fill={`url(#${uid}-sphere)`} />

      {/* Grid + continents, clipped to the sphere */}
      <g clipPath={`url(#${uid}-clip)`}>
        {/* Parallels */}
        <ellipse cx="100" cy="100" rx="92" ry="28" fill="none" stroke="#855812" strokeWidth="0.6" strokeOpacity="0.55" />
        <ellipse cx="100" cy="100" rx="92" ry="58" fill="none" stroke="#855812" strokeWidth="0.6" strokeOpacity="0.55" />
        <ellipse cx="100" cy="100" rx="92" ry="82" fill="none" stroke="#855812" strokeWidth="0.6" strokeOpacity="0.55" />
        <line x1="8" y1="100" x2="192" y2="100" stroke="#855812" strokeWidth="0.6" strokeOpacity="0.55" />
        {/* Meridians */}
        <ellipse cx="100" cy="100" rx="28" ry="92" fill="none" stroke="#855812" strokeWidth="0.6" strokeOpacity="0.55" />
        <ellipse cx="100" cy="100" rx="58" ry="92" fill="none" stroke="#855812" strokeWidth="0.6" strokeOpacity="0.55" />
        <line x1="100" y1="8" x2="100" y2="192" stroke="#855812" strokeWidth="0.6" strokeOpacity="0.55" />

        {/* Stylised continent silhouettes */}
        <path d="M52,62 Q70,52 88,66 Q98,82 86,96 Q68,102 54,92 Q46,78 52,62 Z" fill="#855812" opacity="0.55" />
        <path d="M108,54 Q134,60 140,78 Q136,94 120,92 Q106,80 108,54 Z" fill="#855812" opacity="0.55" />
        <path d="M62,118 Q82,112 96,128 Q94,150 78,152 Q60,144 58,130 Z" fill="#855812" opacity="0.55" />
        <path d="M118,116 Q150,120 150,142 Q134,154 120,144 Q114,132 118,116 Z" fill="#855812" opacity="0.55" />
        <path d="M150,60 Q170,62 170,80 Q160,90 148,78 Z" fill="#855812" opacity="0.55" />
        <path d="M30,130 Q42,128 46,140 Q40,148 30,142 Z" fill="#855812" opacity="0.55" />
      </g>

      {/* Rim */}
      <circle cx="100" cy="100" r="92" fill="none" stroke="#855812" strokeWidth="1.2" strokeOpacity="0.75" />
      {/* Specular highlight */}
      <ellipse cx="72" cy="62" rx="26" ry="16" fill="white" opacity="0.22" />
    </svg>
  )
}

/* ---------- WorldMapOutline: stroke-only continent silhouettes
   Static (no animation). Low-opacity outlines only - transparent backdrop
   for the value-prop section. Simplified / artistic; not geographic-precise.
------------------------------------------------------------------------------ */
function WorldMapOutline() {
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden>
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
        fill="none"
        stroke="#855812"
        strokeOpacity="0.32"
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* North America */}
        <path d="M 170 170 Q 210 140 270 158 Q 320 170 345 215 L 335 280 Q 325 335 282 368 Q 238 388 198 365 Q 155 332 156 278 Q 150 215 170 170 Z" />
        {/* Florida-ish tail */}
        <path d="M 245 380 Q 275 382 295 410 L 288 440 Q 265 445 248 430 Q 235 410 245 380 Z" />
        {/* Greenland */}
        <path d="M 420 118 Q 458 112 478 138 L 470 178 Q 442 186 424 168 Q 410 146 420 118 Z" />
        {/* South America */}
        <path d="M 322 430 Q 352 418 378 452 Q 388 495 372 540 Q 350 588 322 598 Q 298 578 298 530 Q 300 478 322 430 Z" />
        {/* Europe main */}
        <path d="M 660 200 Q 702 188 748 210 Q 758 244 732 264 Q 698 274 674 262 Q 646 246 660 200 Z" />
        {/* UK */}
        <path d="M 622 190 Q 642 188 650 210 L 642 230 Q 628 230 620 218 Q 614 200 622 190 Z" />
        {/* Scandinavia */}
        <path d="M 680 150 Q 706 148 720 168 L 712 188 Q 692 192 682 178 Q 676 162 680 150 Z" />
        {/* Africa */}
        <path d="M 702 298 Q 744 286 786 310 Q 798 362 776 418 Q 752 470 720 478 Q 688 458 676 406 Q 678 350 702 298 Z" />
        {/* Middle East */}
        <path d="M 780 262 Q 810 258 830 278 Q 828 300 808 310 Q 788 308 780 292 Z" />
        {/* Asia main */}
        <path d="M 790 172 Q 880 152 988 182 Q 1068 202 1112 244 Q 1112 288 1066 320 Q 994 344 902 322 Q 822 292 790 250 Q 776 210 790 172 Z" />
        {/* India */}
        <path d="M 920 280 Q 950 285 962 320 L 948 360 Q 928 360 918 335 Q 910 305 920 280 Z" />
        {/* Southeast Asia islands */}
        <path d="M 1035 380 Q 1072 376 1095 396 L 1088 420 Q 1060 428 1040 412 Z" />
        <path d="M 1100 408 Q 1124 406 1140 420 L 1134 438 Q 1112 440 1100 428 Z" />
        {/* Japan */}
        <path d="M 1220 260 Q 1240 268 1244 290 L 1232 312 Q 1218 308 1212 290 Q 1212 272 1220 260 Z" />
        {/* Australia */}
        <path d="M 1075 478 Q 1120 466 1170 490 Q 1182 520 1148 542 Q 1108 544 1080 522 Q 1066 502 1075 478 Z" />
        {/* NZ */}
        <path d="M 1200 538 Q 1220 534 1232 550 L 1224 562 Q 1208 564 1200 552 Z" />
      </svg>
    </div>
  )
}

function WorldAtlas() {
  const globes: Array<{
    topPct: number
    side: 'left' | 'right'
    offset: number
    size: number
    seed: number
    opacity: number
    floatDur: number
    floatDelay: number
  }> = [
    { topPct: 8,  side: 'left',  offset: 24, size: 260, seed: 0, opacity: 0.14, floatDur: 18, floatDelay: 0 },
    { topPct: 28, side: 'right', offset: 32, size: 200, seed: 1, opacity: 0.12, floatDur: 22, floatDelay: 2 },
    { topPct: 50, side: 'left',  offset: 40, size: 320, seed: 2, opacity: 0.13, floatDur: 26, floatDelay: 4 },
    { topPct: 72, side: 'right', offset: 28, size: 240, seed: 3, opacity: 0.12, floatDur: 20, floatDelay: 1 },
    { topPct: 90, side: 'left',  offset: 48, size: 210, seed: 4, opacity: 0.13, floatDur: 24, floatDelay: 3 },
  ]
  return (
    <div
      className="absolute inset-0 pointer-events-none z-[1] overflow-hidden"
      style={{ mixBlendMode: 'overlay' }}
      aria-hidden
    >
      {globes.map((g) => (
        <div
          key={g.seed}
          className="absolute animate-[globeFloat_var(--d)_ease-in-out_infinite]"
          style={
            {
              top: `${g.topPct}%`,
              [g.side]: g.offset,
              width: g.size,
              height: g.size,
              opacity: g.opacity,
              ['--d' as string]: `${g.floatDur}s`,
              animationDelay: `${g.floatDelay}s`,
            } as CSSProperties
          }
        >
          <TransparentGlobe seed={g.seed} />
        </div>
      ))}
      <style>{`
        @keyframes globeFloat {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50%      { transform: translate3d(0, -14px, 0); }
        }
      `}</style>
    </div>
  )
}

/* ===========================================================
 * RetroFilmOverlay - drop-in retro cinematic backdrop effect.
 * Adds sepia-gold wash, animated grain, film scratches,
 * light-leak sweep, and occasional projector flicker.
 * Pointer-events off - renders above an image, below content.
 * =========================================================== */
function RetroFilmOverlay({ intensity = 'normal' }: { intensity?: 'normal' | 'strong' }) {
  const strong = intensity === 'strong'
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]" aria-hidden>
      {/* Sepia-gold wash (brand-coherent) */}
      <div
        className="absolute inset-0 mix-blend-overlay"
        style={{
          background:
            'linear-gradient(135deg, rgba(236,197,89,0.14) 0%, rgba(133,88,18,0.16) 50%, rgba(28,25,23,0.22) 100%)',
          opacity: strong ? 0.7 : 0.35,
        }}
      />

      {/* Diagonal gold light-leak sweep */}
      <div
        className="absolute -inset-x-1/3 inset-y-0 mix-blend-screen"
        style={{
          background:
            'linear-gradient(115deg, transparent 40%, rgba(236,197,89,0.35) 50%, transparent 60%)',
          opacity: strong ? 0.45 : 0.28,
          animation: 'filmLeak 16s ease-in-out infinite',
        }}
      />

      {/* Letterbox top + bottom */}
      <div className="absolute inset-x-0 top-0 h-[6vh] bg-gradient-to-b from-black/55 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[6vh] bg-gradient-to-t from-black/55 to-transparent" />

      {/* Animated film grain */}
      <div
        className="absolute inset-0 mix-blend-overlay"
        style={{
          opacity: strong ? 0.2 : 0.12,
          backgroundImage:
            'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27200%27 height=%27200%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27 numOctaves=%272%27/></filter><rect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/></svg>")',
          animation: 'filmGrain 1.3s steps(6) infinite',
        }}
      />

      {/* Static thin vertical film scratches (no blinking) */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.05] mix-blend-overlay"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
      >
        <g stroke="#fff" strokeWidth="0.05">
          <line x1="18" y1="0" x2="18.3" y2="100" />
          <line x1="44" y1="0" x2="43.6" y2="100" />
          <line x1="76" y1="0" x2="76.5" y2="100" />
          <line x1="92" y1="0" x2="92.3" y2="100" />
        </g>
      </svg>

      <style>{`
        @keyframes filmLeak {
          0%, 100% { transform: translateX(-25%); }
          50%      { transform: translateX(30%); }
        }
        @keyframes filmGrain {
          0%   { transform: translate(0, 0); }
          20%  { transform: translate(-2%, 1%); }
          40%  { transform: translate(1%, -2%); }
          60%  { transform: translate(-1%, 2%); }
          80%  { transform: translate(2%, -1%); }
          100% { transform: translate(0, 0); }
        }
      `}</style>
    </div>
  )
}

export default function LandingPage() {
  const navigate = useNavigate()
  const { setTokens, setUser } = useAuth()
  const [busy, setBusy] = useState<Role | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [scrollY, setScrollY] = useState(0)

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const quickLogin = async (role: Role) => {
    const creds = DEMO[role]
    setBusy(role); setError(null)
    try {
      const data = await api<LoginResponse>('/api/auth/login/', {
        method: 'POST', body: { username: creds.username, password: creds.password }, skipAuth: true,
      })
      setTokens(data.tokens.access, data.tokens.refresh)
      setUser(data.user)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally { setBusy(null) }
  }

  return (
    <div className="relative min-h-screen bg-[#faf7f2] text-stone-900 font-sans antialiased">
      {/* ========== TRANSPARENT WORLD-MAP BACKDROP ========== */}
      <WorldAtlas />

      {/* ========== FIXED HEADER - full-width water-glass bar ========== */}
      <header className="fixed top-0 inset-x-0 z-50">
        <div className="relative w-full isolate">
          {/* Water-glass layers - full-width, squared */}
          <div className="absolute inset-0 backdrop-blur-2xl backdrop-saturate-150" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-white/40 to-white/15" />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-100/40 via-transparent to-brand-100/40" />
          {/* Glossy highlight (top-inner) */}
          <div className="absolute top-[2px] inset-x-10 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent" />
          {/* Bottom wave refraction line */}
          <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-slate-300/70 to-transparent" />
          {/* Outer shadow */}
          <div className="absolute inset-0 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.35)]" />
          {/* Animated shimmer */}
          <div className="absolute inset-0 overflow-hidden opacity-40 pointer-events-none">
            <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.6)_50%,transparent_70%)] bg-[length:300%_100%] animate-[shimmer_8s_linear_infinite]" />
          </div>

          <div className="relative max-w-7xl mx-auto px-6 lg:px-10 py-3 flex items-center justify-between">
            <a href="#top" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-stone-900 to-slate-700 grid place-items-center text-white font-bold text-sm shadow-md shadow-stone-900/20 ring-1 ring-white/30">
                iT
              </div>
              <span className="text-lg font-semibold tracking-tight text-stone-900">iTravelle</span>
            </a>
            <nav className="hidden md:flex items-center gap-7 text-sm text-slate-700">
              <a href="#about" className="hover:text-stone-900 transition">About</a>
              <a href="#features" className="hover:text-stone-900 transition">Features</a>
              <a href="#security" className="hover:text-stone-900 transition">Security</a>
              <a href="#stats" className="hover:text-stone-900 transition">Proof</a>
              <a href="#contact" className="hover:text-stone-900 transition">Contact</a>
            </nav>
            <div className="flex items-center gap-2">
              <Link to="/login" className="text-sm text-slate-700 hover:text-stone-900 px-3 py-1.5">Sign in</Link>
              <Link
                to="/register"
                className="text-sm rounded-full bg-stone-900/90 backdrop-blur text-white px-5 py-2 font-medium hover:bg-stone-900 transition ring-1 ring-white/10 shadow-md shadow-stone-900/20"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes shimmer {
            0%   { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `}</style>
      </header>

      {/* ========== HERO (full-bleed image, parallax, slow zoom) ========== */}
      <section id="top" className="relative h-screen min-h-[640px] overflow-hidden">
        {/* BG image layer */}
        <img
          src={IMG.hero}
          alt=""
          style={{
            transform: `translate3d(0, ${scrollY * 0.4}px, 0) scale(${1 + scrollY * 0.0002})`,
          }}
          className="absolute inset-0 w-full h-full object-cover animate-[heroZoom_2.4s_cubic-bezier(0.2,0.8,0.2,1)_both] will-change-transform"
        />
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-b from-stone-900/50 via-stone-900/20 to-[#faf7f2]" />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-900/40 to-transparent" />

        {/* Floating photo collage - desktop only, right side */}
        <div
          className="hidden lg:block absolute right-10 xl:right-20 top-[22%] z-10 w-[420px] xl:w-[500px] h-[440px]"
          style={{ transform: `translateY(${-scrollY * 0.25}px)` }}
        >
          <HeroCollage />
        </div>

        {/* Hero text */}
        <div className="relative z-10 h-full max-w-7xl mx-auto px-6 lg:px-10 flex flex-col justify-end pb-24">
          <div
            style={{ transform: `translateY(${-scrollY * 0.2}px)` }}
            className="will-change-transform"
          >
            {/* Animated emblem + tag */}
            <div className="flex items-center gap-4 mb-8">
              <HeroEmblem />
              <div className="text-xs uppercase tracking-[0.3em] text-white/85 animate-[fadeUp_1.2s_ease-out_0.2s_both]">
                B2B Travel Engine · Est. 2026
              </div>
            </div>
            {/* Word-stagger reveal headline */}
            <h1 className="text-5xl md:text-7xl lg:text-[92px] leading-[1.02] font-serif font-medium tracking-tight text-white max-w-5xl flex flex-wrap gap-x-[0.28em] gap-y-1">
              {['With', 'you', 'at'].map((w, i) => (
                <span key={i} className="inline-block overflow-hidden leading-[1.05] pb-2">
                  <span
                    className="inline-block will-change-transform animate-[wordUp_1.1s_cubic-bezier(0.2,0.8,0.2,1)_both]"
                    style={{ animationDelay: `${0.6 + i * 0.1}s` }}
                  >
                    {w}
                  </span>
                </span>
              ))}
              <span className="inline-block overflow-hidden leading-[1.05] pb-2">
                <span
                  className="inline-block italic text-brand-200 will-change-transform animate-[wordUp_1.2s_cubic-bezier(0.2,0.8,0.2,1)_both]"
                  style={{ animationDelay: '0.95s' }}
                >
                  every
                </span>
              </span>
              <span className="basis-full h-0" aria-hidden />
              <span className="inline-block overflow-hidden leading-[1.05] pb-2">
                <span
                  className="inline-block italic text-brand-200 will-change-transform animate-[wordUp_1.2s_cubic-bezier(0.2,0.8,0.2,1)_both]"
                  style={{ animationDelay: '1.08s' }}
                >
                  horizon.
                </span>
              </span>
            </h1>
            <p className="mt-8 text-lg md:text-xl text-white/85 max-w-2xl leading-relaxed animate-[fadeUp_1.4s_ease-out_1.4s_both]">
              iTravelle is the quotation engine behind modern agencies, suppliers, and corporate
              clients - orchestrating flights, hotels, and supplier quotes with AI, in one
              multi-tenant workspace.
            </p>
            <div className="mt-10 flex flex-wrap gap-4 animate-[fadeUp_1.4s_ease-out_1.7s_both]">
              <Link to="/register" className="group rounded-full bg-white text-stone-900 px-7 py-3.5 text-sm font-medium hover:bg-brand-50 transition inline-flex items-center gap-2">
                Discover iTravelle <span className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
              <a href="#demo" className="rounded-full bg-white/10 backdrop-blur border border-white/40 text-white px-7 py-3.5 text-sm font-medium hover:bg-white/20 transition">
                Try a demo login
              </a>
            </div>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 text-white/70 text-xs uppercase tracking-[0.3em] flex flex-col items-center gap-3 animate-[fadeUp_1.4s_ease-out_1.2s_both]">
          <span>Scroll</span>
          <span className="w-px h-10 bg-white/60 animate-[scrollLine_2s_ease-in-out_infinite]" />
        </div>

        {/* Keyframes */}
        <style>{`
          @keyframes heroZoom {
            from { transform: scale(1.2); opacity: 0; }
            to   { transform: scale(1);   opacity: 1; }
          }
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(28px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          @keyframes scrollLine {
            0%,100% { transform: scaleY(0.3); transform-origin: top; }
            50%     { transform: scaleY(1);   transform-origin: top; }
          }
          @keyframes marquee {
            from { transform: translateX(0); }
            to   { transform: translateX(-50%); }
          }
          @keyframes wordUp {
            from { opacity: 0; transform: translateY(110%); }
            to   { opacity: 1; transform: translateY(0); }
          }
          @keyframes drawCircle { to { stroke-dashoffset: 0; } }
          @keyframes halo {
            0%, 100% { transform: scale(1);   opacity: 0.35; }
            50%      { transform: scale(1.2); opacity: 0.7; }
          }
          @keyframes spinSlow {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
          }
        `}</style>
      </section>

      <MountainEdge fromColor="#faf7f2" toColor="#ffffff" />

      {/* ========== VALUE PROP - transparent dotted-world-map backdrop ========== */}
      <section
        id="about"
        className="relative py-24 lg:py-36 overflow-hidden bg-white isolate"
      >
        {/* Transparent outline-only world map */}
        <WorldMapOutline />

        {/* Content */}
        <div className="relative max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <Reveal>
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-slate-500 mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                The premise
              </div>
            </Reveal>
            <Reveal delay={120}>
              <h2 className="text-4xl md:text-5xl font-serif font-medium tracking-tight leading-tight text-stone-900">
                We make complex travel quotation{' '}
                <span className="italic text-brand-700">simple</span>.
              </h2>
            </Reveal>
            <Reveal delay={240}>
              <p className="mt-8 text-lg text-slate-600 leading-relaxed">
                Travel agencies juggle dozens of supplier PDFs, volatile FX, airline APIs, and client
                approvals - usually across spreadsheets and inboxes. iTravelle collapses that workflow
                into one engine: Gemini parses supplier quotes, AI searches flights and hotels, and
                every trip is priced in live FX with a full audit trail.
              </p>
            </Reveal>
          </div>
          {/* 3D retro cinematic luxury restaurant card */}
          <div className="aspect-[4/5]" style={{ perspective: '1400px' }}>
            <div
              className="relative w-full h-full rounded-2xl overflow-hidden ring-1 ring-brand-300/30 shadow-[0_50px_100px_-25px_rgba(60,39,9,0.55),0_0_0_1px_rgba(236,197,89,0.15)] animate-[valueProp3D_12s_ease-in-out_infinite]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <img
                src={IMG.valueProp}
                alt="Luxury resort"
                className="w-full h-full object-cover"
                style={{ filter: 'sepia(0.4) saturate(1.2) contrast(1.1) brightness(0.9) hue-rotate(-6deg)' }}
                loading="lazy"
              />
              {/* Warm cinematic wash */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#3c2709]/75 via-[#5d3d10]/25 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-br from-brand-600/15 via-transparent to-stone-900/40 mix-blend-overlay" />
              {/* Grain */}
              <div
                className="absolute inset-0 opacity-[0.18] mix-blend-overlay pointer-events-none"
                style={{
                  backgroundImage:
                    'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27180%27 height=%27180%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27/></filter><rect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/></svg>")',
                }}
              />
              {/* Lamplight edge highlight */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(236,197,89,0.28) 0%, transparent 35%, transparent 65%, rgba(0,0,0,0.4) 100%)',
                }}
              />
              {/* Caption */}
              <div className="absolute bottom-5 left-6 right-6 text-brand-100">
                <div className="text-[10px] uppercase tracking-[0.35em] text-brand-300/90">Seaside Sanctuary</div>
                <div className="text-xl font-serif italic mt-1 drop-shadow">Where every horizon becomes a home.</div>
              </div>
            </div>

            <style>{`
              @keyframes valueProp3D {
                0%   { transform: rotateY(-14deg) rotateX(6deg)  translateZ(0); }
                25%  { transform: rotateY(-8deg)  rotateX(3deg)  translateZ(18px); }
                50%  { transform: rotateY(-16deg) rotateX(8deg)  translateZ(8px); }
                75%  { transform: rotateY(-20deg) rotateX(5deg)  translateZ(22px); }
                100% { transform: rotateY(-14deg) rotateX(6deg)  translateZ(0); }
              }
            `}</style>
          </div>
        </div>
      </section>

      <MountainEdge fromColor="#ffffff" toColor="#f0ebe2" />

      {/* ========== SERVICE OFFERINGS - photo cards ========== */}
      <section className="py-24 lg:py-32 bg-[#f0ebe2]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <Reveal>
            <div className="text-xs uppercase tracking-[0.25em] text-slate-500 mb-6">For every role</div>
          </Reveal>
          <Reveal delay={100}>
            <h2 className="text-4xl md:text-5xl font-serif font-medium tracking-tight leading-tight text-stone-900 max-w-3xl mb-16">
              Three workspaces. One engine.
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { tag: 'Agencies', title: 'Quote, orchestrate, close.', body: 'Full trip lifecycle - from enquiry to invoice. AI flight + hotel search, supplier quote parsing, multi-currency pricing, client approvals.', img: IMG.agency },
              { tag: 'Suppliers', title: 'Upload once. Quote everywhere.', body: 'Drop a PDF or email - Gemini extracts rooms, rates, inclusions, and blackouts. Your inventory syncs to partnered agencies in minutes.', img: IMG.supplier },
              { tag: 'Clients', title: 'Approve with confidence.', body: 'Branded itineraries, real-time pricing, and a single link to approve or request changes. No more PDF ping-pong.', img: IMG.client },
            ].map((card, i) => (
              <Reveal key={card.tag} delay={i * 140}>
                <article className="group relative h-full rounded-2xl bg-white border border-slate-200 overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-700">
                  <ImageReveal
                    src={card.img}
                    alt={card.tag}
                    className="h-56"
                    overlay="bg-gradient-to-t from-stone-900/70 via-stone-900/10 to-transparent"
                  >
                    <div className="absolute bottom-4 left-5 text-xs uppercase tracking-[0.25em] text-white">
                      {card.tag}
                    </div>
                  </ImageReveal>
                  <div className="p-7">
                    <h3 className="text-xl font-serif font-medium text-stone-900">{card.title}</h3>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">{card.body}</p>
                    <div className="mt-6 text-sm font-medium text-stone-900 inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all">
                      Explore <span>→</span>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <MountainEdge fromColor="#f0ebe2" toColor="#ffffff" />

      {/* ========== NUMBERED FEATURES - image + list ========== */}
      <section id="features" className="py-24 lg:py-36 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-2 gap-16 items-start">
          {/* 3D retro cinematic luxury restaurant card */}
          <div className="aspect-[4/5] sticky top-32" style={{ perspective: '1400px' }}>
            <div
              className="relative w-full h-full rounded-2xl overflow-hidden ring-1 ring-brand-300/30 shadow-[0_50px_100px_-25px_rgba(60,39,9,0.55),0_0_0_1px_rgba(236,197,89,0.15)] animate-[feature3D_11s_ease-in-out_infinite]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <img
                src={IMG.feature}
                alt="Luxury hotel"
                className="w-full h-full object-cover"
                style={{ filter: 'sepia(0.4) saturate(1.2) contrast(1.1) brightness(0.88) hue-rotate(-6deg)' }}
                loading="lazy"
              />
              {/* Warm cinematic wash */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#3c2709]/80 via-[#5d3d10]/25 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-br from-brand-600/15 via-transparent to-stone-900/45 mix-blend-overlay" />
              {/* Grain */}
              <div
                className="absolute inset-0 opacity-[0.18] mix-blend-overlay pointer-events-none"
                style={{
                  backgroundImage:
                    'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27180%27 height=%27180%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27/></filter><rect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/></svg>")',
                }}
              />
              {/* Lamplight edge highlight */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(236,197,89,0.3) 0%, transparent 35%, transparent 65%, rgba(0,0,0,0.4) 100%)',
                }}
              />
              {/* Caption */}
              <div className="absolute bottom-8 left-8 right-8 text-white">
                <div className="text-[10px] uppercase tracking-[0.35em] text-brand-300/90 mb-3">Journey support</div>
                <h2 className="text-4xl md:text-5xl font-serif font-medium leading-tight drop-shadow">
                  Every step - <span className="italic text-brand-200">handled</span>.
                </h2>
              </div>
            </div>

            <style>{`
              @keyframes feature3D {
                0%   { transform: rotateY(-12deg) rotateX(5deg)  translateZ(0); }
                25%  { transform: rotateY(-6deg)  rotateX(2deg)  translateZ(18px); }
                50%  { transform: rotateY(-14deg) rotateX(7deg)  translateZ(8px); }
                75%  { transform: rotateY(-18deg) rotateX(4deg)  translateZ(22px); }
                100% { transform: rotateY(-12deg) rotateX(5deg)  translateZ(0); }
              }
            `}</style>
          </div>

          <div className="space-y-10">
            {[
              { n: '01', title: 'End-to-end orchestration', body: 'From enquiry through invoice. Trips carry state, services, attachments, and a full audit trail - nothing lives in email.' },
              { n: '02', title: 'AI-assisted search', body: 'Gemini-backed flight and hotel search with structured filters. Paste a brief, get a costed itinerary in seconds.' },
              { n: '03', title: 'Live FX & multi-currency', body: 'Every quote is priced in the client\u2019s preferred currency with rates refreshed on-demand. No stale margins.' },
              { n: '04', title: 'Supplier quote parsing', body: 'Drop a PDF or email - Gemini extracts rooms, rates, inclusions, and blackouts straight into the quote engine.' },
            ].map((f, i) => (
              <Reveal key={f.n} delay={i * 120}>
                <div className="flex gap-6 border-l-2 border-slate-200 pl-6 hover:border-brand-600 transition-colors">
                  <div className="text-5xl font-serif text-slate-300 leading-none">{f.n}</div>
                  <div>
                    <h3 className="text-xl font-semibold text-stone-900">{f.title}</h3>
                    <p className="mt-2 text-slate-600 leading-relaxed">{f.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <MountainEdge fromColor="#ffffff" toColor="#faf7f2" />

      {/* ========== ANIMATED ROUTE - scroll-driven ========== */}
      <JourneyRoute />

      {/* ========== STATS - image backdrop (static, no animation) ========== */}
      <section id="stats" className="relative py-24 lg:py-36 text-white overflow-hidden">
        <img
          src={IMG.stats}
          alt="Traveler's map, camera and leather bag"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ filter: 'sepia(0.4) saturate(1.15) contrast(1.05) brightness(0.85) hue-rotate(-6deg)' }}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-stone-900/85 via-stone-900/80 to-stone-900/95" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10">
          <Reveal>
            <div className="text-xs uppercase tracking-[0.25em] text-white/60 mb-6">Trusted in the field</div>
          </Reveal>
          <Reveal delay={100}>
            <h2 className="text-4xl md:text-5xl font-serif font-medium tracking-tight leading-tight max-w-3xl mb-16">
              Built for agencies that close, not just quote.
            </h2>
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 border-t border-white/15 pt-14">
            {[
              { num: 94,  suffix: '%',  label: 'repeat bookings' },
              { num: 89,  suffix: '',   label: 'NPS score' },
              { num: 25,  suffix: '+',  label: 'agents onboard' },
              { num: 2,   prefix: '< ', suffix: 's', label: 'avg quote time' },
            ].map((s, i) => (
              <Reveal key={s.label} delay={i * 100}>
                <div>
                  <div className="text-5xl md:text-6xl font-serif font-medium tracking-tight">
                    <CountUp to={s.num} prefix={s.prefix} suffix={s.suffix} />
                  </div>
                  <div className="mt-3 text-sm text-white/60 uppercase tracking-[0.2em]">{s.label}</div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Marquee logo strip */}
          <div className="mt-20 overflow-hidden">
            <div className="flex gap-14 animate-[marquee_30s_linear_infinite] whitespace-nowrap">
              {[...Array(2)].map((_, dup) => (
                <div key={dup} className="flex gap-14 shrink-0">
                  {['Oceanic Hotels', 'Globe Trotters', 'Aegean Air', 'Monte Carlo DMC', 'Skyline Partners', 'Horizon Cruises'].map((brand) => (
                    <div key={brand + dup} className="text-lg font-serif italic text-white/70">{brand}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========== DESTINATIONS STRIP - auto-scrolling gallery ========== */}
      <DestinationsStrip />

      <MountainEdge fromColor="#faf7f2" toColor="#f0ebe2" />

      {/* ========== TESTIMONIALS ========== */}
      <Testimonials />

      {/* ========== SECURITY - image backdrop ========== */}
      <section id="security" className="relative py-24 lg:py-36 text-white overflow-hidden">
        <ImageReveal
          src={IMG.security}
          alt=""
          parallax={0.1}
          className="absolute inset-0"
          overlay="bg-gradient-to-r from-stone-900/85 via-stone-900/55 to-stone-900/25"
        />
        <RetroFilmOverlay />
        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <Reveal>
              <div className="text-xs uppercase tracking-[0.25em] text-white/50 mb-6">Zero-trust architecture</div>
            </Reveal>
            <Reveal delay={100}>
              <h2 className="text-4xl md:text-5xl font-serif font-medium tracking-tight leading-tight max-w-xl">
                Your data stays <span className="italic text-brand-300">yours</span>.
              </h2>
            </Reveal>
            <Reveal delay={220}>
              <p className="mt-6 text-white/70 leading-relaxed max-w-lg">
                Every request is scoped by organization. JWT access tokens rotate on a 12-hour window,
                refresh on 7 days. Suppliers never see competing agency quotes; clients never see
                supplier cost - by architecture, not by convention.
              </p>
            </Reveal>
            <Reveal delay={340}>
              <ul className="mt-10 space-y-4">
                {['Tenant-isolated queries at the ORM layer',
                  'Role-based access: owner / admin / member / viewer',
                  'Full audit log of every mutation',
                  'Encrypted at rest & in transit (TLS 1.3)',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-white/80">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-brand-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={200}>
            <div className="relative">
              <div className="rounded-2xl bg-white/5 backdrop-blur border border-white/10 p-8">
                <div className="text-xs uppercase tracking-[0.2em] text-white/50 mb-4">Data kill switch</div>
                <div className="font-mono text-xs text-white/70 space-y-1.5">
                  <div><span className="text-emerald-400">$</span> itravelle tenant:isolate --org oceanic</div>
                  <div className="text-white/40">→ scoped 142 trips</div>
                  <div className="text-white/40">→ scoped 38 clients</div>
                  <div className="text-white/40">→ scoped 207 quotes</div>
                  <div><span className="text-emerald-400">$</span> itravelle audit:tail --follow</div>
                  <div className="text-white/40">[2026-04-20 12:14:02] trip.updated by alex@oceanic</div>
                  <div className="text-white/40">[2026-04-20 12:14:18] quote.approved by client_demo</div>
                </div>
              </div>
              <div className="absolute -inset-3 -z-10 bg-gradient-to-br from-brand-500/40 to-transparent blur-3xl rounded-3xl" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ========== DEMO LOGIN ========== */}
      <section id="demo" className="py-24 lg:py-36 bg-[#faf7f2]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <Reveal>
            <div className="text-xs uppercase tracking-[0.25em] text-slate-500 mb-6">Shall we begin?</div>
          </Reveal>
          <Reveal delay={100}>
            <h2 className="text-4xl md:text-5xl font-serif font-medium tracking-tight leading-tight text-stone-900 max-w-3xl">
              Beyond the reach of spreadsheets lies an engine{' '}
              <span className="italic text-brand-700">curated for you</span>.
            </h2>
          </Reveal>
          <Reveal delay={220}>
            <p className="mt-6 text-slate-600 max-w-xl leading-relaxed">
              Pick a role below for a one-click demo login, or register your own organization.
            </p>
          </Reveal>

          <div className="mt-14 grid md:grid-cols-3 gap-5">
            {(Object.keys(DEMO) as Role[]).map((role, i) => (
              <Reveal key={role} delay={i * 140}>
                <RoleCard role={role} busy={busy === role} disabled={busy !== null} onClick={() => quickLogin(role)} />
              </Reveal>
            ))}
          </div>

          {error && (
            <div className="mt-6 max-w-md rounded bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
              {error}
            </div>
          )}

          <Reveal delay={400}>
            <div className="mt-14 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <Link to="/register" className="rounded-full bg-stone-900 text-white px-7 py-3 font-medium hover:bg-stone-800 transition">
                Register an organization →
              </Link>
              <Link to="/login" className="underline underline-offset-4 hover:text-stone-900">
                Or sign in with existing credentials
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ========== CTA BANNER - full-bleed ========== */}
      <section className="relative h-[70vh] min-h-[420px] overflow-hidden">
        <ImageReveal
          src={IMG.cta}
          alt=""
          parallax={0.18}
          className="absolute inset-0"
          overlay="bg-gradient-to-r from-stone-900/70 via-stone-900/40 to-stone-900/20"
        />
        <div className="relative z-10 h-full max-w-7xl mx-auto px-6 lg:px-10 flex flex-col justify-center">
          <Reveal>
            <h2 className="text-4xl md:text-6xl font-serif font-medium tracking-tight leading-[1.05] text-white max-w-3xl">
              Shall we <span className="italic text-brand-200">begin</span>?
            </h2>
          </Reveal>
          <Reveal delay={200}>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/register" className="rounded-full bg-white text-stone-900 px-7 py-3.5 text-sm font-medium hover:bg-brand-50 transition">
                Register an organization →
              </Link>
              <Link to="/login" className="rounded-full bg-white/10 backdrop-blur border border-white/40 text-white px-7 py-3.5 text-sm font-medium hover:bg-white/20 transition">
                Sign in
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ========== FOOTER ========== */}
      <footer id="contact" className="bg-stone-900 text-white/70">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 grid md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 text-white">
              <div className="w-8 h-8 rounded-md bg-white/10 grid place-items-center text-white font-bold text-sm">iT</div>
              <span className="text-lg font-semibold tracking-tight">iTravelle Engine</span>
            </div>
            <p className="mt-4 text-sm max-w-sm leading-relaxed">
              The B2B travel engine for agencies, suppliers, and clients. Quote, orchestrate, close.
            </p>
          </div>
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-white/40 mb-4">Platform</div>
            <ul className="space-y-2 text-sm">
              <li><a href="#about" className="hover:text-white">About</a></li>
              <li><a href="#features" className="hover:text-white">Features</a></li>
              <li><a href="#security" className="hover:text-white">Security</a></li>
            </ul>
          </div>
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-white/40 mb-4">Account</div>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-white">Sign in</Link></li>
              <li><Link to="/register" className="hover:text-white">Register</Link></li>
              <li><a href="#demo" className="hover:text-white">Demo logins</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-white/40">
            <div>© 2026 iTravelle Engine. All rights reserved.</div>
            <div className="flex gap-6">
              <a href="#" className="hover:text-white/80">Privacy</a>
              <a href="#" className="hover:text-white/80">Terms</a>
              <a href="#" className="hover:text-white/80">Status</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* ---------- Hero emblem (matches splash: drawing circle + orbit + monogram) ---------- */
function HeroEmblem() {
  return (
    <div className="relative w-14 h-14 md:w-16 md:h-16 shrink-0">
      <div className="absolute inset-0 rounded-full bg-white/15 blur-2xl" />
      <svg viewBox="0 0 120 120" className="relative w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="emblemGradHero" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f4db87" />
            <stop offset="100%" stopColor="#c9901c" />
          </linearGradient>
          <filter id="emblemGlowHero" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx="60" cy="60" r="54"
          fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" strokeDasharray="2 6"
          style={{ transformOrigin: '60px 60px', animation: 'spinSlow 14s linear infinite' }}
        />
        <circle
          cx="60" cy="60" r="44"
          fill="none" stroke="url(#emblemGradHero)" strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray="276.5" strokeDashoffset="276.5"
          style={{ animation: 'drawCircle 1.8s cubic-bezier(0.2,0.8,0.2,1) 0.2s forwards' }}
          filter="url(#emblemGlowHero)"
        />
        <g style={{ transformOrigin: '60px 60px', animation: 'spinSlow 6s linear infinite' }}>
          <circle cx="60" cy="16" r="3" fill="#f4db87" />
        </g>
        <g style={{ animation: 'fadeUp 0.8s ease-out 1.4s both' }}>
          <text
            x="60" y="72" textAnchor="middle"
            fontFamily="Fraunces, Georgia, serif" fontSize="34" fontWeight="500" fontStyle="italic"
            fill="white"
          >
            iT
          </text>
        </g>
      </svg>
    </div>
  )
}

/* ---------- Animated journey route (scroll-driven SVG path) ---------- */
const ROUTE_D = 'M 60 340 Q 220 -10 400 160 T 760 240 T 1140 80'
const WAYPOINTS = [
  { x: 60,   y: 340, label: 'Enquiry',  at: 0.00 },
  { x: 400,  y: 160, label: 'Quote',    at: 0.35 },
  { x: 760,  y: 240, label: 'Approve',  at: 0.68 },
  { x: 1140, y: 80,  label: 'Travel',   at: 1.00 },
]

function JourneyRoute() {
  const sectionRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const [pathLen, setPathLen] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (pathRef.current) setPathLen(pathRef.current.getTotalLength())
  }, [])

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      // Start drawing when section top hits 80% of viewport; finish when section bottom leaves 20%.
      const start = vh * 0.8
      const end = -rect.height + vh * 0.2
      const travelled = start - rect.top
      const total = start - end
      setProgress(Math.max(0, Math.min(1, travelled / total)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Plane position + heading along the drawn tip of the path
  let plane: { x: number; y: number; angle: number } | null = null
  if (pathRef.current && pathLen > 0 && progress > 0) {
    const here = pathRef.current.getPointAtLength(pathLen * progress)
    const ahead = pathRef.current.getPointAtLength(Math.min(pathLen, pathLen * progress + 2))
    plane = {
      x: here.x,
      y: here.y,
      angle: (Math.atan2(ahead.y - here.y, ahead.x - here.x) * 180) / Math.PI,
    }
  }

  return (
    <section ref={sectionRef} className="relative py-28 lg:py-36 bg-[#faf7f2] overflow-hidden">
      {/* Subtle dotted motion backdrop */}
      <div
        className="absolute inset-0 opacity-[0.35] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />
      <div className="relative max-w-7xl mx-auto px-6 lg:px-10">
        <Reveal>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-500 mb-6">Your journey, in motion</div>
        </Reveal>
        <Reveal delay={100}>
          <h2 className="text-4xl md:text-5xl font-serif font-medium tracking-tight leading-tight text-stone-900 max-w-3xl">
            From enquiry to arrival - <span className="italic text-brand-700">one path</span>.
          </h2>
        </Reveal>
        <Reveal delay={220}>
          <p className="mt-6 text-slate-600 max-w-xl leading-relaxed">
            Every trip follows the same four-stage flight plan. Scroll to watch the route unfold.
          </p>
        </Reveal>

        <div className="mt-16 relative">
          <svg viewBox="0 0 1200 400" className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e2ac36" />
                <stop offset="60%" stopColor="#c9901c" />
                <stop offset="100%" stopColor="#855812" />
              </linearGradient>
              <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Ghost / dashed underlying path */}
            <path d={ROUTE_D} fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />

            {/* Active route - drawn by scroll */}
            <path
              ref={pathRef}
              d={ROUTE_D}
              fill="none"
              stroke="url(#routeGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={pathLen || 0}
              strokeDashoffset={(pathLen || 0) * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 120ms linear' }}
              filter="url(#glow)"
            />

            {/* Waypoint markers */}
            {WAYPOINTS.map((w) => {
              const active = progress >= w.at - 0.02
              return (
                <g key={w.label}>
                  {/* Outer halo when active */}
                  <circle
                    cx={w.x}
                    cy={w.y}
                    r={active ? 22 : 0}
                    fill="#c9901c"
                    opacity="0.15"
                    style={{ transition: 'r 500ms cubic-bezier(0.2,0.8,0.2,1)' }}
                  />
                  <circle
                    cx={w.x}
                    cy={w.y}
                    r="10"
                    fill={active ? '#855812' : '#e2e8f0'}
                    stroke={active ? '#fff' : '#cbd5e1'}
                    strokeWidth="2"
                    style={{ transition: 'fill 500ms, stroke 500ms' }}
                  />
                  <text
                    x={w.x}
                    y={w.y - 28}
                    textAnchor="middle"
                    fontSize="15"
                    fontFamily="Inter, system-ui, sans-serif"
                    fontWeight="600"
                    fill={active ? '#1c1917' : '#94a3b8'}
                    style={{ transition: 'fill 500ms' }}
                  >
                    {w.label}
                  </text>
                </g>
              )
            })}

            {/* Plane marker riding the tip */}
            {plane && progress > 0.01 && progress < 0.999 && (
              <g transform={`translate(${plane.x}, ${plane.y}) rotate(${plane.angle})`}>
                <circle r="18" fill="#c9901c" opacity="0.2" />
                <circle r="10" fill="#c9901c" opacity="0.35" />
                <polygon points="-10,-6 14,0 -10,6 -4,0" fill="#855812" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
              </g>
            )}
          </svg>

          {/* Small stage descriptors below */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: 'Enquiry',  body: 'Brief in - destination, dates, guests, budget.', at: 0.0 },
              { label: 'Quote',    body: 'AI search + supplier parsing yields a costed itinerary.', at: 0.35 },
              { label: 'Approve',  body: 'Branded, shareable proposal. One click to lock in.', at: 0.68 },
              { label: 'Travel',   body: 'Orchestrated bookings, live updates, full audit trail.', at: 1.0 },
            ].map((s) => {
              const active = progress >= s.at - 0.02
              return (
                <div
                  key={s.label}
                  className={`transition-all duration-700 ${active ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-2'}`}
                >
                  <div className={`text-xs uppercase tracking-[0.2em] mb-2 ${active ? 'text-brand-700' : 'text-slate-400'}`}>
                    {s.label}
                  </div>
                  <div className={`text-sm leading-relaxed ${active ? 'text-slate-700' : 'text-slate-400'}`}>
                    {s.body}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Hero floating photo collage (right side of hero) ---------- */
function HeroCollage() {
  return (
    <div className="relative w-full h-full">
      {/* Back card - largest, rotated slightly */}
      <div className="absolute top-0 right-0 w-[70%] h-[70%] rounded-2xl overflow-hidden shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10 rotate-[5deg] animate-[floatA_8s_ease-in-out_infinite] origin-bottom-left">
        <img src={IMG.collage1} alt="Luxury resort" className="w-full h-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/30 to-transparent" />
        <div className="absolute bottom-3 left-4 text-white text-xs uppercase tracking-[0.25em]">Resort</div>
      </div>
      {/* Middle card - retro cinematic luxury restaurant in 3D */}
      <div
        className="absolute top-[25%] left-0 w-[55%] h-[55%]"
        style={{ perspective: '1200px' }}
      >
        <div
          className="relative w-full h-full rounded-2xl overflow-hidden ring-1 ring-brand-300/30 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.75),0_0_0_1px_rgba(236,197,89,0.15)] animate-[card3D_10s_ease-in-out_infinite]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <img
            src={IMG.collage2}
            alt="Luxury hotel"
            className="w-full h-full object-cover"
            style={{ filter: 'sepia(0.35) saturate(1.15) contrast(1.08) brightness(0.92) hue-rotate(-6deg)' }}
            loading="lazy"
          />
          {/* Warm cinematic wash */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#3c2709]/70 via-[#5d3d10]/20 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-br from-brand-600/15 via-transparent to-stone-900/40 mix-blend-overlay" />
          {/* Grain */}
          <div
            className="absolute inset-0 opacity-[0.18] mix-blend-overlay pointer-events-none"
            style={{
              backgroundImage:
                'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27/></filter><rect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/></svg>")',
            }}
          />
          {/* Inner depth highlight - simulates light catching a raised edge */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(236,197,89,0.25) 0%, transparent 35%, transparent 65%, rgba(0,0,0,0.35) 100%)',
            }}
          />
          <div className="absolute bottom-3 left-4 text-brand-100 text-[11px] uppercase tracking-[0.3em] drop-shadow">
            Maison · Hotel
          </div>
        </div>
      </div>
      {/* Front card - smallest, pops forward */}
      <div className="absolute bottom-0 right-[10%] w-[48%] h-[48%] rounded-2xl overflow-hidden shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/20 rotate-[3deg] animate-[floatC_7s_ease-in-out_infinite] origin-top-left">
        <img src={IMG.collage3} alt="Tropical resort" className="w-full h-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/30 to-transparent" />
        <div className="absolute bottom-3 left-4 text-white text-xs uppercase tracking-[0.25em]">Villa</div>
      </div>

      <style>{`
        @keyframes floatA {
          0%, 100% { transform: translate(0, 0) rotate(5deg); }
          50%      { transform: translate(-8px, -14px) rotate(6deg); }
        }
        @keyframes floatB {
          0%, 100% { transform: translate(0, 0) rotate(-6deg); }
          50%      { transform: translate(10px, 10px) rotate(-4deg); }
        }
        @keyframes card3D {
          0%   { transform: rotateY(-18deg) rotateX(8deg)  translateZ(0); }
          25%  { transform: rotateY(-10deg) rotateX(4deg)  translateZ(20px); }
          50%  { transform: rotateY(-18deg) rotateX(10deg) translateZ(10px); }
          75%  { transform: rotateY(-24deg) rotateX(6deg)  translateZ(25px); }
          100% { transform: rotateY(-18deg) rotateX(8deg)  translateZ(0); }
        }
        @keyframes floatC {
          0%, 100% { transform: translate(0, 0) rotate(3deg); }
          50%      { transform: translate(-6px, 8px) rotate(2deg); }
        }
      `}</style>
    </div>
  )
}

/* ---------- Destinations auto-scrolling gallery ---------- */
function DestinationsStrip() {
  const destinations = [
    { name: 'Paris',      img: IMG.dest1 },
    { name: 'Dubai',      img: IMG.dest2 },
    { name: 'Bali',       img: IMG.dest3 },
    { name: 'Tulum',      img: IMG.dest4 },
    { name: 'Maldives',   img: IMG.dest5 },
    { name: 'New York',   img: IMG.dest6 },
    { name: 'Tokyo',      img: IMG.dest7 },
    { name: 'Reykjavik',  img: IMG.dest8 },
  ]
  return (
    <section className="py-24 lg:py-32 bg-[#faf7f2] overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 mb-12">
        <Reveal>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-500 mb-6">Destinations on deck</div>
        </Reveal>
        <Reveal delay={100}>
          <h2 className="text-4xl md:text-5xl font-serif font-medium tracking-tight leading-tight text-stone-900 max-w-3xl">
            From high streets to <span className="italic text-brand-700">hidden coves</span>.
          </h2>
        </Reveal>
      </div>

      <div className="relative">
        {/* Gradient fades on the edges */}
        <div className="absolute inset-y-0 left-0 w-32 z-10 bg-gradient-to-r from-[#faf7f2] to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-32 z-10 bg-gradient-to-l from-[#faf7f2] to-transparent pointer-events-none" />

        <div className="flex gap-6 whitespace-nowrap animate-[marquee_38s_linear_infinite]">
          {[...Array(2)].map((_, dup) => (
            <div key={dup} className="flex gap-6 shrink-0">
              {destinations.map((d) => (
                <figure
                  key={d.name + dup}
                  className="relative w-[300px] md:w-[360px] h-[440px] rounded-2xl overflow-hidden shrink-0 shadow-lg ring-1 ring-slate-200"
                >
                  <img src={d.img} alt={d.name} loading="lazy" className="w-full h-full object-cover hover:scale-110 transition-transform duration-[1800ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-900/80 via-stone-900/10 to-transparent" />
                  <figcaption className="absolute bottom-5 left-6 right-6">
                    <div className="text-xs uppercase tracking-[0.3em] text-white/70 mb-1">Destination</div>
                    <div className="text-2xl font-serif text-white">{d.name}</div>
                  </figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- Count-up number (animates on scroll into view) ---------- */
function CountUp({ to, suffix = '', prefix = '', duration = 1800 }: { to: number; suffix?: string; prefix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [val, setVal] = useState(0)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { setStarted(true); io.disconnect() } }),
      { threshold: 0.3 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!started) return
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setVal(to * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [started, to, duration])

  const isDecimal = to % 1 !== 0
  const formatted = isDecimal ? val.toFixed(1) : Math.round(val).toString()
  return <span ref={ref}>{prefix}{formatted}{suffix}</span>
}

/* ---------- Role card with real photo ---------- */
function RoleCard({
  role, busy, disabled, onClick,
}: {
  role: Role; busy: boolean; disabled: boolean; onClick: () => void
}) {
  const { label, blurb, img } = DEMO[role]
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="group text-left rounded-2xl bg-white border border-slate-200 overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-700 disabled:opacity-60 disabled:cursor-wait w-full"
    >
      <div className="h-44 relative overflow-hidden">
        <img
          src={img}
          alt={label}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1600ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/70 via-stone-900/10 to-transparent" />
        <div className="absolute bottom-4 left-5 text-xs uppercase tracking-[0.25em] text-white">{role}</div>
      </div>
      <div className="p-7">
        <div className="text-xl font-serif font-medium text-stone-900">Login as {label}</div>
        <div className="mt-2 text-sm text-slate-600 leading-relaxed">{blurb}</div>
        <div className="mt-6 text-sm font-medium text-stone-900 inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all">
          {busy ? 'Signing in…' : 'Continue'} <span>→</span>
        </div>
      </div>
    </button>
  )
}

/* ---------- Testimonials carousel with image backdrop ---------- */
const QUOTES = [
  { q: 'The PDF parser alone cut our quote turnaround from hours to minutes. The audit log is what kept our finance team onboard.', who: 'Mira S.', role: 'Head of Operations, Globe Trotters' },
  { q: 'We onboarded twelve suppliers in a week. Having the agency and supplier side in the same engine is the trick nobody else does.', who: 'Daniyal R.', role: 'Founder, Horizon Cruises' },
  { q: 'Multi-currency quotes priced in real time was the deal-breaker for our GCC corporate line. iTravelle just handles it.', who: 'Lena M.', role: 'Corporate Travel Director, Skyline Partners' },
]

function Testimonials() {
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % QUOTES.length), 6500)
    return () => clearInterval(t)
  }, [])

  return (
    <section className="relative py-24 lg:py-36 overflow-hidden bg-[#faf7f2]">
      <div className="relative max-w-5xl mx-auto px-6 lg:px-10">
        <Reveal>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-500 mb-6">In their words</div>
        </Reveal>
        <Reveal delay={120}>
          <div className="relative min-h-[220px]">
            {QUOTES.map((t, i) => (
              <blockquote
                key={t.who}
                className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
                  i === idx ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
                }`}
              >
                <p className="text-2xl md:text-3xl font-serif font-medium leading-snug text-stone-900">
                  “{t.q}”
                </p>
                <footer className="mt-8 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-stone-800 to-slate-600 grid place-items-center text-white font-serif">
                    {t.who[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-stone-900">{t.who}</div>
                    <div className="text-xs text-slate-500">{t.role}</div>
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </Reveal>
        <div className="mt-10 flex gap-2">
          {QUOTES.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              aria-label={`Testimonial ${i + 1}`}
              className={`h-1 rounded-full transition-all ${
                i === idx ? 'w-10 bg-stone-900' : 'w-4 bg-slate-400/50 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
