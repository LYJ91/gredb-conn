"use client";

import React, { useMemo, useState } from "react";
import { useGredbConnection } from "../lib/gredb/useGredbConnection";
import type { QueryResult } from "../lib/gredb/types";
import { formatValue, getClientEndpoint } from "../lib/gredb/utils";

export default function DbConsole() {
  const [dbName, setDbName] = useState("gredb");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [limit, setLimit] = useState(1000);
  const [sql, setSql] = useState("SELECT 1;");
  const [result, setResult] = useState<QueryResult | null>(null);
  const [mounted, setMounted] = useState(false);

  const { connected, sessionId, serverStatus, busy, error, connect, disconnect, runQuery } = useGredbConnection();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleConnect = async () => {
    await connect({ dbName, user, password });
  };

  const handleRunQuery = async () => {
    const queryResult = await runQuery(sql, limit);
    setResult(queryResult);
  };

  const columns = useMemo(() => {
    if (!result) return [] as string[];
    if (Array.isArray(result.fields) && result.fields.length > 0) {
      return result.fields.map((f) => f.name);
    }
    const first = result.results?.[0] || {};
    return Object.keys(first);
  }, [result]);

  const previewRows = useMemo(() => {
    if (!result) return [] as Record<string, unknown>[];
    return (result.results || []).slice(0, 200);
  }, [result]);

  const endpointInfo = useMemo(() => {
    if (!mounted) return "";
    const clientEndpoint = getClientEndpoint();
    const serverInfo = `${process.env.NEXT_PUBLIC_GREDB_HTTP_PROTOCOL ?? "http"}://${process.env.NEXT_PUBLIC_GREDB_HOST ?? "GREDB_HOST"}:${process.env.NEXT_PUBLIC_GREDB_HTTP_PORT ?? "6278"}/`;
    return `${clientEndpoint} → (서버) ${serverInfo}`;
  }, [mounted]);

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div className="badge">
            <span>상태:</span>
            <strong>{connected ? "CONNECTED" : "DISCONNECTED"}</strong>
          </div>
          {serverStatus?.version ? (
            <div style={{ marginTop: 8, color: "#444" }}>
              <small>
                Server version: <span className="mono">{serverStatus.version}</span>
                {typeof serverStatus.read_only === "boolean" ? (
                  <> · read_only: <span className="mono">{String(serverStatus.read_only)}</span></>
                ) : null}
              </small>
            </div>
          ) : null}
          {sessionId ? (
            <div style={{ marginTop: 6 }}>
              <small>
                Session: <span className="mono">{sessionId}</span>
              </small>
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button className="primary" onClick={handleConnect} disabled={busy || connected}>
            Connect
          </button>
          <button onClick={disconnect} disabled={busy || !connected}>
            Disconnect
          </button>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <div className="row">
          <div className="field">
            <label>DB Name</label>
            <input value={dbName} onChange={(e) => setDbName(e.target.value)} placeholder="예: gredb / omnisci" disabled={busy || connected} />
          </div>
          <div className="field">
            <label>User</label>
            <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="DB 계정" disabled={busy || connected} />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="DB 비밀번호" disabled={busy || connected} />
          </div>
          <div className="field" style={{ maxWidth: 180 }}>
            <label>Limit</label>
            <input
              type="number"
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value || "1000", 10))}
              disabled={busy}
            />
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <label>SQL</label>
          <textarea value={sql} onChange={(e) => setSql(e.target.value)} disabled={busy} />
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 10 }}>
            <div style={{ color: "#666" }}>
              <small>
                Thrift 호출 경로: <span className="mono">/api/thrift</span>
              </small>
            </div>
            <button className="primary" onClick={handleRunQuery} disabled={busy || !connected}>
              Run Query
            </button>
          </div>
        </div>

        {error ? (
          <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid rgba(0,0,0,0.12)", background: "#fff6f6" }}>
            <strong style={{ color: "#b00020" }}>Error</strong>
            <pre style={{ margin: "8px 0 0 0", whiteSpace: "pre-wrap" }}>{error}</pre>
          </div>
        ) : null}

        {result ? (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
              <div>
                <div className="badge">
                  <span>Rows:</span>
                  <strong>{result.results?.length ?? 0}</strong>
                </div>
                {result.timing?.execution_time_ms != null ? (
                  <div style={{ marginTop: 6, color: "#666" }}>
                    <small>
                      execution_time_ms: <span className="mono">{String(result.timing.execution_time_ms)}</span>
                      {result.timing.total_time_ms != null ? (
                        <> · total_time_ms: <span className="mono">{String(result.timing.total_time_ms)}</span></>
                      ) : null}
                    </small>
                  </div>
                ) : null}
              </div>
              <div style={{ color: "#666" }}>
                <small>
                  미리보기: 최대 200행만 표로 보여줍니다.
                </small>
              </div>
            </div>

            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, idx) => (
                    <tr key={idx}>
                      {columns.map((c) => (
                        <td key={c}>{formatValue((row as any)[c])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* Endpoint hint (kept hidden unless needed) */}
        {process.env.NODE_ENV === "development" ? (
          <div style={{ marginTop: 14, color: "#666" }}>
            <small>
              <span className="mono">{endpointInfo}</span>
            </small>
          </div>
        ) : null}
      </div>
    </div>
  );
}
