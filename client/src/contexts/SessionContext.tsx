import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { trpc } from "@/lib/trpc";
export type AccountRole = "client" | "admin";
export type Profile = { id: string; name: string; email: string; role: AccountRole };
type SessionValue = { user: User | null; profile: Profile | null; role: AccountRole | null; isAdmin: boolean; loading: boolean };
const SessionContext = createContext<SessionValue | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const me = trpc.auth.me.useQuery(undefined, { enabled: Boolean(user), retry: false, staleTime: 5 * 60 * 1000 });

  useEffect(() => {
    const client = supabase;

    if (!supabaseConfigured || !client) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const restoreSession = async () => {
      try {
        const { data } = await client.auth.getSession();
        if (mounted) {
          setUser(data.session?.user ?? null);
          setLoading(false);
        }
      } catch {
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
      }
    };

    restoreSession();

    const { data: subscription } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    const fallbackProfile: Profile = {
      id: user.id,
      name: user.user_metadata?.name || user.email?.split("@")[0] || "Cliente AODA",
      email: user.email || "",
      role: "client",
    };

    if (me.data) {
      setProfile({ ...fallbackProfile, ...me.data, email: me.data.email || fallbackProfile.email, name: me.data.name || fallbackProfile.name });
      return;
    }

    setProfile(fallbackProfile);
  }, [me.data, user]);

  const value = useMemo(() => ({
    user,
    profile,
    role: profile?.role || null,
    isAdmin: profile?.role === "admin",
    loading: loading || me.isLoading,
  }), [user, profile, loading, me.isLoading]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
export function useSession() { const context = useContext(SessionContext); if (!context) throw new Error("useSession deve ser usado dentro de SessionProvider"); return context; }
