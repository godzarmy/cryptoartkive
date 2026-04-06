import { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface UserProfile {
  userId: number;
  orgId: number;
  orgSlug: string;
  name: string;
  email: string;
  role: string;
  mustChangePassword: boolean;
}

interface UserAuthContextValue {
  currentUser: UserProfile | null;
  userToken: string | null;
  loginWithEmail: (email: string, password: string, orgSlug?: string) => Promise<{ success: boolean; error?: string; mustChangePassword?: boolean }>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  updateAccount: (name: string) => Promise<{ success: boolean; error?: string }>;
  inviteTeamMember: (name: string, email: string, role: "curator" | "admin") => Promise<{ success: boolean; error?: string; tempPassword?: string }>;
  updateOrgSettings: (data: { name?: string; logoUrl?: string | null }) => Promise<{ success: boolean; error?: string }>;
  refreshAccount: () => Promise<void>;
  teamMembers: TeamMember[];
  orgData: OrgData | null;
}

export interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface OrgData {
  id: number;
  slug: string;
  name: string;
  logoUrl: string | null;
  createdAt: string;
}

const UserAuthContext = createContext<UserAuthContextValue>({
  currentUser: null,
  userToken: null,
  loginWithEmail: async () => ({ success: false }),
  logout: () => {},
  changePassword: async () => ({ success: false }),
  updateAccount: async () => ({ success: false }),
  inviteTeamMember: async () => ({ success: false }),
  updateOrgSettings: async () => ({ success: false }),
  refreshAccount: async () => {},
  teamMembers: [],
  orgData: null,
});

function parseJwtPayload(token: string): UserProfile | null {
  try {
    const base64 = token.split(".")[1];
    if (!base64) return null;
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    const p = JSON.parse(json);
    if (!p.userId || !p.email) return null;
    return {
      userId: p.userId,
      orgId: p.orgId,
      orgSlug: p.orgSlug,
      name: p.name,
      email: p.email,
      role: p.role,
      mustChangePassword: p.mustChangePassword ?? false,
    };
  } catch {
    return null;
  }
}

function storageKey(orgSlug: string) {
  return `user_token_${orgSlug}`;
}

export function UserAuthProvider({
  children,
  orgSlug,
}: {
  children: React.ReactNode;
  orgSlug: string;
}) {
  const key = storageKey(orgSlug);
  const [userToken, setUserToken] = useState<string | null>(() => localStorage.getItem(key));
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const t = localStorage.getItem(key);
    return t ? parseJwtPayload(t) : null;
  });
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [orgData, setOrgData] = useState<OrgData | null>(null);

  function persist(token: string) {
    localStorage.setItem(key, token);
    setUserToken(token);
    setCurrentUser(parseJwtPayload(token));
  }

  const logout = useCallback(() => {
    localStorage.removeItem(key);
    setUserToken(null);
    setCurrentUser(null);
    setTeamMembers([]);
    setOrgData(null);
  }, [key]);

  const authHeaders = useCallback(
    (token?: string | null) => {
      const t = token ?? userToken;
      return t
        ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json", "X-Org-Slug": orgSlug }
        : { "Content-Type": "application/json", "X-Org-Slug": orgSlug };
    },
    [userToken, orgSlug],
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string, slug?: string) => {
      try {
        const res = await fetch("/api/auth/user-login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Org-Slug": slug ?? orgSlug },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
        if (!res.ok || !data.token) return { success: false, error: data.error ?? "Login failed" };
        persist(data.token);
        return { success: true, mustChangePassword: data.user?.mustChangePassword };
      } catch {
        return { success: false, error: "Network error" };
      }
    },
    [orgSlug],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      try {
        const res = await fetch("/api/auth/change-password", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = (await res.json()) as { success?: boolean; token?: string; error?: string };
        if (!res.ok) return { success: false, error: data.error ?? "Failed" };
        if (data.token) persist(data.token);
        return { success: true };
      } catch {
        return { success: false, error: "Network error" };
      }
    },
    [authHeaders],
  );

  const updateAccount = useCallback(
    async (name: string) => {
      try {
        const res = await fetch("/api/account", {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ name }),
        });
        const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
        if (!res.ok) return { success: false, error: data.error ?? "Failed" };
        if (data.token) persist(data.token);
        return { success: true };
      } catch {
        return { success: false, error: "Network error" };
      }
    },
    [authHeaders],
  );

  const inviteTeamMember = useCallback(
    async (name: string, email: string, role: "curator" | "admin") => {
      try {
        const res = await fetch("/api/account/invite", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ name, email, role }),
        });
        const data = (await res.json()) as { user?: TeamMember; tempPassword?: string; emailSent?: boolean; error?: string };
        if (!res.ok) return { success: false, error: data.error ?? "Failed" };
        await refreshAccount();
        return { success: true, tempPassword: data.tempPassword };
      } catch {
        return { success: false, error: "Network error" };
      }
    },
    [authHeaders],
  );

  const updateOrgSettings = useCallback(
    async (data: { name?: string; logoUrl?: string | null }) => {
      try {
        const res = await fetch(`/api/orgs/${orgSlug}/settings`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify(data),
        });
        const body = (await res.json()) as { error?: string };
        if (!res.ok) return { success: false, error: body.error ?? "Failed" };
        setOrgData((prev) => (prev ? { ...prev, ...data } : prev));
        return { success: true };
      } catch {
        return { success: false, error: "Network error" };
      }
    },
    [authHeaders, orgSlug],
  );

  const refreshAccount = useCallback(async () => {
    if (!userToken) return;
    try {
      const res = await fetch("/api/account", { headers: authHeaders() });
      if (!res.ok) {
        if (res.status === 401) logout();
        return;
      }
      const data = (await res.json()) as { user: UserProfile; org: OrgData; teamMembers: TeamMember[] };
      setTeamMembers(data.teamMembers ?? []);
      setOrgData(data.org ?? null);
    } catch {}
  }, [userToken, authHeaders, logout]);

  useEffect(() => {
    if (userToken) refreshAccount();
  }, [userToken]);

  return (
    <UserAuthContext.Provider
      value={{
        currentUser,
        userToken,
        loginWithEmail,
        logout,
        changePassword,
        updateAccount,
        inviteTeamMember,
        updateOrgSettings,
        refreshAccount,
        teamMembers,
        orgData,
      }}
    >
      {children}
    </UserAuthContext.Provider>
  );
}

export function useUserAuth() {
  return useContext(UserAuthContext);
}
