import React, { useEffect, useState } from 'react';
import { ReportIssueButton } from '../../../../../core/components/ReportIssueButton';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Flame,
  HardDrive,
  Home,
  Loader2,
  MessageCircle,
  RotateCcw,
  Stethoscope,
  Trophy,
} from 'lucide-react';
import { DIFFICULTY_LIST } from '../data/difficulties';
import { getDetailedMistakeExplanation, RHYTHMS } from '../data/rhythms';
import { buildWhatsAppShareText } from '../engine/scoring';
import { deduplicateLeaderboard, fetchLeaderboard } from '../services/leaderboard';
import { decodeAvatarCode, DEFAULT_AVATAR } from '../services/playerProfile';
import {
  DifficultyId,
  LeaderboardEntry,
  MonitorTheme,
  PlayerProfile,
  RunSummary,
} from '../types/game';
import { AnnotatedDebriefEcg } from './AnnotatedDebriefEcg';
import { DifficultyIcon } from './DifficultyIcon';
import { MedalCelebration } from './MetallicMedal';
import { UserAvatar } from './UserAvatar';

interface EndOfRunScreenProps {
  summary: RunSummary;
  monitorTheme: MonitorTheme;
  playerProfile: PlayerProfile;
  leaderboardRefreshKey: number;
  onPlayAgain: () => void;
  onOpenPodium?: () => void;
  onGoHome: () => void;
}

type LeaderboardFilter = 'all' | DifficultyId;

export const EndOfRunScreen: React.FC<EndOfRunScreenProps> = ({
  summary,
  monitorTheme,
  playerProfile,
  leaderboardRefreshKey,
  onPlayAgain,
  onOpenPodium,
  onGoHome,
}) => {
  const [debriefOpen, setDebriefOpen] = useState(summary.mistakes.length > 0);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [source, setSource] = useState<'firebase' | 'local'>('local');
  const [filter, setFilter] = useState<LeaderboardFilter>('all');
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    fetchLeaderboard().then((res) => {
      if (!active) return;
      setEntries(res.entries);
      setSource(res.source);
    });
    return () => {
      active = false;
    };
  }, [leaderboardRefreshKey]);

  const rankColors =
    summary.rank === 'S'
      ? 'from-amber-300 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.55)]'
      : summary.rank === 'A'
        ? 'from-emerald-400 to-green-500 text-slate-950 shadow-[0_0_20px_rgba(34,197,94,0.45)]'
        : summary.rank === 'B'
          ? 'from-sky-400 to-blue-500 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.4)]'
          : 'from-slate-500 to-slate-600 text-white';

  const getShareText = () =>
    buildWhatsAppShareText({
      rank: summary.rank,
      score: summary.score,
      outcomes: summary.outcomes,
      maxCombo: summary.maxCombo,
      highestWave: summary.highestWave,
      challengerName: playerProfile.displayName || null,
    });

  const handleCopyShare = async () => {
    const text = getShareText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2600);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDirectWhatsApp = () => {
    const text = getShareText();
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const visibleEntries = deduplicateLeaderboard(entries, filter, 20);

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-[#070b10] overflow-hidden">
      {/* Compact Header Summary */}
      <div className="shrink-0 px-4 pt-3.5 pb-3 bg-gradient-to-b from-[#111b2c] to-[#090f18] border-b border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserAvatar config={playerProfile.avatar} size={46} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-rose-400 tracking-wide">
                  המשמרת הסתיימה · {playerProfile.displayName}
                </span>
                <DifficultyIcon difficulty={summary.difficulty} size={18} />
              </div>
              <h1 className="text-[25px] font-black text-white leading-tight font-mono-num">
                {summary.score.toLocaleString('en-US')}{' '}
                <span className="text-[13px] font-sans font-bold text-slate-400">נק׳</span>
              </h1>
            </div>
          </div>

          <div
            className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${rankColors} flex flex-col items-center justify-center shrink-0`}
          >
            <span className="text-[9px] font-black uppercase tracking-wider opacity-80 leading-none">
              ציון
            </span>
            <span className="font-mono-num text-[28px] font-black leading-none mt-0.5">
              {summary.rank}
            </span>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-3 gap-2 mt-2.5">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 py-1.5 px-2 text-center">
            <div className="font-mono-num text-[16px] font-extrabold text-emerald-400">
              {summary.patientsCleared}
            </div>
            <div className="text-[10px] text-slate-400 font-medium">מטופלים שטופלו</div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 py-1.5 px-2 text-center">
            <div className="font-mono-num text-[16px] font-extrabold text-amber-400 flex items-center justify-center gap-0.5">
              <span>{summary.maxCombo}</span>
              <Flame className="w-3.5 h-3.5" />
            </div>
            <div className="text-[10px] text-slate-400 font-medium">רצף שיא</div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 py-1.5 px-2 text-center">
            <div className="font-mono-num text-[16px] font-extrabold text-sky-400">
              גל {summary.highestWave}
            </div>
            <div className="text-[10px] text-slate-400 font-medium">שיא עומס</div>
          </div>
        </div>

        {/* Leftover shift coins banked to Personal Bank */}
        {summary.leftoverCoinsBanked > 0 && (
          <div className="mt-2 rounded-xl bg-amber-950/45 border border-amber-400/40 px-3 py-1.5 text-center text-[11px] font-extrabold text-amber-200">
            🏦 עודף המשמרת:{' '}
            <span className="font-mono-num text-amber-300 font-black">
              +{summary.leftoverCoinsBanked} 🪙
            </span>{' '}
            הועברו לקופה האישית (יתרה:{' '}
            <span className="font-mono-num text-white">
              {playerProfile.bankCoins.toLocaleString('en-US')} 🪙
            </span>
            )
          </div>
        )}

        {/* WhatsApp Direct Challenge Share + Copy Row */}
        <div className="mt-2.5 flex gap-1.5">
          <button
            type="button"
            onClick={handleDirectWhatsApp}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#25D366]/18 hover:bg-[#25D366]/28 border border-[#25D366]/60 text-[#4ade80] font-extrabold text-[13px] flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>אתגר חבר בוואטסאפ</span>
          </button>

          <button
            type="button"
            onClick={handleCopyShare}
            title="העתק הודעת שיתוף וקישור אתגר"
            className="shrink-0 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-[12px] flex items-center gap-1.5 active:scale-[0.98] transition-all"
          >
            {copiedNotice ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">הועתק!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>העתק</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Middle: Medal Dopamine Celebration + Annotated Debrief + Auto-Synced Leaderboard */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-3.5 py-3 space-y-3">
        {/* Dopamine Celebration for Medals Unlocked in This Shift */}
        {summary.unlockedMedals.length > 0 && (
          <MedalCelebration medals={summary.unlockedMedals} variant="inline" />
        )}

        {/* Visual Pattern Review (תחקיר משמרת עם רצועות אק״ג מסומנות!) */}
        <section className="rounded-2xl bg-[#0e1624] border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setDebriefOpen((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-right"
          >
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-emerald-400" />
              <span className="text-[13.5px] font-extrabold text-white">
                תחקיר משמרת וסימון על הגל ({summary.mistakes.length} טעויות)
              </span>
            </div>
            {debriefOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {debriefOpen && (
            <div className="px-3 pb-3 space-y-2.5 border-t border-slate-800/80 pt-2.5">
              {summary.mistakes.length === 0 ? (
                <div className="text-center py-3 text-xs font-bold text-emerald-300">
                  משמרת נקייה מאפס טעויות אבחון! 🏆
                </div>
              ) : (
                summary.mistakes.map((m) => {
                  const correctDef = RHYTHMS[m.correctRhythm];
                  const tappedDef = m.tappedRhythm ? RHYTHMS[m.tappedRhythm] : null;
                  const whyText = getDetailedMistakeExplanation(m.correctRhythm, m.tappedRhythm);

                  return (
                    <div
                      key={m.id}
                      className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 text-right"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px] mb-0.5">
                        <span className="font-extrabold text-emerald-400">
                          ✓ {correctDef.hebrewName} ({correctDef.englishName})
                        </span>
                        <span className="text-slate-500 font-mono-num text-[10px]">גל {m.wave}</span>
                      </div>

                      <div className="text-[11px] text-rose-400 font-semibold">
                        {tappedDef
                          ? `✗ לחצת: ${tappedDef.hebrewName} (${tappedDef.englishName})`
                          : '✗ המיטה קרסה (היציבות הגיעה ל-0%)'}
                      </div>

                      <AnnotatedDebriefEcg rhythmId={m.correctRhythm} monitorTheme={monitorTheme} />

                      <p className="text-[11.5px] leading-relaxed text-amber-100 bg-amber-950/35 rounded-lg px-2.5 py-1.5 border border-amber-500/30 mb-1.5">
                        <span className="text-amber-400 font-extrabold">מה פספסת? </span>
                        {whyText}
                      </p>

                      <p className="text-[11px] leading-relaxed text-slate-300 bg-slate-900/90 rounded-lg px-2.5 py-1.5 border border-slate-800">
                        <span className="text-sky-400 font-bold">כלל זיהוי: </span>
                        {correctDef.visualRule}
                      </p>

                      <div className="pt-1.5 flex justify-end">
                        <ReportIssueButton
                          courseId="internal_med_1"
                          itemId={`ecg_${m.correctRhythm}`}
                          itemTitle={`${correctDef.hebrewName} (${correctDef.englishName})`}
                          screen="ecg_shift"
                          compact
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>

        {/* Auto-Synced Leaderboard (No manual nickname form!) */}
        <section className="rounded-2xl bg-[#0e1624] border border-slate-800 p-3">
          <div className="flex items-center justify-between mb-2 gap-2">
            <div className="flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h2 className="text-[13.5px] font-extrabold text-white">טבלת המובילים</h2>
            </div>
            <div className="flex items-center gap-2">
              {onOpenPodium && (
                <button
                  type="button"
                  onClick={onOpenPodium}
                  className="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 text-amber-200 text-[10px] font-black active:scale-95 transition-all"
                >
                  🏆 פודיום 3D
                </button>
              )}
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                {source === 'firebase' ? (
                  <>
                    <Cloud className="w-3 h-3 text-emerald-400" />
                    <span>גלובלי</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3 h-3 text-sky-400" />
                    <span>מקומי</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Smart Auto-Submit Status Pill */}
          {summary.autoSubmitStatus === 'pending' && (
            <div className="mb-2.5 px-3 py-2 rounded-xl bg-sky-950/50 border border-sky-500/45 text-[11.5px] font-bold text-sky-200 flex items-center justify-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>שומר שיא אישי חדש תחת {playerProfile.displayName}...</span>
            </div>
          )}
          {summary.autoSubmitStatus === 'saved_new_pb' && (
            <div className="mb-2.5 px-3 py-2 rounded-xl bg-emerald-950/55 border border-emerald-400/60 text-[11.5px] font-black text-emerald-200 text-center">
              🏆 שיא אישי חדש נשמר אוטומטית תחת {playerProfile.displayName} ✓
            </div>
          )}
          {summary.autoSubmitStatus === 'kept_higher_pb' && (
            <div className="mb-2.5 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700 text-[11px] font-bold text-slate-300 text-center">
              השיא שלך בטבלה נשאר{' '}
              <span className="font-mono-num text-amber-300 font-black">
                {summary.previousBestScore.toLocaleString('en-US')}
              </span>{' '}
              נק׳ (תחת {playerProfile.displayName})
            </div>
          )}
          {summary.autoSubmitStatus === 'zero_score' && (
            <div className="mb-2.5 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] font-semibold text-slate-400 text-center">
              אבחן לפחות מטופל אחד כדי להעלות שיא לטבלת המובילים
            </div>
          )}
          {summary.autoSubmitStatus === 'error' && (
            <div className="mb-2.5 px-3 py-1.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-[11px] font-bold text-amber-200 text-center">
              השיא נשמר מקומית במכשיר (חיבור לענן לא זמין כרגע)
            </div>
          )}

          {/* Primary "כללי" tab + compact side difficulty filter tabs */}
          <div className="flex items-center gap-1 mb-2.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all ${
                filter === 'all'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              🏆 כללי
            </button>

            <div className="flex items-center gap-1 mr-auto">
              {DIFFICULTY_LIST.map((d) => {
                const active = filter === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setFilter(d.id)}
                    className={`shrink-0 px-1.5 py-1 rounded-lg border flex items-center gap-1 text-[10px] font-bold transition-all ${
                      active
                        ? 'bg-slate-800 border-amber-400/75 text-white'
                        : 'bg-slate-950/70 border-slate-800/80 text-slate-400'
                    }`}
                  >
                    <DifficultyIcon difficulty={d.id} size={16} />
                    <span>{d.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            {visibleEntries.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-400">
                {filter === 'all'
                  ? 'עדיין אין שיאים — שבור שיא ראשון במשמרת הבאה!'
                  : 'אין עדיין שיאים בדרגת הקושי הזו.'}
              </div>
            ) : (
              visibleEntries.map((entry, idx) => {
                const isMine =
                  Boolean(entry.playerId && entry.playerId === playerProfile.playerId) ||
                  Boolean(entry.isCurrentUser);
                const rankTxt =
                  idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-[12px] ${
                      isMine
                        ? 'bg-emerald-500/20 border-emerald-400/80 ring-1 ring-emerald-400/40'
                        : 'bg-slate-900/75 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        dir="ltr"
                        className="w-7 text-center font-mono-num text-[11px] font-bold text-slate-300 shrink-0"
                      >
                        {rankTxt}
                      </span>
                      <div className="relative shrink-0">
                        <UserAvatar
                          config={decodeAvatarCode(entry.avatarCode) ?? DEFAULT_AVATAR}
                          size={26}
                          animated={false}
                        />
                        <div className="absolute -bottom-1 -left-1 rounded-full bg-slate-950 p-[1px]">
                          <DifficultyIcon difficulty={entry.difficulty} size={14} />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`font-bold truncate block ${
                            isMine ? 'text-emerald-200' : 'text-slate-100'
                          }`}
                        >
                          {entry.nickname}
                          {isMine && (
                            <span className="mr-1 text-[10px] font-black text-emerald-300">
                              (את/ה)
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {entry.metaSummary || `גל ${entry.wave} • ${entry.patientsCleared} מטופלים`}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono-num font-extrabold text-emerald-400 shrink-0">
                      {entry.score.toLocaleString('en-US')}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Fixed Bottom Action Buttons */}
      <div className="shrink-0 px-3.5 py-2.5 bg-[#090e16] border-t border-slate-800 flex gap-2">
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex-1 py-3 rounded-2xl bg-gradient-to-l from-emerald-500 to-green-500 text-slate-950 font-black text-[15px] flex items-center justify-center gap-2 shadow-[0_4px_18px_rgba(34,197,94,0.35)] active:scale-[0.98]"
        >
          <RotateCcw className="w-4 h-4" />
          <span>משמרת חדשה</span>
        </button>

        <button
          type="button"
          onClick={onGoHome}
          aria-label="מסך הבית"
          className="px-4 py-3 rounded-2xl bg-slate-800/90 border border-slate-700 text-slate-200 font-bold text-[14px] flex items-center justify-center gap-1.5 active:scale-[0.98]"
        >
          <Home className="w-4 h-4" />
          <span>בית</span>
        </button>
      </div>
    </main>
  );
};
