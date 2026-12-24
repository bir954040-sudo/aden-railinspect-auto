import { LINES } from '../data/constants';
import type { InspectionPoint, LineKey, ThemeMode } from '../types';

interface LineTabsProps {
  activeLine: LineKey;
  onSelectLine: (lk: LineKey) => void;
  allLines: Record<LineKey, InspectionPoint[]>;
  lang: 'en' | 'hi';
  theme: ThemeMode;
}

export function LineTabs({ activeLine, onSelectLine, allLines, lang, theme }: LineTabsProps) {
  return (
    <div
      className="border-b no-print sticky top-[58px] sm:top-[62px] z-30 backdrop-blur-md"
      style={{
        backgroundColor:
          theme === 'night'
            ? 'rgba(15, 23, 42, 0.96)'
            : theme === 'sunlight'
              ? '#ffffff'
              : 'rgba(255, 255, 255, 0.95)',
        borderColor: 'var(--border-color)',
      }}
    >
      <div className="max-w-7xl mx-auto px-2 sm:px-5 py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
        {LINES.map((ln) => {
          const isActive = activeLine === ln.key;
          const pts = allLines[ln.key] || [];
          const safetyCount = pts.filter((p) => p.priority === 'Safety' && p.status === 'Pending').length;
          return (
            <button
              key={ln.key}
              id={`line-tab-${ln.key}`}
              type="button"
              onClick={() => onSelectLine(ln.key)}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer shrink-0 active:scale-95"
              style={{
                backgroundColor: isActive
                  ? ln.hex
                  : theme === 'night'
                    ? '#162238'
                    : theme === 'sunlight'
                      ? '#ffffff'
                      : '#f1f5f9',
                color: isActive
                  ? '#ffffff'
                  : theme === 'night'
                    ? '#e2e8f0'
                    : '#0f172a',
                border: `2px solid ${isActive ? ln.darkHex : theme === 'sunlight' ? '#000000' : 'transparent'}`,
                boxShadow: isActive ? `0 4px 12px -2px ${ln.hex}66` : 'none',
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor: isActive ? '#fde047' : ln.hex,
                }}
              />
              <span>{lang === 'hi' ? ln.labelHi : ln.label}</span>
              <span
                className="px-1.5 py-0.5 rounded-md text-[11px] font-extrabold font-mono-km leading-none"
                style={{
                  backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : ln.hex,
                  color: '#ffffff',
                }}
              >
                {pts.length}
              </span>
              {safetyCount > 0 && (
                <span
                  title={`${safetyCount} Safety pending`}
                  className="px-1 py-0.5 rounded text-[10px] font-black leading-none bg-red-600 text-white border border-white/60"
                >
                  !{safetyCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
