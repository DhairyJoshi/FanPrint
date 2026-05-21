import React from 'react';

interface RadarChartProps {
  dna: {
    tactics: number;
    players: number;
    controversy: number;
    comedy: number;
    fantasy: number;
    narrative: number;
  };
}

export const RadarChart: React.FC<RadarChartProps> = ({ dna }) => {
  const width = 300;
  const height = 300;
  const cx = width / 2;
  const cy = height / 2;
  const r = 90; // maximum radius

  const dimensions = [
    { key: 'tactics', label: 'Tactics' },
    { key: 'players', label: 'Players' },
    { key: 'controversy', label: 'Controversy' },
    { key: 'comedy', label: 'Comedy' },
    { key: 'fantasy', label: 'Fantasy' },
    { key: 'narrative', label: 'Narrative' },
  ] as const;

  // Calculate points for the dimensions at 100% value
  const points = dimensions.map((_, i) => {
    const angle = (i * 2 * Math.PI) / 6 - Math.PI / 2;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      angle,
    };
  });

  // Calculate user DNA polygon points
  const dnaPoints = dimensions.map((dim, i) => {
    const val = dna[dim.key] || 0; // Value between 0 and 1
    const angle = points[i].angle;
    const currentR = Math.max(0.1, val) * r; // Avoid 0-radius collapse artifacts
    return {
      x: cx + currentR * Math.cos(angle),
      y: cy + currentR * Math.sin(angle),
    };
  });

  const dnaPath = dnaPoints.map((p) => `${p.x},${p.y}`).join(' ');

  // Grid rings (20%, 40%, 60%, 80%, 100%)
  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0];

  return (
    <div className="flex flex-col items-center justify-center p-4 glass-panel rounded-2xl relative overflow-hidden">
      
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-2 z-10">Fan DNA Signature</h3>
      
      <svg width={width} height={height} className="z-10 select-none">
        <defs>
          <radialGradient id="radar-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(168, 85, 247, 0.4)" />
            <stop offset="70%" stopColor="rgba(6, 182, 212, 0.1)" />
            <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
          </radialGradient>
          <linearGradient id="poly-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(99, 102, 241, 0.7)" />
            <stop offset="100%" stopColor="rgba(14, 165, 233, 0.7)" />
          </linearGradient>
          <filter id="shadow-filter" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Concentric Grid Hexagons */}
        {gridLevels.map((level, idx) => {
          const levelPoints = points.map((p) => {
            const levelR = r * level;
            return `${cx + levelR * Math.cos(p.angle)},${cy + levelR * Math.sin(p.angle)}`;
          }).join(' ');

          return (
            <polygon
              key={`grid-${idx}`}
              points={levelPoints}
              fill="none"
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth="1"
            />
          );
        })}

        {/* Outer label connectors / Axis lines */}
        {points.map((p, i) => (
          <line
            key={`axis-${i}`}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgba(255, 255, 255, 0.1)"
            strokeWidth="1.5"
            strokeDasharray="2,2"
          />
        ))}

        {/* User DNA Data Area */}
        <polygon
          points={dnaPath}
          fill="url(#poly-grad)"
          fillOpacity="0.35"
          stroke="url(#poly-grad)"
          strokeWidth="2.5"
          filter="url(#shadow-filter)"
          style={{ transition: 'all 0.5s ease-out' }}
        />

        {/* Data points markers */}
        {dnaPoints.map((p, i) => (
          <circle
            key={`point-${i}`}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#ffffff"
            stroke={i % 2 === 0 ? "#6366f1" : "#0ea5e9"}
            strokeWidth="2"
            style={{ transition: 'all 0.5s ease-out' }}
          />
        ))}

        {/* Labels */}
        {points.map((p, i) => {
          const isTop = Math.abs(p.y - (cy - r)) < 10;
          const isBottom = Math.abs(p.y - (cy + r)) < 10;
          const isLeft = p.x < cx;
          
          let textAnchor: 'middle' | 'end' | 'start' = 'middle';
          let dy = '0.35em';
          
          if (!isTop && !isBottom) {
            textAnchor = isLeft ? 'end' : 'start';
          }
          if (isTop) dy = '-0.6em';
          if (isBottom) dy = '1.2em';

          // Shift labels slightly outwards to avoid overlapping with grid
          const offsetMultiplier = 1.15;
          const labelX = cx + r * offsetMultiplier * Math.cos(p.angle);
          const labelY = cy + r * offsetMultiplier * Math.sin(p.angle);

          return (
            <text
              key={`label-${i}`}
              x={labelX}
              y={labelY}
              textAnchor={textAnchor}
              dy={dy}
              fill="rgba(209, 213, 219, 0.9)"
              fontSize="11"
              fontWeight="600"
              className="font-sans select-none tracking-wide"
            >
              {dimensions[i].label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};
