import { useCallback, useMemo } from "react";
import { useSession } from "@/contexts/SessionContext";
import { supabase } from "@/lib/supabase";
export function useAuth() { const { user: authUser, loading, isAdmin, role, profile } = useSession(); const user = useMemo(() => authUser ? { ...authUser, name: profile?.name || authUser.user_metadata?.name || "Cliente AODA", role: profile?.role || "client" } : null, [authUser, profile]); const logout = useCallback(async () => { await supabase?.auth.signOut(); }, []); return { user, loading, isAdmin, role, profile, isAuthenticated: Boolean(authUser), logout }; }
