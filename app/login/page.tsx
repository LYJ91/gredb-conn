"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGredbConnection } from "../lib/gredb/useGredbConnection";
import { saveSession, isAuthenticated } from "../lib/session";

export default function LoginPage() {
  const router = useRouter();
  const [dbName, setDbName] = useState("gredb");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [mounted, setMounted] = useState(false);

  const { connected, sessionId, serverStatus, busy, error, connect } = useGredbConnection();

  useEffect(() => {
    setMounted(true);
    // 이미 로그인되어 있으면 대시보드로 리다이렉트
    if (isAuthenticated()) {
      router.push("/dashboard");
    }
  }, [router]);

  useEffect(() => {
    // 연결 성공 시 세션 저장 및 대시보드로 이동
    if (connected && sessionId) {
      saveSession({
        dbName,
        user,
        password, // 자동 재연결을 위해 저장 (보안 주의)
        sessionId,
        serverStatus,
        connected: true,
      });
      router.push("/dashboard");
    }
  }, [connected, sessionId, dbName, user, password, serverStatus, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dbName || !user || !password) {
      return;
    }
    await connect({ dbName, user, password });
  };

  if (!mounted) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <div>로딩 중...</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#fafafa" }}>
      <div className="card" style={{ width: "100%", maxWidth: 420, padding: 32 }}>
        <h1 style={{ margin: "0 0 8px 0", fontSize: 24, fontWeight: 600 }}>GRE DB 로그인</h1>
        <p style={{ margin: "0 0 24px 0", color: "#666", fontSize: 14 }}>
          GRE DB 접속 정보를 입력하세요
        </p>

        <form onSubmit={handleLogin}>
          <div className="field" style={{ marginBottom: 16 }}>
            <label>DB Name</label>
            <input
              value={dbName}
              onChange={(e) => setDbName(e.target.value)}
              placeholder="예: gredb"
              disabled={busy}
              required
            />
          </div>

          <div className="field" style={{ marginBottom: 16 }}>
            <label>User</label>
            <input
              value={user}
              onChange={(e) => setUser(e.target.value)}
              placeholder="DB 계정"
              disabled={busy}
              required
            />
          </div>

          <div className="field" style={{ marginBottom: 24 }}>
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="DB 비밀번호"
              disabled={busy}
              required
            />
          </div>

          {error && (
            <div style={{ marginBottom: 16, padding: 12, borderRadius: 8, border: "1px solid rgba(0,0,0,0.12)", background: "#fff6f6" }}>
              <strong style={{ color: "#b00020", fontSize: 13 }}>오류</strong>
              <div style={{ marginTop: 4, fontSize: 13, color: "#b00020" }}>{error}</div>
            </div>
          )}

          <button
            type="submit"
            className="primary"
            disabled={busy || !dbName || !user || !password}
            style={{ width: "100%", padding: 12 }}
          >
            {busy ? "연결 중..." : "로그인"}
          </button>
        </form>
      </div>
    </div>
  );
}
