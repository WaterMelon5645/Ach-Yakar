import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  Clock,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UserAvatar } from '../../core/components/UserAvatar';
import type { AchYakarProfile } from '../../core/types/platform';
import { ACTIVE_SURGICAL_SUBTOPICS, SURGICAL_SUBTOPICS } from './data/subtopics';
import type { SurgicalSubtopicId, SurgicalSubtopicMetadata } from './types';

interface SurgicalLobbyProps {
  profile: AchYakarProfile;
  muted: boolean;
  onUnlockAudio: () => void;
  onToggleMute: () => void;
  onOpenProfile: () => void;
  onBackToHub: () => void;
  onOpenSubtopic: (subtopicId: SurgicalSubtopicId) => void;
  onOpenLeaderboard: () => void;
}

const SUBTOPIC_ACCENT_STYLES: Record<
  SurgicalSubtopicMetadata['accent'],
  { card: string; badge: string }
> = {
  rose: {
    card: 'border-rose-400/35 bg-gradient-to-br from-rose-500/18 via-[#1f1833]/95 to-[#141328]/95',
    badge: 'bg-rose-400/20 border-rose-300/45 text-rose-100',
  },
  sky: {
    card: 'border-sky-400/35 bg-gradient-to-br from-sky-500/18 via-[#15223a]/95 to-[#10182b]/95',
    badge: 'bg-sky-400/20 border-sky-300/45 text-sky-100',
  },
  amber: {
    card: 'border-amber-400/35 bg-gradient-to-br from-amber-500/18 via-[#261f31]/95 to-[#171426]/95',
    badge: 'bg-amber-400/20 border-amber-300/45 text-amber-100',
  },
  indigo: {
    card: 'border-indigo-400/35 bg-gradient-to-br from-indigo-500/18 via-[#191d3b]/95 to-[#11142a]/95',
    badge: 'bg-indigo-400/20 border-indigo-300/45 text-indigo-100',
  },
  orange: {
    card: 'border-orange-400/35 bg-gradient-to-br from-orange-500/18 via-[#281c2c]/95 to-[#181322]/95',
    badge: 'bg-orange-400/20 border-orange-300/45 text-orange-100',
  },
};

export const SurgicalLobby: React.FC<SurgicalLobbyProps> = ({
  profile,
  muted,
  onUnlockAudio,
  onToggleMute,
  onOpenProfile,
  onBackToHub,
  onOpenSubtopic,
  onOpenLeaderboard,
}) => {
  const [previewTopic, setPreviewTopic] = useState<SurgicalSubtopicMetadata | null>(null);

  return (
    <main
      onPointerDown={onUnlockAudio}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#0f223d] via-[#101c33] to-[#0b1324] text-slate-100"
    >
      {/* Radiant Sky-Cyan Studio Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 95% 42% at 50% -6%, rgba(56,189,248,0.28) 0%, rgba(14,165,233,0.12) 48%, rgba(11,19,36,0) 80%)',
        }}
      />

      {/* Top Navigation */}
      <header className="relative z-10 shrink-0 px-4 pt-3 pb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.16] text-[11.5px] font-extrabold active:scale-95 transition-all"
        >
          <ArrowRight className="w-3.5 h-3.5 text-sky-300" />
          <span>חזרה ל-Hub</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUnlockAudio();
              onToggleMute();
            }}
            aria-label={muted ? 'הפעל סאונד' : 'השתק סאונד'}
            className={`w-8 h-8 rounded-full border flex items-center justify-center active:scale-95 ${
              muted
                ? 'bg-white/[0.05] border-white/[0.12] text-slate-400'
                : 'bg-emerald-400/20 border-emerald-300/45 text-emerald-200'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="פרופיל שחקן"
            className="p-0.5 rounded-full border border-sky-300/40 bg-white/[0.08] active:scale-95"
          >
            <UserAvatar config={profile.avatar} size={28} />
          </button>
        </div>
      </header>

      {/* Scroll-Safe Body */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-1 pb-4 space-y-3">
        {/* Course Hero Card */}
        <section className="rounded-[24px] border border-sky-300/35 bg-gradient-to-br from-[#173054]/95 via-[#132542]/95 to-[#0f1d35]/95 p-3.5 shadow-xl space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-sky-400 via-cyan-500 to-blue-600 flex items-center justify-center shrink-0 shadow-lg">
              <Scissors className="w-6 h-6 text-white" strokeWidth={2.3} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-[21px] font-black tracking-tight leading-none text-white">
                  כירורגית
                </h1>
                <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/45 text-sky-100">
                  {ACTIVE_SURGICAL_SUBTOPICS.length}/{SURGICAL_SUBTOPICS.length} תתי-נושאים פעילים
                </span>
              </div>
              <p className="text-[11px] font-semibold text-sky-100/85 mt-1 leading-snug">
                5 מחלקות ממרצים שונים — כל תת-נושא מסודר וברור בפני עצמו
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="w-full py-2 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 flex items-center justify-between text-[11.5px] font-extrabold text-amber-200 active:scale-[0.98]"
          >
            <span className="flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>פודיום 3D · כירורגית</span>
            </span>
            <ChevronLeft className="w-4 h-4 text-slate-300" />
          </button>
        </section>

        {/* 5 Modular Subtopic Cards */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[12px] font-black text-white">5 תתי-הנושאים בקורס</span>
            <span className="text-[10px] font-bold text-slate-400">נפתחים בהדרגה</span>
          </div>

          {SURGICAL_SUBTOPICS.map((topic) => {
            const style = SUBTOPIC_ACCENT_STYLES[topic.accent];
            const isActive = topic.status === 'active';
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  if (isActive) onOpenSubtopic(topic.id);
                  else setPreviewTopic(topic);
                }}
                className={`w-full rounded-[20px] border p-3.5 text-right flex items-center justify-between gap-3 active:scale-[0.98] transition-all shadow-md ${style.card}`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-xl shrink-0">
                    {topic.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-[14px] font-black text-white leading-tight">
                        {topic.title}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black ${
                          isActive
                            ? 'bg-emerald-400/20 border-emerald-300/50 text-emerald-100'
                            : style.badge
                        }`}
                      >
                        {isActive ? (
                          <>
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>פתוח</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-2.5 h-2.5" />
                            <span>בקרוב</span>
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-[10.5px] font-semibold text-slate-200/85 mt-1 leading-snug">
                      {topic.tagline}
                    </p>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-slate-300 shrink-0" />
              </button>
            );
          })}
        </section>

        <div className="rounded-2xl bg-white/[0.05] border border-white/[0.1] px-3.5 py-2.5 flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-sky-300 shrink-0" />
          <p className="text-[10.5px] font-semibold text-slate-300 leading-snug">
            כל תת-נושא עובר בקרה קלינית מלאה מול מצגות המרצה ונפתח מיד לתרגול עצמאי.
          </p>
        </div>
      </div>

      {/* Subtopic Preview Modal when clicking a Coming Soon subtopic */}
      {previewTopic && (
        <div
          onClick={() => setPreviewTopic(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[#131e36] border border-sky-300/35 p-4 space-y-3 shadow-2xl text-right"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{previewTopic.emoji}</span>
              <div>
                <div className="text-[10px] font-black text-sky-300">
                  {previewTopic.lecturerLabel}
                </div>
                <h3 className="text-[16px] font-black text-white">{previewTopic.title}</h3>
              </div>
            </div>
            <p className="text-[12px] font-semibold text-slate-300 leading-relaxed">
              {previewTopic.tagline}
            </p>
            <div className="rounded-xl bg-slate-950/60 border border-white/10 p-2.5 space-y-1">
              <div className="text-[10.5px] font-black text-amber-200">דגשים שייכנסו לתת-נושא:</div>
              <ul className="space-y-1 text-[11px] font-bold text-slate-200">
                {previewTopic.focusAreas.map((area) => (
                  <li key={area}>• {area}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setPreviewTopic(null)}
              className="w-full py-2.5 rounded-xl bg-sky-400 text-slate-950 font-black text-[13px]"
            >
              הבנתי
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
