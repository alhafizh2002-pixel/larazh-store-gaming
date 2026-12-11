import Link from "next/link";
import Image from "next/image";

export default function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5">
      <div className="h-10 w-10 overflow-hidden rounded-xl bg-white/5 transition group-hover:scale-105">
        <Image
          src="/logo.jpeg"
          alt="Logo LARAZH STORE GAMING"
          width={40}
          height={40}
          className="h-full w-full object-contain"
          priority
        />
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
