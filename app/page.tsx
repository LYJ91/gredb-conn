"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "./lib/session";

export default function Page() {
  const router = useRouter();

  useEffect(() => {
    // 로그인 상태 확인 후 적절한 페이지로 리다이렉트
    if (isAuthenticated()) {
      router.push("/dashboard");
    } else {
      router.push("/login");
    }
  }, [router]);

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
      <div>로딩 중...</div>
    </div>
  );
}
