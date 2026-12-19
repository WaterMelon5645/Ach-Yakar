import React from 'react';
import { Clock, Lock, Sparkles, X } from 'lucide-react';
import { COURSE_ACCENT_STYLES } from '../data/courses';
import type { CourseMetadata } from '../types/platform';
import { CourseIcon } from './CourseIcon';

interface ComingSoonCourseModalProps {
  course: CourseMetadata;
  onClose: () => void;
}

export const ComingSoonCourseModal: React.FC<ComingSoonCourseModalProps> = ({
  course,
  onClose,
}) => {
  const accent = COURSE_ACCENT_STYLES[course.accent];
  const isNextUp = course.id === 'surgical_1';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[365px] rounded-[26px] bg-[#0c1320] border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden animate-medal-pop"
      >
        <div className="px-4 py-4 bg-gradient-to-b from-white/[0.04] to-transparent border-b border-white/[0.07] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${accent.iconBg}`}
            >
              <CourseIcon courseId={course.id} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-300">
                {isNextUp ? <Sparkles className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                <span>{isNextUp ? 'הקורס הבא בתור' : 'ייפתח לקראת המבחן'}</span>
              </div>
              <h2 className="text-[15px] font-black text-white leading-tight truncate mt-0.5">
                {course.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון"
            className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          <p className="text-[12.5px] text-slate-300 leading-relaxed font-medium">
            {isNextUp
              ? 'היעד הבא שלנו! כירורגית תיבנה בצורה מודולרית — 5 תתי-נושאים ממרצים שונים שייפתחו אחד-אחר-אחד מיד לאחר בקרה קלינית מלאה, עם משחק ותרגול מותאמים לכל מחלקה.'
              : 'הקורס משוריין במפת הדרכים של ״אח יקר״ ונבנה נקודתית לפי חומר המרצים ושחזורים, עם מיקרו-חוויה שמותאמת בדיוק לאופי החומר.'}
          </p>

          {course.subtopicsPreview && course.subtopicsPreview.length > 0 && (
            <div className="rounded-2xl bg-slate-950/65 border border-white/[0.06] p-3">
              <div className="text-[11px] font-extrabold text-slate-300 mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {course.id === 'surgical_1'
                    ? '5 תתי-הנושאים שימתינו בלובי כירורגית:'
                    : 'מה מתוכנן בתוך המחלקה:'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {course.subtopicsPreview.map((topic) => (
                  <span
                    key={topic}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold ${accent.badgeBg} ${accent.badgeText}`}
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl bg-gradient-to-l from-amber-400 via-yellow-300 to-amber-300 text-slate-950 font-black text-[13.5px] shadow-[0_6px_20px_-4px_rgba(251,191,36,0.45)] active:scale-[0.98] transition-transform"
          >
            סגור והמשך לתרגול
          </button>
        </div>
      </div>
    </div>
  );
};
