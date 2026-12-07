import { useSession } from "@/contexts/SessionContext";

export function useAuth() {
  const { user, loading, isAdmin, role, profile, logout } = useSession();
  return {
    user,
    loading,
    isAdmin,
    role,
    profile,
    isAuthenticated: Boolean(user),
    logout,
  };
}
