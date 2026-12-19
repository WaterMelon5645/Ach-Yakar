import React, { useState } from 'react';
import { Check, Dices, ShieldCheck, Sparkles } from 'lucide-react';
import { createRandomAvatar } from '../services/playerProfile';
import type { AvatarConfig, ChallengeInfo } from '../types/platform';
import { GoldenStethoscopeLogo } from './GoldenStethoscopeLogo';
import {
  USER_GLASSES_LABELS,
  USER_HAIR_LABELS,
  USER_OUTFITS,
  USER_SKIN_TONES,
  UserAvatar,
} from './UserAvatar';

interface OnboardingModalProps {
  initialAvatar: AvatarConfig;
  incomingChallenge?: ChallengeInfo | null;
  onComplete: (displayName: string, avatar: AvatarConfig) => void;
}

const STARTER_OUTFITS = [0, 1, 2, 5, 7, 8, 9];
const STARTER_GLASSES = [0, 1, 2, 5];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  initialAvatar,
  incomingChallenge,
  onComplete,
}) => {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<AvatarConfig>(initialAvatar);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = name.trim();
  const isValid = trimmed.length >= 2 && trimmed.length <= 16;

  const handleRandomize = () => {
    setAvatar(createRandomAvatar(['none']));
  };

  const cycleStarterList = (field: 'outfit' | 'glasses', list: number[]) => {
    setAvatar((prev) => {
      const idx = list.indexOf(prev[field]);
      const next = list[(idx + 1) % list.length];
      return { ...prev, [field]: next };
    });
  };

  const cycleField = <K extends 'hair' | 'skin'>(field: K, max: number) => {
    setAvatar((prev) => ({
      ...prev,
      [field]: (prev[field] + 1) % max,
    }));
  };

  const handlePrimaryClick = () => {
    if (!isValid) {
      setError('בחר/י כינוי בין 2 ל-16 תווים');
      return;
    }
    setError(null);
    setConfirming(true);
  };

  const handleFinalConfirm = () => {
    if (!isValid) return;
    onComplete(trimmed, avatar);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#050910]/95 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-[385px] max-h-[94dvh] rounded-3xl bg-[#0d1624] border border-amber-400/40 shadow-[0_0_44px_rgba(251,191,36,0.18)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-4 pt-4 pb-3 bg-gradient-to-b from-amber-950/45 via-[#111b2c] to-[#0d1624] border-b border-slate-800 text-center">
          <div className="flex justify-center mb-1.5">
            <div className="p-1.5 rounded-2xl bg-amber-500/15 border border-amber-400/40">
              <GoldenStethoscopeLogo size={38} />
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10.5px] font-extrabold mb-1">
            <Sparkles className="w-3 h-3" />
            <span>פתיחת כרטיס סטודנט מאוחד</span>
          </div>
          <h2 className="text-xl font-black text-white leading-tight">
            ברוכים הבאים ל״אח יקר״!
          </h2>
          <p className="text-[11.5px] text-slate-300 mt-1">
            הדמות, המדליות והקופה שלך ילוו אותך בכל 6 הקורסים ועל הפודיום
          </p>

          {incomingChallenge && (
            <div className="mt-2 rounded-xl bg-amber-500/15 border border-amber-400/45 px-2.5 py-1.5 text-[11px] font-bold text-amber-200">
              🔥 <span className="text-white font-black">{incomingChallenge.challenger}</span> מאתגר/ת
              אותך לשבור{' '}
              <span className="font-mono-num text-amber-300 font-black">
                {incomingChallenge.targetScore.toLocaleString('en-US')}
              </span>{' '}
              נק׳!
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-4 py-3 space-y-3">
          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3 flex flex-col items-center">
            <UserAvatar config={avatar} size={84} />

            <button
              type="button"
              onClick={handleRandomize}
              className="mt-2.5 px-3.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-[12px] font-black flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <Dices className="w-4 h-4" />
              <span>הגרל דמות 🎲</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5 w-full mt-2.5">
              <button
                type="button"
                onClick={() => cycleStarterList('outfit', STARTER_OUTFITS)}
                className="px-2 py-1.5 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-slate-200 hover:border-amber-400/50 transition-colors truncate"
              >
                👕 {USER_OUTFITS[avatar.outfit]?.label}
              </button>
              <button
                type="button"
                onClick={() => cycleField('hair', USER_HAIR_LABELS.length)}
                className="px-2 py-1.5 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-slate-200 hover:border-amber-400/50 transition-colors truncate"
              >
                ✂️ {USER_HAIR_LABELS[avatar.hair]}
              </button>
              <button
                type="button"
                onClick={() => cycleStarterList('glasses', STARTER_GLASSES)}
                className="px-2 py-1.5 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-slate-200 hover:border-amber-400/50 transition-colors truncate"
              >
                🕶️ {USER_GLASSES_LABELS[avatar.glasses]}
              </button>
              <button
                type="button"
                onClick={() => cycleField('skin', USER_SKIN_TONES.length)}
                className="px-2 py-1.5 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-slate-200 hover:border-amber-400/50 transition-colors flex items-center justify-center gap-1.5"
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-white/40 inline-block"
                  style={{ backgroundColor: USER_SKIN_TONES[avatar.skin] }}
                />
                <span>גוון עור</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5">
              אפשר לעצב לפרטי פרטים ולקנות פריטים שווים בחנות הדמות בכל רגע
            </p>
          </div>

          <div>
            <label
              htmlFor="onboarding-name-input"
              className="block text-[12px] font-black text-slate-200 mb-1"
            >
              שם תצוגה לטבלת המובילים (2–16 תווים)
            </label>
            <input
              id="onboarding-name-input"
              type="text"
              maxLength={16}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setConfirming(false);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (confirming) handleFinalConfirm();
                  else handlePrimaryClick();
                }
              }}
              placeholder="למשל: נועה / עמית"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none px-3.5 py-2.5 text-sm font-bold text-white placeholder:text-slate-500"
            />
            {error && <p className="text-[11px] text-rose-400 font-bold mt-1">{error}</p>}
          </div>

          {confirming ? (
            <div className="rounded-2xl bg-amber-500/12 border border-amber-400/50 p-3 space-y-2.5 animate-medal-pop">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-[11.5px] font-bold text-amber-100 leading-snug">
                  השם <span className="text-white font-black">״{trimmed}״</span> נשמר קבוע במכשיר
                  לפודיום המובילים ולפרופיל שלך — בטוח/ה שזה הכינוי?
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="col-span-1 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold active:scale-95"
                >
                  תקן
                </button>
                <button
                  type="button"
                  onClick={handleFinalConfirm}
                  className="col-span-2 py-2.5 rounded-xl bg-gradient-to-l from-amber-500 via-yellow-400 to-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(251,191,36,0.4)] active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>יאללה, בוא נתחיל! ✨</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handlePrimaryClick}
              disabled={!isValid}
              className="w-full py-3 rounded-2xl bg-gradient-to-l from-amber-500 via-yellow-400 to-amber-300 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-[15px] shadow-[0_0_20px_rgba(251,191,36,0.3)] active:scale-[0.98] transition-all"
            >
              שמור פרופיל והיכנס ל״אח יקר״
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
