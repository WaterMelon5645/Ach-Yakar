import React, { useEffect, useRef } from 'react';
import { RHYTHMS } from '../data/rhythms';
import { PatientEcgStream } from '../engine/ecgGenerator';
import { MonitorTheme, RhythmId } from '../types/game';

interface AnnotatedDebriefEcgProps {
  rhythmId: RhythmId;
  monitorTheme?: MonitorTheme;
  height?: number;
}

/**
 * Renders a textbook Lead II ECG strip on an accurate 0.04s / 0.20s clinical grid
 * WITH visual callouts (shaded zones, circles, brackets, and Hebrew markers)
 * directly on top of the exact clinical landmarks of that rhythm!
 */
export const AnnotatedDebriefEcg: React.FC<AnnotatedDebriefEcgProps> = ({
  rhythmId,
  monitorTheme = 'dark',
  height = 114,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isPink = monitorTheme === 'pink';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = canvas.clientWidth || 320;
    const h = height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);

    // Deterministic showcase HR & seed per rhythm so the key visual pattern sits right in the middle
    const showcaseHr: Record<RhythmId, number> = {
      NSR: 75,
      SINUS_TACHY: 130,
      SINUS_BRADY: 43,
      SINUS_ARRHYTHMIA: 76,
      SINUS_ARREST: 75,
      APB: 75,
      PVC: 75,
      AFIB: 122,
      AFLUTTER: 90,
      SVT: 190,
      AV_BLOCK_1: 72,
      MOBITZ_1: 66,
      MOBITZ_2: 56,
      AV_BLOCK_3: 36,
      VT: 184,
      VF: 0,
      ASYSTOLE: 0,
    };

    const stream = new PatientEcgStream(rhythmId, showcaseHr[rhythmId], 777);
    const winSec = 4.4; // 22 large boxes (0.20s each)
    const tEnd = 4.6;
    const tStart = tEnd - winSec;

    // Background
    ctx.fillStyle = isPink ? '#fff3f6' : '#04090d';
    ctx.fillRect(0, 0, w, h);

    // Clinical Grid (22 large horizontal boxes = 4.40s)
    const largeX = w / 22;
    const smallX = largeX / 5;
    const largeY = Math.max(largeX * 1.15, h / 6.4);
    const smallY = largeY / 5;
    const pxPerMv = largeY * 2;
    const baselineY = Math.round(h * 0.64);

    const tToX = (t: number) => ((t - tStart) / winSec) * w;
    const mvToY = (mv: number) => Math.max(10, Math.min(h - 10, baselineY - mv * pxPerMv));

    // Minor grid
    ctx.strokeStyle = isPink ? 'rgba(244, 63, 94, 0.20)' : 'rgba(34, 197, 94, 0.085)';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    for (let i = 0; i <= 110; i++) {
      if (i % 5 === 0) continue;
      const x = i * smallX;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let s = -25; s <= 25; s++) {
      if (s % 5 === 0) continue;
      const y = baselineY + s * smallY;
      if (y < 0 || y > h) continue;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Major grid
    ctx.strokeStyle = isPink ? 'rgba(225, 29, 72, 0.44)' : 'rgba(34, 197, 94, 0.21)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const x = i * largeX;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let s = -6; s <= 6; s++) {
      const y = baselineY + s * largeY;
      if (y < 0 || y > h) continue;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    const { pEvents, qrsEvents } =
      rhythmId === 'SINUS_ARREST'
        ? stream.getEventsInRange(tStart - 0.6, tEnd + 0.6)
        : stream.getEventsInRange(tStart + 0.12, tEnd - 0.12);

    // Helper: draw shaded highlight zone + top tag
    const drawZone = (tA: number, tB: number, fill: string, stroke: string, label: string) => {
      const x1 = Math.max(2, tToX(tA));
      const x2 = Math.min(w - 2, tToX(tB));
      if (x2 - x1 < 4) return;
      ctx.save();
      ctx.fillStyle = fill;
      ctx.fillRect(x1, 4, x2 - x1, h - 8);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(x1, 4, x2 - x1, h - 8);
      ctx.setLineDash([]);
      if (label) {
        const cx = Math.max(48, Math.min(w - 48, (x1 + x2) / 2));
        drawPill(cx, 13, label, stroke);
      }
      ctx.restore();
    };

    const drawPill = (cx: number, cy: number, text: string, accent: string) => {
      ctx.save();
      ctx.font = '700 9.5px Heebo, sans-serif';
      const tw = ctx.measureText(text).width;
      const bw = tw + 10;
      const bh = 15;
      const bx = Math.max(4, Math.min(w - bw - 4, cx - bw / 2));
      const by = Math.max(2, Math.min(h - bh - 2, cy - bh / 2));
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
      ctx.restore();
    };

    const drawBracket = (tA: number, tB: number, y: number, color: string, label?: string) => {
      const x1 = tToX(tA);
      const x2 = tToX(tB);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, y + 4);
      ctx.lineTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.lineTo(x2, y + 4);
      ctx.stroke();
      if (label) {
        drawPill((x1 + x2) / 2, y - 9, label, color);
      }
      ctx.restore();
    };

    const drawCircleMarker = (t: number, mv: number, color: string, label?: string) => {
      const x = tToX(t);
      const y = mvToY(mv);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color.replace('1)', '0.18)');
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (label) {
        drawPill(x, Math.max(12, y - 16), label, color);
      }
      ctx.restore();
    };

    // 1. Draw rhythm-specific under-trace shaded highlights
    if (rhythmId === 'SINUS_ARREST' && qrsEvents.length >= 2) {
      let bestGap = { a: 0, b: 0, dur: 0 };
      for (let i = 1; i < qrsEvents.length; i++) {
        const dur = qrsEvents[i].t - qrsEvents[i - 1].t;
        if (dur > bestGap.dur) bestGap = { a: qrsEvents[i - 1].t, b: qrsEvents[i].t, dur };
      }
      if (bestGap.dur > 1.5) {
        drawZone(
          bestGap.a + 0.34,
          bestGap.b - 0.24,
          'rgba(245, 158, 11, 0.14)',
          '#fbbf24',
          'הפסקה מלאה — ללא גל P!'
        );
      }
    } else if (rhythmId === 'PVC') {
      const pvc = qrsEvents.find((q) => q.kind === 'pvc');
      if (pvc) {
        drawZone(pvc.t - 0.09, pvc.t + 0.11, 'rgba(244, 63, 94, 0.18)', '#fb7185', 'QRS רחב ללא P!');
      }
    } else if (rhythmId === 'VT' && qrsEvents.length >= 3) {
      const mid = qrsEvents[Math.floor(qrsEvents.length / 2)];
      drawZone(mid.t - 0.09, mid.t + 0.12, 'rgba(244, 63, 94, 0.18)', '#fb7185', 'QRS רחב (4 קטנות)');
    } else if (rhythmId === 'SVT' && qrsEvents.length >= 4) {
      const mid = qrsEvents[Math.floor(qrsEvents.length / 2)];
      drawZone(mid.t - 0.05, mid.t + 0.05, 'rgba(34, 197, 94, 0.18)', '#4ade80', 'QRS צר וחד (2 קטנות)');
    }

    // 2. Draw crisp Lead II waveform
    const samples = Math.max(320, Math.round(w * 2));
    ctx.save();
    ctx.strokeStyle = isPink ? '#111827' : '#22c55e';
    ctx.lineWidth = isPink ? 2.0 : 1.9;
    ctx.lineJoin = 'round';
    ctx.shadowColor = isPink ? 'rgba(17,24,39,0.18)' : '#22c55e';
    ctx.shadowBlur = isPink ? 1 : 5;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const t = tStart + frac * winSec;
      const x = frac * w;
      const y = mvToY(stream.sample(t));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Draw rhythm-specific precision callouts on top of the trace
    if (rhythmId === 'APB') {
      const ectopicP = pEvents.find((p) => p.kind !== 'normal');
      if (ectopicP) {
        drawCircleMarker(ectopicP.t, stream.sample(ectopicP.t), 'rgba(251, 191, 36, 1)', 'P אקטופי שונה!');
        const nextQrs = qrsEvents.find((q) => q.t > ectopicP.t && q.t - ectopicP.t < 0.25);
        if (nextQrs) {
          drawPill(tToX(nextQrs.t) + 28, h - 13, 'QRS צר!', '#4ade80');
        }
      }
    } else if (rhythmId === 'PVC') {
      const pvc = qrsEvents.find((q) => q.kind === 'pvc');
      if (pvc) {
        drawCircleMarker(pvc.t + 0.23, stream.sample(pvc.t + 0.23), 'rgba(56, 189, 248, 1)');
        drawPill(tToX(pvc.t + 0.23) + 22, h - 12, 'T הפוך', '#38bdf8');
      }
    } else if (rhythmId === 'AV_BLOCK_1' && qrsEvents.length >= 2) {
      const q = qrsEvents[Math.floor(qrsEvents.length / 2)];
      drawBracket(q.t - 0.34, q.t - 0.04, 24, '#fbbf24', 'PR מוארך (7.5 קטנות!)');
    } else if (rhythmId === 'MOBITZ_1' || rhythmId === 'MOBITZ_2') {
      // Find lone dropped P wave (P with no QRS within +0.42s)
      const loneP = pEvents.find(
        (p) => !qrsEvents.some((q) => q.t > p.t && q.t - p.t < 0.45)
      );
      if (loneP) {
        drawCircleMarker(
          loneP.t,
          stream.sample(loneP.t),
          'rgba(244, 63, 94, 1)',
          rhythmId === 'MOBITZ_1' ? 'נפילה! (P בודד)' : 'נפילה פתאומית!'
        );
      }
      // Show PR comparison on up to 3 consecutive conducted beats right before the dropped P wave
      const allConductedPairs = pEvents
        .map((p) => ({ p, q: qrsEvents.find((q) => q.t > p.t && q.t - p.t < 0.45) }))
        .filter((pair): pair is { p: (typeof pEvents)[number]; q: (typeof qrsEvents)[number] } =>
          Boolean(pair.q)
        );
      const beforeDrop = loneP
        ? allConductedPairs.filter((pair) => pair.p.t < loneP.t)
        : allConductedPairs;
      const afterDrop = loneP
        ? allConductedPairs.filter((pair) => pair.p.t > loneP.t)
        : [];
      const highlightPairs =
        beforeDrop.length >= 2
          ? beforeDrop.slice(-3)
          : afterDrop.length >= 2
            ? afterDrop.slice(0, 3)
            : allConductedPairs.slice(0, 3);

      highlightPairs.forEach((pair, idx) => {
        const yB = h - 14;
        ctx.save();
        ctx.strokeStyle = rhythmId === 'MOBITZ_1' ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tToX(pair.p.t - 0.03), yB);
        ctx.lineTo(tToX(pair.q.t - 0.03), yB);
        ctx.stroke();
        ctx.restore();
        if (idx === 0) {
          drawPill(
            tToX(pair.q.t),
            h - 24,
            rhythmId === 'MOBITZ_1' ? 'PR מתארך בהדרגה' : 'PR קבוע!',
            rhythmId === 'MOBITZ_1' ? '#fbbf24' : '#38bdf8'
          );
        }
      });
    } else if (rhythmId === 'AV_BLOCK_3') {
      pEvents.forEach((p) => {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(tToX(p.t), 19, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      qrsEvents.forEach((q) => {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(tToX(q.t), h - 12, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      drawPill(w * 0.28, 12, '● P סדיר לבד', '#38bdf8');
      drawPill(w * 0.74, h - 12, '● QRS איטי לבד', '#fbbf24');
    } else if (rhythmId === 'SINUS_ARRHYTHMIA' && qrsEvents.length >= 4) {
      let minPair = { a: 0, b: 0, d: 99 };
      let maxPair = { a: 0, b: 0, d: 0 };
      for (let i = 1; i < qrsEvents.length; i++) {
        const d = qrsEvents[i].t - qrsEvents[i - 1].t;
        if (d < minPair.d) minPair = { a: qrsEvents[i - 1].t, b: qrsEvents[i].t, d };
        if (d > maxPair.d) maxPair = { a: qrsEvents[i - 1].t, b: qrsEvents[i].t, d };
      }
      drawBracket(minPair.a, minPair.b, 24, '#4ade80', 'R-R קצר');
      drawBracket(maxPair.a, maxPair.b, 24, '#fbbf24', 'R-R ארוך');
    } else if (rhythmId === 'AFIB' && qrsEvents.length >= 4) {
      drawBracket(qrsEvents[0].t, qrsEvents[1].t, 23, '#fb7185', 'לא סדיר');
      drawBracket(qrsEvents[2].t, qrsEvents[3].t, 23, '#fbbf24', 'משתנה');
      drawPill(w * 0.5, h - 12, 'ללא גלי P — קו בסיס רועד', '#38bdf8');
    } else if (rhythmId === 'AFLUTTER') {
      // Mark 4 consecutive sawtooth negative troughs (at norm=0.24 -> +0.048s after each 0.20s cycle start)
      const startSaw = Math.ceil(tStart / 0.2) * 0.2 + 0.648;
      for (let k = 0; k < 4; k++) {
        const ts = startSaw + k * 0.2;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(tToX(ts), mvToY(-0.22), 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      drawPill(w * 0.5, 13, 'שיני מסור רציפות (שן בכל משבצת גדולה)', '#fbbf24');
    } else if (rhythmId === 'NSR' || rhythmId === 'SINUS_TACHY' || rhythmId === 'SINUS_BRADY') {
      const q = qrsEvents[Math.floor(qrsEvents.length / 2)];
      if (q) {
        drawCircleMarker(q.t - 0.15, stream.sample(q.t - 0.15), 'rgba(56, 189, 248, 1)', 'גל P זקוף');
      }
      if (qrsEvents.length >= 2) {
        drawBracket(
          qrsEvents[0].t,
          qrsEvents[1].t,
          h - 14,
          '#4ade80',
          rhythmId === 'SINUS_BRADY'
            ? 'R-R ארוך (מתחת ל-60)'
            : rhythmId === 'SINUS_TACHY'
              ? 'R-R קצר (מעל 100)'
              : 'R-R סדיר'
        );
      }
    } else if (rhythmId === 'VF') {
      drawPill(w * 0.5, 14, 'גלים כאוטיים — ללא QRS בכלל!', '#fb7185');
    } else if (rhythmId === 'ASYSTOLE') {
      drawPill(w * 0.5, 16, 'קו ישר שטוח — אפס פעילות חשמלית!', '#fb7185');
    }

    ctx.restore();
  }, [rhythmId, isPink, height]);

  const def = RHYTHMS[rhythmId];

  return (
    <div
      className={`rounded-xl overflow-hidden border my-1.5 ${
        isPink
          ? 'border-rose-400/60 bg-[#fff3f6]'
          : 'border-emerald-500/35 bg-[#04090d]'
      }`}
    >
      <canvas ref={canvasRef} style={{ height: `${height}px` }} className="w-full block" />
      <div className="px-2 py-1 bg-slate-950/90 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[10px]">
        <span className="text-emerald-300 font-bold truncate">🔍 {def.keyVisualFocus}</span>
        <span dir="ltr" className="font-mono-num text-slate-500 shrink-0">
          25mm/s
        </span>
      </div>
    </div>
  );
};
