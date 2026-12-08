
"use client";

import Link from "next/link";
import { Instagram, MessageCircle, MessagesSquare, Music2, Youtube } from "lucide-react";
import Logo from "./logo";
import { useSettings } from "./providers";
import { waLink } from "@/lib/utils";

const SOCIALS = [
  { key: "instagram", label: "Instagram", Icon: Instagram },
  { key: "tiktok", label: "TikTok", Icon: Music2 },
  { key: "discord", label: "Discord", Icon: MessagesSquare },
  { key: "youtube", label: "YouTube", Icon: Youtube },
];

export default function Footer() {
  const { settings } = useSettings();
  const wa = settings?.whatsapp_number && !settings.whatsapp_number.startsWith("6280000")
    ? settings.whatsapp_number : "";

  return (
    <footer id="kontak" className="mt-20 border-t border-white/10 bg-ink-900">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
            {settings?.store_description || "Toko digital gaming premium untuk semua kebutuhan Roblox Anda."}
          </p>
        </div>
        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-gold">Kontak & Sosial</h4>
          {wa ? (
            <a href={waLink(wa, "Halo LARAZH STORE GAMING! Saya ingin bertanya.")}
              target="_blank" rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25">
              <MessageCircle className="h-4 w-4" /> WhatsApp: +{wa}
            </a>
          ) : (
            <p className="mt-4 text-sm text-amber-300">Nomor WhatsApp belum diatur admin.</p>
          )}
          <div className="mt-4 flex gap-2">
            {SOCIALS.map(({ key, label, Icon }) => (
              <a key={key} href={settings?.socials?.[key] || "#"}
                aria-label={label} target="_blank" rel="noopener noreferrer"
                className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-400 transition hover:border-gold/50 hover:text-gold-light">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-gold">Informasi</h4>
          <div className="mt-4 flex flex-col gap-2 text-sm text-slate-400">
            <Link href="/kebijakan-privasi" className="hover:text-gold-light">Kebijakan Privasi</Link>
            <Link href="/syarat-ketentuan" className="hover:text-gold-light">Syarat & Ketentuan</Link>
            <Link href="/admin/login" className="hover:text-gold-light">Login Admin</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} LARAZH STORE GAMING. All rights reserved.
      </div>
    </footer>
  );
}
