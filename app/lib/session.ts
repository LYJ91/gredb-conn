"use client";

export interface SessionData {
  dbName: string;
  user: string;
  password: string; // 보안 주의: 실제 운영 환경에서는 서버 사이드 세션 사용 권장
  sessionId: string | null;
  serverStatus: any;
  connected: boolean;
}

const SESSION_KEY = "gredb_session";

export function saveSession(data: SessionData): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(SESSION_KEY, JSON.stringify(data));
  }
}

export function getSession(): SessionData | null {
  if (typeof window === "undefined") return null;
  const stored = localStorage.getItem(SESSION_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function isAuthenticated(): boolean {
  const session = getSession();
  return session?.connected === true && session?.sessionId !== null;
}
