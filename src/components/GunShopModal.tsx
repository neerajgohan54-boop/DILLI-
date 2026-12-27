import { Crosshair, X } from 'lucide-react';
import { WeaponId, WEAPONS } from '../game/types';

interface GunShopModalProps {
  cash: number;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  onBuyOrEquip: (id: WeaponId) => void;
  onClose: () => void;
}

export function GunShopModal({
  cash,
  ownedWeapons,
  equippedWeapon,
  onBuyOrEquip,
  onClose,
}: GunShopModalProps) {
  const firearms = WEAPONS.filter((w) => w.id !== 'fists');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 p-4">
      <div className="w-full max-w-lg rounded-xl border border-red-400/25 bg-[#191210] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-600/25 text-red-300">
              <Crosshair className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-stone-50">Old Dilli Arms Market</h2>
              <p className="text-xs text-stone-400">
                Ustad Rafiq · Balance{' '}
                <span className="font-mono-num text-amber-300">₹{cash.toLocaleString()}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close arms shop"
            className="rounded-md p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          {firearms.map((w) => {
            const owned = ownedWeapons.includes(w.id);
            const active = equippedWeapon === w.id;
            const canAfford = cash >= w.price;
            return (
              <div
                key={w.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-stone-900/70 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-stone-100">{w.name}</span>
                    <span className="text-[11px] text-stone-400 font-mono-num">
                      Key {w.slot}
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 truncate">{w.tagline}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onBuyOrEquip(w.id)}
                  disabled={!owned && !canAfford}
                  className={`shrink-0 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-emerald-700/80 text-white'
                      : owned
                      ? 'bg-stone-700 hover:bg-stone-600 text-stone-100'
                      : canAfford
                      ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                      : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {active ? 'Equipped' : owned ? 'Equip' : `₹${w.price.toLocaleString()}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
