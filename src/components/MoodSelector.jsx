import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { MOOD_LEVELS, getMoodMeta } from '../utils/habits';

function MoodFaceSvg({ id, color, selected }) {
  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11">
      <circle
        cx="24"
        cy="24"
        r="21"
        fill={color}
        stroke={selected ? '#1F201D' : 'transparent'}
        strokeWidth="2.5"
      />
      {/* Ojos */}
      {id === 'awful' ? (
        <>
          <path
            d="M15 18 L19 20 M19 18 L15 20"
            stroke="#1F201D"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M29 18 L33 20 M33 18 L29 20"
            stroke="#1F201D"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="17.5" cy="19.5" r="2.1" fill="#1F201D" />
          <circle cx="30.5" cy="19.5" r="2.1" fill="#1F201D" />
        </>
      )}

      {/* Boca */}
      {id === 'awful' && (
        <path
          d="M16 33 Q24 25 32 33"
          fill="none"
          stroke="#1F201D"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}
      {id === 'bad' && (
        <path
          d="M17 31 Q24 27 31 31"
          fill="none"
          stroke="#1F201D"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}
      {id === 'okay' && (
        <line
          x1="17"
          y1="30"
          x2="31"
          y2="30"
          stroke="#1F201D"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}
      {id === 'good' && (
        <path
          d="M17 28 Q24 34 31 28"
          fill="none"
          stroke="#1F201D"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}
      {id === 'great' && (
        <path
          d="M16 27 Q24 36 32 27 Z"
          fill="#1F201D"
          stroke="#1F201D"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function MiniMoodBadge({ moodId }) {
  const meta = getMoodMeta(moodId);
  if (!meta) return null;
  return (
    <span
      className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
      style={{ backgroundColor: meta.bg, color: meta.text }}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}

export default function MoodSelector({
  selectedMood,
  onSelectMood,
  dayLabel = 'hoy',
  partnerName,
  partnerMood,
}) {
  const [expanded, setExpanded] = useState(!selectedMood);
  const currentMeta = getMoodMeta(selectedMood);
  const partnerMeta = getMoodMeta(partnerMood);

  const handlePick = (id) => {
    onSelectMood(id);
    setExpanded(false);
  };

  return (
    <div className="bg-white/90 rounded-[26px] border border-[#EDE7DC] overflow-hidden shadow-[0_4px_20px_rgba(31,32,29,0.03)]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {currentMeta ? (
            <span
              className="w-6 h-6 rounded-full shrink-0 border border-black/10"
              style={{ backgroundColor: currentMeta.color }}
            />
          ) : (
            <span className="w-6 h-6 rounded-full bg-[#EFEAE0] shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#1F201D]">
              {currentMeta
                ? `Ánimo de ${dayLabel}: ${currentMeta.label}`
                : `¿Cómo estás ${dayLabel}?`}
            </p>
            {partnerName && partnerMeta && (
              <p className="text-[10px] font-semibold text-[#7B756C]">
                {partnerName} hoy: <strong>{partnerMeta.label}</strong>
              </p>
            )}
          </div>
        </div>

        <div className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#EAE3D7] flex items-center justify-center text-[#1F201D] shrink-0">
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-1 border-t border-[#F3EEE5]">
          <p className="text-[11px] font-semibold text-center text-[#8C877E] mb-3">
            Elige tu estado de ánimo
          </p>
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {MOOD_LEVELS.map((m) => {
              const isSelected = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handlePick(m.id)}
                  className={`flex flex-col items-center gap-1 py-1.5 rounded-2xl transition-transform active:scale-95 ${
                    isSelected ? 'bg-[#FAF7F2]' : ''
                  }`}
                >
                  <MoodFaceSvg
                    id={m.id}
                    color={m.color}
                    selected={isSelected}
                  />
                  <span
                    className={`text-[10px] uppercase tracking-wide ${
                      isSelected
                        ? 'font-extrabold text-[#1F201D]'
                        : 'font-bold text-[#8C877E]'
                    }`}
                  >
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
