"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGredbConnection } from "../lib/gredb/useGredbConnection";
import { getSession, clearSession } from "../lib/session";
import DashboardCharts from "../components/DashboardCharts";
import type { QueryResult } from "../lib/gredb/types";
import { formatValue } from "../lib/gredb/utils";

export default function DashboardPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [sql, setSql] = useState("SELECT 1 as value, 'Sample' as label;");
  const [limit, setLimit] = useState(1000);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [reconnectAttempted, setReconnectAttempted] = useState(false);
  const { connected, sessionId, serverStatus, busy, error, runQuery, disconnect, connect } = useGredbConnection();
  const session = getSession();

  useEffect(() => {
    setMounted(true);
    // 세션이 없으면 로그인 페이지로 리다이렉트
    if (!session) {
      router.push("/login");
      return;
    }

    // 세션이 있지만 연결되지 않은 경우 자동 재연결 (한 번만 시도)
    if (session && !connected && !reconnectAttempted && session.dbName && session.user && session.password) {
      setReconnectAttempted(true);
      connect({
        dbName: session.dbName,
        user: session.user,
        password: session.password,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, connected, reconnectAttempted]);

  const handleLogout = async () => {
    await disconnect();
    clearSession();
    router.push("/login");
  };

  if (!mounted || !session) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <div>로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: "0 0 8px 0", fontSize: 28, fontWeight: 600 }}>GRE DB 대시보드</h1>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <div className="badge">
              <span>상태:</span>
              <strong>{connected ? "CONNECTED" : "DISCONNECTED"}</strong>
            </div>
          </div>
        </div>
        <button onClick={handleLogout} style={{ padding: "10px 20px" }}>
          로그아웃
        </button>
      </div>

      <DashboardCharts connected={connected} runQuery={runQuery} />

      <div className="card" style={{ marginTop: 24 }}>
        <h2 style={{ margin: "0 0 16px 0", fontSize: 18, fontWeight: 600 }}>쿼리 실행</h2>
        <div className="field" style={{ marginBottom: 12 }}>
          <label>SQL</label>
          <textarea
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            disabled={busy || !connected}
            style={{ minHeight: 100 }}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div className="field" style={{ maxWidth: 180, marginBottom: 0 }}>
            <label>Limit</label>
            <input
              type="number"
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value || "1000", 10))}
              disabled={busy}
            />
          </div>
          <button
            className="primary"
            onClick={async () => {
              const queryResult = await runQuery(sql, limit);
              setResult(queryResult);
            }}
            disabled={busy || !connected}
          >
            {busy ? "실행 중..." : "쿼리 실행"}
          </button>
        </div>
        {error && (
          <div style={{ marginTop: 12, padding: 12, borderRadius: 8, border: "1px solid rgba(0,0,0,0.12)", background: "#fff6f6" }}>
            <strong style={{ color: "#b00020", fontSize: 13 }}>오류</strong>
            <div style={{ marginTop: 4, fontSize: 13, color: "#b00020" }}>{error}</div>
          </div>
        )}
        {result && (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
              <div>
                <div className="badge">
                  <span>Rows:</span>
                  <strong>{result.results?.length ?? 0}</strong>
                </div>
                {result.timing?.execution_time_ms != null && (
                  <div style={{ marginTop: 6, color: "#666" }}>
                    <small>
                      execution_time_ms: <span className="mono">{String(result.timing.execution_time_ms)}</span>
                      {result.timing.total_time_ms != null && (
                        <> · total_time_ms: <span className="mono">{String(result.timing.total_time_ms)}</span></>
                      )}
                    </small>
                  </div>
                )}
              </div>
              <div style={{ color: "#666" }}>
                <small>미리보기: 최대 200행만 표로 보여줍니다.</small>
              </div>
            </div>

            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    {(() => {
                      const columns = result.fields && result.fields.length > 0
                        ? result.fields.map((f) => f.name)
                        : result.results?.[0]
                          ? Object.keys(result.results[0])
                          : [];
                      return columns.map((c) => <th key={c}>{c}</th>);
                    })()}
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const columns = result.fields && result.fields.length > 0
                      ? result.fields.map((f) => f.name)
                      : result.results?.[0]
                        ? Object.keys(result.results[0])
                        : [];
                    const previewRows = (result.results || []).slice(0, 200);
                    return previewRows.map((row, idx) => (
                      <tr key={idx}>
                        {columns.map((c) => (
                          <td key={c}>{formatValue((row as any)[c])}</td>
                        ))}
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
