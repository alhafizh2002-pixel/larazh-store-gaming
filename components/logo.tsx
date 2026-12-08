
import Link from "next/link";
import { Gamepad2 } from "lucide-react";

export default function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold-light via-gold to-gold-dark shadow-lg shadow-gold/25 transition group-hover:scale-105">
        <Gamepad2 className="h-5 w-5 text-ink-900" strokeWidth={2.5} />
      </div>
      <div className="leading-none">
        <span className="bg-gradient-to-r from-gold-light to-gold bg-clip-text font-display text-lg font-extrabold tracking-wide text-transparent">
          LARAZH
        </span>
        <span className="mt-1 block text-[10px] font-semibold tracking-[0.3em] text-slate-400">
          STORE GAMING
        </span>
      </div>
    </Link>
  );
}
