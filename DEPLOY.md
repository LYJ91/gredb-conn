# 배포 가이드

이 문서는 GRE DB 대시보드 프로젝트의 배포 방법을 설명합니다.

## 필수 환경 변수

배포 전에 다음 환경 변수를 설정해야 합니다:

### 서버 사이드 환경 변수 (필수)
- `GREDB_HTTP_PROTOCOL`: GREDB 서버 프로토콜 (기본값: `http`)
- `GREDB_HOST`: GREDB 서버 호스트 주소 (기본값: `192.168.0.63`)
- `GREDB_HTTP_PORT`: GREDB 서버 포트 (기본값: `6278`)

### 클라이언트 사이드 환경 변수 (선택)
- `NEXT_PUBLIC_GREDB_HTTP_PROTOCOL`: 개발 모드에서 표시되는 프로토콜
- `NEXT_PUBLIC_GREDB_HOST`: 개발 모드에서 표시되는 호스트
- `NEXT_PUBLIC_GREDB_HTTP_PORT`: 개발 모드에서 표시되는 포트

## 배포 플랫폼별 가이드

### 1. Vercel 배포 (권장)

Vercel은 Next.js 프로젝트를 위한 최적의 배포 플랫폼입니다.

#### 준비 사항
1. [Vercel](https://vercel.com) 계정 생성
2. GitHub/GitLab/Bitbucket 저장소 준비 (선택사항)

#### 배포 방법

**방법 1: Vercel CLI 사용**
```bash
# Vercel CLI 설치
npm i -g vercel

# 로그인
vercel login

# 배포
vercel

# 프로덕션 배포
vercel --prod
```

**방법 2: Vercel 웹 대시보드 사용**
1. [Vercel 대시보드](https://vercel.com/new) 접속
2. "Import Project" 클릭
3. Git 저장소 연결 또는 직접 업로드
4. 환경 변수 설정:
   - Project Settings → Environment Variables
   - 위의 필수 환경 변수 추가
5. "Deploy" 클릭

#### 환경 변수 설정 (Vercel)
1. 프로젝트 설정 → Environment Variables
2. 다음 변수 추가:
   - `GREDB_HTTP_PROTOCOL`: `http` 또는 `https`
   - `GREDB_HOST`: GREDB 서버 주소
   - `GREDB_HTTP_PORT`: `6278` (또는 해당 포트)

**주의**: Vercel은 서버리스 환경이므로, GREDB 서버가 공개 IP를 가지거나 Vercel 서버에서 접근 가능해야 합니다.

---

### 2. 자체 서버 배포 (Node.js)

자체 서버에서 배포하는 경우:

#### 1. 빌드
```bash
npm install
npm run build
```

#### 2. 환경 변수 설정
`.env.production` 파일 생성:
```env
GREDB_HTTP_PROTOCOL=http
GREDB_HOST=192.168.0.63
GREDB_HTTP_PORT=6278
```

#### 3. 프로덕션 서버 실행
```bash
npm start
```

기본 포트는 3000입니다. 다른 포트를 사용하려면:
```bash
PORT=3001 npm start
```

#### 4. 프로세스 관리 (PM2 권장)
```bash
# PM2 설치
npm install -g pm2

# 애플리케이션 실행
pm2 start npm --name "gredb-dashboard" -- start

# 자동 재시작 설정
pm2 startup
pm2 save
```

---

### 3. Docker 배포

#### Dockerfile 생성
```dockerfile
FROM node:18-alpine AS base

# 의존성 설치
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# 빌드
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# 프로덕션
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

#### next.config.mjs 수정
standalone 출력을 위해 설정 추가:
```javascript
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
};

export default nextConfig;
```

#### 빌드 및 실행
```bash
# Docker 이미지 빌드
docker build -t gredb-dashboard .

# 컨테이너 실행
docker run -p 3000:3000 \
  -e GREDB_HTTP_PROTOCOL=http \
  -e GREDB_HOST=192.168.0.63 \
  -e GREDB_HTTP_PORT=6278 \
  gredb-dashboard
```

또는 `docker-compose.yml` 사용:
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - GREDB_HTTP_PROTOCOL=http
      - GREDB_HOST=192.168.0.63
      - GREDB_HTTP_PORT=6278
```

---

## 배포 체크리스트

배포 전 확인 사항:

- [ ] 환경 변수가 올바르게 설정되었는지 확인
- [ ] `npm run build`가 성공적으로 완료되는지 확인
- [ ] GREDB 서버가 배포 환경에서 접근 가능한지 확인
- [ ] 프로덕션 빌드 테스트 (`npm start`)
- [ ] 보안: 비밀번호 저장 방식 검토 (현재는 localStorage 사용)
- [ ] CORS 설정 확인 (필요시)

## 문제 해결

### 빌드 오류
- TypeScript 오류 확인: `npm run lint`
- 의존성 재설치: `rm -rf node_modules package-lock.json && npm install`

### 런타임 오류
- 환경 변수 설정 확인
- GREDB 서버 연결 상태 확인
- 브라우저 콘솔 오류 확인

### 연결 오류
- GREDB 서버가 실행 중인지 확인
- 네트워크 방화벽 설정 확인
- 환경 변수의 호스트/포트가 올바른지 확인

## 보안 고려사항

⚠️ **현재 구현은 개발/테스트 용도입니다. 프로덕션 배포 시 다음 사항을 고려하세요:**

1. **인증 시스템 개선**: 클라이언트 사이드 비밀번호 저장 대신 서버 사이드 세션 관리
2. **HTTPS 사용**: 모든 통신을 암호화
3. **환경 변수 보안**: 민감한 정보를 환경 변수로 관리하고 버전 관리에 포함하지 않기
4. **CORS 설정**: 필요시 적절한 CORS 정책 설정
5. **비밀번호 암호화**: localStorage에 저장되는 비밀번호 암호화
