/* ===========================================================
 * AuthBackdrop - still cinematic backdrop
 * Shared by Login + Register pages. No animation / no blinking.
 * =========================================================== */

const BG = 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=2400&q=90'

export default function AuthBackdrop() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-stone-900" aria-hidden>
      <img
        src={BG}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          filter: 'sepia(0.5) saturate(1.1) contrast(1.05) brightness(0.85) hue-rotate(-8deg)',
        }}
      />

      {/* Warm gold tint wash (brand-coherent) */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-900/40 via-transparent to-stone-900/70" />

      {/* Letterbox vignette (cinematic, static) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.65)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-[8vh] bg-gradient-to-b from-black/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[8vh] bg-gradient-to-t from-black/80 to-transparent" />

      {/* Static film grain (no animation) */}
      <div
        className="absolute inset-0 opacity-[0.12] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage:
            'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27200%27 height=%27200%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27 numOctaves=%272%27/></filter><rect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/></svg>")',
        }}
      />
    </div>
  )
}
