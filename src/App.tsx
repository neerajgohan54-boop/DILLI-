import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Star, Volume2, VolumeX } from 'lucide-react';
import { FightHUD } from './components/FightHUD';
import { GunShopModal } from './components/GunShopModal';
import { MetroModal } from './components/MetroModal';
import { MiniMap } from './components/MiniMap';
import { DilliGameEngine } from './game/engine';
import { HudSnapshot, WEAPONS } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DilliGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new DilliGameEngine(el, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const currentWeaponDef = hud
    ? WEAPONS.find((w) => w.id === hud.equippedWeapon) || WEAPONS[0]
    : WEAPONS[0];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#16120f] text-stone-50">
      {/* Isolated WebGL canvas container (never re-rendered on UI state changes) */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* ── Title Screen Overlay ── */}
      {hud?.mode === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-t from-black/75 via-black/15 to-black/45 p-8">
          <div className="text-center pt-4">
            <h1 className="font-display text-6xl font-extrabold tracking-tight text-amber-50 sm:text-7xl drop-shadow-lg">
              Dilli Heat
            </h1>
            <p className="mt-2 text-sm font-medium text-amber-100/90 drop-shadow">
              India Gate · Red Fort · Qutub Minar · Lotus Temple · Delhi Metro
            </p>
          </div>

          <div className="pointer-events-auto flex flex-col items-center gap-4 pb-6">
            <button
              type="button"
              onClick={() => engineRef.current?.startGame()}
              className="rounded-lg bg-amber-500 px-10 py-3.5 font-display text-lg font-bold text-stone-950 shadow-xl transition-transform hover:scale-[1.03] hover:bg-amber-400 active:scale-[0.98]"
            >
              Play Now
            </button>
            <div className="text-xs text-amber-100/80">
              WASD Move / Drive · E Interact · F Fight · Click Shoot · H Horn
            </div>
          </div>
        </div>
      )}

      {/* ── Active Open-World HUD ── */}
      {hud && hud.mode === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
          {/* Top Row: Mini-Map Left | Cash, Health, Wanted Right */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <MiniMap
                playerX={hud.playerX}
                playerZ={hud.playerZ}
                playerYaw={hud.playerYaw}
                entities={hud.entities}
                bankAvailable={hud.bank.available}
              />
              <div className="rounded-md border border-white/10 bg-[#14110f]/86 px-3 py-1.5 w-fit">
                <div className="text-xs font-semibold text-amber-100">{hud.areaName}</div>
                <div className="text-[11px] text-stone-400">{hud.areaSubtitle}</div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-3 rounded-lg border border-amber-200/15 bg-[#14110f]/88 px-4 py-2 shadow-lg">
                <div className="text-right">
                  <div className="font-mono-num text-xl font-bold leading-none text-amber-300">
                    ₹{hud.cash.toLocaleString()}
                  </div>
                  <div className="mt-1 flex items-center justify-end gap-2 text-[11px] text-stone-300">
                    <span>{currentWeaponDef.name}</span>
                    {hud.wanted > 0 && (
                      <span className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: hud.wanted }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-amber-400" />
                        ))}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleMute()}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className="pointer-events-auto rounded-md p-2 text-stone-300 hover:bg-white/10 hover:text-white"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>

              {/* Health Bar */}
              <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#14110f]/86 px-3 py-1.5">
                <span className="text-[11px] font-medium text-stone-300">HP</span>
                <div className="h-2 w-28 overflow-hidden rounded-full bg-stone-800">
                  <div
                    className="h-full bg-emerald-500 transition-[width] duration-150"
                    style={{ width: `${Math.max(0, (hud.health / hud.maxHealth) * 100)}%` }}
                  />
                </div>
                <span className="font-mono-num text-[11px] text-stone-200 w-7 text-right">
                  {hud.health}
                </span>
              </div>

              {/* Bank Heist Progress */}
              {hud.bank.progress > 0 && (
                <div className="w-44 rounded-md border border-amber-400/50 bg-[#14110f]/92 px-3 py-2">
                  <div className="text-[11px] font-semibold text-amber-300">Cracking Bank Vault…</div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-stone-800">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${Math.round(hud.bank.progress * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Center-Top Subtle Toast */}
          {hud.toast && (
            <div className="pointer-events-none fixed left-1/2 top-5 -translate-x-1/2">
              <div
                className={`rounded-md border px-4 py-2 text-xs font-semibold shadow-xl whitespace-nowrap ${
                  hud.toast.accent === 'gold'
                    ? 'border-amber-400/50 bg-[#18130e]/92 text-amber-200'
                    : hud.toast.accent === 'green'
                    ? 'border-emerald-400/50 bg-[#0e1913]/92 text-emerald-200'
                    : hud.toast.accent === 'red'
                    ? 'border-red-400/50 bg-[#1d1010]/92 text-red-200'
                    : 'border-blue-400/50 bg-[#0f1620]/92 text-blue-200'
                }`}
              >
                {hud.toast.text}
              </div>
            </div>
          )}

          {/* Bottom Center: Context Action Prompt + Vehicle Speed + Collapsible Controls Dock */}
          <div className="flex flex-col items-center gap-2">
            {hud.prompt && (
              <div className="flex items-center gap-2 rounded-md border border-amber-300/45 bg-[#14110f]/92 px-4 py-2 shadow-lg">
                {hud.promptKey && (
                  <kbd className="rounded bg-amber-500 px-2 py-0.5 font-mono-num text-xs font-bold text-stone-950">
                    {hud.promptKey}
                  </kbd>
                )}
                <span className="text-xs font-semibold text-stone-100 whitespace-nowrap">
                  {hud.prompt}
                </span>
              </div>
            )}

            <div className="pointer-events-auto flex flex-col items-center">
              <div className="flex items-center gap-3 rounded-lg border border-white/12 bg-[#14110f]/88 px-3.5 py-1.5 text-xs">
                {hud.currentVehicle && (
                  <>
                    <span className="font-semibold text-amber-300">{hud.currentVehicle.label}</span>
                    <span className="font-mono-num text-stone-100">
                      {hud.currentVehicle.speedKmh} km/h
                    </span>
                    <span className="text-stone-600" aria-hidden="true">
                      |
                    </span>
                  </>
                )}
                <div className="flex items-center gap-2 text-[11px] text-stone-300">
                  <span>Bank {hud.stats.banksLooted}</span>
                  <span aria-hidden="true">·</span>
                  <span>Dogs {hud.stats.dogsCaught}</span>
                  <span aria-hidden="true">·</span>
                  <span>Fines {hud.stats.couplesFined}</span>
                  <span aria-hidden="true">·</span>
                  <span>KO {hud.stats.fightsWon}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setControlsOpen((v) => !v)}
                  className="ml-1 flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-white/10 whitespace-nowrap"
                >
                  Controls
                  {controlsOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {controlsOpen && (
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-lg border border-white/10 bg-[#14110f]/94 px-4 py-2 text-[11px] text-stone-300 shadow-lg">
                  <span>WASD / Arrows Move & Drive</span>
                  <span>Shift Sprint</span>
                  <span>E Steal / Loot / Catch / Metro / Shop</span>
                  <span>F / Left-Click Punch or Shoot</span>
                  <span>1–5 Switch Weapon</span>
                  <span>H Horn / Cycle Bell</span>
                  <span>Right-Drag Look Around</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Tekken-Style 1v1 Fight HUD ── */}
      {hud?.mode === 'fighting' && hud.fight && (
        <FightHUD
          fight={hud.fight}
          onMove={(m) => engineRef.current?.triggerFightAction(m)}
          onFlee={() => engineRef.current?.fleeFight()}
        />
      )}

      {/* ── Delhi Metro Modal ── */}
      {hud?.mode === 'metro' && (
        <MetroModal
          currentStationId={hud.nearestStationId}
          onTravel={(id) => engineRef.current?.travelToStation(id)}
          onClose={() => engineRef.current?.closeModal()}
        />
      )}

      {/* ── Gang Arms Shop Modal ── */}
      {hud?.mode === 'shop' && (
        <GunShopModal
          cash={hud.cash}
          ownedWeapons={hud.ownedWeapons}
          equippedWeapon={hud.equippedWeapon}
          onBuyOrEquip={(id) => engineRef.current?.buyWeapon(id)}
          onClose={() => engineRef.current?.closeModal()}
        />
      )}

      {/* ── Metro Transit Screen ── */}
      {hud?.mode === 'transit' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center p-10">
          <div className="rounded-lg border border-blue-400/50 bg-[#121622]/92 px-6 py-3 shadow-2xl">
            <span className="text-sm font-semibold text-blue-200">
              Delhi Metro · En route to {hud.transitTarget}
            </span>
          </div>
        </div>
      )}

      {/* ── Wasted / Respawn Screen ── */}
      {hud?.mode === 'wasted' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-black/75 p-6">
          <h2 className="font-display text-5xl font-extrabold text-red-500">Knocked Out</h2>
          <p className="text-sm text-stone-300">
            Dilli streets caught up with you. Cash ₹{hud.cash.toLocaleString()} kept safe.
          </p>
          <button
            type="button"
            onClick={() => engineRef.current?.restartAfterWasted()}
            className="rounded-lg bg-amber-500 px-8 py-3 font-display text-base font-bold text-stone-950 hover:bg-amber-400"
          >
            Respawn at Connaught Place
          </button>
        </div>
      )}
    </div>
  );
}
