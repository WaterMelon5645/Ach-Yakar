import React from 'react';
import { Award, Layers, ShoppingBag, Sparkles, Trophy, X } from 'lucide-react';

interface HubGuideModalProps {
  onClose: () => void;
}

export const HubGuideModal: React.FC<HubGuideModalProps> = ({ onClose }) => (
  <div
    onClick={onClose}
    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-[365px] rounded-[26px] bg-[#0c1320] border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden animate-medal-pop"
    >
      <div className="px-4 py-3.5 bg-gradient-to-b from-amber-500/10 to-transparent border-b border-white/[0.07] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <h2 className="text-[15px] font-black text-white">איך עובד ״אח יקר״?</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור מדריך"
          className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-2.5 text-[12px] text-slate-300">
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3 flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="font-extrabold text-white">6 קורסים ב-Hub אחד נקי</div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              כל קורס נבנה עם משחק קליני ייעודי לחומר שלו, אימון חופשי עם ״החולשות שלי״ וכרטיסיות 3D.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3 flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <div className="font-extrabold text-white">פודיום דו-רמתי והוגן</div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              פודיום נפרד לכל קורס (דף חלק לכל מבחן) + טאב ״אלופי התואר״ שמשקלל את השיאים שלך מכל הקורסים.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3 flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <div className="font-extrabold text-white">קופה אחת לקוסמטיקה של הדמות</div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              מטבעות מכל הקורסים קונים מדים, משקפיים, רקעים וסטטוסקופ מוזהב לדמות ה-3D — בלי לפגוע בהוגנות התחרות.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3 flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-400/30 text-violet-300 flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <div className="font-extrabold text-white">מדליות ארד / כסף / זהב</div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              מתקדמים במחלקות, פותחים מדליות מתכתיות ועולים בדרגה בפרופיל האישי.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-2xl bg-gradient-to-l from-amber-400 via-yellow-300 to-amber-300 text-slate-950 font-black text-sm shadow-[0_6px_20px_-4px_rgba(251,191,36,0.45)] active:scale-[0.98]"
        >
          מעולה, בוא נתחיל!
        </button>
      </div>
    </div>
  </div>
);
