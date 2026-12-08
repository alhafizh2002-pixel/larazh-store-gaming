
"use client";

import { Clock, Loader2, Star, X, XCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

export function Modal({ open, onClose, title, children, wide = false }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={`glass relative max-h-[90vh] w-full overflow-y-auto rounded-2xl p-6 animate-fade-up ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-100">{title}</h3>
          <button onClick={onClose} aria-label="Tutup" className="rounded-lg p-1 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Stars({ rating, size = "h-3.5 w-3.5" }: { rating: number; size?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= Math.round(rating) ? "fill-gold text-gold" : "text-slate-600"}`} />
      ))}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <Loader2 className={`h-5 w-5 animate-spin text-gold ${className}`} />;
}

const PAY_MAP: Record<string, { label: string; cls: string; icon: ReactNode }> = {
  pending: { label: "Menunggu Verifikasi", cls: "bg-amber-400/15 text-amber-300 border-amber-400/30", icon: <Clock className="h-3.5 w-3.5" /> },
  verified: { label: "Terverifikasi", cls: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  rejected: { label: "Ditolak", cls: "bg-red-400/15 text-red-300 border-red-400/30", icon: <XCircle className="h-3.5 w-3.5" /> },
};
export function PaymentBadge({ status }: { status: string }) {
  const m = PAY_MAP[status] ?? { label: status, cls: "bg-white/10 text-slate-300 border-white/20", icon: null };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${m.cls}`}>
      {m.icon}{m.label}
    </span>
  );
}

const ORDER_MAP: Record<string, { label: string; cls: string }> = {
  pending: { label: "Baru", cls: "bg-white/10 text-slate-300 border-white/20" },
  processing: { label: "Diproses", cls: "bg-sky-400/15 text-sky-300 border-sky-400/30" },
  completed: { label: "Selesai", cls: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30" },
  cancelled: { label: "Dibatalkan", cls: "bg-slate-400/15 text-slate-400 border-slate-400/30" },
};
export function OrderBadge({ status }: { status: string }) {
  const m = ORDER_MAP[status] ?? { label: status, cls: "bg-white/10 text-slate-300 border-white/20" };
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${m.cls}`}>{m.label}</span>;
}
