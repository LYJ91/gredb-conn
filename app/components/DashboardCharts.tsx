"use client";

import { useState, useEffect, useMemo } from "react";
import { useGredbConnection } from "../lib/gredb/useGredbConnection";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = ["#111", "#666", "#999", "#bbb", "#ddd"];

interface DashboardChartsProps {
  connected?: boolean;
  runQuery?: (sql: string, limit?: number) => Promise<any>;
}

export default function DashboardCharts({ connected: connectedProp, runQuery: runQueryProp }: DashboardChartsProps = {}) {
  const { runQuery: defaultRunQuery, connected: defaultConnected } = useGredbConnection();
  const connected = connectedProp ?? defaultConnected;
  const runQuery = runQueryProp ?? defaultRunQuery;
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 샘플 데이터 생성 (실제로는 DB 쿼리 결과를 사용)
  const sampleQueries = [
    {
      name: "시간별 데이터",
      sql: "SELECT 1 as time, 100 as value UNION ALL SELECT 2, 150 UNION ALL SELECT 3, 120 UNION ALL SELECT 4, 180 UNION ALL SELECT 5, 200;",
    },
    {
      name: "카테고리별 데이터",
      sql: "SELECT 'A' as category, 30 as value UNION ALL SELECT 'B', 45 UNION ALL SELECT 'C', 25 UNION ALL SELECT 'D', 50;",
    },
  ];

  const [dataLoaded, setDataLoaded] = useState(false);

  useEffect(() => {
    if (connected && !dataLoaded) {
      loadChartData();
      setDataLoaded(true);
    }
    if (!connected) {
      setDataLoaded(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected]);

  const loadChartData = async () => {
    if (!connected || loading) return; // 이미 로딩 중이면 중복 실행 방지
    setLoading(true);
    setError(null);

    try {
      // 첫 번째 쿼리 실행 (시간별 데이터)
      const result1 = await runQuery(sampleQueries[0].sql, 100);
      if (result1 && result1.results) {
        setChartData(result1.results);
      }
    } catch (err: any) {
      setError(err?.message || "데이터 로드 실패");
    } finally {
      setLoading(false);
    }
  };

  // 차트용 데이터 변환
  const lineChartData = useMemo(() => {
    if (!chartData.length) {
      return [
        { time: 1, value: 100 },
        { time: 2, value: 150 },
        { time: 3, value: 120 },
        { time: 4, value: 180 },
        { time: 5, value: 200 },
      ];
    }
    return chartData.map((row: any) => ({
      time: row.time || row.value || 0,
      value: row.value || 0,
    }));
  }, [chartData]);

  const barChartData = useMemo(() => {
    return [
      { name: "A", value: 30 },
      { name: "B", value: 45 },
      { name: "C", value: 25 },
      { name: "D", value: 50 },
    ];
  }, []);

  const pieChartData = useMemo(() => {
    return [
      { name: "카테고리 A", value: 30 },
      { name: "카테고리 B", value: 45 },
      { name: "카테고리 C", value: 25 },
      { name: "카테고리 D", value: 50 },
    ];
  }, []);

  if (!connected) {
    return (
      <div className="card">
        <div style={{ padding: 24, textAlign: "center" }}>
          <p style={{ color: "#666", margin: "0 0 12px 0" }}>
            데이터베이스에 연결되어 있지 않습니다.
          </p>
          <p style={{ color: "#999", fontSize: 14, margin: 0 }}>
            연결 후 차트 데이터를 확인할 수 있습니다.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: 24 }}>
        {/* 라인 차트 */}
        <div className="card">
          <h3 style={{ margin: "0 0 16px 0", fontSize: 16, fontWeight: 600 }}>시간별 추이</h3>
          {loading ? (
            <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: "#666" }}>
              로딩 중...
            </div>
          ) : error ? (
            <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: "#b00020" }}>
              {error}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={lineChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="value" stroke="#111" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* 바 차트 */}
        <div className="card">
          <h3 style={{ margin: "0 0 16px 0", fontSize: 16, fontWeight: 600 }}>카테고리별 비교</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#111" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* 파이 차트 */}
        <div className="card">
          <h3 style={{ margin: "0 0 16px 0", fontSize: 16, fontWeight: 600 }}>분포도</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieChartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ marginTop: 16, textAlign: "center" }}>
        <button
          onClick={loadChartData}
          disabled={loading || !connected}
          className="primary"
          style={{ padding: "10px 20px" }}
        >
          {loading ? "새로고침 중..." : "차트 데이터 새로고침"}
        </button>
      </div>
    </div>
  );
}
