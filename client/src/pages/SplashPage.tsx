import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Cinematic infinity-pool resort imagery (Unsplash, free licence)
const BG = 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=2400&q=90'
const BG_ALT = 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=2400&q=90'

const TITLE = 'iTravelle'
const SUB = 'B2B Travel Engine'

export default function SplashPage() {
  const navigate = useNavigate()
  const { access } = useAuth()
  const [fadeOut, setFadeOut] = useState(false)

  useEffect(() => {
    const fade = setTimeout(() => setFadeOut(true), 2400)
    const go = setTimeout(() => navigate(access ? '/' : '/landing', { replace: true }), 2900)
    return () => {
      clearTimeout(fade)
      clearTimeout(go)
    }
  }, [navigate, access])

  return (
    <div
      className={`fixed inset-0 overflow-hidden bg-stone-900 text-white transition-opacity duration-500 ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* ---------- Layered resort background ---------- */}
      <img
        src={BG}
        alt=""
        className="absolute inset-0 w-full h-full object-cover animate-[slowZoom_3.2s_cubic-bezier(0.2,0.8,0.2,1)_both]"
      />
      <img
        src={BG_ALT}
        alt=""
        className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-40 animate-[slowZoom_3.6s_cubic-bezier(0.2,0.8,0.2,1)_0.2s_both]"
      />
      {/* Gradient overlays for depth + text legibility */}
      <div className="absolute inset-0 bg-gradient-to-b from-stone-900/30 via-stone-900/10 to-stone-900/70" />
      <div className="absolute inset-0 bg-gradient-to-br from-brand-900/40 via-transparent to-stone-900/60" />
      {/* Cinematic letterbox vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.55)_100%)]" />
      {/* Subtle grain */}
      <div
        className="absolute inset-0 opacity-[0.08] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage:
            'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27120%27 height=%27120%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27/></filter><rect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/></svg>")',
        }}
      />

      {/* ---------- Centerpiece ---------- */}
      <div className="relative z-10 h-full w-full grid place-items-center px-6">
        <div className="flex flex-col items-center gap-8">
          {/* Animated SVG emblem */}
          <div className="relative">
            {/* Pulsing halo */}
            <div className="absolute inset-0 rounded-full bg-white/10 blur-3xl animate-[halo_3s_ease-in-out_infinite]" />
            <svg
              width="120"
              height="120"
              viewBox="0 0 120 120"
              className="relative"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="emblemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ecc559" />
                  <stop offset="100%" stopColor="#855812" />
                </linearGradient>
                <filter id="emblemGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Outer rotating ring (dashed) */}
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1"
                strokeDasharray="2 6"
                className="origin-center animate-[spin_14s_linear_infinite]"
                style={{ transformOrigin: '60px 60px' }}
              />
              {/* Main circle - draws in */}
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="url(#emblemGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="276.5"
                strokeDashoffset="276.5"
                className="animate-[drawCircle_1.8s_cubic-bezier(0.2,0.8,0.2,1)_0.2s_forwards]"
                filter="url(#emblemGlow)"
              />
              {/* Orbiting dot */}
              <g className="origin-center animate-[spin_6s_linear_infinite]" style={{ transformOrigin: '60px 60px' }}>
                <circle cx="60" cy="16" r="3" fill="#ecc559" />
              </g>
              {/* Inner "iT" monogram - fades in last */}
              <g className="animate-[fadeIn_0.8s_ease-out_1.4s_both]">
                <text
                  x="60"
                  y="72"
                  textAnchor="middle"
                  fontFamily="Fraunces, Georgia, serif"
                  fontSize="34"
                  fontWeight="500"
                  fontStyle="italic"
                  fill="white"
                >
                  iT
                </text>
              </g>
            </svg>
          </div>

          {/* Animated wordmark - letter stagger */}
          <div className="text-center">
            <h1 className="text-5xl md:text-6xl font-serif font-medium tracking-tight text-white flex justify-center overflow-hidden">
              {TITLE.split('').map((ch, i) => (
                <span
                  key={i}
                  className="inline-block animate-[letterUp_0.9s_cubic-bezier(0.2,0.8,0.2,1)_both]"
                  style={{ animationDelay: `${1.5 + i * 0.07}s` }}
                >
                  {ch}
                </span>
              ))}
            </h1>
            <div
              className="mt-3 text-xs md:text-sm uppercase tracking-[0.45em] text-white/70 animate-[fadeUp_1s_ease-out_2.3s_both]"
            >
              {SUB}
            </div>
          </div>

          {/* Loading dots */}
          <div className="mt-6 flex gap-2 animate-[fadeIn_0.8s_ease-out_2.5s_both]">
            <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-[dot_1.2s_ease-in-out_infinite]" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-[dot_1.2s_ease-in-out_0.2s_infinite]" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-[dot_1.2s_ease-in-out_0.4s_infinite]" />
          </div>
        </div>
      </div>

      {/* Bottom tagline */}
      <div className="absolute bottom-8 inset-x-0 text-center text-[11px] uppercase tracking-[0.4em] text-white/50 animate-[fadeUp_1s_ease-out_2.7s_both] leading-[1.8]">
        With you at every
        <br />
        horizon
      </div>

      <style>{`
        @keyframes slowZoom {
          from { transform: scale(1.18); opacity: 0; }
          to   { transform: scale(1);    opacity: 1; }
        }
        @keyframes drawCircle {
          to { stroke-dashoffset: 0; }
        }
        @keyframes halo {
          0%, 100% { transform: scale(1);   opacity: 0.35; }
          50%      { transform: scale(1.2); opacity: 0.7; }
        }
        @keyframes letterUp {
          from { opacity: 0; transform: translateY(110%); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes dot {
          0%, 80%, 100% { opacity: 0.35; transform: scale(0.8); }
          40%           { opacity: 1;    transform: scale(1.15); }
        }
      `}</style>
    </div>
  )
}
