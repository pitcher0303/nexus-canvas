# frontend

| 모듈 | 설명 |
|---|---|
| `webapp/` | Nexus Canvas 웹 화면 (React 19 + TypeScript 6 + Vite 8) |

## webapp 실행
```bash
npm install -g pnpm   # 처음 한 번 (버전은 package.json 의 packageManager 와 맞춘다)
cd frontend/webapp
pnpm install
pnpm dev              # http://localhost:5173  — 가짜 API(MSW)로 동작, 로그인 사용자: probe (프로브)
```

| 명령 | 내용 |
|---|---|
| `pnpm dev` | 개발 서버. `VITE_MOCK=off pnpm dev` 이면 가짜 API를 끄고 실제 백엔드(`/api`)로 요청 |
| `pnpm build` | 타입 검사 + 배포용 빌드(`dist/`) |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | 타입 검사 / ESLint / Vitest |

## 사내망 메모
- `webapp/pnpm-workspace.yaml`에 `strictSsl: false`가 들어 있다. 사내 프록시가 인증서를 바꾸는 환경용이며, 외부망에서는 지워도 된다. (pnpm 11 이상은 `.npmrc`에서 인증 정보만 읽고, 일반 설정은 이 파일에서 읽는다)
- 사내 npm 미러를 쓰려면 같은 파일에 `registry: https://<미러 주소>/`를 추가한다.
- pnpm 전역 설치도 인증서 검사를 꺼야 하면 `npm install -g pnpm --strict-ssl=false`로 설치한다. npm 11이 pnpm 설치 스크립트를 막아 `pnpm.exe: Permission denied`가 나면 `%APPDATA%\npm\node_modules\pnpm`에서 `node install.js`를 한 번 실행한다.

## 구조
`docs/old/react-spec/00-overview.md`의 폴더 구조를 따른다. 화면 동작 기준은 `mockup/`.
