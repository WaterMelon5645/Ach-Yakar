import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { ReportIssueButton } from '../../../core/components/ReportIssueButton';
import { hapticsEngine } from '../../../core/engine/haptics';
import { soundEngine } from '../../../core/engine/sound';
import { PHARM_EXTRA_FLASHCARDS } from '../data/flashcardExtras';
import { DRUG_MONOGRAPHS } from '../data/monographs';
import { PHARM_UNITS, PHARM_UNIT_BY_ID } from '../data/units';
import type { Pharm1UnitId } from '../types';

interface PharmFlashcardsScreenProps {
  onExit: () => void;
}

type DeckFilter = 'all_drugs' | 'receptors' | 'antidotes_traps' | 'pk_formulas' | Pharm1UnitId;

interface UnifiedCard {
  id: string;
  badge: string;
  title: string;
  subtitle?: string;
  prompt: string;
  backHeadline: string;
  backBody: string;
  nursingPearl: string;
  lecturerNote?: string;
}

function buildCardsForDeck(deck: DeckFilter): UnifiedCard[] {
  if (deck === 'receptors' || deck === 'antidotes_traps' || deck === 'pk_formulas') {
    return PHARM_EXTRA_FLASHCARDS.filter((c) => c.deck === deck).map((c) => ({
      id: c.id,
      badge: c.frontBadge,
      title: c.frontTitle,
      prompt: c.frontPrompt,
      backHeadline: c.backHeadline,
      backBody: c.backDetails,
      nursingPearl: c.nursingPearl,
    }));
  }

  const drugs =
    deck === 'all_drugs'
      ? DRUG_MONOGRAPHS
      : DRUG_MONOGRAPHS.filter((d) => d.unitId === deck);

  return drugs.map((d) => {
    const unit = PHARM_UNIT_BY_ID[d.unitId];
    return {
      id: d.id,
      badge: `${unit.emoji} ${d.drugClass}`,
      title: d.genericName,
      subtitle: d.brandNames,
      prompt: 'מה המנגנון, ההתוויות, תופעות הלוואי המרכזיות והדגש הסיעודי?',
      backHeadline: d.mechanism,
      backBody: `התוויות: ${d.indications} · ת״ל: ${d.adverseEffects} · אסור ב: ${d.contraindications}`,
      nursingPearl: d.nursingFocus,
      lecturerNote: d.lecturerNote,
    };
  });
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const PharmFlashcardsScreen: React.FC<PharmFlashcardsScreenProps> = ({ onExit }) => {
  const [deck, setDeck] = useState<DeckFilter>('all_drugs');
  const [cards, setCards] = useState<UnifiedCard[]>(() => buildCardsForDeck('all_drugs'));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  const touchStartX = useRef<number | null>(null);

  const deckTabs = useMemo(
    () => [
      { id: 'all_drugs' as DeckFilter, label: `💊 כל התרופות (${DRUG_MONOGRAPHS.length})` },
      { id: 'receptors' as DeckFilter, label: '⚡ קולטנים' },
      { id: 'antidotes_traps' as DeckFilter, label: '🚨 אנטידוטים ומלכודות' },
      { id: 'pk_formulas' as DeckFilter, label: '🧮 נוסחאות PK/PD' },
      ...PHARM_UNITS.filter((u) => DRUG_MONOGRAPHS.some((d) => d.unitId === u.id)).map((u) => ({
        id: u.id as DeckFilter,
        label: `${u.emoji} ${u.shortTitle}`,
      })),
    ],
    []
  );

  const switchDeck = (nextDeck: DeckFilter) => {
    setDeck(nextDeck);
    setCards(buildCardsForDeck(nextDeck));
    setIndex(0);
    setFlipped(false);
    setKnownCount(0);
    setReviewCount(0);
  };

  const handleShuffle = () => {
    setCards((prev) => shuffleArray(prev));
    setIndex(0);
    setFlipped(false);
    hapticsEngine.vibrateCarouselSnap();
  };

  const goPrev = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i - 1 + cards.length) % cards.length);
  };

  const goNext = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i + 1) % cards.length);
  };

  const handleMarkKnown = () => {
    if (cards.length === 0) return;
    soundEngine.playSuccess(2, false);
    hapticsEngine.vibrateSuccess();
    setKnownCount((k) => k + 1);
    goNext();
  };

  const handleMarkReview = () => {
    if (cards.length === 0) return;
    // Re-insert the current card 3 slots ahead so student drills it again cleanly!
    const current = cards[index];
    hapticsEngine.vibrateCarouselSnap();
    setReviewCount((r) => r + 1);
    setFlipped(false);
    if (current && cards.length > 2) {
      const nextArr = [...cards];
      const insertAt =
        index + 4 <= nextArr.length ? index + 4 : Math.min(nextArr.length, (index + 4) % nextArr.length);
      nextArr.splice(insertAt, 0, { ...current, id: `${current.id}_r${Date.now()}` });
      const adjustedNext = insertAt <= index ? (index + 2) % nextArr.length : (index + 1) % nextArr.length;
      setCards(nextArr);
      setIndex(adjustedNext);
    } else {
      setIndex((i) => (i + 1) % cards.length);
    }
  };

  const card = cards[index];

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#161a36] via-[#10182b] to-[#0a101f] text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 px-4 pt-3 pb-2 space-y-2 border-b border-white/[0.08]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-white/[0.08] border border-white/15 text-[11.5px] font-extrabold active:scale-95"
          >
            <ArrowRight className="w-3.5 h-3.5 text-emerald-300" />
            <span>חזרה ללובי</span>
          </button>

          <span className="text-[12.5px] font-black text-emerald-200">כרטיסיות 3D</span>

          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-black text-emerald-100 active:scale-95"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>ערבב</span>
          </button>
        </div>

        {/* Horizontal Scrollable Deck Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {deckTabs.map((t) => {
            const active = deck === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchDeck(t.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full border text-[11px] font-extrabold transition-all ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-sm'
                    : 'bg-white/[0.06] border-white/12 text-slate-200 hover:bg-white/[0.1]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Progress & Self-Check Counters */}
      <div className="shrink-0 px-4 pt-2.5 flex items-center justify-between text-[11px] font-bold">
        <span className="font-mono-num text-slate-300">
          כרטיסייה {cards.length > 0 ? index + 1 : 0} / {cards.length}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-emerald-300">✅ יודע/ת: {knownCount}</span>
          <span className="text-amber-300">🔁 לחיזוק: {reviewCount}</span>
        </div>
      </div>

      {/* 3D Flip Card Stage */}
      <div
        className="flex-1 min-h-0 px-4 py-3 flex flex-col justify-center"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) > 55) {
            if (delta > 0) goPrev();
            else goNext();
          }
        }}
      >
        {card ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              setFlipped((f) => !f);
              hapticsEngine.vibrateCarouselSnap();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            className="relative w-full h-full max-h-[430px] cursor-pointer select-none"
            style={{ perspective: '1100px' }}
          >
            <div
              className="relative w-full h-full transition-transform duration-500"
              style={{
                transformStyle: 'preserve-3d',
                transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              }}
            >
              {/* FRONT SIDE */}
              <div
                className="absolute inset-0 rounded-[28px] border border-emerald-400/40 bg-gradient-to-br from-[#1d2d4a] via-[#16233c] to-[#111a2e] p-5 flex flex-col justify-between shadow-2xl"
                style={{ backfaceVisibility: 'hidden' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 truncate">
                    {card.badge}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">לחצו להיפוך ↻</span>
                </div>

                <div className="text-center space-y-2.5 my-auto px-2">
                  <h2 className="text-[22px] font-black text-white leading-tight">{card.title}</h2>
                  {card.subtitle && (
                    <div className="inline-block px-3 py-1 rounded-xl bg-white/[0.08] border border-white/15 text-[12px] font-extrabold text-amber-200">
                      {card.subtitle}
                    </div>
                  )}
                  <p className="text-[12.5px] font-semibold text-slate-300 pt-2 leading-relaxed">
                    {card.prompt}
                  </p>
                </div>

                <div className="text-center text-[10.5px] font-extrabold text-emerald-300/85 flex items-center justify-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>הקישו לחשיפת התשובה והדגש הסיעודי</span>
                </div>
              </div>

              {/* BACK SIDE */}
              <div
                className="absolute inset-0 rounded-[28px] border border-violet-400/45 bg-gradient-to-br from-[#281c4c] via-[#1c163a] to-[#13112a] p-4 flex flex-col justify-between shadow-2xl overflow-y-auto no-scrollbar"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <span className="text-[13px] font-black text-white truncate">{card.title}</span>
                    <ReportIssueButton
                      courseId="pharmacology_1"
                      itemId={card.id.replace(/_r\d+$/, '')}
                      itemTitle={card.title}
                      screen="pharm_flashcards"
                      compact
                    />
                  </div>

                  <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2.5">
                    <div className="text-[10px] font-black text-violet-300 mb-0.5">
                      ⚙️ מנגנון / תשובה מרכזית
                    </div>
                    <p className="text-[12px] font-bold text-white leading-snug">
                      {card.backHeadline}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5">
                    <div className="text-[10px] font-black text-sky-300 mb-0.5">📋 פירוט קליני</div>
                    <p className="text-[11px] font-semibold text-slate-200 leading-relaxed">
                      {card.backBody}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 p-2.5">
                    <div className="text-[10px] font-black text-emerald-200 mb-0.5">
                      🩺 פנינת סיעוד למבחן
                    </div>
                    <p className="text-[11.5px] font-extrabold text-emerald-50 leading-snug">
                      {card.nursingPearl}
                    </p>
                  </div>

                  {card.lecturerNote && (
                    <div className="rounded-xl bg-amber-400/15 border border-amber-300/45 p-2 text-[11px] font-black text-amber-100">
                      🎓 דגש מרצה: {card.lecturerNote}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-slate-400 text-sm">אין כרטיסיות בקטגוריה זו</div>
        )}
      </div>

      {/* Bottom Controls: Prev / Know / Review / Next */}
      <footer className="shrink-0 px-4 pt-1 pb-3 space-y-2 border-t border-white/10 bg-[#0d1424]/95">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!card}
            onClick={handleMarkReview}
            className="py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-400/45 text-amber-100 font-black text-[12.5px] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>צריך חיזוק</span>
          </button>

          <button
            type="button"
            disabled={!card}
            onClick={handleMarkKnown}
            className="py-2.5 rounded-2xl bg-emerald-500/25 hover:bg-emerald-500/35 disabled:opacity-40 border border-emerald-400/50 text-emerald-100 font-black text-[12.5px] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <Check className="w-4 h-4" />
            <span>יודע/ת פיקס!</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goPrev}
            className="flex-1 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-[11.5px] font-extrabold text-slate-200 flex items-center justify-center gap-1 active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
            <span>הקודמת</span>
          </button>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="px-4 py-2 rounded-xl bg-violet-500/25 border border-violet-300/40 text-[11.5px] font-black text-violet-100 active:scale-95"
          >
            הפוך כרטיסייה
          </button>
          <button
            type="button"
            onClick={goNext}
            className="flex-1 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-[11.5px] font-extrabold text-slate-200 flex items-center justify-center gap-1 active:scale-95"
          >
            <span>הבאה</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </main>
  );
};
