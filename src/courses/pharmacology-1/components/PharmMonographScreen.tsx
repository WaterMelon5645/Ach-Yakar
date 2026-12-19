import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Search,
  X,
} from 'lucide-react';
import { ReportIssueButton } from '../../../core/components/ReportIssueButton';
import { DRUG_MONOGRAPHS } from '../data/monographs';
import { PHARM_UNITS, PHARM_UNIT_BY_ID } from '../data/units';
import type { Pharm1UnitId } from '../types';

interface PharmMonographScreenProps {
  onExit: () => void;
}

export const PharmMonographScreen: React.FC<PharmMonographScreenProps> = ({ onExit }) => {
  const [query, setQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<'all' | Pharm1UnitId>('all');
  const [expandedId, setExpandedId] = useState<string | null>(DRUG_MONOGRAPHS[0]?.id ?? null);

  const filteredDrugs = useMemo(() => {
    const clean = query.trim().toLowerCase();
    return DRUG_MONOGRAPHS.filter((drug) => {
      if (unitFilter !== 'all' && drug.unitId !== unitFilter) return false;
      if (!clean) return true;
      const haystack = [
        drug.genericName,
        drug.brandNames,
        drug.drugClass,
        drug.mechanism,
        drug.indications,
        drug.adverseEffects,
        drug.contraindications,
        drug.nursingFocus,
        drug.lecturerNote ?? '',
        drug.searchTags ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(clean);
    });
  }, [query, unitFilter]);

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#1e1735] via-[#131129] to-[#0b0d1f] text-slate-100 overflow-hidden">
      {/* Header + Live Search */}
      <header className="shrink-0 px-4 pt-3 pb-2.5 space-y-2.5 border-b border-white/[0.08] bg-[#16122e]/90">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-white/[0.08] border border-white/15 text-[11.5px] font-extrabold active:scale-95"
          >
            <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
            <span>חזרה ללובי</span>
          </button>

          <div className="flex items-center gap-1.5 text-[12.5px] font-black text-amber-200">
            <BookOpen className="w-4 h-4" />
            <span>מילון מונוגרפיות</span>
          </div>

          <span className="font-mono-num text-[10.5px] font-bold text-slate-300">
            {filteredDrugs.length}/{DRUG_MONOGRAPHS.length}
          </span>
        </div>

        {/* Instant Bilingual Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חפש/י תרופה בעברית או באנגלית (למשל Digoxin, דיובאן, פוסיד)..."
            className="w-full rounded-2xl bg-white/[0.08] border border-white/15 focus:border-amber-300/60 focus:outline-none pr-9 pl-8 py-2.5 text-[12.5px] font-bold text-white placeholder:text-slate-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="נקה חיפוש"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Unit Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setUnitFilter('all')}
            className={`shrink-0 px-3 py-1 rounded-full border text-[10.5px] font-extrabold transition-all ${
              unitFilter === 'all'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-white/[0.06] border-white/12 text-slate-200'
            }`}
          >
            הכל ({DRUG_MONOGRAPHS.length})
          </button>
          {PHARM_UNITS.map((u) => {
            const uCount = DRUG_MONOGRAPHS.filter((d) => d.unitId === u.id).length;
            if (uCount === 0) return null;
            const active = unitFilter === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setUnitFilter(u.id)}
                className={`shrink-0 px-2.5 py-1 rounded-full border text-[10.5px] font-extrabold transition-all ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/[0.06] border-white/12 text-slate-200'
                }`}
              >
                {u.emoji} {u.shortTitle} ({uCount})
              </button>
            );
          })}
        </div>
      </header>

      {/* Scrollable Monographs List */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 space-y-2.5">
        {filteredDrugs.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center space-y-2">
            <div className="text-2xl">🔍</div>
            <div className="text-[13px] font-black text-white">לא נמצאו תרופות תואמות</div>
            <p className="text-[11px] font-semibold text-slate-400">
              נסו לחפש לפי שם גנרי, שם מסחרי או מנגנון (למשל ACE, חוסם בטא, משתן).
            </p>
          </div>
        ) : (
          filteredDrugs.map((drug) => {
            const unit = PHARM_UNIT_BY_ID[drug.unitId];
            const isOpen = expandedId === drug.id;

            return (
              <article
                key={drug.id}
                className={`rounded-[20px] border transition-all overflow-hidden ${
                  isOpen
                    ? 'border-amber-300/45 bg-[#201940]/95 shadow-lg'
                    : 'border-white/12 bg-white/[0.05] hover:bg-white/[0.08]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : drug.id)}
                  className="w-full p-3.5 text-right flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[14px] font-black text-white leading-tight">
                        {drug.genericName}
                      </span>
                      {drug.lecturerNote && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200">
                          🎓 דגש מרצה
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-bold text-amber-200/90 mt-0.5 truncate">
                      {drug.brandNames}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-300 mt-0.5 truncate">
                      {unit.emoji} {drug.drugClass}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-white/10 space-y-2 text-[11.5px] leading-relaxed">
                    <div className="rounded-xl bg-white/[0.05] p-2.5">
                      <span className="font-black text-violet-300">⚙️ מנגנון פעולה: </span>
                      <span className="text-slate-100">{drug.mechanism}</span>
                    </div>
                    <div className="rounded-xl bg-white/[0.05] p-2.5">
                      <span className="font-black text-sky-300">🎯 התוויות עיקריות: </span>
                      <span className="text-slate-100">{drug.indications}</span>
                    </div>
                    <div className="rounded-xl bg-white/[0.05] p-2.5">
                      <span className="font-black text-amber-300">⚠️ תופעות לוואי: </span>
                      <span className="text-slate-100">{drug.adverseEffects}</span>
                    </div>
                    <div className="rounded-xl bg-rose-500/12 border border-rose-400/30 p-2.5">
                      <span className="font-black text-rose-200">🚫 התוויות נגד: </span>
                      <span className="text-rose-50">{drug.contraindications}</span>
                    </div>
                    <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/35 p-2.5">
                      <span className="font-black text-emerald-200">🩺 דגשים סיעודיים: </span>
                      <span className="text-emerald-50">{drug.nursingFocus}</span>
                    </div>
                    {drug.lecturerNote && (
                      <div className="rounded-xl bg-amber-400/18 border border-amber-300/50 p-2.5 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        <span className="text-amber-100 font-bold">
                          🎓 דגש מרצה למבחן: {drug.lecturerNote}
                        </span>
                      </div>
                    )}
                    <div className="pt-1 flex justify-end">
                      <ReportIssueButton
                        courseId="pharmacology_1"
                        itemId={drug.id}
                        itemTitle={`${drug.genericName} (${drug.brandNames})`}
                        screen="monographs"
                      />
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </main>
  );
};
