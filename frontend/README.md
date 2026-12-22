# frontend

| 모듈 | 설명 |
|---|---|
| `webapp/` | Nexus Canvas 웹 화면 (React 19 + TypeScript 6 + Vite 8) |

## webapp 실행
```bash
cd frontend/webapp
yarn install        # Yarn 4는 .yarn/releases 에 들어 있어 따로 설치할 필요 없음 (전역 yarn 1.x만 있으면 됨)
yarn dev            # http://localhost:5173  — 가짜 API(MSW)로 동작, 로그인 사용자: probe (일꾼)
```

| 명령 | 내용 |
|---|---|
| `yarn dev` | 개발 서버. `VITE_MOCK=off yarn dev` 이면 가짜 API를 끄고 실제 백엔드(`/api`)로 요청 |
| `yarn build` | 타입 검사 + 배포용 빌드(`dist/`) |
| `yarn typecheck` / `yarn lint` / `yarn test` | 타입 검사 / ESLint / Vitest |

## 사내망 메모
- `webapp/.yarnrc.yml`에 `enableStrictSsl: false`가 들어 있다. 사내 프록시가 인증서를 바꾸는 환경용이며, 외부망에서는 `true`로 바꿔도 된다.
- 사내 npm 미러를 쓰려면 같은 파일에 `npmRegistryServer: "https://<미러 주소>"`를 추가한다.

## 구조
`docs/react-spec/00-overview.md`의 폴더 구조를 따른다. 화면 동작 기준은 `mockup/`.
