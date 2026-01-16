"use client";

import { useCallback, useRef, useState } from "react";
import type { GredbConnectionConfig, GredbConnectionState, ServerStatus, QueryResult } from "./types";
import { pickDefaultPort } from "./utils";

export function useGredbConnection() {
  const [state, setState] = useState<GredbConnectionState>({
    connected: false,
    sessionId: null,
    serverStatus: null,
    busy: false,
    error: null,
  });

  const conRef = useRef<any>(null);
  const connectingRef = useRef<boolean>(false);
  const connectedRef = useRef<boolean>(false);

  const connect = useCallback(async (config: GredbConnectionConfig) => {
    // 이미 연결되어 있으면 재연결하지 않음
    if (conRef.current && connectedRef.current) {
      return;
    }

    // 이미 연결 시도 중이면 중복 실행 방지
    if (connectingRef.current) {
      return;
    }

    connectingRef.current = true;

    setState((prev) => ({ ...prev, error: null }));

    if (!window.MapdCon) {
      connectingRef.current = false;
      setState({
        connected: false,
        sessionId: null,
        serverStatus: null,
        busy: false,
        error: "MapdCon이 로드되지 않았습니다. /public/vendor/browser-connector.js 로드 여부를 확인하세요.",
      });
      return;
    }

    const protocol = window.location.protocol.replace(":", "");
    const host = window.location.hostname;
    const port = window.location.port || pickDefaultPort(protocol);

    setState((prev) => ({ ...prev, busy: true }));

    try {
      // 기존 연결이 있으면 먼저 끊기
      if (conRef.current) {
        try {
          await new Promise<void>((resolve, reject) => {
            conRef.current.disconnect((err: any) => {
              if (err) return reject(err);
              resolve();
            });
          });
        } catch {
          // 무시
        }
      }

      const con = new window.MapdCon()
        .protocol(protocol)
        .host(host)
        .port(port)
        .dbName(config.dbName)
        .user(config.user)
        .password(config.password);

      conRef.current = con;
      
      // 타임아웃 추가 (30초)
      const connectPromise = con.connectAsync();
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("연결 시간이 초과되었습니다. 네트워크 연결과 서버 상태를 확인하세요.")), 30000);
      });
      
      await Promise.race([connectPromise, timeoutPromise]);

      // sessionId()는 배열로 들어오므로 첫번째만 표시
      const sid = Array.isArray(con.sessionId?.()) ? con.sessionId()[0] : null;
      const sessionId = sid ? String(sid) : null;

      // getStatusAsync는 선택적으로 호출 (필요시에만)
      let serverStatus = null;
      try {
        const statusArr = await con.getStatusAsync();
        const first = Array.isArray(statusArr) ? statusArr[0] : statusArr;
        serverStatus = first || null;
      } catch {
        // getStatusAsync 실패해도 연결은 유지
      }

      connectedRef.current = true;
      setState({
        connected: true,
        sessionId,
        serverStatus,
        busy: false,
        error: null,
      });
      connectingRef.current = false;
    } catch (e: any) {
      connectedRef.current = false;
      connectingRef.current = false;
      
      // 에러 메시지를 사용자 친화적으로 변환
      let errorMessage = e?.message ? String(e.message) : String(e);
      
      // 일반적인 인증 실패 에러 메시지 감지
      const errorLower = errorMessage.toLowerCase();
      if (
        errorLower.includes("authentication") ||
        errorLower.includes("invalid") ||
        errorLower.includes("unauthorized") ||
        errorLower.includes("password") ||
        errorLower.includes("user") ||
        errorLower.includes("credentials") ||
        errorLower.includes("login")
      ) {
        errorMessage = "잘못된 사용자 이름 또는 비밀번호입니다. DB 접속 정보를 확인하세요.";
      } else if (errorLower.includes("timeout") || errorLower.includes("시간이 초과")) {
        errorMessage = errorMessage; // 타임아웃 메시지는 그대로 유지
      } else if (errorLower.includes("connection") || errorLower.includes("연결")) {
        errorMessage = "DB 서버에 연결할 수 없습니다. 서버 상태를 확인하세요.";
      }
      
      setState({
        connected: false,
        sessionId: null,
        serverStatus: null,
        busy: false,
        error: errorMessage,
      });
    }
  }, []);

  const disconnect = useCallback(async () => {
    setState((prev) => ({ ...prev, error: null }));
    const con = conRef.current;
    if (!con) {
      setState((prev) => ({ ...prev, connected: false }));
      return;
    }

    setState((prev) => ({ ...prev, busy: true }));

    try {
      await new Promise<void>((resolve, reject) => {
        con.disconnect((err: any) => {
          if (err) return reject(err);
          resolve();
        });
      });

      connectedRef.current = false;
      setState({
        connected: false,
        sessionId: null,
        serverStatus: null,
        busy: false,
        error: null,
      });
    } catch (e: any) {
      connectedRef.current = false;
      setState((prev) => ({
        ...prev,
        busy: false,
        error: e?.message ? String(e.message) : String(e),
      }));
    }
  }, []);

  const runQuery = useCallback(
    async (sql: string, limit: number = 1000): Promise<QueryResult | null> => {
      setState((prev) => ({ ...prev, error: null }));

      const con = conRef.current;
      if (!con) {
        setState((prev) => ({
          ...prev,
          error: "먼저 Connect를 눌러 연결을 만든 뒤 실행하세요.",
        }));
        return null;
      }

      setState((prev) => ({ ...prev, busy: true }));

      try {
        const res = await con.queryAsync(sql, {
          returnTiming: true,
          limit: Number.isFinite(limit) ? limit : 1000,
        });

        const result: QueryResult = {
          fields: res?.fields || [],
          results: res?.results || [],
          timing: res?.timing,
        };

        setState((prev) => ({ ...prev, busy: false }));
        return result;
      } catch (e: any) {
        setState((prev) => ({
          ...prev,
          busy: false,
          error: e?.message ? String(e.message) : String(e),
        }));
        return null;
      }
    },
    []
  );

  return {
    ...state,
    connect,
    disconnect,
    runQuery,
    connection: conRef.current,
  };
}
