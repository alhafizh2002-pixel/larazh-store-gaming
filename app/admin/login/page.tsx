
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/providers";
import { Spinner } from "@/components/ui";
import Logo from "@/components/logo";

export default function AdminLoginPage() {
  const router = useRouter();
  const { push } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      push("Email dan password wajib diisi.", "error");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) throw error;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
        console.log("USER ID:", data.user.id);
console.log("PROFILE:", profile);
console.log("PROFILE ERROR:", profileError);

      if (profileError || profile?.role !== "admin") {
        await supabase.auth.signOut();
        throw new Error("Akun ini tidak memiliki akses admin.");
      }

      push("Login berhasil. Selamat datang!", "success");
      router.push("/admin");
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal masuk. Coba lagi.";

      push(message, "error");
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-[75vh] place-items-center px-4 py-12">
      <div className="glass w-full max-w-md rounded-3xl p-7 sm:p-9">
        <div className="flex flex-col items-center text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl border border-gold/30 bg-gold/10">
            <ShieldCheck className="h-8 w-8 text-gold" />
          </div>

          <h1 className="mt-5 font-display text-2xl font-extrabold text-slate-100">
            Admin Login
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Masuk untuk mengelola LARAZH STORE GAMING.
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 flex flex-col gap-5">
          <div>
            <label className="label">Email Admin</label>

            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              <input
                type="email"
                className="input !pl-10"
                placeholder="admin@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Password</label>

            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              <input
                type={showPassword ? "text" : "password"}
                className="input !pl-10 !pr-11"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-gold"
                aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-gold mt-2 w-full disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner />
                Memeriksa...
              </>
            ) : (
              <>
                <LockKeyhole className="h-4 w-4" />
                Masuk Dashboard
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Halaman khusus administrator LARAZH STORE GAMING.
        </p>
      </div>
    </div>
  );
}
