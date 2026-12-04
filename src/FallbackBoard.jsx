// Lightweight 2.5D fallback for machines without GPU acceleration.
const clamp = (v) => Math.min(1, Math.max(0, v))
const range = (p, a, b) => clamp((p - a) / (b - a))

const TRACES = [
  'M60 90 H180 V150 H260', 'M60 130 H140 V230 H220', 'M300 60 V120 H380', 'M420 80 H520 V160',
  'M540 200 H460 V260 H380', 'M100 300 H200 V250', 'M240 320 V270 H330', 'M560 300 H480 V340',
  'M330 150 H440', 'M160 190 H280', 'M520 240 V300', 'M80 220 V300',
]
const CAPS = [[470, 110], [500, 110], [140, 290], [175, 290], [520, 280]]
const RES = [[360, 240], [390, 240], [420, 240], [360, 265], [390, 265], [420, 265]]

export default function FallbackBoard({ progress: p }) {
  const tr = range(p, 0.1, 0.35)
  const comp = range(p, 0.38, 0.55)
  const ctrl = range(p, 0.6, 0.78)
  const glow = range(p, 0.86, 1)
  return (
    <svg className="fallback" viewBox="0 0 620 400" role="img" aria-label="Placa eletrônica ilustrada">
      <g transform="translate(310 200) skewX(-12) scale(0.92) translate(-310 -200)">
        <rect x="30" y="30" width="560" height="340" rx="10" fill="#173a12" stroke="#79D900" strokeOpacity={0.3 + glow * 0.3} />
        {[[50, 50], [570, 50], [50, 350], [570, 350]].map(([x, y]) => <circle key={x + '' + y} cx={x} cy={y} r="7" fill="none" stroke="#A6ADB2" strokeWidth="3" />)}
        {TRACES.map((d, i) => (
          <path key={d} d={d} pathLength="1" fill="none" stroke={glow > 0 ? '#79D900' : '#3f7f22'} strokeOpacity={0.6 + glow * 0.4} strokeWidth="3"
            strokeDasharray="1" strokeDashoffset={1 - clamp(tr * 1.6 - i * 0.05)} />
        ))}
        <g opacity={comp} transform={`translate(0 ${(1 - comp) * -20})`}>
          {CAPS.map(([x, y]) => <g key={x + '' + y}><circle cx={x} cy={y} r="13" fill="#1d2a22" stroke="#A6ADB2" strokeWidth="2" /><circle cx={x} cy={y} r="5" fill="#A6ADB2" /></g>)}
          {RES.map(([x, y]) => <rect key={x + '' + y} x={x} y={y} width="20" height="10" rx="2" fill="#2c3236" stroke="#A6ADB2" />)}
        </g>
        <g opacity={ctrl} transform={`translate(0 ${(1 - ctrl) * -24})`}>
          <rect x="260" y="130" width="90" height="90" rx="4" fill="#15181a" stroke="#A6ADB2" strokeDasharray="3 3" strokeWidth="6" />
          <rect x="268" y="138" width="74" height="74" rx="3" fill="#15181a" />
          <rect x="140" y="80" width="60" height="40" rx="3" fill="#15181a" stroke="#A6ADB2" strokeDasharray="2 3" strokeWidth="4" />
          <rect x="40" y="110" width="20" height="160" fill="#15181a" />
          <rect x="230" y="34" width="130" height="28" rx="3" fill="#245C15" />
          <rect x="560" y="170" width="28" height="60" fill="#A6ADB2" />
          <rect x="300" y="190" width="10" height="6" fill="#79D900" opacity={0.2 + glow * 0.8} />
        </g>
      </g>
    </svg>
  )
}
