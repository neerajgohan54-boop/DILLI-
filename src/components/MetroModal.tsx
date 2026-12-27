import { TrainFront, X } from 'lucide-react';
import { METRO_STATIONS } from '../game/types';

interface MetroModalProps {
  currentStationId: string | null;
  onTravel: (stationId: string) => void;
  onClose: () => void;
}

export function MetroModal({ currentStationId, onTravel, onClose }: MetroModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-lg rounded-xl border border-amber-200/20 bg-[#171412] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/25 text-blue-300">
              <TrainFront className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-stone-50">Delhi Metro</h2>
              <p className="text-xs text-stone-400">Select a station for instant cross-city travel</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Metro map"
            className="rounded-md p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col divide-y divide-white/8">
          {METRO_STATIONS.map((st) => {
            const isHere = st.id === currentStationId;
            return (
              <button
                key={st.id}
                type="button"
                disabled={isHere}
                onClick={() => onTravel(st.id)}
                className={`flex items-center justify-between gap-3 py-3.5 px-3 text-left transition-colors rounded-md ${
                  isHere
                    ? 'opacity-55 cursor-default'
                    : 'hover:bg-white/6'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: st.lineColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-stone-100 truncate">
                      {st.name}
                    </div>
                    <div className="text-xs text-stone-400 truncate">
                      {st.line} Line · {st.landmark}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-amber-300 whitespace-nowrap">
                  {isHere ? 'Current' : 'Board Train'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
