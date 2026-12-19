import React from 'react';
import {
  ActiveCoffeeBuff,
  ActiveExcelBuff,
  ConsumableItemId,
  Inventory,
  ShopItemId,
} from '../types/game';
import { ItemIcon } from './ItemIcons';

interface PowerUpBarProps {
  inventory: Inventory;
  activeCoffee: ActiveCoffeeBuff | null;
  activeExcel: ActiveExcelBuff | null;
  clinicalFreezeSec: number;
  clinicalFreezeCooldownSec: number;
  doorsClosedSec: number;
  seniorBackupActive: boolean;
  canUseFiftyFifty: boolean;
  canUsePocketNote: boolean;
  hasActivePatient: boolean;
  locked: boolean;
  onUseItem: (itemId: ShopItemId) => void;
}

export const PowerUpBar: React.FC<PowerUpBarProps> = ({
  inventory,
  activeCoffee,
  activeExcel,
  clinicalFreezeSec,
  clinicalFreezeCooldownSec,
  doorsClosedSec,
  seniorBackupActive,
  canUseFiftyFifty,
  canUsePocketNote,
  hasActivePatient,
  locked,
  onUseItem,
}) => {
  const hasAnyConsumable = (Object.values(inventory) as number[]).some((n) => n > 0);
  const hasAnyActiveBuff =
    activeCoffee !== null ||
    activeExcel !== null ||
    clinicalFreezeSec > 0 ||
    doorsClosedSec > 0 ||
    seniorBackupActive;

  if (!hasAnyConsumable && !hasAnyActiveBuff) {
    return null;
  }

  const itemButtons: {
    id: ConsumableItemId;
    label: string;
    disabled: boolean;
    tone: string;
    subNote?: string;
  }[] = [
    {
      id: 'pocket_note',
      label: 'פתק',
      disabled: locked || !hasActivePatient || !canUsePocketNote,
      tone: 'bg-sky-950/85 border-sky-400/65 text-sky-100',
    },
    {
      id: 'coffee_b10',
      label: 'קפה 10',
      disabled: locked || activeCoffee !== null,
      tone: 'bg-amber-950/80 border-amber-500/60 text-amber-100',
    },
    {
      id: 'coffee_b5',
      label: 'קפה 5',
      disabled: locked || activeCoffee !== null,
      tone: 'bg-orange-950/85 border-amber-400/75 text-amber-100',
    },
    {
      id: 'excel',
      label: 'אקסל',
      disabled: locked || activeExcel !== null,
      tone: 'bg-cyan-950/85 border-cyan-400/65 text-cyan-100',
    },
    {
      id: 'senior_backup',
      label: 'גיבוי',
      disabled: locked || seniorBackupActive,
      tone: 'bg-emerald-950/85 border-emerald-400/70 text-emerald-100',
    },
    {
      id: 'close_doors',
      label: 'דלתות',
      disabled: locked || doorsClosedSec > 0,
      tone: 'bg-rose-950/85 border-rose-400/70 text-rose-100',
    },
    {
      id: 'shift_nurse',
      label: '50/50',
      disabled: locked || !hasActivePatient || !canUseFiftyFifty,
      tone: 'bg-sky-950/85 border-sky-400/70 text-sky-100',
    },
    {
      id: 'clinical_freeze',
      label: 'הקפאה',
      disabled: locked || clinicalFreezeSec > 0 || clinicalFreezeCooldownSec > 0,
      tone: 'bg-cyan-950/90 border-cyan-300/80 text-cyan-100',
      subNote: clinicalFreezeCooldownSec > 0 ? `${Math.ceil(clinicalFreezeCooldownSec)}s` : undefined,
    },
    {
      id: 'yigal',
      label: 'יגאל',
      disabled: locked || !hasActivePatient,
      tone: 'bg-emerald-950/90 border-amber-400/80 text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.22)]',
    },
  ];

  return (
    <div className="shrink-0 mx-2 mb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
      {/* Active Buff Pills */}
      {clinicalFreezeSec > 0 && (
        <div className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-xl bg-cyan-500/25 border border-cyan-300 text-cyan-100 text-[10.5px] font-black shadow-[0_0_12px_rgba(34,211,238,0.35)]">
          <ItemIcon id="clinical_freeze" size={18} />
          <span className="font-mono-num">{clinicalFreezeSec.toFixed(1)}s</span>
        </div>
      )}

      {seniorBackupActive && (
        <div className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-500/25 border border-emerald-400 text-emerald-100 text-[10.5px] font-black">
          <ItemIcon id="senior_backup" size={18} />
          <span>מגן פעיל</span>
        </div>
      )}

      {doorsClosedSec > 0 && (
        <div className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-500/25 border border-rose-400 text-rose-100 text-[10.5px] font-black">
          <ItemIcon id="close_doors" size={18} />
          <span className="font-mono-num">{doorsClosedSec.toFixed(0)}s</span>
        </div>
      )}

      {activeCoffee && (
        <div className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500/20 border border-amber-400/75 text-amber-200 text-[10.5px] font-bold">
          <ItemIcon id={activeCoffee.type} size={18} />
          <span className="font-mono-num text-amber-300 font-extrabold">
            {activeCoffee.remainingSec.toFixed(1)}s
          </span>
        </div>
      )}

      {activeExcel && (
        <div className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/75 text-cyan-100 text-[10.5px] font-bold">
          <ItemIcon id="excel" size={18} />
          <span>×1.5🪙</span>
          <span className="font-mono-num text-cyan-300 font-extrabold">
            {activeExcel.remainingSec.toFixed(1)}s
          </span>
        </div>
      )}

      {/* Owned Consumable Buttons with Custom Vector SVG Icons */}
      {itemButtons.map((btn) => {
        const count = inventory[btn.id];
        if (count <= 0) return null;
        return (
          <button
            key={btn.id}
            type="button"
            disabled={btn.disabled}
            onClick={() => onUseItem(btn.id)}
            className={`shrink-0 flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-xl border text-[11px] font-extrabold active:scale-95 transition-all disabled:opacity-45 disabled:cursor-not-allowed ${btn.tone}`}
          >
            <ItemIcon id={btn.id} size={20} />
            <span>{btn.label}</span>
            {btn.subNote ? (
              <span className="font-mono-num text-[9.5px] text-amber-300">({btn.subNote})</span>
            ) : (
              <span className="font-mono-num opacity-90">×{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};
