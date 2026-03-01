import React, { useState, useMemo } from 'react';
import { cn } from '../../lib/utils';
import { Cloud } from 'lucide-react';

/**
 * Citizen Sentiment – interactive word cloud with key themes from dashboards.
 * Arranged in a dense oval/organic layout with varied rotations (like reference image).
 */
const SENTIMENT_WORDS = [
  { text: 'CWG 2030', weight: 100 },
  { text: 'Heritage', weight: 95 },
  { text: 'Olympics 2036', weight: 90 },
  { text: 'Tourism', weight: 85 },
  { text: 'Great Work', weight: 80 },
  { text: 'Need Improvement', weight: 75 },
  { text: 'Infrastructure', weight: 72 },
  { text: 'Cleanliness', weight: 70 },
  { text: 'Water Supply', weight: 68 },
  { text: 'Parks', weight: 66 },
  { text: 'Roads', weight: 65 },
  { text: 'Safety', weight: 63 },
  { text: 'Public Transport', weight: 64 },
  { text: 'Street Lights', weight: 60 },
  { text: 'Drainage', weight: 61 },
  { text: 'Smart City', weight: 58 },
  { text: 'Green Spaces', weight: 59 },
  { text: 'Civic Services', weight: 55 },
  { text: 'Digital Services', weight: 56 },
  { text: 'Response Time', weight: 52 },
  { text: 'Transparency', weight: 54 },
  { text: 'Grievance Redressal', weight: 50 },
  { text: 'Parking', weight: 51 },
  { text: 'Traffic', weight: 48 },
  { text: 'Health', weight: 47 },
  { text: 'Waste Management', weight: 45 },
  { text: 'Education', weight: 44 },
  { text: 'Air Quality', weight: 42 },
  { text: 'Housing', weight: 40 },
];

// Greens and browns/amber palette (like reference image)
function getColorForWeight(weight) {
  const greens = [
    'text-emerald-700 hover:text-emerald-600',
    'text-emerald-600 hover:text-emerald-500',
    'text-teal-600 hover:text-teal-500',
    'text-green-600 hover:text-green-500',
  ];
  const browns = [
    'text-amber-800 hover:text-amber-700',
    'text-amber-700 hover:text-amber-600',
    'text-stone-600 hover:text-stone-500',
    'text-amber-600 hover:text-amber-500',
  ];
  const idx = Math.min(3, Math.max(0, Math.floor((weight - 42) / 15) % 4));
  return weight % 2 === 0 ? greens[idx] : browns[idx];
}

const WEIGHT_TO_SIZE = {
  100: 'text-3xl md:text-4xl',
  95: 'text-2xl md:text-3xl',
  90: 'text-xl md:text-2xl',
  85: 'text-lg md:text-xl',
  80: 'text-base md:text-lg',
  75: 'text-sm md:text-base',
  72: 'text-sm md:text-base',
  70: 'text-sm md:text-base',
  68: 'text-xs md:text-sm',
  66: 'text-xs md:text-sm',
  65: 'text-xs md:text-sm',
  64: 'text-xs md:text-sm',
  63: 'text-xs md:text-sm',
  61: 'text-xs md:text-sm',
  60: 'text-xs md:text-sm',
  59: 'text-xs md:text-sm',
  58: 'text-xs md:text-sm',
  56: 'text-[10px] md:text-xs',
  55: 'text-[10px] md:text-xs',
  54: 'text-[10px] md:text-xs',
  52: 'text-[10px] md:text-xs',
  51: 'text-[10px] md:text-xs',
  50: 'text-[10px] md:text-xs',
  48: 'text-[10px] md:text-xs',
  47: 'text-[10px] md:text-xs',
  45: 'text-[10px] md:text-xs',
  44: 'text-[10px] md:text-xs',
  42: 'text-[10px] md:text-xs',
  40: 'text-[10px] md:text-xs',
};

// Generous word box size in % so words never visually overlap. Heavier = larger. For vertical rotation swap w,h.
// Use overestimated dimensions + clear gap so layout matches second image (readable, no overlap).
function getWordBox(item, rotation) {
  const len = item.text.length;
  const scale = 1.0 + (item.weight - 42) / 58 * 0.8;
  const w = (3 + len * 0.55) * scale;
  const h = 3.2 * scale;
  const gap = 2.0;
  if (rotation === 90 || rotation === -90) return { w: h + gap, h: w + gap };
  return { w: w + gap, h: h + gap };
}

function boxesOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax - aw / 2 < bx + bw / 2 && ax + aw / 2 > bx - bw / 2 &&
         ay - ah / 2 < by + bh / 2 && ay + ah / 2 > by - bh / 2;
}

// Spiral placement: place by weight (heaviest first), first non-overlapping spot. Only 0° and ±90°. Generous spacing for readability.
function useCloudLayout(words) {
  return useMemo(() => {
    const sorted = [...words].sort((a, b) => b.weight - a.weight);
    const rotations = [0, -90, 90];
    const placed = [];
    const centerX = 50;
    const centerY = 50;
    const maxRadius = 42;
    const angleStep = 0.35;
    const radiusStep = 2.2;

    for (const item of sorted) {
      let best = null;
      placement: for (let rot of rotations) {
        const { w, h } = getWordBox(item, rot);
        for (let r = 0; r <= maxRadius; r += radiusStep) {
          for (let a = 0; a < Math.PI * 2; a += angleStep) {
            const x = centerX + r * Math.cos(a);
            const y = centerY + r * 0.75 * Math.sin(a);
            const overlaps = placed.some((p) => boxesOverlap(x, y, w, h, p.x, p.y, p.w, p.h));
            if (!overlaps && x - w / 2 > 2 && x + w / 2 < 98 && y - h / 2 > 2 && y + h / 2 < 98) {
              best = { ...item, x, y, rotation: rot, w, h };
              placed.push(best);
              break placement;
            }
          }
        }
      }
      if (!best) {
        const i = placed.length;
        const fallbackR = 8 + i * 1.2;
        const fallbackA = i * 1.7;
        const rot = rotations[i % 3];
        const box = getWordBox(item, rot);
        best = {
          ...item,
          x: centerX + fallbackR * Math.cos(fallbackA),
          y: centerY + fallbackR * 0.75 * Math.sin(fallbackA),
          rotation: rot,
          w: box.w,
          h: box.h,
        };
        placed.push(best);
      }
    }

    return placed.map(({ w, h, ...rest }) => rest);
  }, [words]);
}

export function InteractiveWordCloud({ className, selectedWord, onWordSelect }) {
  const [internalSelected, setInternalSelected] = useState(null);
  const [hovered, setHovered] = useState(null);

  const isControlled = typeof onWordSelect === 'function';
  const selected = isControlled ? selectedWord : internalSelected;
  const setSelected = isControlled ? (word) => onWordSelect(word) : setInternalSelected;

  const words = useMemo(() => [...SENTIMENT_WORDS].sort(() => Math.random() - 0.5), []);
  const layout = useCloudLayout(words);

  return (
    <div className={cn('w-full space-y-6', className)} data-testid="interactive-word-cloud">
      <div className="flex items-center gap-2">
        <Cloud className="w-5 h-5 text-rose-500" />
        <h3 className="font-heading font-bold text-slate-800">Citizen Sentiment Word Cloud</h3>
      </div>
      <p className="text-sm text-slate-500">
        Key themes from citizen feedback. Click a word to filter the feedback table below; hover to highlight. Size reflects importance.
      </p>
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden relative min-h-[260px] md:min-h-[300px]">
        <div className="absolute inset-0 flex items-center justify-center px-4 py-2 md:px-6 md:py-3">
          <div className="relative w-full h-full min-h-[220px] md:min-h-[260px] max-w-4xl mx-auto">
            {layout.map((item) => {
              const isActive = selected === item.text || hovered === item.text;
              const sizeClass = WEIGHT_TO_SIZE[item.weight] || 'text-xs';
              const colorClass = getColorForWeight(item.weight);
              return (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => setSelected(selected === item.text ? null : item.text)}
                  onMouseEnter={() => setHovered(item.text)}
                  onMouseLeave={() => setHovered(null)}
                  className={cn(
                    'font-heading font-semibold absolute whitespace-nowrap cursor-pointer select-none transition-all duration-200',
                    'origin-center',
                    sizeClass,
                    colorClass,
                    isActive && 'ring-2 ring-rose-400 ring-offset-1 scale-110 z-10 shadow-md rounded',
                    !isActive && 'hover:scale-105 hover:z-10 hover:shadow-sm rounded'
                  )}
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                  }}
                >
                  {item.text}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {selected && (
        <p className="text-sm text-slate-500 text-center">
          Selected: <span className="font-semibold text-slate-700">{selected}</span> — click again to deselect
        </p>
      )}
    </div>
  );
}
