import { TYPE_INFO } from '@/lib/questions';

const MAX = 18;
// 화면 좌표 기준 방향: I-R 좌상, O-R 우상, O-S 우하, I-S 좌하
const DIRS = { IR: [-1, -1], OR: [1, -1], OS: [1, 1], IS: [-1, 1] };

export default function Radar({ counts, size = 320 }) {
  const c = 200, R = 140;
  const pt = (t, v) => {
    const [dx, dy] = DIRS[t];
    const r = (v / MAX) * R;
    return [c + (dx * r) / Math.SQRT2, c + (dy * r) / Math.SQRT2];
  };
  const poly = ['IR', 'OR', 'OS', 'IS'].map((t) => pt(t, counts[t] || 0).join(',')).join(' ');
  const lab = (t) => {
    const [dx, dy] = DIRS[t];
    return [c + dx * (R / Math.SQRT2 + 22), c + dy * (R / Math.SQRT2 + 22)];
  };
  return (
    <svg viewBox="0 0 400 400" width={size} height={size} role="img"
      aria-label={`스피치 유형 차트: O-R ${counts.OR}, O-S ${counts.OS}, I-S ${counts.IS}, I-R ${counts.IR}`}
      style={{ maxWidth: '100%', height: 'auto' }}>
      {[5, 10, 15].map((v) => (
        <g key={v}>
          <circle cx={c} cy={c} r={(v / MAX) * R} fill="none" stroke="#c9d3df" strokeWidth={v === 10 ? 1.6 : 1} />
          <text x={c + 4} y={c - (v / MAX) * R - 3} fontSize="10" fill="#8a97a6">{v}</text>
        </g>
      ))}
      <line x1={c - R - 10} y1={c} x2={c + R + 10} y2={c} stroke="#dbe2ea" />
      <line x1={c} y1={c - R - 10} x2={c} y2={c + R + 10} stroke="#dbe2ea" />
      {Object.keys(DIRS).map((t) => {
        const [x, y] = pt(t, MAX);
        return <line key={t} x1={c} y1={c} x2={x} y2={y} stroke="#e6ebf1" strokeDasharray="3 3" />;
      })}
      <text x={c} y={c - R - 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="#4b5563">이성적</text>
      <text x={c} y={c + R + 28} textAnchor="middle" fontSize="13" fontWeight="700" fill="#4b5563">감성적</text>
      <text x="6" y={c - 7} textAnchor="start" fontSize="13" fontWeight="700" fill="#4b5563">내향적</text>
      <text x="394" y={c - 7} textAnchor="end" fontSize="13" fontWeight="700" fill="#4b5563">외향적</text>
      <polygon points={poly} fill="rgba(62,142,222,0.22)" stroke="#2f7fd1" strokeWidth="2.5" strokeLinejoin="round" />
      {Object.keys(DIRS).map((t) => {
        const [x, y] = pt(t, counts[t] || 0);
        const [lx, ly] = lab(t);
        return (
          <g key={t}>
            <circle cx={x} cy={y} r="4.5" fill={TYPE_INFO[t].color} stroke="#fff" strokeWidth="1.5" />
            <text x={lx} y={ly} textAnchor="middle" fontSize="14" fontWeight="800" fill={TYPE_INFO[t].color}>
              {TYPE_INFO[t].code}
            </text>
            <text x={lx} y={ly + 16} textAnchor="middle" fontSize="12" fill="#374151">{counts[t] || 0}개</text>
          </g>
        );
      })}
    </svg>
  );
}
