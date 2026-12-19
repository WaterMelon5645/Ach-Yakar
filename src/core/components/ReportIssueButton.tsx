import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Flag, Loader2, Send, X } from 'lucide-react';
import {
  REPORT_CATEGORIES,
  type ReportCategory,
  submitContentReport,
} from '../services/feedbackReports';
import type { CourseId } from '../types/platform';

interface ReportIssueButtonProps {
  courseId: CourseId;
  itemId: string;
  itemTitle: string;
  screen: string;
  compact?: boolean;
  className?: string;
}

/**
 * Discreet student QA / lecturer-note report button.
 * Renders its modal via React Portal to `document.body` so it never mirrors or clips
 * even when triggered from inside 3D-rotated flashcard containers!
 */
export const ReportIssueButton: React.FC<ReportIssueButtonProps> = ({
  courseId,
  itemId,
  itemTitle,
  screen,
  compact = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ReportCategory>('lecturer_note');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneSource, setDoneSource] = useState<'firebase' | 'local' | null>(null);

  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const stopAll = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setError(null);
    setDoneSource(null);
    setOpen(true);
  };

  const handleClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(false);
    setError(null);
    setNote('');
    setDoneSource(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    const res = await submitContentReport({
      courseId,
      itemId,
      itemTitle,
      screen,
      category,
      note,
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'שגיאה בשליחת הדיווח.');
      return;
    }

    setDoneSource(res.source);
    closeTimerRef.current = window.setTimeout(() => {
      handleClose();
    }, 1500);
  };

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            dir="rtl"
            onClick={handleClose}
            onPointerDown={stopAll}
            onPointerUp={stopAll}
            className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
          >
            <div
              onClick={stopAll}
              className="w-full max-w-md rounded-[26px] bg-gradient-to-b from-[#1d193a] to-[#111226] border border-amber-300/35 p-4 shadow-2xl text-slate-100 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300">
                    <Flag className="w-3.5 h-3.5" />
                    <span>דיווח על טעות או דגש מרצה</span>
                  </div>
                  <div className="text-[12.5px] font-black text-white truncate mt-0.5">
                    {itemTitle}
                  </div>
                  <div className="text-[10px] font-mono-num text-slate-400">
                    מזהה פריט: {itemId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="סגור"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {doneSource ? (
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/45 p-4 text-center space-y-1.5">
                  <CheckCircle2 className="w-9 h-9 text-emerald-300 mx-auto" />
                  <div className="text-[14px] font-black text-emerald-100">
                    תודה רבה! הדיווח נשמר 🩺
                  </div>
                  <p className="text-[11px] font-semibold text-emerald-200/85">
                    {doneSource === 'firebase'
                      ? 'הדיווח נשלח ישירות למערכת בקרת האיכות של אח יקר ונבדוק אותו בהקדם.'
                      : 'הדיווח נשמר מקומית במכשיר (מצב ללא רשת).'}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    {REPORT_CATEGORIES.map((cat) => {
                      const active = category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`rounded-xl border px-2.5 py-2 text-right text-[11px] font-extrabold transition-all flex items-center gap-1.5 ${
                            active
                              ? 'bg-amber-400/20 border-amber-300 text-amber-100 shadow-sm'
                              : 'bg-white/[0.05] border-white/12 text-slate-300 hover:bg-white/[0.09]'
                          }`}
                        >
                          <span>{cat.emoji}</span>
                          <span className="truncate">{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1">
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={400}
                      rows={3}
                      required
                      placeholder="מה שמת לב שצריך לדייק? (למשל ערך שונה במצגת של המרצה, מותג או ניסוח)"
                      className="w-full rounded-2xl bg-slate-950/70 border border-white/15 focus:border-amber-300/60 focus:outline-none p-3 text-[12.5px] font-semibold text-white placeholder:text-slate-400 resize-none"
                    />
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 px-1">
                      <span>ללא צורך בוואטסאפ — נשלח ישירות אלינו</span>
                      <span className="font-mono-num">{note.length}/400</span>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl bg-rose-500/20 border border-rose-400/45 px-3 py-1.5 text-[11px] font-extrabold text-rose-100">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || note.trim().length < 2}
                    className="w-full py-2.5 rounded-2xl bg-gradient-to-l from-amber-400 via-yellow-300 to-amber-300 disabled:opacity-45 text-slate-950 font-black text-[13.5px] flex items-center justify-center gap-1.5 shadow-lg active:scale-[0.98] transition-all"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>שולח דיווח...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>שלח דיווח לבקרה</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        onPointerDown={stopAll}
        onPointerUp={stopAll}
        title="דווח על טעות או דגש מרצה"
        className={`inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] hover:bg-amber-400/15 hover:border-amber-300/45 text-slate-300 hover:text-amber-200 transition-colors active:scale-95 ${
          compact ? 'px-2 py-0.5 text-[9.5px] font-extrabold' : 'px-2.5 py-1 text-[10.5px] font-extrabold'
        } ${className}`}
      >
        <Flag className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
        <span>{compact ? 'דווח' : 'דווח על טעות / דגש מרצה'}</span>
      </button>
      {modalNode}
    </>
  );
};
