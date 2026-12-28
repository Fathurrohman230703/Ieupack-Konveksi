"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types";

interface ProfileContextValue {
  profile: Profile | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue>({
  profile: null,
  loading: true,
  logout: async () => {},
});

export const useProfile = () => useContext(ProfileContext);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("id, username, nama, role, is_active")
        .eq("id", user.id)
        .maybeSingle();

      if (cancelled) return;

      // Profil hilang atau akun dinonaktifkan saat sesi masih berjalan
      if (!data || !data.is_active) {
        await supabase.auth.signOut();
        router.replace("/login");
        router.refresh();
        return;
      }

      setProfile(data as Profile);
      setLoading(false);
    })();

    // Logout dari tab lain
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        router.replace("/login");
        router.refresh();
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  return (
    <ProfileContext.Provider value={{ profile, loading, logout }}>
      {children}
    </ProfileContext.Provider>
  );
}