"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Card } from "@/components/ui/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = username.trim().toLowerCase();

    if (!email) return setError("Email wajib diisi.");
    if (!password) return setError("Password wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return setError("Format email tidak valid. Contoh: owner@ieupack.local");
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword(
        {
          email,
          password,
        },
      );

      if (authError || !data.user) {
        setError(
          authError?.message?.includes("Email not confirmed")
            ? "Akun belum dikonfirmasi. Hubungi Owner."
            : "Email atau password salah.",
        );
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, is_active")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut();
        return setError(`Gagal memeriksa profil: ${profileError.message}`);
      }
      if (!profile) {
        await supabase.auth.signOut();
        return setError(
          "Akun belum terdaftar sebagai pengguna aplikasi. Hubungi Owner.",
        );
      }
      if (profile.is_active === false) {
        await supabase.auth.signOut();
        return setError("Akun tidak aktif. Hubungi Owner.");
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/IeupackLogo.png"
            alt="IEUPACK"
            width={60}
            height={60}
            // className="rounded-xl object-contain"
          />
          <h1 className="mt-6 mb-2 text-2xl font-bold tracking-tight">
            Welcome Back
          </h1>
          <p className="text-sm text-muted-foreground">
            Convection Management System
          </p>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-5 sm:p-7">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive dark:border-destructive/40 dark:bg-destructive/15"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="min-w-0 break-words">{error}</p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <InputGroup className="w-full h-10">
              <InputGroupInput
                id="username"
                type="text"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter email address..."
                disabled={loading}
                autoFocus
              />
              <InputGroupAddon>
                <Mail />
              </InputGroupAddon>
            </InputGroup>
            {/* <Input
              id="username"
              type="text"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="w-full h-10"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="mis. owner@ieupack.local"
              disabled={loading}
              autoFocus
            /> */}
            {/* <input
              id="username"
              type="text"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className={inputCls}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="mis. owner@ieupack.local"
              disabled={loading}
              autoFocus
            /> */}
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="password">Password</Label>

            <InputGroup className="h-10 w-full">
              <InputGroupAddon align="inline-start">
                <Lock className="h-4 w-4 text-muted-foreground" />
              </InputGroupAddon>

              <InputGroupInput
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                disabled={loading}
              />

              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  disabled={loading}
                  className="cursor-pointer hover:bg-transparent"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-10 cursor-pointer"
          >
            {loading && <Spinner />}
            {loading ? "Memeriksa…" : "Masuk"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
