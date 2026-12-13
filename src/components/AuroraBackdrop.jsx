// Fixed, non-interactive aurora behind the whole app. Pure CSS animation; paused for reduced motion / low-stim.
const BLOBS = [
  { color: 'rgba(167, 139, 250, 0.40)', size: 520, top: '-12%', left: '-18%', dur: 52 },
  { color: 'rgba(125, 211, 252, 0.28)', size: 460, top: '28%', left: '55%', dur: 61 },
  { color: 'rgba(249, 168, 212, 0.26)', size: 420, top: '68%', left: '-10%', dur: 47 },
  { color: 'rgba(252, 211, 77, 0.14)', size: 360, top: '82%', left: '62%', dur: 58 },
]

export default function AuroraBackdrop() {
  return (
    <div aria-hidden="true" style={styles.wrap}>
      <style>{`
        @keyframes aurora-drift {
          0%   { transform: translate3d(0, 0, 0) scale(1); }
          33%  { transform: translate3d(6vw, -4vh, 0) scale(1.08); }
          66%  { transform: translate3d(-5vw, 5vh, 0) scale(0.95); }
          100% { transform: translate3d(0, 0, 0) scale(1); }
        }
        :root[data-stim="low"] .aurora-blob { animation: none !important; opacity: 0.6; }
      `}</style>
      {BLOBS.map((b, i) => (
        <div
          key={i}
          className="aurora-blob"
          style={{
            position: 'absolute',
            top: b.top,
            left: b.left,
            width: `${b.size}px`,
            height: `${b.size}px`,
            borderRadius: '50%',
            background: `radial-gradient(circle at 50% 50%, ${b.color} 0%, transparent 68%)`,
            filter: 'blur(40px)',
            animation: `aurora-drift ${b.dur}s ease-in-out ${i * -9}s infinite`,
          }}
        />
      ))}
      <div style={styles.grain} />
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
  },
  // very faint vignette so the edges stay dark and text stays readable
  grain: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(ellipse at 50% 40%, transparent 0%, rgba(6, 6, 12, 0.55) 80%)',
  },
}
