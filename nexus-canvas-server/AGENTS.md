# nexus-canvas-server: AI 작업 안내

Spring Boot 4.2 + Java 25, Maven 멀티 모듈. 공통 규칙은 루트 `../AGENTS.md`.
도메인 모델·결정은 `../docs/nexus-canvas-server/domain-model.md`, API 경로·응답은 `../docs/nexus-canvas-server/backend-api.md`.

## 현재 상태

- 부모 pom(`packaging pom`, `${revision}`)에 모듈 `domain`, `application`, `infrastructure`, `was`가 있다. 쓰는 라이브러리: Lombok, MapStruct, QueryDSL(JPA), uuid-creator.
- 의존: `application → domain`, `infrastructure → application, domain`, `was → application, infrastructure`. `application`은 유스케이스·리스너·포트(인터페이스)를 두는 라이브러리이고 실행은 `was`가 한다. 조회는 `application`에 `XxxQueryRepository` 인터페이스, `infrastructure`에 QueryDSL 구현 (`domain-model.md` 8장).
- 예약 작업(마감 알림·메일) 모듈은 나중에 만든다.
- **모듈과 폴더는 개발자가 직접 만든다.** 새 모듈이 필요하면 만들지 말고 제안한다. 모듈 나누기 예시는 `domain-model.md` 8장(참고용).
- 기본 패키지 `com.nexus.canvas`.

## 설계 원칙 (자세한 것은 domain-model.md)

- DDD. 애그리거트끼리는 ID로만 참조한다. 컨텍스트: identity, space, work, focus, messaging, file, notification.
- 노드는 내부 ID(`NodeId`)와 표시 키(`NX-104` = 스페이스 키 + 번호)를 나눈다. 스페이스 키는 바뀔 수 있다.
- 노드 트리 규칙(상위 재오픈, 형제 순서, 하위 기간 이동)은 도메인 서비스 `NodeGraph`. 웹 `nodeRules.ts`가 기준이다. 트리와 얽힌 `Node` 메서드는 package-private이라 `NodeGraph`만 부른다 (밖에서 `Node`를 직접 바꾸지 않는다).
- 삭제는 소프트 삭제. 노드는 되살리기가 있고 1개월 뒤 batch가 영구 삭제한다.
- 메시지 본문의 멘션·노드 언급은 ID를 넣어 저장한다 (`@[이름](id)`, `#[NX-104](id)`).
- 인증은 서버 세션 + OAuth2/OIDC(Keycloak 먼저). admin 역할은 서버가 준다.
- 파일은 S3 호환(Garage)이고 포트 `FileStorage` 뒤에 둔다. 메일 서버 등 설정은 property로 받는다.
- 응답 모양은 웹 `types.ts`를 따른다. 애그리거트를 그대로 직렬화하지 말고 DTO로 바꾼다.

## 규칙

- domain 모듈은 Spring Bean·웹 타입을 모른다.
- **`@ElementCollection`·`@CollectionTable`은 쓰지 않는다.** 애그리거트 안의 컬렉션은 자식 `@Entity` + `@OneToMany(cascade = ALL, orphanRemoval = true)` + `@JoinColumn`으로 잇는다 (`domain-model.md` 1.2).
- **애그리거트의 컬렉션 필드는 수정할 수 없는 뷰로만 내보낸다.** 직접 쓴 getter가 `Collections.unmodifiableList(...)`를 돌려준다 (`Space.getMembers()`가 기준, `domain-model.md` 1.2). Lombok이 만든 getter로 내보내지 않는다.
- **문서 주석(javadoc)은 마크다운으로 쓴다.** `/** ... */` 대신 `///`로 시작하는 줄을 쓴다 (Java 23+ JEP 467). HTML 태그(`<p>`, `<ul>`, `<li>`, `<code>`)와 `{@link}`·`{@code}`는 쓰지 않고, 목록은 `- `, 코드는 백틱, 링크는 `[Space]`·`[#메서드]`로 쓴다 (`domain-model.md` 1.4).
- **도메인 단위 테스트(엔티티·값 객체·애그리거트 메서드)는 만들지 않는다.** 새 규칙을 옮길 때도 테스트를 같이 쓰지 않는다. 필요하면 개발자가 요청한다 (`domain-model.md` 1.3).
- 오류 응답은 `{ "message": "사람이 읽을 문장" }` + 상태 코드 (400, 401, 403, 404, 409).
- 결정이 바뀌면 코드와 함께 `domain-model.md` 9장을 고친다. 정하지 않은 것은 임의로 정하지 말고 질문으로 남긴다.
