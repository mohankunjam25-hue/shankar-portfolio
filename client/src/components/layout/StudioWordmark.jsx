import { useEffect, useId, useRef, useState } from 'react';

const BASE_FONT_SIZE = 120;
const PAD_X = 28;
const PAD_Y = 26;

/**
 * Sheryians-inspired hollow outlined SVG wordmark.
 * Dynamically measures the rendered text bounding box so the entire name always
 * fits cleanly inside the viewport with zero clipping, and reveals a localized
 * multi-color gradient strictly under the pointer via an SVG radialGradient mask.
 */
const StudioWordmark = ({ text = 'Shankar Kashyap' }) => {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef(null);
  const measureTextRef = useRef(null);
  const [box, setBox] = useState({ x: -620, y: -90, width: 1240, height: 180 });
  const [cursor, setCursor] = useState({ x: -999, y: -999, active: false });

  const displayText = (text || 'Shankar Kashyap').trim();

  useEffect(() => {
    let cancelled = false;

    const updateBox = () => {
      const el = measureTextRef.current;
      if (!el || cancelled) return;
      try {
        const bbox = el.getBBox();
        if (bbox.width > 0 && bbox.height > 0) {
          setBox({
            x: bbox.x - PAD_X,
            y: bbox.y - PAD_Y,
            width: bbox.width + PAD_X * 2,
            height: bbox.height + PAD_Y * 2,
          });
        }
      } catch {
        // Ignore measurement error before mount
      }
    };

    updateBox();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateBox);
    }

    window.addEventListener('resize', updateBox);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', updateBox);
    };
  }, [displayText]);

  const handlePointerMove = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = box.x + ((e.clientX - rect.left) / rect.width) * box.width;
    const y = box.y + ((e.clientY - rect.top) / rect.height) * box.height;
    setCursor({ x, y, active: true });
  };

  const handlePointerLeave = () => {
    setCursor((prev) => ({ ...prev, active: false }));
  };

  const gradId = `wordmark-grad-${uid}`;
  const strokeGradId = `wordmark-stroke-${uid}`;
  const spotId = `wordmark-spot-${uid}`;
  const maskId = `wordmark-mask-${uid}`;
  const glowId = `wordmark-glow-${uid}`;

  // Spotlight radius scaled cleanly relative to the measured wordmark height
  const spotRadius = Math.max(125, box.height * 0.92);

  const textStyle = {
    fontFamily: "'Archivo', 'IBM Plex Sans', sans-serif",
    fontWeight: 700,
    fontSize: `${BASE_FONT_SIZE}px`,
    letterSpacing: '0.015em',
  };

  return (
    <div
      className="relative w-full select-none overflow-hidden border-t border-[#263449]/60 py-5 sm:py-7"
      aria-hidden="true"
    >
      <svg
        ref={svgRef}
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
        preserveAspectRatio="xMidYMid meet"
        className="block h-auto w-full cursor-crosshair"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        role="img"
        aria-label={displayText}
      >
        <defs>
          {/* Multi-color rich editorial gradient fill revealed under pointer */}
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="22%" stopColor="#EA580C" />
            <stop offset="45%" stopColor="#EC4899" />
            <stop offset="68%" stopColor="#6366F1" />
            <stop offset="86%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>

          {/* Subtle glowing stroke gradient under pointer */}
          <linearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="30%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#F472B6" />
            <stop offset="80%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#67E8F9" />
          </linearGradient>

          {/* Tight localized circular radial reveal gradient centered on pointer */}
          <radialGradient
            id={spotId}
            cx={cursor.x}
            cy={cursor.y}
            r={cursor.active ? spotRadius : 0}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x={box.x}
            y={box.y}
            width={box.width}
            height={box.height}
          >
            <rect
              x={box.x}
              y={box.y}
              width={box.width}
              height={box.height}
              fill={`url(#${spotId})`}
            />
          </mask>

          <filter id={glowId} x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Base Layer: Razor-sharp clean hollow outlined typography (Archivo — clean static glyph contours) */}
        <text
          ref={measureTextRef}
          x="0"
          y="0"
          dominantBaseline="central"
          textAnchor="middle"
          fill="transparent"
          stroke="rgba(148, 163, 184, 0.28)"
          strokeWidth="1.5"
          style={textStyle}
        >
          {displayText}
        </text>

        {/* Hover Reveal Layer: Strictly masked to the letters right under the pointer */}
        <text
          x="0"
          y="0"
          dominantBaseline="central"
          textAnchor="middle"
          fill={`url(#${gradId})`}
          stroke={`url(#${strokeGradId})`}
          strokeWidth="1.3"
          mask={`url(#${maskId})`}
          filter={`url(#${glowId})`}
          style={{
            ...textStyle,
            transition: 'opacity 180ms ease',
            opacity: cursor.active ? 1 : 0,
            pointerEvents: 'none',
          }}
        >
          {displayText}
        </text>
      </svg>
    </div>
  );
};

export default StudioWordmark;
