import type { Project } from '../data/projects';

/**
 * Original voxel-style SVG artwork for projects without screenshots yet.
 * Drawn from scratch for BlockAtlas — no game assets.
 * `variant` shifts the viewpoint so a project page can show a small gallery.
 */
export default function Scene({ p, variant = 0, className }: { p: Project; variant?: number; className?: string }) {
  const h = p.hue + variant * 18;
  const sky = `hsl(${h} 80% ${78 - variant * 6}%)`;
  const sky2 = `hsl(${h + 40} 70% ${58 - variant * 5}%)`;
  const ground = `hsl(${110 + variant * 10} 45% 42%)`;
  const groundDark = `hsl(${110 + variant * 10} 45% 32%)`;
  const shift = variant * 26;
  const id = `${p.id}-${variant}`;
  return (
    <svg className={className} viewBox="0 0 400 240" role="img" aria-label={`Voxel artwork of ${p.title}`} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky} />
          <stop offset="1" stopColor={sky2} />
        </linearGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#sky-${id})`} />
      <circle cx={330 - shift} cy="42" r="22" fill="#ffe9a8" />
      <g fill="#ffffff" opacity="0.9">
        <rect x={30 + shift} y="34" width="74" height="18" rx="9" />
        <rect x={250 - shift} y="66" width="58" height="14" rx="7" />
      </g>
      {/* floating island base */}
      <polygon points="40,168 360,168 300,222 200,238 100,222" fill="#8a5a34" />
      <polygon points="40,168 360,168 344,184 56,184" fill="#6d4525" />
      <rect x="36" y="150" width="328" height="20" rx="6" fill={ground} />
      <rect x="36" y="164" width="328" height="6" fill={groundDark} />
      {p.scene === 'windmill' && (
        <g>
          {[90, 185, 280].map((x, i) => (
            <g key={x} transform={`translate(${x - shift / 2} ${i === 1 ? 6 : 18})`}>
              <polygon points="-16,150 16,150 9,84 -9,84" fill={i === 1 ? '#f3e2c2' : '#e8d3ac'} />
              <polygon points="-13,86 13,86 0,64" fill="#7a4a2b" />
              <g stroke="#fff8ec" strokeWidth="7" strokeLinecap="round">
                <line x1="0" y1="78" x2="-30" y2="46" /><line x1="0" y1="78" x2="30" y2="46" />
                <line x1="0" y1="78" x2="-30" y2="110" /><line x1="0" y1="78" x2="30" y2="110" />
              </g>
              <rect x="-6" y="122" width="12" height="28" fill="#6d4023" />
            </g>
          ))}
          <rect x="36" y="146" width="328" height="6" fill="#7ec8e3" opacity="0.85" />
        </g>
      )}
      {p.scene === 'castle' && (
        <g>
          <rect x={120 - shift / 2} y="86" width="160" height="66" fill="#e9dcc3" />
          {[128, 196, 264].map((x) => (
            <g key={x} transform={`translate(${x - shift / 2} 0)`}>
              <rect x="-16" y="58" width="32" height="94" fill="#f0e4ca" />
              <polygon points="-20,60 20,60 0,26" fill="#b5462f" />
              <rect x="-4" y="78" width="8" height="14" fill="#ffd66e" />
            </g>
          ))}
          <polygon points={`${104 - shift / 2},88 ${296 - shift / 2},88 ${200 - shift / 2},52`} fill="#c8552f" />
          <rect x={188 - shift / 2} y="116" width="24" height="36" rx="10" fill="#6d4023" />
        </g>
      )}
      {p.scene === 'harbor' && (
        <g>
          <rect x="36" y="140" width="328" height="14" fill="#55b6e8" />
          {[70, 150, 235].map((x, i) => (
            <g key={x} transform={`translate(${x - shift / 2} ${i * 4})`}>
              <rect x="-26" y={104 - i * 8} width="52" height={38 + i * 8} fill={['#f3d9ae', '#eec9a0', '#f7e3bd'][i]} />
              <polygon points={`-30,${104 - i * 8} 30,${104 - i * 8} 0,${82 - i * 8}`} fill="#a85a32" />
              <rect x="-4" y={116 - i * 8} width="9" height="12" fill="#ffd66e" />
            </g>
          ))}
          <g transform={`translate(${318 - shift / 2} 0)`}>
            <rect x="-9" y="62" width="18" height="82" fill="#e9dcc3" />
            <polygon points="-13,64 13,64 0,42" fill="#8a4b2a" />
            <circle cx="0" cy="78" r="6" fill="#fff" stroke="#6d4023" strokeWidth="2" />
          </g>
          <polygon points={`${120 - shift / 2},152 ${168 - shift / 2},152 ${156 - shift / 2},164 ${132 - shift / 2},164`} fill="#7a4a2b" />
          <polygon points={`${144 - shift / 2},150 ${144 - shift / 2},124 ${162 - shift / 2},150`} fill="#ffffff" />
        </g>
      )}
      {(p.scene === 'village' || p.scene === 'canal' || p.scene === 'street') && (
        <g>
          {[64, 128, 192, 256, 316].map((x, i) => {
            const tall = 52 + ((i * 23 + variant * 11) % 44);
            const colors = p.scene === 'village' && p.hue > 200
              ? ['#ffffff', '#fdfdfd', '#f4f8ff', '#ffffff', '#eef4ff']
              : ['#f3d9ae', '#e8b4a0', '#cfe3c0', '#f7e3bd', '#e5c9e8'];
            return (
              <g key={x} transform={`translate(${x - shift / 2} 0)`}>
                <rect x="-26" y={152 - tall} width="52" height={tall} fill={colors[i]} />
                {p.scene === 'village' && p.hue > 200
                  ? <path d={`M -18 ${152 - tall} A 18 18 0 0 1 18 ${152 - tall} Z`} fill="#2f6fd0" />
                  : <polygon points={`-30,${152 - tall} 30,${152 - tall} 0,${126 - tall}`} fill={p.scene === 'canal' ? '#5b4636' : '#a85a32'} />}
                <rect x="-14" y={140 - tall} width="9" height="11" fill="#ffd66e" />
                <rect x="6" y={140 - tall} width="9" height="11" fill="#bdeaff" />
                <rect x="-5" y="130" width="11" height="22" fill="#6d4023" />
              </g>
            );
          })}
          {p.scene === 'canal' && <rect x="36" y="146" width="328" height="8" fill="#55b6e8" />}
        </g>
      )}
      {p.scene === 'beach' && (
        <g>
          <rect x="36" y="138" width="328" height="16" fill="#ffe3a3" />
          <rect x="36" y="150" width="328" height="5" fill="#55b6e8" />
          {[90, 150, 300].map((x) => (
            <g key={x} transform={`translate(${x - shift / 2} 0)`}>
              <rect x="-4" y="96" width="8" height="46" fill="#8a5a34" transform="rotate(8)" />
              <g fill="#3f9d3a">
                <ellipse cx="-18" cy="88" rx="22" ry="8" transform="rotate(-24 -18 88)" />
                <ellipse cx="18" cy="88" rx="22" ry="8" transform="rotate(24 18 88)" />
                <ellipse cx="0" cy="80" rx="20" ry="8" />
              </g>
            </g>
          ))}
          {[210, 248].map((x, i) => (
            <g key={x} transform={`translate(${x - shift / 2} 0)`}>
              <rect x="-20" y={70 + i * 14} width="40" height={72 - i * 14} fill="#fdf6e9" />
              <rect x="-14" y={80 + i * 14} width="28" height="8" fill="#7ec8e3" />
              <rect x="-14" y={96 + i * 14} width="28" height="8" fill="#7ec8e3" />
            </g>
          ))}
          <polygon points={`${120 - shift / 2},58 ${146 - shift / 2},70 ${120 - shift / 2},82 ${94 - shift / 2},70`} fill="#e4572e" />
        </g>
      )}
      {(p.scene === 'mountain' || p.scene === 'park') && (
        <g>
          <polygon points={`${30 - shift / 2},152 ${150 - shift / 2},44 ${270 - shift / 2},152`} fill="#7d9b76" />
          <polygon points={`${150 - shift / 2},44 ${182 - shift / 2},76 ${162 - shift / 2},84 ${146 - shift / 2},72 ${128 - shift / 2},80`} fill="#ffffff" />
          <polygon points={`${190 - shift / 2},152 ${290 - shift / 2},66 ${380 - shift / 2},152`} fill="#68855f" />
          <polygon points={`${290 - shift / 2},66 ${314 - shift / 2},90 ${298 - shift / 2},96 ${282 - shift / 2},86`} fill="#ffffff" />
          {p.scene === 'mountain' && <rect x="60" y="142" width="280" height="12" rx="6" fill="#3fb6b2" />}
          {[80, 130, 240, 320].map((x) => (
            <g key={x} transform={`translate(${x - shift / 2} 0)`}>
              <polygon points="-14,152 14,152 0,112" fill="#2e7d32" />
              <polygon points="-10,128 10,128 0,100" fill="#43a047" />
              <rect x="-3" y="148" width="6" height="8" fill="#6d4023" />
            </g>
          ))}
        </g>
      )}
      {p.scene === 'tower' && (
        <g transform={`translate(${200 - shift / 2} 0)`}>
          <polygon points="-52,152 -14,44 14,44 52,152" fill="#c9a27a" />
          <polygon points="-34,152 -8,70 8,70 34,152" fill={`hsl(${h} 70% 70%)`} />
          <rect x="-20" y="92" width="40" height="9" fill="#8a5a34" />
          <rect x="-13" y="36" width="26" height="12" fill="#8a5a34" />
        </g>
      )}
    </svg>
  );
}
