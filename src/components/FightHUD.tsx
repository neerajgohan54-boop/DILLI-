import { FightHudState } from '../game/types';

interface FightHUDProps {
  fight: FightHudState;
  onMove: (move: 'jab' | 'kick' | 'uppercut') => void;
  onFlee: () => void;
}

export function FightHUD({ fight, onMove, onFlee }: FightHUDProps) {
  const playerPct = Math.max(0, Math.min(100, (fight.playerHp / fight.playerMaxHp) * 100));
  const enemyPct = Math.max(0, Math.min(100, (fight.enemyHp / fight.enemyMaxHp) * 100));
  const specialReady = fight.specialCharge >= 50;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5">
      {/* Top Dual Tekken-style Health Bars */}
      <div className="mx-auto w-full max-w-4xl">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Player Bar */}
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between text-xs font-bold tracking-wider text-amber-100">
              <span className="font-display text-sm">{fight.playerName}</span>
              <span className="font-mono-num text-amber-300">
                {Math.round(fight.playerHp)} / {fight.playerMaxHp}
              </span>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-sm border border-amber-300/60 bg-stone-950/90">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-[transform] duration-100 origin-right"
                style={{ width: `${playerPct}%`, marginLeft: `${100 - playerPct}%` }}
              />
            </div>
            {/* Special Meter */}
            <div className="flex items-center gap-2 text-[10px] font-semibold text-amber-200/80">
              <span>Special</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-900">
                <div
                  className={`h-full ${specialReady ? 'bg-orange-400' : 'bg-amber-700'}`}
                  style={{ width: `${fight.specialCharge}%` }}
                />
              </div>
              <span className="font-mono-num">{fight.specialCharge}%</span>
            </div>
          </div>

          {/* Center Round Timer */}
          <div className="flex h-14 w-16 flex-col items-center justify-center rounded-md border border-amber-400/70 bg-stone-950/92 shadow-lg">
            <span className="font-mono-num text-2xl font-bold leading-none text-amber-300">
              {fight.timer}
            </span>
          </div>

          {/* Enemy Bar */}
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between text-xs font-bold tracking-wider text-amber-100">
              <span className="font-mono-num text-red-300">
                {Math.round(fight.enemyHp)} / {fight.enemyMaxHp}
              </span>
              <span className="font-display text-sm">{fight.enemyName}</span>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-sm border border-red-400/60 bg-stone-950/90">
              <div
                className="h-full bg-gradient-to-l from-red-600 to-orange-400 transition-[width] duration-100"
                style={{ width: `${enemyPct}%` }}
              />
            </div>
            <div className="flex justify-end text-[10px] font-semibold text-amber-200/75">
              <span>Reward ₹{fight.rewardCash.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Combo Counter */}
        {fight.combo >= 2 && (
          <div className="mt-4 flex justify-start">
            <div className="rounded bg-stone-950/88 border border-amber-400/50 px-3 py-1">
              <span className="font-display text-xl font-extrabold text-amber-400">
                {fight.combo} HIT
              </span>
              <span className="ml-2 text-xs font-semibold text-amber-100">Combo</span>
            </div>
          </div>
        )}
      </div>

      {/* Center KO / Fight Banner */}
      {fight.banner && (
        <div className="flex items-center justify-center">
          <div className="rounded-md bg-stone-950/85 border-y-2 border-amber-400 px-8 py-3 shadow-2xl">
            <span className="font-display text-4xl font-extrabold tracking-wide text-amber-300 sm:text-5xl">
              {fight.banner}
            </span>
          </div>
        </div>
      )}

      {/* Bottom Interactive Move Bar */}
      <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2 rounded-lg border border-amber-200/20 bg-stone-950/88 px-3 py-2 shadow-xl">
        <button
          type="button"
          onClick={() => onMove('jab')}
          className="rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 px-4 py-2 text-xs font-semibold text-amber-100 whitespace-nowrap"
        >
          Jab [J]
        </button>
        <button
          type="button"
          onClick={() => onMove('kick')}
          className="rounded-md bg-orange-500/25 hover:bg-orange-500/40 border border-orange-400/50 px-4 py-2 text-xs font-semibold text-orange-100 whitespace-nowrap"
        >
          Kick [K]
        </button>
        <button
          type="button"
          onClick={() => onMove('uppercut')}
          disabled={!specialReady}
          className={`rounded-md border px-4 py-2 text-xs font-semibold whitespace-nowrap ${
            specialReady
              ? 'bg-red-600/80 hover:bg-red-500 border-amber-300 text-white'
              : 'bg-stone-800/70 border-stone-700 text-stone-400 cursor-not-allowed'
          }`}
        >
          Uppercut [L]
        </button>
        <span className="px-2 text-[11px] text-stone-300 whitespace-nowrap">
          Hold [A] to block
        </span>
        <button
          type="button"
          onClick={onFlee}
          className="rounded-md bg-stone-800 hover:bg-stone-700 border border-stone-600 px-3 py-2 text-xs font-medium text-stone-200 whitespace-nowrap"
        >
          Disengage [Q]
        </button>
      </div>
    </div>
  );
}
