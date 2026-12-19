import React, { useEffect, useState } from 'react';
import { ArrowRight, Cloud, Crown, HardDrive, Sparkles, Trophy } from 'lucide-react';
import { ACTIVE_COURSES, COURSE_BY_ID } from '../data/courses';
import {
  buildCourseLeaderboard,
  buildOverallChampions,
  fetchAllLeaderboardScores,
} from '../services/leaderboard';
import { DEFAULT_AVATAR, decodeAvatarCode } from '../services/playerProfile';
import type { CourseId, LeaderboardEntryV2, OverallChampionEntry } from '../types/platform';
import { PodiumCharacter3D } from './PodiumCharacter3D';
import { UserAvatar } from './UserAvatar';

interface LeaderboardScreenProps {
  currentPlayerId?: string;
  initialScope?: 'overall' | CourseId;
  onBack: () => void;
}

interface PedestalStyle {
  rank: 1 | 2 | 3;
  heightClass: string;
  medal: string;
  topFill: string;
  frontGrad: string;
  borderColor: string;
  numColor: string;
  delay: string;
  charWidth: number;
}

const PEDESTAL_STYLES: Record<1 | 2 | 3, PedestalStyle> = {
  1: {
    rank: 1,
    heightClass: 'h-[104px]',
    medal: '🥇',
    topFill: 'linear-gradient(180deg, #fde68a 0%, #f59e0b 100%)',
    frontGrad: 'from-amber-400/95 via-amber-500/90 to-amber-700/95',
    borderColor: 'border-amber-300/80',
    numColor: 'text-amber-100',
    delay: '0.06s',
    charWidth: 82,
  },
  2: {
    rank: 2,
    heightClass: 'h-[80px]',
    medal: '🥈',
    topFill: 'linear-gradient(180deg, #f1f5f9 0%, #94a3b8 100%)',
    frontGrad: 'from-slate-300/90 via-slate-400/85 to-slate-600/95',
    borderColor: 'border-slate-200/75',
    numColor: 'text-slate-100',
    delay: '0.16s',
    charWidth: 70,
  },
  3: {
    rank: 3,
    heightClass: 'h-[66px]',
    medal: '🥉',
    topFill: 'linear-gradient(180deg, #fed7aa 0%, #c2410c 100%)',
    frontGrad: 'from-orange-400/90 via-amber-700/90 to-orange-950/95',
    borderColor: 'border-orange-300/70',
    numColor: 'text-orange-100',
    delay: '0.24s',
    charWidth: 68,
  },
};

const CARDIO_MODE_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'כל הרמות' },
  { id: 'ecg_beginner', label: 'מתחיל' },
  { id: 'ecg_advanced', label: 'מתקדם' },
  { id: 'ecg_yigal', label: 'ד״ר יגאל' },
];

const PHARM1_MODE_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'כל הרמות' },
  { id: 'medroom_student', label: 'סטודנט' },
  { id: 'medroom_ward_nurse', label: 'אח/ות מחלקה' },
  { id: 'medroom_clinical_expert', label: 'מומחה קליני' },
];

interface NormalizedPodiumItem {
  key: string;
  nickname: string;
  avatarCode?: string;
  scoreLabel: string;
  subtitle: string;
  isCurrentUser?: boolean;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  currentPlayerId,
  initialScope = 'overall',
  onBack,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntryV2[]>([]);
  const [source, setSource] = useState<'firebase' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<'overall' | CourseId>(initialScope);
  const [modeFilter, setModeFilter] = useState<string>('all');

  useEffect(() => {
    let active = true;
    fetchAllLeaderboardScores().then((res) => {
      if (!active) return;
      setEntries(res.entries);
      setSource(res.source);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const overallList: OverallChampionEntry[] =
    scope === 'overall' ? buildOverallChampions(entries, currentPlayerId, 20) : [];

  const courseList: LeaderboardEntryV2[] =
    scope !== 'overall'
      ? buildCourseLeaderboard(entries, scope, modeFilter, currentPlayerId, 20)
      : [];

  const displayList: NormalizedPodiumItem[] =
    scope === 'overall'
      ? overallList.map((o) => ({
          key: `ov-${o.playerId}`,
          nickname: o.nickname,
          avatarCode: o.avatarCode,
          scoreLabel: `${o.totalNormalizedScore.toLocaleString('en-US')} נק׳`,
          subtitle: `${o.coursesPlayed} ${o.coursesPlayed === 1 ? 'קורס' : 'קורסים'}`,
          isCurrentUser: o.isCurrentUser,
        }))
      : courseList.map((e) => ({
          key: e.id,
          nickname: e.nickname,
          avatarCode: e.avatarCode,
          scoreLabel: e.rawScore.toLocaleString('en-US'),
          subtitle: e.metaSummary || COURSE_BY_ID[e.courseId].shortTitle,
          isCurrentUser: e.isCurrentUser,
        }));

  const podiumSlots: { rank: 1 | 2 | 3; item: NormalizedPodiumItem | null }[] = [
    { rank: 2, item: displayList[1] ?? null },
    { rank: 1, item: displayList[0] ?? null },
    { rank: 3, item: displayList[2] ?? null },
  ];
  const restItems = displayList.slice(3);

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-[#070b10] overflow-hidden">
      {/* Top Header */}
      <header className="shrink-0 px-3 py-2.5 bg-[#0b121e]/95 border-b border-slate-800/90 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition-all"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>חזרה</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
          <h1 className="text-[15.5px] font-black text-white truncate">פודיום אח יקר</h1>
        </div>

        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-[9.5px] font-bold text-slate-300">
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
      </header>

      {/* Tier 1 Tabs: Overall Degree Champions + Each Active Course */}
      <div className="shrink-0 px-2.5 py-2 bg-[#090f1a] border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => {
            setScope('overall');
            setModeFilter('all');
          }}
          className={`shrink-0 px-3 py-1.5 rounded-xl text-[11.5px] font-black border transition-all flex items-center gap-1 ${
            scope === 'overall'
              ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Crown className="w-3.5 h-3.5" />
          <span>אלופי התואר (כללי)</span>
        </button>

        {ACTIVE_COURSES.map((course) => (
          <button
            key={course.id}
            type="button"
            onClick={() => {
              setScope(course.id);
              setModeFilter('all');
            }}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-[11.5px] font-black border transition-all flex items-center gap-1 ${
              scope === course.id
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(34,197,94,0.2)]'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>{course.emoji}</span>
            <span>{course.leaderboardLabel}</span>
          </button>
        ))}
      </div>

      {/* Optional Sub-mode filter pills per active course */}
      {(scope === 'internal_med_1' || scope === 'pharmacology_1') && (
        <div className="shrink-0 px-2.5 py-1.5 bg-[#080d16] border-b border-slate-800/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(scope === 'internal_med_1' ? CARDIO_MODE_FILTERS : PHARM1_MODE_FILTERS).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setModeFilter(f.id)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all ${
                modeFilter === f.id
                  ? scope === 'pharmacology_1'
                    ? 'bg-violet-500/20 border-violet-400/70 text-violet-200'
                    : 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Scrollable Stage + Rest List */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-3 pb-4">
        {scope === 'overall' && (
          <div className="mt-2.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-[11px] text-amber-100/90 font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              דירוג משוקלל הוגן: כל קורס פעיל תורם עד 1,000 נק׳ תואר לפי השיא האישי שלך בו.
            </span>
          </div>
        )}

        {/* 3D Podium Stage */}
        <section className="relative mt-3 pt-4 pb-2 px-1 rounded-3xl bg-gradient-to-b from-[#111c2e]/90 via-[#0b1322] to-[#070b10] border border-slate-800/90 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-75"
            style={{
              background:
                'radial-gradient(ellipse at 50% 0%, rgba(251,191,36,0.22) 0%, rgba(7,11,16,0) 72%)',
            }}
          />

          {loading ? (
            <div className="py-16 text-center text-xs font-bold text-slate-400">
              טוען את פודיום המובילים...
            </div>
          ) : (
            <div className="relative z-10 grid grid-cols-3 items-end gap-2 pt-2 px-1">
              {podiumSlots.map(({ rank, item }) => {
                const style = PEDESTAL_STYLES[rank];
                const cfg = item ? decodeAvatarCode(item.avatarCode) ?? DEFAULT_AVATAR : null;

                return (
                  <div
                    key={rank}
                    className="flex flex-col items-center animate-podium-rise"
                    style={{ animationDelay: style.delay }}
                  >
                    {/* Character or Ghost Invite */}
                    {item && cfg ? (
                      <div className="flex flex-col items-center mb-1">
                        <div className="animate-podium-bob">
                          <PodiumCharacter3D config={cfg} rank={rank} width={style.charWidth} />
                        </div>
                        <div
                          className={`mt-0.5 text-[11.5px] font-black truncate max-w-[100px] ${
                            item.isCurrentUser ? 'text-amber-300' : 'text-white'
                          }`}
                        >
                          {item.nickname}
                        </div>
                        <div className="font-mono-num text-[10.5px] font-extrabold text-amber-300">
                          {item.scoreLabel}
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-end mb-2 min-h-[104px]">
                        <div className="w-12 h-12 rounded-2xl border-2 border-dashed border-slate-700/80 bg-slate-900/50 flex items-center justify-center text-lg opacity-60">
                          {style.medal}
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 mt-1">מקום פנוי</span>
                      </div>
                    )}

                    {/* Metallic 3D Pedestal Block */}
                    <div className="w-full">
                      <div
                        className="h-2.5 w-full rounded-t-lg border-t border-x border-white/30"
                        style={{ background: style.topFill }}
                      />
                      <div
                        className={`${style.heightClass} w-full rounded-b-xl bg-gradient-to-b ${style.frontGrad} border-x border-b ${style.borderColor} flex flex-col items-center justify-center shadow-lg px-1`}
                      >
                        <span className="text-lg leading-none">{style.medal}</span>
                        <span className={`font-mono-num text-xl font-black leading-none mt-0.5 ${style.numColor}`}>
                          #{rank}
                        </span>
                        {item && (
                          <span className="text-[9px] font-bold text-white/85 truncate max-w-full mt-1">
                            {item.subtitle}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Empty State Encouragement when 0 entries */}
        {!loading && displayList.length === 0 && (
          <div className="mt-4 rounded-2xl bg-slate-900/75 border border-slate-800 p-4 text-center">
            <div className="text-2xl mb-1">🏆</div>
            <div className="text-[13.5px] font-black text-white">הפודיום פתוח ונקי לגמרי!</div>
            <p className="text-[11.5px] text-slate-400 mt-1">
              סיים/י משמרת בפנימית או בפרמקולוגיה כדי להיות הראשונים על פדסטל הזהב של ״אח יקר״.
            </p>
          </div>
        )}

        {/* Ranks #4..#20 */}
        {restItems.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {restItems.map((entry, idx) => {
              const rank = idx + 4;
              const cfg = decodeAvatarCode(entry.avatarCode) ?? DEFAULT_AVATAR;
              return (
                <div
                  key={entry.key}
                  className={`rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 ${
                    entry.isCurrentUser
                      ? 'bg-amber-500/15 border-amber-400/55'
                      : 'bg-slate-900/85 border-slate-800/90'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num text-xs font-black text-slate-400 w-6 text-center shrink-0">
                      #{rank}
                    </span>
                    <UserAvatar config={cfg} size={32} animated={false} />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-black text-white truncate">
                        {entry.nickname}
                        {entry.isCurrentUser && (
                          <span className="mr-1 text-[10px] text-amber-300">(את/ה)</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{entry.subtitle}</div>
                    </div>
                  </div>
                  <div className="font-mono-num text-[13px] font-black text-amber-300 shrink-0">
                    {entry.scoreLabel}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
