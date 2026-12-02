import { useCallback, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  OVERVIEW_CAMERA,
} from './data/campusLocations';
import {
  CameraTargetRequest,
  SchoolMapCanvas,
} from './components/SchoolMapCanvas';

function formatHour(hour: number): string {
  const wholeH = Math.floor(hour);
  const mins = Math.round((hour - wholeH) * 60);
  const hh = String(wholeH).padStart(2, '0');
  const mm = String(mins === 60 ? 0 : mins).padStart(2, '0');
  return `${hh}:${mm} น.`;
}

function getTimePhase(hour: number): {
  label: string;
  isNight: boolean;
  period: 'dawn' | 'day' | 'sunset' | 'night';
} {
  if (hour >= 5 && hour < 7.5) {
    return { label: 'ยามเช้า', isNight: false, period: 'dawn' };
  }
  if (hour >= 7.5 && hour < 16.8) {
    return { label: 'กลางวัน', isNight: false, period: 'day' };
  }
  if (hour >= 16.8 && hour < 19.2) {
    return { label: 'ยามเย็น', isNight: true, period: 'sunset' };
  }
  return { label: 'กลางคืน', isNight: true, period: 'night' };
}

export default function App() {
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [selectedLoc, setSelectedLoc] = useState<CampusLocation | null>(null);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [menuOpen, setMenuOpen] = useState<boolean>(true);
  const [cameraRequest, setCameraRequest] = useState<CameraTargetRequest | null>(
    null
  );

  const phase = useMemo(() => getTimePhase(timeOfDay), [timeOfDay]);
  const isDark = phase.isNight;

  const focusLocation = useCallback((loc: CampusLocation | null) => {
    setSelectedLoc(loc);
    if (loc) {
      setCameraRequest({
        cameraPos: loc.cameraPos,
        targetPos: loc.targetPos,
        nonce: Date.now() + Math.random(),
      });
    } else {
      setCameraRequest({
        cameraPos: OVERVIEW_CAMERA.cameraPos,
        targetPos: OVERVIEW_CAMERA.targetPos,
        nonce: Date.now() + Math.random(),
      });
    }
  }, []);

  const handleCanvasSelect = useCallback((loc: CampusLocation | null) => {
    setSelectedLoc(loc);
  }, []);

  const surfaceClass = isDark
    ? 'bg-slate-900/94 text-slate-100 border-slate-700/90'
    : 'bg-white/94 text-slate-800 border-slate-200/90';

  const mutedTextClass = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Full-viewport 3D Interactive School Map */}
      <SchoolMapCanvas
        timeOfDay={timeOfDay}
        selectedId={selectedLoc?.id ?? null}
        showLabels={showLabels}
        cameraRequest={cameraRequest}
        onSelectLocation={handleCanvasSelect}
      />

      {/* Top-Left Brand & Primary Map Actions */}
      <header className="fixed top-4 left-4 z-20 flex flex-wrap items-center gap-2.5 pointer-events-auto">
        <div
          className={`flex items-center gap-3 px-3.5 py-2 rounded-xl border shadow-sm transition-colors ${surfaceClass}`}
        >
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
            <h1 className="font-display text-base font-bold tracking-tight whitespace-nowrap">
              โรงเรียนราชินี
            </h1>
          </div>
          <span className={`hidden sm:inline text-xs ${mutedTextClass} whitespace-nowrap`}>
            แผนที่ 3 มิติ
          </span>
        </div>

        <button
          type="button"
          onClick={() => focusLocation(null)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 ${
            isDark
              ? 'bg-slate-900/94 text-slate-100 border-slate-700 hover:bg-slate-800'
              : 'bg-white/94 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>มุมมองรวม</span>
        </button>

        <button
          type="button"
          onClick={() => setShowLabels((prev) => !prev)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 ${
            isDark
              ? 'bg-slate-900/94 text-slate-100 border-slate-700 hover:bg-slate-800'
              : 'bg-white/94 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
          }`}
        >
          {showLabels ? (
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}</span>
        </button>
      </header>

      {/* Left-Side Building Selector Menu */}
      <aside className="fixed top-18 left-4 z-20 flex items-start gap-1.5 pointer-events-auto">
        {menuOpen ? (
          <nav
            aria-label="เลือกชมอาคารและสถานที่"
            className={`w-56 max-h-[calc(100vh-140px)] flex flex-col rounded-xl border shadow-md overflow-hidden transition-colors ${surfaceClass}`}
          >
            <div
              className={`flex items-center justify-between px-3 py-2.5 border-b ${
                isDark ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <span className="font-display text-xs font-semibold tracking-wide">
                อาคารและสถานที่
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="ย่อเมนูอาคาร"
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="campus-scroll overflow-y-auto p-1.5 space-y-0.5">
              <button
                type="button"
                onClick={() => focusLocation(null)}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer ${
                  selectedLoc === null
                    ? 'bg-blue-600 text-white'
                    : isDark
                    ? 'text-slate-200 hover:bg-slate-800'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">ภาพรวมทั้งโรงเรียน</span>
              </button>

              {CAMPUS_LOCATIONS.map((loc) => {
                const active = selectedLoc?.id === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => focusLocation(loc)}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white'
                        : isDark
                        ? 'text-slate-200 hover:bg-slate-800'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: active ? '#fde047' : loc.accentColor,
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{loc.shortName}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium shadow-md transition-colors cursor-pointer ${surfaceClass}`}
          >
            <span>รายชื่ออาคาร</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </aside>

      {/* Right-Side Day / Night Time Control */}
      <aside className="fixed top-4 right-4 z-20 pointer-events-auto">
        <div
          className={`w-56 rounded-xl border shadow-md p-3 transition-colors ${surfaceClass}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              {phase.period === 'dawn' && (
                <Sunrise className="w-4 h-4 text-amber-500" aria-hidden="true" />
              )}
              {phase.period === 'day' && (
                <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
              )}
              {phase.period === 'sunset' && (
                <Sunset className="w-4 h-4 text-orange-500" aria-hidden="true" />
              )}
              {phase.period === 'night' && (
                <Moon className="w-4 h-4 text-indigo-400" aria-hidden="true" />
              )}
              <span className="font-display text-xs font-semibold">
                {phase.label}
              </span>
            </div>
            <span className="text-xs font-semibold tabular-nums">
              {formatHour(timeOfDay)}
            </span>
          </div>

          <input
            type="range"
            min={5}
            max={23.5}
            step={0.25}
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
            aria-label="ปรับเวลากลางวันและกลางคืน"
            className="time-slider w-full mb-2.5"
          />

          <div
            className={`grid grid-cols-3 gap-1 p-1 rounded-lg ${
              isDark ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setTimeOfDay(10.5)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                timeOfDay >= 7.5 && timeOfDay < 16.5
                  ? isDark
                    ? 'bg-slate-700 text-white shadow-xs'
                    : 'bg-white text-slate-900 shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              กลางวัน
            </button>
            <button
              type="button"
              onClick={() => setTimeOfDay(17.75)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                timeOfDay >= 16.5 && timeOfDay < 19.25
                  ? isDark
                    ? 'bg-slate-700 text-white shadow-xs'
                    : 'bg-white text-slate-900 shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เย็น
            </button>
            <button
              type="button"
              onClick={() => setTimeOfDay(21.0)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                timeOfDay >= 19.25 || timeOfDay < 6.5
                  ? isDark
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-800 text-white shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              กลางคืน
            </button>
          </div>
        </div>
      </aside>

      {/* Bottom Selected Building Detail Card or Interaction Hint */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(520px,92vw)] pointer-events-none flex justify-center">
        {selectedLoc ? (
          <section
            aria-live="polite"
            className={`pointer-events-auto w-full rounded-xl border shadow-lg px-4 py-3 transition-colors ${surfaceClass}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className={`flex items-center gap-2 text-xs mb-0.5 ${mutedTextClass}`}>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: selectedLoc.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{selectedLoc.zone}</span>
                  <span aria-hidden="true">·</span>
                  <span>โรงเรียนราชินี</span>
                </div>
                <h2 className="font-display text-base font-bold leading-snug">
                  {selectedLoc.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLoc(null)}
                aria-label="ปิดรายละเอียด"
                className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                  isDark
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p
              className={`mt-1.5 text-sm leading-relaxed ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {selectedLoc.description}
            </p>
          </section>
        ) : (
          <div
            className={`px-3.5 py-1.5 rounded-lg border text-xs shadow-sm whitespace-nowrap ${surfaceClass}`}
          >
            ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกป้ายชื่อหรืออาคารเพื่อดูใกล้ๆ
          </div>
        )}
      </div>
    </div>
  );
}
