// Fixed pastel mist behind the whole app: glowing orbs + faint halftone dots.
// Dusk swaps to deep indigo glows. Still for reduced motion / low-stim.
const BLOBS = [
  { dawn: 'rgba(201, 210, 246, 0.95)', dusk: 'rgba(109, 92, 255, 0.40)', size: 620, top: '-14%', left: '-20%', dur: 56 },
  { dawn: 'rgba(247, 205, 230, 0.85)', dusk: 'rgba(247, 168, 224, 0.22)', size: 520, top: '30%', left: '52%', dur: 64 },
  { dawn: 'rgba(207, 233, 251, 0.95)', dusk: 'rgba(62, 197, 255, 0.22)', size: 560, top: '66%', left: '-14%', dur: 49 },
  { dawn: 'rgba(217, 205, 248, 0.90)', dusk: 'rgba(122, 245, 196, 0.12)', size: 440, top: '84%', left: '58%', dur: 60 },
]

export default function AuroraBackdrop() {
  return (
    <div aria-hidden="true" style={styles.wrap}>
      <style>{`
        @keyframes aurora-drift {
          0%   { transform: translate3d(0, 0, 0) scale(1); }
          33%  { transform: translate3d(5vw, -4vh, 0) scale(1.06); }
          66%  { transform: translate3d(-4vw, 5vh, 0) scale(0.96); }
          100% { transform: translate3d(0, 0, 0) scale(1); }
        }
        .aurora-blob { transition: background 800ms ease; }
        ${BLOBS.map((b, i) => `
          .aurora-blob-${i} { background: radial-gradient(circle, ${b.dawn} 0%, transparent 66%); }
          :root[data-theme="dusk"] .aurora-blob-${i} { background: radial-gradient(circle, ${b.dusk} 0%, transparent 66%); }
        `).join('')}
        .aurora-dots {
          background-image: radial-gradient(rgba(90, 100, 170, 0.10) 1px, transparent 1.2px);
          background-size: 5px 5px;
          mask-image: radial-gradient(ellipse at 50% 45%, #000 0%, transparent 70%);
          -webkit-mask-image: radial-gradient(ellipse at 50% 45%, #000 0%, transparent 70%);
        }
        :root[data-theme="dusk"] .aurora-dots { opacity: 0.35; }
        :root[data-stim="low"] .aurora-blob { animation: none !important; }
      `}</style>
      {BLOBS.map((b, i) => (
        <div
          key={i}
          className={`aurora-blob aurora-blob-${i}`}
          style={{
            position: 'absolute',
            top: b.top,
            left: b.left,
            width: `${b.size}px`,
            height: `${b.size}px`,
            borderRadius: '50%',
            filter: 'blur(48px)',
            animation: `aurora-drift ${b.dur}s ease-in-out ${i * -11}s infinite`,
          }}
        />
      ))}
      <div className="aurora-dots" style={{ position: 'absolute', inset: 0 }} />
    </div>
  )
}

const styles = {
  wrap: {
    position: 'fixed',
    inset: 0,
    zIndex: -1,
    overflow: 'hidden',
    pointerEvents: 'none',
    backgroundColor: 'var(--bg-canvas)',
    transition: 'background-color 600ms ease',
  },
}
