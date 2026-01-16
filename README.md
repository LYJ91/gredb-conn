# GRE DB 대시보드 (Next.js)

GRE DB 접속 정보로 로그인하고 차트를 볼 수 있는 대시보드 애플리케이션입니다.

## 주요 기능

- **로그인 시스템**: GRE DB 접속 정보(DB Name, User, Password)로 로그인
- **세션 관리**: localStorage 기반 세션 관리 및 자동 재연결
- **차트 대시보드**: Recharts를 사용한 다양한 차트 (라인, 바, 파이 차트)
- **쿼리 실행**: 대시보드에서 직접 SQL 쿼리 실행 가능

## 주요 변경사항

- **타입 정의 분리**: `app/lib/gredb/types.ts`
- **유틸리티 함수 분리**: `app/lib/gredb/utils.ts`
- **환경 변수 설정 분리**: `app/lib/gredb/config.ts`
- **재사용 가능한 커스텀 훅**: `app/lib/gredb/useGredbConnection.ts`
- **세션 관리**: `app/lib/session.ts`
- **로그인 페이지**: `app/login/page.tsx`
- **대시보드 페이지**: `app/dashboard/page.tsx`
- **차트 컴포넌트**: `app/components/DashboardCharts.tsx`

## 1) 동작 구조

### 연결 흐름
- 브라우저: `public/vendor/browser-connector.js`(제공 파일 복사)로 `MapdCon` 사용
- 단, Thrift 요청은 `/api/thrift`로 보내도록 패치(`public/vendor/mapdcon-patch.js`)
- Next.js API Route: `app/api/thrift/route.ts` 가 Thrift 요청을 GREDB Thrift-HTTP로 프록시

즉, **(브라우저 MapdCon) → (Next.js /api/thrift) → (GREDB Thrift-HTTP 6278)** 구조입니다.

## 2) 실행 방법

### 요구 사항
- Node.js 18+ 권장

### 설치/실행
1. `.env.example` 를 복사해서 `.env` 생성
2. `.env` 에 GREDB Thrift-HTTP 주소 설정
3. 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000` 접속 후,
- 자동으로 로그인 페이지로 이동
- DB Name / User / Password 입력 후 로그인
- 로그인 성공 시 대시보드로 이동하여 차트 확인
- 대시보드에서 쿼리 실행 및 데이터 시각화 가능

## 3) 재사용 방법

다른 컴포넌트에서 GREDB 연결을 사용하려면:

```typescript
import { useGredbConnection } from "@/lib/gredb/useGredbConnection";

function MyComponent() {
  const { connected, sessionId, serverStatus, busy, error, connect, disconnect, runQuery } = useGredbConnection();
  
  // 사용 예시
  const handleConnect = async () => {
    await connect({ dbName: "gredb", user: "admin", password: "password" });
  };
  
  const handleQuery = async () => {
    const result = await runQuery("SELECT 1;", 1000);
    console.log(result);
  };
  
  // ...
}
```

## 4) 보안 메모

- 이 예제는 **서버 프록시**를 통해 DB 주소를 숨길 수 있지만,
  브라우저에서 DB 계정/비밀번호를 입력하는 형태라서 운영 환경에서는 보안 정책에 맞게 변경해야 합니다.
- 세션 정보는 localStorage에 저장되며, 비밀번호도 포함됩니다. 
  **실제 운영 환경에서는 서버 사이드 세션 관리 및 암호화를 사용하는 것을 강력히 권장합니다.**

## 5) 차트 커스터마이징

대시보드의 차트는 `app/components/DashboardCharts.tsx`에서 수정할 수 있습니다.
실제 GRE DB 쿼리 결과를 사용하여 차트를 그리려면 `loadChartData` 함수를 수정하세요.

## 6) 배포

### 환경 변수 설정

배포 전에 `.env` 파일을 생성하고 다음 환경 변수를 설정하세요:

```env
# GREDB 서버 설정 (서버 사이드 - API 프록시용)
GREDB_HTTP_PROTOCOL=http
GREDB_HOST=192.168.0.63
GREDB_HTTP_PORT=6278

# GREDB 서버 설정 (클라이언트 사이드 - 디버깅용, 선택사항)
NEXT_PUBLIC_GREDB_HTTP_PROTOCOL=http
NEXT_PUBLIC_GREDB_HOST=192.168.0.63
NEXT_PUBLIC_GREDB_HTTP_PORT=6278
```

### 빌드

```bash
npm install
npm run build
npm start
```

### 배포 방법

자세한 배포 가이드는 [DEPLOY.md](./DEPLOY.md)를 참조하세요.

**주요 배포 플랫폼:**
- **Vercel** (권장): Next.js 최적화, 무료 플랜 제공
- **자체 서버**: Node.js 18+ 필요
- **Docker**: 컨테이너 기반 배포

**빠른 배포 (Vercel):**
```bash
npm i -g vercel
vercel
```

배포 시 환경 변수를 각 플랫폼의 설정에서 추가해야 합니다.