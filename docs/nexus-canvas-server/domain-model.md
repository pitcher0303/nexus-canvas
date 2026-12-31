# Nexus Canvas 백엔드 도메인 모델 (DDD 초안)

웹앱(`nexus-canvas-web`)이 이미 쓰는 데이터(`src/domain/types.ts`), 규칙(`nodeRules.ts`, `todoRules.ts`), API(`docs/nexus-canvas-server/backend-api.md`)를 DDD 단위로 다시 나눈 것이다. 모듈·소스 구조는 마지막 장에 가이드만 둔다.

## 1. 원칙

- **API 모양은 그대로.** 응답은 지금 프론트 타입과 같아야 한다. 애그리거트 모양과 응답 모양이 다르면 애플리케이션 층에서 조립한다(예: `Channel.unread`).
- **애그리거트끼리는 ID로만 참조한다.** 다른 애그리거트를 필드로 들고 있지 않는다.
- **한 트랜잭션은 한 애그리거트가 원칙.** 예외는 노드 트리처럼 규칙이 여러 노드에 걸치는 곳이고, 아래에 따로 적는다.
- **저장하지 않고 계산하는 값**은 도메인에 필드로 두지 않는다: 진행률(`progressOf`), 노드의 스프린트(`sprintOf`), 안 읽은 수, `readBy`, 노드 활동 중 대화 항목.
- **규칙은 순수 함수에서 옮긴다.** `nodeRules.ts`·`todoRules.ts`의 함수가 Java 도메인 서비스·애그리거트 메서드의 기준이다. 서버는 도메인 단위 테스트를 만들지 않는다(1.3).

### 1.1 루트 안에 둘지, 따로 둘지

DDD 패턴을 그대로 지키는 것보다 **성능에 영향이 없는가**를 먼저 본다. 루트 없이는 존재할 수 없거나 자기만의 생명주기가 없는 값이라도, 아래 중 하나에 해당하면 패턴을 깨고 **따로 둔다**.

| 기준 | 따로 두는 예 | 안에 두는 예 |
|---|---|---|
| 개수에 상한이 없다 | 메시지, 노드, 활동 기록, 첨부 | 사용자 태그(최대 10개), 스페이스 멤버 |
| 자주 바뀐다 | 채널 멤버별 읽음 위치, 즐겨찾기 토글, 접속 상태 | 스테이지 이름·색 |
| 같은 루트를 여러 사람이 동시에 바꾼다 (`@Version` 충돌) | 큰 채널의 멤버별 읽음 상태 | 한 사람이 쓰는 Focus 체크리스트 |
| 목록을 페이지 단위로 읽는다 | 메시지 목록 | 스테이지 목록(전부 한 화면) |

위에 하나도 해당하지 않으면 루트 안(`@Embeddable` 컬렉션 등)에 둔다. 판단은 실제 사용 규모를 기준으로 하고, 처음 정한 뒤에 조회가 느려지면 바꾼다.

따로 둘 때 정할 것:

- **연결**: 부모 애그리거트는 필드가 아니라 ID(`xxxId`)로만 가리킨다. 연관관계 어노테이션(`@ManyToOne` 등)은 쓰지 않는다.
- **삭제**: 부모를 지울 때 자식은 자동으로 지워지지 않는다. 서비스에서 처리하거나 소프트 삭제, DB `ON DELETE CASCADE`로 맞춘다.
- **규칙**: 부모가 검사하던 규칙(개수 제한, 중복 검사 등)은 애플리케이션 서비스나 도메인 서비스가 맡는다. 동시성 문제가 있으면 부모 행(또는 `NodeSequence` 같은 잠금용 행)을 잠근다.
- **생성**: 부모가 없는 자식이 만들어지지 않도록, 만들기 전에 부모 존재와 멤버 권한을 확인한다.

### 1.2 저장(JPA) 규칙

- **`@ElementCollection`·`@CollectionTable`은 쓰지 않는다.** 애그리거트 안의 컬렉션(태그, 외부 계정, 멤버, 스테이지, 예전 키 등)은 자식을 `@Entity`로 만들고 루트에서 `@OneToMany`로 잇는다. 값 객체 컬렉션도 같다(예: `UserTags`는 값 객체이지만 저장은 `UserTag` 엔티티).
  - 모양: `@OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)` + `@JoinColumn(name = "루트_id", nullable = false)`. 단방향이다(자식에 `@ManyToOne`을 두지 않는다). 순서가 의미 있으면 `@OrderColumn(name = "position")`.
  - 자식 엔티티: 키는 내부 `Long`(`IDENTITY`)으로 충분하다. 다른 애그리거트가 ID로 가리키는 것(예: `Stage`의 `StageId`)만 도메인 ID를 둔다. 생성자는 package-private으로 두어 루트만 만들게 하고, 바꾸는 메서드도 package-private으로 둔다.
  - 자식은 루트를 거쳐서만 읽고 쓴다. 자식 전용 저장소를 만들지 않는다.
- **컬렉션은 수정할 수 없는 뷰로만 내보낸다.** 루트의 컬렉션 필드는 Lombok `@Getter`가 만든 getter를 쓰지 않고, 직접 쓴 getter가 `Collections.unmodifiableList(...)`(비어 있으면 `Collections.emptyList()`)를 돌려준다(`Space.getMembers()`, `Space.getStages()`가 기준). 밖에서 `add`·`remove`로 불변식을 우회하지 못하게 하려는 것이다. 바꾸는 일은 루트의 의도 메서드로만 한다. 새 컬렉션 필드도 같은 방식으로 만든다.
- `@Embeddable`은 값 하나(`Color`, `SpaceKey`, `DateRange` 등)를 담는 `@Embedded` 필드에만 쓴다.
- 애그리거트 사이는 1.1대로 ID로만 잇고 연관관계 어노테이션을 쓰지 않는다. `@OneToMany`는 한 애그리거트 안에서만 쓴다.

### 1.3 테스트 규칙

- **도메인 단위 테스트(엔티티·값 객체·애그리거트 메서드)는 만들지 않는다.** 기존 것도 지웠다. 서버 테스트는 꼭 필요할 때만, 애플리케이션·API 수준에서 적게 쓴다.
- 새 규칙을 옮길 때도 테스트를 같이 쓰지 않는다. 필요하면 개발자가 요청한다.
- 웹(`nexus-canvas-web`)의 테스트 규칙은 그대로다.

### 1.4 문서 주석 규칙

- **javadoc은 마크다운 문서 주석(`///`, Java 23+ JEP 467)으로 쓴다.** `/** ... */`는 쓰지 않는다. 한 줄이어도 `///`를 쓴다.
- HTML 태그(`<p>`, `<ul>`, `<li>`, `<code>`)와 `{@link}`·`{@code}`는 쓰지 않는다. 문단은 빈 `///` 줄로 나누고, 목록은 `- `, 코드는 백틱, 다른 클래스·메서드 참조는 `[Space]`, `[#sameAccount]`로 쓴다.
- `@param`·`@return` 같은 태그는 이름만으로 뜻이 안 드러날 때만 쓴다.
- 일반 설명 주석(`//`, `/* */`)은 그대로 둔다.

## 2. 용어 (유비쿼터스 언어)

화면 이름과 코드 이름이 다른 것이 있다. 백엔드 코드는 API 경로와 프론트 타입을 따라 코드 이름을 쓴다.

| 화면 | 코드 | 뜻 |
|---|---|---|
| 스페이스 | Space | 노드·채널·스프린트를 묶는 단위. 키(`NX`)를 가진다. 서버·API·웹 핵심 타입 모두 `Space`(`spaces`)로 통일되었다 |
| 노드 | Node | 업무 단위(티켓). 트리 구조. 내부 ID(`NodeId`)와 화면에 보이는 표시 키(`NX-104` = 스페이스 키 + 번호)가 다르다 |
| 루트 노드 | root Node | `parentId = null`인 노드 |
| 스테이지 | Stage | 캔버스 칸. 스페이스마다 정한다. 완료 스테이지는 하나 이상(여러 개 가능) |
| 캔버스 | (화면) | 스테이지별로 본 노드 (예전 노드 보드·칸반). 별도 데이터 없음 |
| 타임라인 | Sprint + Node 기간 | 간트·스프린트 보드 |
| 포커스 | Focus | 내 할 일. 노드에 연결할 수 있다 |
| 대화방 | Channel | self·dm·group·channel·thread |
| 스레드 | Channel(type=thread) | 노드 하나당 하나. 노드 내부 ID로 찾는다(표시 키가 바뀌어도 그대로) |
| 활동 | NodeActivity | 노드의 시스템 기록·댓글 (+ 대화 언급은 조회 때 붙임) |
| 사용자 태그 | User.tags | 동명이인 구분용. 첫 태그가 대표 태그 |

## 3. 바운디드 컨텍스트

| 컨텍스트 | 애그리거트 | 하는 일 |
|---|---|---|
| **identity** (사용자) | User, UserCredential, PasswordResetToken | 로그인, 내 정보, 사용자 태그 |
| **workspace** (스페이스) | Space, SpacePreference, Sprint | 스페이스·멤버·스테이지(Stage), 사용자별 즐겨찾기, 스프린트 |
| **work** (노드) | Node, NodeActivity, NodeAttachment | 노드 트리 규칙, 활동 기록, 노드 첨부 |
| **focus** (포커스) | Focus | 내 할 일, 체크리스트, 노드 연결 |
| **messaging** (채팅) | Channel, ChannelMember, Message | 대화방·스레드·멤버별 읽음/숨김, 메시지·공유·노드 연결 |
| **file** (파일) | StoredFile | 업로드, S3 호환 저장소(Garage), 썸네일 |
| **notification** (알림) | Notification, NotificationPreference | 알림 만들기·읽음, 사용자별 알림 설정. 다른 컨텍스트의 이벤트를 받아 만든다 |

`work`와 `workspace`는 노드가 스테이지(Stage)과 스페이스 키를 바로 써야 해서 가깝다. 처음에는 같은 모듈 안 다른 패키지로 두고, 경계는 ID 참조와 이벤트로만 넘는다.

### 컨텍스트 관계

```
identity ◀── 모두 (UserId만 참조)

workspace ──(SpaceMembersChanged)──▶ messaging   스페이스 채널·스레드 멤버 맞추기
workspace ──(StagesReplaced)───────▶ work        없어진 스테이지의 노드를 첫 스테이지로
workspace ──(SpaceCreated)─────────▶ messaging   #key-general 채널 만들기
workspace ──(SprintRemoved)──────────▶ work        keep / next / backlog

work ──(NodeCompleted/NodeReopened)──▶ messaging   스레드 closed 맞추기
work ──(NodeAssigned, NodeStageChanged)──▶ notification

messaging ──(MessagePosted: 멘션·#노드)──▶ notification, work(활동·첨부 조회용 색인)

file ◀── messaging, work (FileId만 참조)
```

- 화살표는 **도메인 이벤트**다. 처음에는 Spring `ApplicationEventPublisher` + `@TransactionalEventListener`로 같은 프로세스 안에서 보내면 된다. 나중에 실시간(웹소켓) 이벤트도 같은 이벤트에서 만든다(`node.changed`, `message.created` …).
- 같은 트랜잭션으로 묶어야 하는 것(예: 스테이지 교체 + 노드 이동은 응답에 `moved`가 들어가야 함)은 `BEFORE_COMMIT` 리스너 또는 애플리케이션 서비스에서 두 애그리거트를 같이 부른다. 응답에 결과가 필요한 것은 후자가 단순하다.

## 4. 애그리거트

표기: **AR** = 애그리거트 루트, **E** = 내부 엔티티, **VO** = 값 객체. "불변식"은 애그리거트가 스스로 지키는 규칙이다.

### 4.1 identity

**User (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | UserId | |
| loginId | LoginId (VO) | 로그인 아이디. 유일(대소문자 구분 없음), 영문 소문자·숫자·`.`·`_`·`-` 3~20자. 가입 후 바꿀 수 있다 |
| email | String | 연락처이자 비밀번호 재설정 메일을 받는 곳. **검증하지 않는다.** 유일하지 않다. 소문자로 저장 |
| name | String | |
| role | Role (`SYSTEM_ADMIN`/`ADMIN`/`USER`) | `SYSTEM_ADMIN`은 맨 처음 가입한 계정 하나. 역할 변경·비활성화 불가 |
| color | Color? (VO) | 아바타 색 `#rrggbb`. 없으면(null) "고른 색 없음"이고 기본색은 웹앱이 `userId`로 계산한다. 서버는 팔레트를 모르고 `Color`가 형식만 검사한다 |
| tags | UserTags (VO) | 순서 있는 목록. 첫 번째 = 대표 태그. 저장은 `UserTag`(E) 목록(1.2) |
| deactivatedAt | Instant? | 값이 있으면 비활성(퇴사). 사용자를 지우지는 않는다 |
| createdAt | Instant | 가입 시각 |

로그인 수단은 `User` 밖의 `UserCredential`이 가진다(아래). `User`는 화면에 보이는 프로필·역할·활성 상태만 가진다.

**UserCredential (AR)** — 사용자마다 하나, `User`와 같은 ID(`userId`)

| 필드 | 타입 | 비고 |
|---|---|---|
| userId | UserId | `User`의 ID와 같다 (기본 키) |
| passwordHash | String? | bcrypt 해시. 없으면 외부 계정으로만 로그인하는 계정 |
| identities | List&lt;ExternalIdentity&gt; (E) | (issuer, subject, linkedAt). OAuth2/OIDC 공급자(Keycloak 등)의 계정. 같은 (issuer, subject)는 한 사용자에게만 연결된다 (유일 제약) |
| lastLoginAt | Instant? | 마지막 로그인 시각 |
| version | long | 낙관적 잠금 (로그인 수단 변경이 겹치지 않게) |

- **나눈 이유(결정)**: 로그인마다 `lastLoginAt`이 바뀌어 프로필 편집과 덮어쓰기가 날 수 있고(1.1 "자주 바뀐다"), 사용자 목록을 읽을 때 `passwordHash`가 같이 올라오지 않게 하려는 것이다.
- **가입**: 서비스가 한 트랜잭션에서 `User.register(...)`와 `UserCredential.withPassword(...)` 또는 `withIdentity(...)`를 같이 만든다.
- **로그인**: 서비스가 `User.canLogin()`(비활성이면 거부)과 `UserCredential`(해시 확인, 외부 계정 조회, `recordLogin`)을 같이 쓴다. 외부 계정은 `UserCredentialRepository.findByIdentity(issuer, subject)`로 찾는다.

- **계정과 로그인 수단**: `User`는 우리 서비스의 계정 하나이고, 비밀번호와 외부 계정(OAuth2/OIDC, Keycloak을 먼저)은 거기에 붙는 로그인 수단(`UserCredential`)이다. 한 계정에 외부 계정을 여러 개 연결할 수 있다. 서버 세션(쿠키)을 쓴다.
  - **불변식(`UserCredential`)**: 로그인 수단(비밀번호 또는 외부 계정)이 하나 이상. 마지막 수단은 해제할 수 없다.
  - **비밀번호 로그인**: `loginId` + 비밀번호. 해시(bcrypt)는 애플리케이션 층의 `PasswordEncoder`가 만들고, 도메인은 해시 문자열만 저장한다. 실패 횟수 잠금은 두지 않는다.
  - **외부 계정으로 처음 온 경우**: 연결된 계정이 없으면 `User`를 바로 만들지 않는다. 외부 계정 정보는 세션에만 두고, 선택 화면으로 보낸다: **새 계정 만들기**(이름·이메일은 공급자 값을 채워 두고 `loginId`·비밀번호는 사용자가 정한다. 비밀번호 계정을 만들고 외부 계정을 연결하므로 외부 계정 없이도 아이디로 로그인할 수 있다) 또는 **기존 계정에 연결**(비밀번호 등으로 로그인하며 연결).
  - **연결**: 이미 로그인한 상태에서 설정 화면의 "계정 연결"로 직접 한다. 이메일이 같다고 자동으로 합치지 않는다.
  - **프로필(이름·이메일)**: 계정을 만들 때 첫 로그인 수단의 값으로 채우고, 이후에는 사용자가 고친 값이 우선한다. 공급자별 값은 덮어쓰지 않는다.
- **가입**: 누구나 가입할 수 있다. 이메일은 검증하지 않는다. 가입 때 이메일은 필수로 받는다 (재설정 메일을 받을 곳).
- **비밀번호 재설정**: `loginId`를 입력하면 그 계정에 저장된 이메일로 링크를 보낸다 (계정이 있는지는 화면에 알려 주지 않는다). `PasswordResetToken`(userId, 토큰 해시, 만료 시각, 사용 시각)은 짧게 살고 자주 생기므로 `User` 밖의 별도 엔티티로 둔다 (1.1). 1회용, 유효 1시간.
- 세션 저장소는 처음엔 서버 메모리, 여러 대로 늘리면 Spring Session(JDBC)로 옮긴다. `POST /auth/login`(아이디·비밀번호)은 그대로 쓰고, 외부 계정은 `/oauth2/authorization/{공급자}`로 시작한다 (웹앱 로그인 화면에 버튼 추가).
- role은 **서버가 준다.** 공급자의 그룹·역할 클레임은 쓰지 않는다. **시스템 관리자**: 서비스에서 맨 처음 가입한 계정이 `SYSTEM_ADMIN`이 된다(`designateSystemAdmin`). 이 계정은 역할을 바꾸거나 비활성화할 수 없고, `changeRole`로 다른 계정을 `SYSTEM_ADMIN`으로 만들 수도 없다. 서비스 첫 시작의 동시 가입은 따로 막지 않는다(둘이 되면 DB에서 직접 고친다). 그 밖의 `ADMIN`↔`USER` 변경은 관리자가 서버 화면·API로 한다.
- **비활성(퇴사)**: `deactivatedAt`이 있으면 비밀번호·외부 계정 로그인이 모두 막히고 기존 세션도 끝낸다. 멘션 후보·담당자 선택·멤버 추가 목록에서 빠지고, 기존 메시지·노드·스페이스 멤버에는 그대로 남아 이름이 보인다. 관리자만 비활성화·재활성화한다. `SYSTEM_ADMIN`은 비활성화할 수 없으므로 관리자가 항상 남는다.
- **UserTags 불변식**: 앞의 `#`·공백 제거, 빈 값·중복 제거, 최대 10개, 각 20자. 넘으면 예외(400). 생성자에서 정규화한다 (`PATCH /me`).
- `online`은 저장하지 않는다. 웹소켓 접속 상태(Presence)에서 조회 때 붙인다.

### 4.2 workspace

**Space (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | SpaceId | |
| key | SpaceKey (VO) | 영문 대문자 2~5자, 유일. **바꿀 수 있다.** 표시용일 뿐 노드·채널은 내부 ID로 연결된다 |
| keyHistory | List&lt;SpaceKeyHistory&gt; (E) | 예전 키. 예전 표시 키(`OLD-104`)로 들어오는 주소·검색을 새 노드로 넘기는 데 쓴다. 다른 스페이스가 쓰던 키는 다시 못 쓴다 |
| name, desc | String, Markdown | |
| members | List&lt;SpaceMember&gt; (E) | 스페이스 멤버(`userId`, `role`). 같은 사용자는 한 번만. 즐겨찾기는 멤버 값이 아니라 `SpacePreference`가 가진다 |
| stages | List&lt;Stage&gt; (E) | 순서 = 스테이지 순서 |
| archivedAt | Instant? | 값이 있으면 보관된 스페이스. 지우지 않고 읽기 전용으로 남긴다 |
| openToAll | boolean | 전체 공개. 모든 사용자가 멤버다 (V5 `open_to_all`). 켜면 끌 수 없다 |

- **스페이스 역할 `SpaceRole`**: `MANAGER`(관리자), `MEMBER`. 전역 역할(`Role`)과 따로이고 멤버마다 하나를 가진다. 만든 사람이 `MANAGER`다.

  | 동작 | 누가 |
  |---|---|
  | 스페이스 만들기 | 가입한 사용자 누구나 |
  | 노드 읽기·쓰기, 즐겨찾기 | 멤버 전원 |
  | 이름·설명 변경, 스테이지 추가·이름·색·순서·완료 지정 | 멤버 전원 |
  | 키 변경, 스테이지 삭제, 멤버 추가·제거·역할 변경, 보관·보관 해제 | `MANAGER` |

  전역 `ADMIN`·`SYSTEM_ADMIN`은 멤버가 아니어도 관리 동작을 할 수 있다(퇴사자의 스페이스를 정리하려고). `Space`는 전역 역할을 모르므로 거부(403)는 애플리케이션 서비스가 한다. `Space`는 `isManager(userId)`만 알려 준다.
- **전체 공개(openToAll)**: 모든 사용자가 멤버인 스페이스. 암묵 멤버가 아니라 실제 멤버 행을 둔다 (담당자 고르기, `{key}-general` 방이 멤버 행을 따르므로).
  - 전역 `ADMIN`·`SYSTEM_ADMIN`만 켠다. 만들 때 켜거나, 나중에 켠다(스페이스 `MANAGER`이면서 전역 관리자). 끌 수 없다(400).
  - 켜면 `openToAll(users, now)`가 지금 활성 사용자 전부를 `MEMBER`로 넣는다. 만든 사람은 `MANAGER` 그대로다.
  - 새로 가입하면 `User.register`가 기록한 `UserRegistered`를 `OpenSpaceJoinListener`(`@EventListener`, 가입 트랜잭션 안)가 받아 전체 공개 스페이스마다 넣는다.
  - 켜져 있으면 `removeMember`가 거부된다(400). 나가기도 없다. 퇴사자는 멤버로 남는다(고르는 목록에서는 이미 빠진다).
- **보관(archive)**: `archive(now)` / `unarchive()`. 보관하면 `Space`의 변경 메서드가 모두 거부된다(400). 노드·메시지 쓰기는 다른 컨텍스트이므로 서비스가 `isArchived()`로 막는다. 보관해도 키는 계속 쓰는 것으로 본다(`isKeyAvailable`). 스페이스 목록의 보관 스페이스 표시와 영구 삭제는 아직 정하지 않았다.
- **불변식**
  - 멤버는 한 명 이상, 그중 `MANAGER`도 한 명 이상. 마지막 멤버를 빼거나 마지막 관리자를 `MEMBER`로 바꾸거나 빼면 400 (`PUT /members` 빈 배열도 400).
  - 스테이지: 한 개 이상, 이름 빈 값 없음, `done` 스테이지는 하나 이상(여러 개 가능), color(`Color` VO)는 정해진 10가지 중 하나(밖이거나 형식이 틀리면 버림). 지금 코드는 서버가 `StageColors` 팔레트를 들고 거른다. 사용자 아바타 색처럼 서버는 `#rrggbb` 형식만 검사하고 팔레트는 웹앱만 아는 쪽이 단순하다는 의견이 있어 확정 전이다 (9장 "남은 질문").
  - 만들 때 기본 스테이지 `todo 할 일` / `doing 진행 중` / `done 완료`, 만든 사람을 `MANAGER` 멤버로.
  - 보관된 스페이스는 바꿀 수 없다.
- **메서드**: 의도 단위로 나눈다. `PUT`으로 목록을 통째로 받는 API는 애플리케이션 서비스가 이전과 비교해 아래 메서드를 차례로 부른다.
  - 스페이스: `create`, `rename/describe`, `changeKey`(이전 키를 keyHistory에 보관, 응답은 노드 표시 키가 모두 바뀌므로 `SpaceKeyChanged` 이벤트. 유일 검사는 호출하는 쪽이 저장소로)
  - 멤버: `addMember(userId, role)`(이미 멤버면 그대로), `changeMemberRole`, `removeMember`(멤버가 아니면 NotFound, 마지막 멤버·마지막 관리자면 400), `isMember`, `isManager`
  - 보관: `archive(now)`, `unarchive()`, `isArchived()`
  - 스테이지: `addStage`(맨 뒤, 완료 아님), `renameStage`, `recolorStage`, `moveStage(id, toIndex)`, `removeStage`(마지막 완료 스테이지는 못 지움), `changeStageDone(id, done)`(완료로 정하거나 풀기. 마지막 완료 스테이지는 못 풂). 지운 스테이지의 노드는 서비스가 `firstStage()`로, 완료 스테이지였으면 남은 첫 완료 스테이지로 옮긴다(완료 상태 유지).
  - 조회: `firstStage()`, `reopenStage()`(첫 번째 다음의 미완료, 없으면 첫 스테이지 = `reopenStatusId`), `isDoneStage(stageId)`, `findStage`
- **즐겨찾기는 사람마다 따로다(결정). `SpacePreference`(AR)**: id, userId, spaceId, pinned. (userId, spaceId) 유일. 행이 없으면 즐겨찾기가 아니다. 자주 바뀌고 사람마다 따로라서 `Space`에 두면 스테이지 편집과 `@Version` 충돌이 나므로 밖에 뒀다(1.1). 멤버만 즐겨찾기할 수 있다는 규칙은 `Space.isMember`를 아는 애플리케이션 서비스가 확인한다(403). 스페이스를 지울 때 같이 지운다.

**Sprint (AR)**: id, spaceId, name, period(DateRange VO: start ≤ end). 이름 빈 값·start > end는 400.

- 스프린트 삭제의 노드 처리(`keep`/`next`/`backlog`)는 Sprint가 아니라 work 쪽 도메인 서비스가 한다(노드를 바꾸므로). `next` = 다음 스프린트 시작일로 길이 유지, 하위는 따로 옮기지 않음.

### 4.3 work

**Node (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | NodeId (VO) | 내부 ID. 바뀌지 않는다. 다른 애그리거트는 이 ID로만 노드를 가리킨다 |
| spaceId | SpaceId | |
| number | int | 스페이스 안 번호. (spaceId, number) 유일. **표시 키 = space.key + "-" + number** (저장하지 않고 조립) |
| parentId | NodeId? | null = 루트 노드 |
| deletedAt, deletedBy | Instant?, UserId? | 소프트 삭제. 값이 있으면 삭제된 노드 (아래 "노드 삭제·되살리기") |
| originMessageId | MessageId? | 이 노드를 만들게 된 메시지 (채팅 `/node` 등). 활동의 `ORIGIN`. 그 밖의 방법으로 만들면 null |
| rank | String | 같은 상위 안 형제 순서 키. 문자열 사전순이 곧 순서다 (아래 "노드 순서 키") |
| title, desc | String, Markdown | |
| stageId | StageId | Space의 Stage를 ID로 참조 |
| assigneeId | UserId? | 담당자. null이면 담당자 없음(백로그). 만들 때·바꿀 때 비워 둘 수 있다 |
| priority | Priority (`HIGH`/`MID`/`LOW`) | 기본 MID |
| period | NodePeriod (VO) | start?, due? . 생성자에서 `fixPeriod`(start > due면 due = start) |

- 진행률·스프린트는 필드로 두지 않는다 (조회 때 계산).

**설계 결정: 노드 하나 = 애그리거트 하나, 트리 규칙은 도메인 서비스**

노드 규칙은 여러 노드를 같이 바꾼다(상위 재오픈, 형제 순서 다시 매기기, 하위 기간 같이 옮기기). 두 가지 방법이 있다.

| | A. Node 각각 AR + `NodeGraph` 도메인 서비스 | B. 스페이스 전체 노드를 하나의 AR(`NodeGraph`) |
|---|---|---|
| 규칙 위치 | `NodeGraph`가 한 스페이스(또는 관련 노드)를 받아 바뀐 노드 목록을 돌려준다 | AR 메서드 |
| 지금 프론트 규칙과 | 같은 모양 (`nodes[] → 바뀐 노드[]`) | 같은 모양 |
| 단점 | 여러 AR을 한 트랜잭션에 저장 (DDD 원칙 예외) | 노드가 많아지면 매번 전부 읽고 잠근다 |

**A를 권한다.** `nodeRules.ts`가 이미 "노드 목록을 받아 바뀐 노드만 돌려주는" 순수 함수라 그대로 옮기기 쉽고, 응답(`updated`, `reopened`)도 같은 모양이다. 트랜잭션 예외는 "같은 스페이스 노드 트리 안"으로만 허용한다.

**우회 방지(결정)**: 트리·스페이스 규칙과 얽힌 `Node` 메서드(`create`, `assign`, `changeStage`, `changePeriod`, `placeAt`, `softDelete`, `restore`)는 package-private이라 같은 패키지의 `NodeGraph`만 부를 수 있다. public으로 남는 것은 트리와 무관한 `retitle`, `describe`, `prioritize`뿐이다.

`NodeGraph`(도메인 서비스, 상태 없음, 정적 메서드) — `nodeRules.ts`에서 옮겼다. 모든 메서드는 `nodes`(삭제되지 않은 그 스페이스의 노드 전부)를 받아 직접 바꾸고 `NodeGraphChange`를 돌려준다. 저장은 서비스가 한다. 쓰기 메서드는 마지막 인자로 `actor`(행동한 사용자)와 `at`(시각)을 받아 이벤트에 붙인다 (표에서는 생략했다).

| 메서드 | 원본 | 하는 일 |
|---|---|---|
| `create(space, nodes, draft, number, near)` | `createNode` | 기간 상속, 이웃 사이 순서 키, 상위 재오픈 |
| `changeStage(space, nodes, id, stageId)` | `setStatus` | 열린 스테이지로 가면 상위 재오픈 |
| `changePeriod(space, nodes, id, start, due, withChildren)` | `setPeriod` | 시작일이 움직인 날 수만큼 하위 이동 |
| `move(space, nodes, movedId, targetId, after)` | `moveNode` | 자기 하위로는 400, 상위가 바뀌면 재오픈 |
| `moveInto(space, nodes, movedId, parentId)` | `moveInto` | parent의 마지막 하위로. 자기 자신·자기 하위 안은 400, 상위가 바뀌면 재오픈 |
| `wrap(space, nodes, id, draft, number)` | `wrapInParent` | id 자리에 새 노드를 두고 id를 그 아래로 (새 노드가 id의 순서 키를 이어받고, 다른 형제는 건드리지 않는다) |
| `assign(space, node, userId)` | (새로) | 담당자는 스페이스 멤버만. `userId`가 null이면 담당자를 비운다 |
| `delete(space, nodes, id, by, at)` | (새로) | 하위를 한 단계 올림 |
| `restore(space, activeNodes, deleted)` | (새로) | 원래 자리로, 없어진 스테이지면 첫 스테이지로 |
| `applySprintRemoval(space, nodes, removed, sprints, mode)` | `DELETE /sprints` | 스프린트 삭제 시 노드 처리(`KEEP`/`NEXT`/`BACKLOG`) |
| `progressOf(space, nodes, id)` / `sprintOf(sprints, node)` | `progressOf` / `sprintOf` | 조회용 계산 |

- **결과 `NodeGraphChange`**: `updated`(바뀐 노드 전부, 그대로 저장), `created`, `reopened`(완료에서 열린 노드. 변경한 노드 자신 포함. API 응답용은 서비스가 자신을 뺀다), `completed`, `deleted`, `restored`. `events`는 `NodeGraph`가 만든 `NodeEvent` 목록이다. `Node`에 기록하지 않는다(완료 여부를 `Node`가 모르므로). 서비스가 저장한 뒤 그대로 발행한다.
- **공통 검사**: 보관된 스페이스는 거부(400). 노드와 `nodes`는 같은 스페이스여야 하고, 담당자는 그 스페이스의 멤버여야 하며, 스테이지는 그 스페이스의 것이어야 한다. 담당자가 활성 사용자인지(`User.isActive`)는 identity 쪽이라 서비스가 확인한다.
- **순서**: 같은 상위 아래 형제는 순서 키(`rank`, 문자열)로 정렬한다. 옮기거나 끼워 넣으면 **그 노드의 키 하나만** 이웃 키 사이 값으로 바뀐다 (아래 "노드 순서 키"). 삭제된 노드는 형제 정렬에서 뺀다. 트리 깊이는 제한하지 않고 순환만 막는다.
- 노드 하나만 보면 되는 규칙(제목·설명·우선순위 바꾸기)은 Node 메서드로 둔다.
- **쓰기 권한**: 노드 만들기·고치기·옮기기·삭제·되살리기, 댓글, 노드 첨부는 그 스페이스 멤버만(아니면 403). 애플리케이션 서비스가 Space.members로 확인한다. 조회도 멤버만.
- 완료 여부는 Node만으로 알 수 없다(스테이지가 Space에 있음). `isDone(space, node)`처럼 Space를 같이 넘긴다.

**노드 쓰기의 동시성**

- **번호**: `nextNodeId`(최대 번호 + 1)를 그대로 쓰면 동시에 만들 때 같은 번호가 나온다. 스페이스별 카운터(`NodeSequence`: spaceId, lastNumber)를 두고 `SELECT … FOR UPDATE`나 원자적 `UPDATE … RETURNING`으로 받는다. 번호 규칙(스페이스 키 + 숫자)은 그대로다.
- **노드 쓰기는 모두 그 스페이스의 `NodeSequence` 행을 잠가(`lockSequence`) 줄을 세운다** (만들기·옮기기·묶기·수정·스테이지·기간·담당자·삭제·되살리기, 스테이지 삭제, 스프린트 삭제). **잠근 뒤에 노드를 읽는다.** 기다리는 동안 다른 요청이 커밋한 값 위에 자기가 바꾸는 필드만 쓰므로, 제목과 담당자를 동시에 바꾸면 둘 다 반영되고 같은 필드는 마지막 요청이 이긴다 (Jira와 같다). 잠그기 전에 읽으면 낡은 노드로 낙관적 잠금(`version`)에 걸려 409가 난다. `version`은 잠그지 않은 경로가 생겼을 때의 안전장치로 남겨 둔다. 잠금은 **스페이스 단위**라 같은 스페이스에서 서로 다른 노드를 동시에 써도 줄을 선다 (다른 스페이스와 조회는 기다리지 않는다). 대기는 최대 5초(`jakarta.persistence.lock.timeout` 힌트, 실제 적용은 DB 방언에 따른다)이고 넘기면 `PessimisticLockingFailureException`을 `ApiExceptionHandler`가 409("다른 사람이 같은 스페이스를 바꾸는 중입니다")로 돌려준다. 드래그·편집 **시작**은 잠그지 않고 쓰기 요청이 도는 동안만 잠근다.

**노드 순서 키 (`RankKey`)**

형제 순서는 정수가 아니라 문자열 키(`rank`)다. 키는 소수 `0.d1d2…`의 자릿수 열이고 **문자열 사전순이 곧 순서**다. 두 이웃 키 사이에 새 키를 끼울 수 있어서, 노드를 옮겨도 **옮긴 노드의 키 하나만** 바뀐다 (정수 순서는 뒤따르는 형제를 모두 다시 써서 바뀐 노드와 알림이 커졌다). Jira의 LexoRank와 같은 계열이다.

- 자릿수는 `0-9a-z`(36진, 소문자와 숫자만이라 DB 정렬 규칙에 영향받지 않는다). 키는 비어 있지 않고 **끝 자리가 `0`이면 안 된다** (`1`과 `10`이 같은 값이 되므로).
- `between(before, after)`: 두 키 사이의 키. 둘 다 `null`이면 `"i"`. 한쪽이 `null`이면 그쪽에 이웃이 없다는 뜻이다. `before < after`가 아니면 400.
- `betweenMany(before, after, n)`: 사이에 `n`개를 순서대로 (삭제한 노드의 하위를 끼울 때). `spread(n)`: 형제 `n`개를 고르게 다시 나눈 키.
- 키가 24자를 넘거나 이웃 키가 어긋나 있으면 **같은 상위의 형제 전체를 `spread`로 다시 나눈다** (드물다. 배치 작업은 필요 없고, 그 노드 쓰기와 같은 트랜잭션에서 한다).
- 마이그레이션(V2): 기존 정수 `n`은 `lpad(2n+1, 8, '0')`으로 옮긴다 (홀수라 끝이 `0`이 아니고 사이에 끼울 틈이 있다).
- **웹의 `nodeRules.ts`도 같은 알고리즘과 같은 예시를 쓴다.** 아래는 서버 구현이 따르는 기준이다.

| 호출 | 결과 |
|---|---|
| `between(null, null)` | `i` |
| `between("i", null)` | `r` |
| `between(null, "i")` | `9` |
| `between("i", "r")` | `n` |
| `between("i", "j")` | `ii` |
| `between("i", "ii")` | `i9` |
| `between(null, "1")` | `0i` |
| `between("z", null)` | `zi` |
| `spread(3)` | `9`, `i`, `r` |
| `spread(10)`의 앞 세 개 | `39`, `6i`, `9r` |

**노드 삭제 (소프트 삭제)**

`NodeGraph.delete(space, nodes, id, by, at)`가 한 번에 처리한다. 결과는 `NodeGraphChange`(`deleted`, `updated`, `reopened`)다.

| 대상 | 처리 |
|---|---|
| 삭제하는 노드 | `deletedAt`·`deletedBy`를 채운다. 행은 남긴다. 번호는 다시 쓰지 않는다. 되살릴 때 쓰려고 원래 상위(`parentId`)와 `rank`는 그대로 둔다 |
| 하위 노드 | 삭제된 노드의 **바로 상위로 한 단계 올린다**. 삭제된 노드가 있던 자리(앞뒤 형제의 키 사이)에 순서대로 끼운다. 올라온 하위의 키만 바뀌고 다른 형제는 그대로다. 삭제한 노드가 루트 노드였다면 하위가 루트 노드가 된다. 열린 하위가 완료된 상위 밑으로 가면 `moveNode`처럼 상위 체인을 다시 연다 |
| 스레드 | 닫는다(`closed = true`)고 시스템 메시지를 남긴다. 삭제된 동안은 다시 열 수 없다 |
| 메시지의 연결·`#언급`, 스레드 링크 | 그대로 둔다. 화면에는 **"삭제된 노드"**로 보인다 |
| 포커스(Focus.nodeIds) | 연결을 그대로 둔다. "삭제된 노드"로 보인다 |
| 첨부·활동·댓글 | 남긴다. 삭제된 노드는 조회 목록(캔버스·타임라인)에서 뺀다 |

- **권한**: 스페이스 멤버 누구나 지우고 되살릴 수 있다 (소프트 삭제라 되돌릴 수 있으므로). 활동에 `노드를 삭제했습니다` / `노드를 되살렸습니다`를 남긴다.
- `NodeDeleted` 이벤트 → messaging(스레드 닫기). 하위가 올라간 노드는 `updated`로 돌려주고 `node.changed`로 보낸다.

**노드 되살리기** — `NodeGraph.restore(space, activeNodes, deleted)`, 결과 `NodeGraphChange`(`restored`, `updated`, `reopened`)

- `deletedAt`을 비운다. 원래 상위가 살아 있으면 그 아래 원래 `rank` 자리에(같은 키를 가진 형제가 생겼으면 그 뒤에 새 키로), 원래 상위도 삭제됐으면 루트 노드로 맨 뒤에 둔다.
- 삭제 때 위로 올라간 하위는 **다시 데려오지 않는다** (그 사이 옮기거나 고쳤을 수 있다). 필요하면 사용자가 옮긴다.
- 되살린 노드가 열린 상태면 상위 체인을 다시 연다(`reopenAncestors`). 스레드는 노드 완료 여부에 맞춰 `closed`를 다시 맞춘다.
- "삭제된 노드"로 보이던 메시지 연결·언급·포커스는 그대로 다시 살아난다(참조를 지운 적이 없으므로).
- 삭제된 노드 목록(되살리기 화면)은 `GET /spaces/:sid/nodes?deleted=true`처럼 따로 조회한다. **보관 기간은 1개월**: `deletedAt`이 30일 지난 노드는 `batch`가 영구 삭제한다(노드 행, 활동, 직접 올린 첨부와 그 파일, 스레드 채널과 메시지). 메시지 연결·언급·포커스에 남은 ID는 그대로 두고 "삭제된 노드"로 보인다. 휴지통 화면에 "N일 뒤 영구 삭제"를 보여 준다.

**NodeActivity (AR)**: id, nodeId, actor(UserId 또는 SYSTEM), at, kind(`SYSTEM`/`COMMENT`), text.

- 추가만 하고 고치지 않는다. 작성자(`actorId`)가 null이면 시스템이 남긴 기록이다. 댓글은 `NodeActivity.comment(...)`로 직접 남기고, 시스템 기록은 아래 리스너가 남긴다. 문구는 `backend-api.md` 5장 "활동 기록".
- **노드 활동 리스너 (결정)**: 활동 기록은 노드를 바꾸는 코드가 직접 하지 않고, 이벤트를 받는 리스너 **하나**(`NodeActivityListener`)가 남긴다.
  - **이벤트**: `NodeGraph`가 `NodeEvent`(`StageChanged`, `Assigned`, `Completed`, `Reopened`, `Deleted`, `Restored`)를 만들어 `NodeGraphChange.events`에 담고, 애플리케이션 서비스가 저장한 뒤 그대로 발행한다. 각 이벤트에 행동한 사람(`actor`)과 시각이 붙는다.
  - **받는 이벤트**: `StageChanged`(`상태를 {이전} → {다음}(으)로 바꿨습니다`), `Assigned`(`담당자를 {이름}님으로 바꿨습니다`), `Deleted`(`노드를 삭제했습니다`), `Restored`(`노드를 되살렸습니다`). `Completed`·`Reopened`는 채팅 스레드가 쓰므로 이 리스너는 받지 않는다. 규칙으로 다시 열린 상위 노드의 스테이지 변경도 행동한 사람의 이름으로 남긴다. 노드 첨부 활동(파일 첨부·떼기)은 `NodeAttachment`를 바꾸는 쪽이 같은 방식으로 이벤트를 낸다.
  - **시점**: `@TransactionalEventListener(phase = BEFORE_COMMIT)`. 노드 변경과 활동이 한 트랜잭션으로 커밋되거나 함께 롤백된다 (다른 이벤트는 커밋 뒤).
  - **문장은 남길 때 만든다**: 스테이지·사용자 이름을 `Space`·`User`에서 읽어 문장을 만들어 `text`에 저장한다. 이름이 나중에 바뀌어도 기록은 그때 그대로다.
  - **위치**: 리스너는 Spring 빈이라 `domain`에 두지 않고 application 모듈에 둔다 (모듈은 개발자가 만든다). `domain`에는 `NodeActivity`, `NodeActivityRepository`, `NodeEvent`까지만 있다.
- 화면의 `kind: 'chat'` 항목은 저장하지 않는다. 조회 때 messaging의 색인(아래 MessageNodeRef)으로 만들어 합친다. `how`는 프론트 타입의 다섯 가지를 모두 도메인에 둔다.

  | how (화면) | 코드 | 뜻 |
  |---|---|---|
  | 언급 | `MENTION` | 메시지 본문에 `#NX-104` |
  | 스레드 | `THREAD` | 그 노드가 아닌 다른 노드의 스레드에서 이 노드를 언급 |
  | 연결 | `LINK` | "기존 노드에 연결"로 붙임 (`linkedNodeIds`) |
  | 첨부 | `ATTACH` | 파일이 붙은 메시지가 이 노드와 엮임 (노드 첨부 목록의 `source: 'chat'`) |
  | 원본 메시지 | `ORIGIN` | 이 노드를 만들게 된 메시지 (예: 채팅 `/node 제목`) |

  `Node.originMessageId`와 `NodeOriginMessageListener`(대화방 `NODE_CREATED` 시스템 메시지)는 구현되었으며, 활동 목록 조회의 `how`는 아직 앞의 세 가지(`MENTION`·`THREAD`·`LINK`)만 만든다. `ATTACH`는 `MENTION`/`LINK`와 겹칠 수 있어, 같은 메시지는 한 줄로 합치고 우선순위를 정한다.

**NodeAttachment (AR)**: id, nodeId, fileId, uploaderId, at. (nodeId, fileId) 유일. `NodeAttachment.attach(...)`, `detach(...)`가 `NodeEvent.FileAttached`·`FileDetached`를 기록하고, 저장·삭제할 때 발행된다 (활동 기록은 `NodeActivityListener`). 이벤트에는 활동 문장에 쓸 파일 이름이 담긴다.

- 노드에 직접 올린 파일(`source: 'node'`)만 저장한다. 대화에서 온 파일(`source: 'chat'`)은 그 노드를 `#번호`로 언급했거나 연결한 메시지, 그 노드 스레드 메시지의 파일을 MessageNodeRef + Message.files로 조회 때 만든다.
- **NodeFileHidden (AR)**: id, nodeId, messageId, fileId, hiddenBy, at. (nodeId, messageId, fileId) 유일. 대화에서 온 파일을 이 노드 목록에서만 뺀 기록 (메시지에는 남는다). `NodeFileHidden.hide(...)`가 `NodeEvent.FileHidden`을 기록한다. 되돌리는 기능은 두지 않는다 (결정).
- **떼기·숨기기 권한 (결정)**: 파일을 올린 사람, 그 스페이스의 `MANAGER`, 전역 `ADMIN`(403). 직접 올린 첨부는 `NodeAttachment.detach`가 `privileged`(관리자 여부)를 받아 확인하고, 대화 파일을 숨기는 권한(파일을 올린 사람 = `StoredFile.uploaderId`)은 서비스가 확인한다. 스페이스 멤버인지와 보관된 스페이스인지도 서비스가 확인한다.
- **파일 수**(`GET /projects/:pid/file-counts`)는 노드 첨부 목록의 개수와 같아야 한다(직접 + 대화에서 − 뺀 것). 저장 컬럼이 아니라 같은 조회 로직으로 센다. 0개인 노드는 응답에서 뺀다.

### 4.4 focus

**Focus (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | FocusId | |
| ownerId | UserId | 본인만 읽고 쓴다 |
| title | String | 앞뒤 공백 제거 |
| period | FocusPeriod (VO) | date, end?. end가 date보다 늦지 않으면 end = null (하루짜리). 마지막 날은 `lastDay()` = end ?? date |
| done | boolean | |
| nodes | List&lt;FocusNode&gt; (E) | 연결한 노드. 중복 없음, `getNodeIds()`로 읽는다. 노드는 ID로만 참조 |
| memo | String? | 마크다운. 비어 있으면 null |
| checklist | List&lt;ChecklistItem&gt; (E) | id, text, done. 통째로 교체, 빈 text는 뺀다 |

- **저장**: `focuses`, `focus_nodes`, `focus_checklist_items`(둘 다 `position`으로 순서 유지). `@Version`은 두지 않는다(한 사람이 쓰는 작은 묶음).
- **메서드**: `rename`, `complete`/`reopen`, `moveTo(date)`(기간이면 길이 유지 = `moveTodo`), `changePeriod(date, end)`, `changeMemo`, `link(nodeIds)`(더하기), `replaceNodes(nodeIds)`(바꾸기), `replaceChecklist(drafts)`, `isOverdue(today)`, `requireOwner(actor)`(아니면 403).
- **체크리스트 교체**: 이미 있는 id는 같은 항목으로 보고 내용만 고친다. 없거나 모르는 id는 새 항목이 되고 id는 서버가 새로 만든다(응답으로 돌려준다).
- **FocusFactory (도메인 서비스)** `add`: 제목 속 노드 참조(`#[NX-12](id)`)도 연결로 넣는다(`Markdown.referencedNodeIds`, 프론트의 `nodeIdsInText`가 하던 일). 같은 주인·같은 날(시작일)·같은 제목의 미완료 Focus가 있으면 새로 만들지 않고 연결만 합친다(`AddResult.duplicated`). 중복 확인이 필요하므로 서비스가 `findOpenByOwnerAndDate`로 후보를 찾아 넘긴다.
- **밀린 것 오늘로**: 서비스가 `findOverdueByOwner(owner, today)`로 찾아 각각 `moveTo(today)`한다. "오늘"은 서버 시간대(Asia/Seoul)로 정하고 `Clock`을 주입한다.
- **권한**: 본인 것만 읽고 쓴다. 서비스가 `requireOwner`로 확인한다. 노드를 연결할 때 그 노드가 내가 멤버인 스페이스의 것인지도 서비스가 확인한다.

### 4.5 messaging

**Channel (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | ChannelId | 스레드도 다른 방과 같은 아무 문자열. 스레드는 `nodeId`로 찾는다 |
| type | ChannelType (`SELF`/`DM`/`GROUP`/`CHANNEL`/`THREAD`) | |
| spaceId | SpaceId? | CHANNEL·THREAD만(항상 스페이스에 속한다). 개인 대화는 null |
| name | String? | GROUP·CHANNEL은 필수. THREAD는 저장하지 않는다(노드 제목에서 만든다) |
| nodeId | NodeId? | THREAD만. 노드 하나당 스레드 하나 (유일) |
| closed | boolean | THREAD만 |
| memberKey | String? | SELF(`self:사용자`)·DM(`dm:` + 정렬한 두 사용자)의 유일 키. 같은 방이 하나만 있게 한다 |
| followsSpace | boolean | 스페이스 멤버 전체를 따라가는 방 (스레드, `#KEY-general`) |
| version | long | 낙관적 잠금 |

**ChannelMember (AR)** — 방과 사용자마다 한 행. `Channel` 안의 엔티티가 아니라 **별도 애그리거트**다 (메시지마다 모든 멤버의 안 읽은 수가 오르고 읽을 때마다 바뀌어, `Channel`에 두면 `@Version`이 계속 충돌한다. 1.1).

| 필드 | 타입 | 비고 |
|---|---|---|
| id, channelId, userId | | (channelId, userId) 유일 |
| muted, hidden | boolean | 사용자별 값 |
| participated | boolean | 스레드에 한 번이라도 썼는가 (스레드 알림 대상 찾기) |
| unreadCount | int | 안 읽은 수 |
| lastReadAt | Instant? | 읽음 위치. `readBy`(이 메시지를 읽은 사람 수 = lastReadAt ≥ 메시지 시각인 멤버 수) 계산에 쓴다 |
| joinedAt | Instant | |

- 응답의 `unread`·`muted`·`hidden`은 **"나"의 `ChannelMember` 값**이다.
- **안 읽은 수는 원자 갱신으로 바꾼다.** 메시지를 쓰면 `incrementUnreadExcept`(`UPDATE … SET unread_count = unread_count + 1`, 보낸 사람 제외), 읽으면(`POST /read`) `markRead`(0으로, `lastReadAt` = 지금). 엔티티를 고쳐 저장할 때는 바뀐 컬럼만 쓴다(`@DynamicUpdate`)라서 올라간 안 읽은 수를 덮어쓰지 않는다. 메시지 삭제로는 줄이지 않는다.
- **Channel 불변식 / 규칙** (만드는 정적 메서드가 지킨다: `self`, `dm`, `group`, `spaceChannel`, `thread`)
  - SELF·DM은 멤버를 바꿀 수 없다(400). 스페이스 멤버를 따라가는 방(`followsSpace`)도 직접 바꿀 수 없다(400). DM·SELF는 같은 방이 하나만 있다(`memberKey` 유일). DM이 이미 있으면 서비스가 그 방을 돌려주고 내 `hidden`을 푼다.
  - `rename`은 GROUP·CHANNEL만(400), 빈 값이면 바꾸지 않는다. `close`/`reopen`은 THREAD만(400), 이미 그 상태면 아무것도 하지 않는다.
  - 닫힌 스레드에는 메시지를 쓸 수 없다(409, `requirePostable`).
- **스페이스 채널의 멤버 (결정)**: `#KEY-general`과 스레드는 스페이스 멤버 전체를 따라간다(`followsSpace`). 그 밖의 채널은 스페이스 멤버 중 고른 사람이다. 스페이스에서 빠지면 그 스페이스의 모든 방(스레드, 채널)에서 빠진다(`findAllByUserInSpace`). `followsSpace` 방은 직접 나갈 수 없고 숨기기만 된다.
- **이벤트(`ChannelEvent`)**: `MemberJoined`·`MemberLeft`(`ChannelMember`가 기록), `Closed`·`Reopened`(`Channel`이 기록). 저장·삭제할 때 발행되고 `ChannelSystemMessageListener`가 시스템 메시지(`들어왔습니다`, `나갔습니다`, `스레드가 종료되었습니다`, `스레드가 다시 열렸습니다`)를 남긴다. 스페이스를 따라 맞추는 입·퇴장은 이벤트를 기록하지 않는다(`announce = false`).
- **스레드 닫기·열기 (결정)**: 스레드의 `closed`는 **스레드 자신의 상태**이고 노드 상태와 무관하다. 노드가 완료·재오픈되어도 스레드는 그대로 열려 있고, 방 멤버 누구나 `Channel.close/reopen`으로 직접 닫고 연다(마지막 쪽이 이긴다). 다른 컨텍스트의 사실을 복사해 두지 않으므로 동기화 리스너가 없다. 삭제된 노드의 스레드는 노드를 조회하는 조건(`deletedAt is null`)으로 목록에서 숨기고, 서비스가 쓰기를 막는다. 노드를 되살리면 그대로 다시 보인다.
- **스레드 만들기**는 `POST /threads/:nodeId`로만. 멤버 = 스페이스 멤버 전체, 열린 채로 시작. 열기·언급만으로는 만들지 않는다. 스페이스를 만들 때 `#KEY-general`(CHANNEL, `followsSpace`)도 같이 만든다.
- **이름 변경 권한 (결정)**: 그 방의 멤버. 스페이스 `MANAGER`까지 올리지 않는다.

**Message (AR)** — 수가 많으므로 Channel과 다른 애그리거트다.

| 필드 | 타입 | 비고 |
|---|---|---|
| id | MessageId | |
| channelId | ChannelId | |
| author | UserId 또는 SYSTEM | |
| at | Instant | |
| body | Markdown | 글과 파일이 둘 다 없으면 400 |
| files | List&lt;MessageFile&gt; (E) | 파일 ID(`FileId`) 한 줄씩, 순서 유지. 응답 때 FileRef로 바꾼다 |
| replyTo | MessageId? | |
| fromThreadNodeId | NodeId? | 스레드에서 채널로 같이 보낸 글(`alsoTo`) |
| sharedFrom | SharedFrom (VO)? | channelId, messageId, userId, at. 공유한 것을 다시 공유하면 처음 원글 |
| links | List&lt;MessageLink&gt; (E) | "기존 노드에 연결"한 노드(`getLinkedNodeIds()`). 통째로 교체 |
| deletedAt | Instant? | 소프트 삭제. 삭제된 메시지는 목록에 **"삭제된 메시지"**로 남고 본문·파일은 응답에서 뺀다. 이 메시지를 가리키는 답장(`replyTo`)·공유(`sharedFrom`)도 "삭제된 메시지"로 보인다. 삭제는 본인만(403) |

- `readBy`는 저장하지 않는다. 방 멤버들의 `lastReadAt`으로 계산한다.
- **메서드**: `Message.post(channel, author, body, files, replyTo, fromThreadNodeId, at)`(글·파일이 둘 다 없으면 400, 닫힌 스레드면 `channel.requirePostable()`으로 409, `fromThreadNodeId`는 스레드 밖의 방만), `system(channel, text, at)`(작성자 없음, 닫힌 스레드에도 남김, 이벤트 없음), `shareTo(target, sharer, at)`(원글은 그대로, 새 Message. 시스템·삭제된 메시지는 400, 닫힌 스레드는 409), `replaceLinks(nodeIds, actor, at)`(같으면 아무것도 안 함), `delete(by, at)`(본인만, 403, 소프트 삭제, 이미 지웠으면 아무것도 안 함). 메시지 되살리기는 없다. 방 멤버인지는 서비스가 확인한다.
- **이벤트(`MessageEvent`)**: `Posted`(본문에서 뽑은 멘션·노드 언급, 파일 여부), `Deleted`, `LinksReplaced`. 메시지가 기록하고 저장할 때 발행된다. 본문 파싱은 `Markdown`(common)이 한다.
- **MessageNodeRef (읽기 모델)**: messageId, channelId, nodeId, how(`MENTION`/`THREAD`/`LINK`/`ATTACH`/`ORIGIN`, 활동의 how와 같다). 메시지를 쓰거나 연결을 바꿀 때 본문의 노드 참조(`#[NX-104](id)`), linkedNodeIds, 첨부 파일로 다시 만든다. 노드 활동의 대화 항목, 노드 첨부의 `source: 'chat'`, 알림이 이 표를 쓴다. **MessageMention**(messageId, userId)도 같은 방식으로 본문의 `@[이름](id)`에서 뽑는다. 메시지를 지우면 두 색인에서 뺀다.
- **색인 리스너(`MessageIndexListener`, BEFORE_COMMIT) (결정)**: `Posted`·`LinksReplaced`를 받으면 메시지에서 색인을 **통째로 다시 만들고**(`MessageIndexRepository.replace…`), `Deleted`를 받으면 뺀다. 메시지와 같은 트랜잭션이라 노드 활동의 대화 항목이 바로 보인다. 연결 방식: 그 노드의 스레드 안에서 그 노드를 언급한 것은 뺀다. 다른 노드의 스레드에서 언급하면 `THREAD`, 일반 방에서 언급하면 `MENTION`, 연결한 노드는 `LINK`, 파일이 붙은 메시지는 언급·연결한 노드와 (스레드면) 그 스레드의 노드에 `ATTACH`를 더한다. `ORIGIN`은 아직 만들지 않는다.
- **시스템 메시지 리스너**: `ChannelSystemMessageListener`(BEFORE_COMMIT)가 `ChannelEvent`(들어옴·나감, 스레드 종료·다시 열림)로 시스템 메시지를 남긴다. 이 이벤트는 사용자의 요청(방에 넣기·빼기, 스레드 닫기·열기)이 `save`할 때만 나가고, 이 리스너는 기록만 하고 끝나므로 이벤트 연쇄가 없다. (BEFORE_COMMIT 리스너 안에서 발행한 이벤트는 BEFORE_COMMIT 리스너가 받지 못하므로, 이벤트를 또 만들어 내는 리스너는 만들지 않는다. 필요하면 동기 `@EventListener`로 둔다.)

### 4.6 file

**StoredFile (AR)**: id(`FileId`), name, size, mime, uploaderId, at, storageKey, thumbnailKey?.

- **불변식**: 크기는 1바이트 이상 100MB 이하(0이면 400, 넘으면 413 `PayloadTooLarge`). 썸네일은 PNG·JPEG·GIF·WebP만(SVG 제외, `isThumbnailable`). mime이 없으면 `application/octet-stream`, 있으면 소문자로 맞추고 `; charset` 같은 뒷부분은 뗀다.
- **저장 키는 도메인이 정한다 (결정)**: `StoredFile.upload(...)`가 `files/{yyyy}/{MM}/{fileId}`(UTC)를 만들고, `attachThumbnail()`이 `thumbs/{fileId}`를 정한다. 이 규칙은 업무 정책이라 S3 어댑터는 받은 키로만 일한다.
- **포트(`application/file`)**: `FileStorage`(`put`·`get`·`delete`, `get`은 닫아야 하는 `StoredContent`를 돌려준다), `ThumbnailMaker`(이미지를 줄여 바이트로. `infrastructure/image/ImageIoThumbnailMaker`로 구현됨). 어떤 파일이 썸네일 대상인지는 도메인, 어떻게 줄이는지는 포트 구현이 정한다.
- **업로드 흐름(`FileService.upload`, 구현됨)**: 검증 → `StoredFile.upload` → `FileStorage.put` → (썸네일 대상 이미지면 `ThumbnailMaker`로 만들어 `thumbnailStorageKey()`에 `put`한 **뒤에** `attachThumbnail`) → 저장. 썸네일을 못 만들어도 올리기는 성공한다(썸네일 없이). 저장이 실패하면 올린 객체(원본·썸네일)를 지운다. 내용은 `ContentSource`로 받아 원본 저장과 썸네일 만들기에 각각 한 번씩 연다 (`MultipartFile`은 web만 안다). 어디에도 안 붙은 채 남은 파일은 배치가 정리한다 (아직 없음).
- **썸네일 구현**: `infrastructure/image`의 `ImageIoThumbnailMaker`가 JDK `ImageIO`로 긴 변 320px PNG를 만든다 (움직이는 GIF는 첫 장). JDK는 WebP를 읽지 못해 WebP는 썸네일이 없다. 4천만 화소를 넘는 이미지는 읽지 않는다.
- **보안**: 사용자가 올린 HTML·SVG를 그대로 보여 주면 XSS가 된다. 내려줄 때 `X-Content-Type-Options: nosniff`를 붙이고, `isThumbnailable()`인 이미지만 인라인으로 보이고 나머지는 `Content-Disposition: attachment`로 내려준다.
- **저장소는 S3 호환 저장소**다. 서비스 전체를 컨테이너 이미지로 묶고, 그 안에 S3 호환 서버 **Garage**를 같이 띄운다. `application`이 포트(`FileStorage`: put·get·delete)만 알고, infrastructure의 `S3FileStorage`가 AWS SDK for Java v2로 Garage에 붙는다. endpoint·region·bucket·access key는 property로 받는다(Garage는 path-style 주소를 쓴다).
- `storageKey`는 버킷 안 키(예: `files/{yyyy}/{MM}/{fileId}`), `thumbnailKey`는 `thumbs/{fileId}`. 파일 이름은 키에 넣지 않는다(이름 바꾸기·한글 문제 없음).
- 내려받기는 서버를 거쳐 보낸다(`GET /files/:id`에서 권한 확인 후 스트리밍). Garage 포트를 밖에 열지 않아도 된다.
- 컨테이너를 다시 만들어도 파일이 남도록 Garage 데이터·메타 디렉터리는 볼륨으로 뺀다 (이미지 안에만 두면 사라진다).
- **읽기 권한 (구현됨)**은 StoredFile 혼자 모른다. `FileService.download`가 ① 올린 사람이면 허용하고, 아니면 ② 조회 포트 `FileAccessQueryRepository`에 묻는다: **삭제되지 않은 메시지에 붙어 있고 내가 그 방 멤버**이거나, **삭제되지 않은 노드에 직접 붙어 있고 내가 그 스페이스 멤버**이면 허용(아니면 403). 그래서 방금 올려서 아직 어디에도 안 붙인 파일은 올린 사람만 볼 수 있다. 전역 관리자도 붙은 곳의 멤버가 아니면 못 본다.
- **노드 첨부 쓰기 (구현됨)**: `NodeFileService`. 붙이는 파일은 **내가 올린 것만**이다(남의 파일을 붙여 내용을 열어 보는 것을 막는다). 떼기·빼기는 파일을 올린 사람, 스페이스 `MANAGER`, 전역 관리자. 직접 올린 첨부는 `NodeAttachment.detach`가 권한을 확인하고 지우며, 대화 파일은 그 노드 목록에 있는 것만 `NodeFileHidden`으로 뺀다 (이미 뺐으면 아무것도 하지 않는다). 활동 기록은 첨부 이벤트를 받는 `NodeActivityListener`가 남긴다. 노드 첨부는 노드 행을 바꾸지 않아서 `node.changed`를 보내지 않는다.
- 올리는 중 취소하면 요청이 끊긴다. 받다 만 파일은 저장하지 않고 버린다(업로드가 끝나야 StoredFile이 생긴다).
- 어디에도 안 붙은 채 오래된 파일 정리(배치)는 `batch/` 모듈을 만들 때 구현한다.

### 4.7 notification

**Notification (AR)**: id, recipientId, type(`MENTION`/`THREAD`/`NODE`/`ASSIGN`/`DUE`), text, at, read, target(NotificationTarget VO: kind `ROOM`/`THREAD`/`NODE`, id), dedupKey?.

- 직접 만드는 API는 없다. 다른 컨텍스트의 이벤트를 받아 `application/notification/NotificationListener`(구현됨)가 만든다. 방·스레드를 읽으면(`ChannelRead`) 그곳을 가리키는 내 안 읽은 알림도 함께 읽음으로 바꾼다.
- `text`는 만들 때의 이름·제목으로 써서 저장한다 (NodeActivity와 같다). 메서드는 `Notification.of(...)`, `markRead()`, `requireRecipient(actor)`(아니면 403)뿐이다.
- **target.id (결정)**: ROOM = 방 ID(`ChannelId`), THREAD = 스레드가 달린 노드 ID(`NodeId`, 스레드는 노드로 찾는다), NODE = 노드 ID.
- **dedupKey (결정)**: 같은 일로 두 번 만들지 않게 받는 사람마다 유일한 키를 줄 수 있다 (`(recipient_id, dedup_key)` 유일, 없으면 null). 마감 임박은 스케줄러가 되풀이해서 도므로 `due:{nodeId}:{마감일}`처럼 준다. 보내기 전에 `existsByRecipientAndDedupKey`로 확인한다.
- **저장소**: `save`, `saveAll`, `findById`, `existsByRecipientAndDedupKey`, `markAllRead`(원자 `UPDATE`), `countUnread`. 알림함 목록은 나중에 조회 포트로 읽는다.

| 이벤트 | 알림 |
|---|---|
| MessagePosted (멘션 있음) | 멘션된 사람에게 MENTION |
| MessagePosted (스레드) | 그 스레드에 한 번이라도 쓴 사람 모두(`participated`, 보낸 사람 제외)에게 THREAD |
| NodeAssigned | 새 담당자에게 ASSIGN |
| NodeStageChanged | 담당·참여자에게 NODE (알림 설정 "노드 상태 변경") |
| 마감 임박 (스케줄러) | 담당자에게 DUE |

- 같은 방 알림 묶기("이서연 외 2건")는 프론트가 한다. 서버는 하나씩 저장한다.

**NotificationPreference (AR)**: id, userId(유일), settings(`NotificationSettings` VO: browser, mail, nodeStatus, channelAll, direct, quiet, quietFrom, quietTo(`HH:mm`, Asia/Seoul)).

- 알림을 **서버가 판단**한다. 위 이벤트가 오면 받는 사람의 설정으로 `deliveryFor(type, now)`를 불러 `Delivery(inbox, signal, mail)`를 얻는다. 기본값은 지금 웹앱과 같다(browser·mail·nodeStatus·direct 켬, channelAll·quiet 끔, 22:00~08:00). 행이 없는 사람은 `defaultsFor(userId)`를 쓴다(저장하지 않아도 된다).
- **판단 규칙 (결정)**: ① `NODE`는 `nodeStatus`를 끄면 알림함에도 넣지 않는다. 나머지 종류는 항상 알림함(`inbox`)에 넣는다. ② 소리·팝업 신호(`signal`)는 `browser`가 켜져 있고 방해 금지 시간이 아닐 때만. ③ 메일은 중요 알림(MENTION·ASSIGN·DUE, `isImportant()`)이고 `mail`이 켜져 있을 때. 방해 금지 시간에도 보낸다(소리·팝업이 아니므로). 이 셋은 지금 웹앱 문구(`방해 금지: 소리·팝업 없이 알림함에만`, `멘션·할당·마감은 메일로도`)를 옮긴 것이다.
- **방해 금지 시간**: `isQuietAt(now)`. 자정을 넘는 구간(22:00~08:00)도 된다. 시작과 끝이 같으면 방해 금지가 아니다. "지금"은 서비스가 `Clock`(Asia/Seoul)으로 정해 넘긴다.
- **채팅 신호 (결정)**: `channelAll`·`direct`는 알림함에 넣는 알림이 아니라 일반 메시지(멘션 아님)에 소리·팝업을 줄지 정하는 값이다. `wantsChatAlert(channelType)`: DM·GROUP은 `direct`, CHANNEL은 `channelAll`, THREAD(스레드 답글)는 항상, SELF는 안 한다. 실시간(웹소켓)으로 새 메시지를 보낼 때 받는 사람별로 이 값을 본다.
- 지금 `NotificationPrefs.tsx`가 브라우저에만 저장하는 값을 `GET/PUT /me/notification-preferences`로 옮겨야 한다. 브라우저 알림 권한은 브라우저 것이라 서버에는 설정 값만 둔다.
- 메일은 `batch`(또는 비동기 큐)에서 보낸다. 메일 서버(SMTP) 주소·계정은 property(`spring.mail.*`)로 받고, 값은 개발하면서 정한다. 값이 없으면 메일만 건너뛴다.

## 5. 값 객체와 공용 커널

모든 컨텍스트가 같이 쓰는 `domain` 모듈의 `common` 패키지에 둔다 (별도 모듈은 두지 않는다). 업무 규칙은 넣지 않는다.

| 값 객체 | 내용 |
|---|---|
| `UserId`, `SpaceId`, `StageId`, `SprintId`, `FocusId`, `ChannelId`, `MessageId`, `FileId`, `NotificationId` | 문자열 ID 래퍼 (Java `record`) |
| `NodeId` | 내부 ID (UUID·ULID 등 아무 문자열). 표시 키와 무관 |
| `NodeKey` | 표시용 `^[A-Z]{2,5}-\d+$` (`NX-104`). `spaceKey()`, `number()`. 저장하지 않고 Space.key + Node.number로 조립. 주소·검색에서 들어온 키를 NodeId로 바꿀 때만 쓴다(keyHistory도 확인) |
| `Color` | `#rrggbb` 형식, 소문자로 맞춘다. User.color·Stage.color가 쓴다. 팔레트는 쓰는 쪽의 규칙(`StageColors`). "색 없음"은 null |
| `DateRange` | start ≤ end |
| `Markdown` | 원문 문자열. 본문 속 참조를 뽑는다: `mentionedUserIds()`, `referencedNodeIds()`(ID를 문자열로 돌려준다. common이 다른 컨텍스트의 ID 타입을 모르게). 참조는 표시 이름이 아니라 **ID를 본문에 넣는다** (아래) |
| `Actor` | UserId 또는 SYSTEM (`userId: 'system'`을 대신함) |
| `DomainEvent` | 이벤트 공통 인터페이스 (occurredAt) |
| `DomainException` | `NotFound`(404), `Invalid`(400), `Forbidden`(403), `Conflict`(409), `PayloadTooLarge`(413). API 층에서 `{ message }`로 바꾼다 |

- ID는 UUID·ULID 등 아무 문자열이면 된다. 노드·스레드 ID에 표시 키를 넣지 않는다(`th-NX-104` 방식 폐기).

**본문 참조 형식 (제안)**

마크다운 본문(메시지·댓글·노드 설명·Focus 제목)의 멘션과 노드 언급은 표시 글자 뒤에 ID를 넣어 저장한다.

| 종류 | 입력창에서 고르면 저장되는 글 | 화면 |
|---|---|---|
| 멤버 | `@[이서연](u3)` | `@이서연` (현재 이름을 보여 줘도 되고, 저장된 글자를 보여 줘도 된다) |
| 노드 | `#[NX-104](n7f3…)` | `#NX-104` 칩. 스페이스 키가 바뀌면 현재 표시 키로 그린다. 삭제된 노드면 "삭제된 노드" |

- 서버는 이 형식에서 `mentionedUserIds()`·`referencedNodeIds()`를 뽑아 알림·`MessageNodeRef`에 쓴다. 정규식으로 이름을 추측하지 않는다.
- 사용자가 `#NX-104`를 직접 쳐서 보내면(붙여넣기·API) 저장 전에 서버가 키 → NodeId(keyHistory 포함)로 바꿔 위 형식으로 저장한다. 못 찾으면 글자 그대로 둔다.
- 이름이 바뀌어도 참조는 유지된다. 이 때문에 프론트의 `mention.ts`·`renderMarkdown.ts`·`nodeIdsInText`도 바뀌어야 한다 (9장 14번).
- 날짜(`IsoDate`)는 `LocalDate`, 시각(`IsoDateTime`)은 `OffsetDateTime`(+09:00로 내보냄) 또는 `Instant`.

## 6. 도메인 이벤트

| 이벤트 | 내는 곳 | 받는 곳 | 실시간 이벤트 |
|---|---|---|---|
| UserRegistered | User | space(`OpenSpaceJoinListener`: 전체 공개 스페이스 자동 참여) | |
| SpaceCreated | Space | messaging(`#key-general` 채널) | |
| SpaceMembersChanged | Space | messaging(스페이스 채널·스레드 멤버 맞추기) | `channel.updated` |
| StagesReplaced(removedIds) | Space | work(그 스테이지 노드 → 첫 스테이지, 응답 `moved`) | `node.changed` |
| SprintRemoved(mode) | Sprint | work(keep/next/backlog) | `node.changed` |
| NodesChanged(spaceId, actor, nodeIds) | 응용 이벤트. 노드를 쓰는 서비스(노드·스테이지 삭제·스프린트 삭제)가 저장한 뒤 발행 | work(`NodeRealtimeListener`, AFTER_COMMIT: 커밋된 최신 노드를 읽어 스페이스 멤버 전원에게) | `node.changed` |
| NodeCreatedFromMessage | 응용 이벤트. `originMessageId`로 노드를 만들 때 발행 | messaging(`NodeOriginMessageListener`, BEFORE_COMMIT: 원본 방에 `NODE_CREATED` 시스템 메시지) | `message.created` |
| SpaceKeyChanged | Space | 실시간(표시 키가 바뀐 노드 다시 읽기) | `node.changed` |
| NodeDeleted / NodeRestored | `NodeGraph` (`NodeEvent`) | work(`NodeActivityListener`: 활동 기록) | `node.changed` |
| NodeCompleted / NodeReopened | `NodeGraph` (`NodeEvent`) | 지금은 받는 곳 없음 (알림 등을 위해 낸다. 스레드는 노드 상태와 무관) | |
| NodeAssigned / NodeStageChanged | `NodeGraph` (`NodeEvent`) | work(`NodeActivityListener`, BEFORE_COMMIT), notification(`NotificationListener`, AFTER_COMMIT) | `notification.created` |
| ChannelEvent (MemberJoined·MemberLeft·Closed·Reopened) | ChannelMember, Channel | messaging(`ChannelSystemMessageListener`: 시스템 메시지) | `channel.updated` (남은 멤버), `channel.removed` (나가거나 내보내진 사람), 시스템 메시지는 `message.created` |
| ChannelRead | 응용 이벤트. 방·스레드 읽음 처리 시 발행 | notification(`NotificationListener`: 해당 방·스레드 알림 자동 읽음) | |
| MessagePosted | Message | messaging(`MessageIndexListener`: MessageNodeRef·Mention 색인), notification(`NotificationListener`) | `message.created`, `notification.created` |
| MessageDeleted | Message | 색인 정리 | `message.deleted` |
| MessageLinksReplaced | Message | 색인 | `message.linked` |
| NotificationCreated | Notification | 실시간 | `notification.created` |

- `Node*` 이벤트(`NodeEvent`의 `StageChanged`, `Assigned`, `Completed`, `Reopened`, `Deleted`, `Restored`)는 애그리거트가 기록하지 않고 `NodeGraph`가 만들어 `NodeGraphChange.events`에 담는다. 서비스가 노드를 저장한 뒤 그대로 발행한다.
- 첨부 이벤트(`NodeEvent`의 `FileAttached`, `FileDetached`, `FileHidden`)는 `NodeAttachment`·`NodeFileHidden`이 직접 기록하고 저장·삭제할 때 Spring Data가 발행한다. `NodeActivityListener`가 같은 방식(BEFORE_COMMIT)으로 받는다.
- 응답에 결과가 들어가야 하는 것(StagesReplaced → `moved`, SprintRemoved → `changed`)은 이벤트로 미루지 말고 애플리케이션 서비스가 같은 트랜잭션에서 바로 부른다. 이벤트는 실시간 알림용으로만 낸다.
- 웹소켓 발송은 커밋 뒤(`AFTER_COMMIT`)에 한다. 롤백된 변경이 화면에 가지 않게.
- **노드 접속 표시(presence)**: 누가 어느 노드를 옮기거나 편집 중인지는 도메인 이벤트가 아니라 휘발성 상태다. `application/presence`의 `PresenceService`가 `PresenceStore` 포트(지금은 `infrastructure`의 메모리 구현, 나중에 Redis로 교체)에 두고 스페이스 멤버에게 `node.presence`로 알린다. **표시만 하고 막지 않는다** (충돌은 위 잠금·키가 푼다). TTL 30초(`nexus.presence.ttl`), 10초마다 만료 정리(`nexus.presence.sweep-interval`), STOMP 연결이 끊기면 그 연결의 표시를 지운다. 여러 서버로 늘릴 때는 저장소 교체와 함께 STOMP 브로커도 외부 브로커 중계로 바꿔야 한다.
- **나중에 비동기로 바꾼다면 (참고, 지금은 하지 않는다)**: 지금 리스너는 모두 같은 프로세스·같은 트랜잭션이다. 컨텍스트 사이를 맞춰야 하는 요구(예: 노드 완료에 스레드를 맞추기)가 다시 나오면 단계적으로 간다. 1) `@TransactionalEventListener(AFTER_COMMIT)` + 비동기 실행(결과적 일관성), 2) 유실이 문제면 이벤트를 DB에 남기는 아웃박스(재시도·재발행), 3) 서비스를 나누거나 소비자가 크게 늘면 Kafka(아웃박스를 읽어 발행). Kafka는 DB 커밋과 발행이 한 트랜잭션이 아니라 아웃박스가 사실상 필요하고, 소비자는 멱등이어야 하며(이벤트 ID), 같은 노드의 순서는 `nodeId`로 파티션을 잡아 지킨다. 활동 기록·색인처럼 같은 트랜잭션이어야 하는 것은 계속 `BEFORE_COMMIT`이다. 이벤트는 이미 불변 `record`이고 행동한 사람·시각을 담고 있어 내보내기 쉽다.

## 7. API → 애그리거트 대응 (요약)

| API | 애플리케이션 서비스 | 바뀌는 애그리거트 |
|---|---|---|
| `POST /api/spaces` | SpaceCommandService | Space, NodeSequence, Channel(general) |
| `POST/PATCH/DELETE /api/spaces/:id/stages` | SpaceCommandService | Space, Node(삭제 시 옮겨진 것) |
| `PUT/DELETE /api/spaces/:id/archive` | SpaceCommandService | Space (`MANAGER` 또는 전역 ADMIN) |
| `POST /api/spaces/:sid/nodes`, `PATCH /api/nodes/:id`, `/period`, `/move`, `/wrap` | NodeCommandService | Node 여러 개(같은 스페이스), NodeActivity |
| `DELETE /api/sprints/:id` | SprintService | Sprint, Node |
| `DELETE /api/nodes/:id`, `POST /api/nodes/:id/restore` | NodeCommandService | Node 여러 개(삭제·되살림 + 올라간 하위), NodeActivity |
| `GET/PUT /api/me/notification-preferences` (예정) | NotificationPreferenceCommands (예정) | NotificationPreference |
| `DELETE /api/messages/:mid` | MessageService | Message(소프트 삭제), MessageNodeRef 정리 |
| `POST/PATCH /api/focuses`, `/overdue-to-today` | FocusCommandService | Focus |
| `POST /api/channels/:cid/messages` | MessageService | Message(1~2개, `alsoTo`), MessageNodeRef, ChannelMember(unread) |
| `POST /api/threads/:nodeId` | ThreadService | Channel, ChannelMember |
| `POST /api/messages/:mid/share`, `PUT /api/messages/:mid/links` | MessageService | Message |
| `GET /api/nodes/:id/activities`, `/files`, `/api/spaces/:sid/file-counts` | NodeQueryService (읽기 모델) | 없음. NodeActivity + NodeAttachment + MessageNodeRef + Message 조합 |
| `POST /api/files`, `GET /api/files/:id` | FileService | StoredFile |
| `POST /api/nodes/:id/files`, `DELETE /api/nodes/:id/files/:fid` | NodeFileService | NodeAttachment, NodeFileHidden, NodeActivity |
| `GET /api/search/messages?q=` | MessageService / ChatQueryRepository | 없음. 내가 속한 방의 Message.body만 검색(파일 이름은 안 찾음), 기본 20·최대 50. 나중에 PostgreSQL 전문 검색 |

## 8. 멀티 모듈 가이드 (참고용)

모듈 나누는 방법은 두 가지다.

| | 층별 모듈 + 컨텍스트별 패키지 | 컨텍스트별 모듈 (각각 안에 층) |
|---|---|---|
| 예 | `domain`, `application`, `infrastructure`, `api` | `work`, `messaging`, `workspace` … |
| 장점 | 모듈 수가 적고 pom 설정이 단순. 층 의존 방향을 빌드가 막아 준다 | 컨텍스트 경계를 빌드가 막아 준다. 나중에 서비스로 떼기 쉽다 |
| 단점 | 컨텍스트끼리 import는 빌드가 못 막는다 (ArchUnit으로 검사) | 모듈이 많다(7 × 층). work↔workspace처럼 가까운 곳이 번거롭다 |

혼자 시작하는 지금은 **층별 모듈 + 컨텍스트별 패키지**가 무난하다.

지금 서버는 Maven(`pom.xml`), Java 25, Spring Boot 4.2.1, 기본 패키지 `com.nexus.canvas`의 멀티 모듈이다 (결정).

```
nexus-canvas-server/             부모 pom (packaging = pom, <modules>)
├── domain/                      애그리거트, 값 객체, 도메인 서비스(NodeGraph), 이벤트(NodeEvent), Repository 인터페이스
│   └── com.nexus.canvas.domain.{common,identity,space,work,focus,messaging,file,notification}
├── application/                 유스케이스 서비스(@Transactional), 명령·결과 record, 이벤트 리스너, 포트 인터페이스 (실행하지 않는 라이브러리)
│   └── com.nexus.canvas.application.{identity,space,work,...}
├── infrastructure/              Repository 구현(JPA), 조회 포트 구현(QueryDSL), S3(Garage) 파일 저장소, 썸네일(ImageIoThumbnailMaker), 메일(예정)
├── was/                         Spring Boot 실행 모듈. REST·WebSocket, Spring Security(세션 + OAuth2 로그인), DTO(웹앱 types.ts 모양), MapStruct, OpenAPI(Scalar), 예외 → { message }
└── batch/                       (예정) 마감 알림·메일·30일 지난 삭제 노드 및 미연결 파일 영구 삭제 같은 예약 작업. was와 같은 자리
```

의존 방향: `application → domain`, `infrastructure → application, domain`, `was → application, infrastructure`. `was`(와 `batch`)가 `infrastructure`를 런타임에 묶는다. 순환이 없다. 부모 pom의 `dependencyManagement`에 Spring Boot BOM을 두고 모듈 버전은 한 곳에서 관리한다.

- **포트는 `application`에 둔다 (결정).** 포트는 "유스케이스가 바깥에 요구하는 것"(파일 저장 `FileStorage`, 메일, 조회 등)이다. 요구하는 쪽이 인터페이스를 갖고 `infrastructure`가 구현한다(`infrastructure → application`). 규칙에 필요한 저장소 인터페이스(`SpaceRepository` 등)만 `domain`에 둔다.
- **조회는 포트 + 구현 방식 (결정).** `application/<컨텍스트>/`에 `XxxQueryRepository` 인터페이스와 DTO `record`를 두고, 조인·프로젝션은 `infrastructure`에서 QueryDSL로 구현한다. 인터페이스는 엔티티를 돌려주지 않는다. `application`은 QueryDSL·JPA 세부를 모른다. 쓰기는 `domain`의 저장소 인터페이스를 쓴다.
  - **조회 포트 (첫 묶음)**: `application/messaging/query`의 `ChatQueryRepository`(`findChannels`, `findMessages`, `searchMessages`), `application/work/query`의 `NodeDetailQueryRepository`(`findActivities`, `findFiles`, `countFiles`), `application/space/query`의 `SpaceQueryRepository`(`findMySpaces`). 반환은 같은 패키지의 View `record`(`ChannelView`, `MessageView`, `ActivityView`, `NodeFileView`, `SpaceView` 등)이고 엔티티가 아니다. 구현은 `infrastructure/query/{messaging,work,space}`에 둔다.
  - **사용자 이름은 조인하지 않는다 (결정)**: 웹 API가 `userId`만 주고 화면이 사용자 목록을 따로 가지고 있어서 View는 ID만 담는다. 조인하는 것은 파일 정보(`FileRef`), `readBy`, 스레드 이름(노드 제목) 정도다. 파일의 URL은 `was`가 ID로 만든다.
  - **보는 사람이 속한 방만 (결정)**: 노드 상세의 대화 항목과 대화에서 온 파일은 메시지가 여러 방에 걸쳐 있어서, 조회 포트가 `viewer`를 받아 **보는 사람이 멤버인 방의 메시지만** 돌려준다(`channel_members` 조인). 안 그러면 내가 못 보는 DM·그룹 대화가 노드를 통해 새어 나간다. 파일 수(`countFiles`)도 같은 조건이다.
  - **쪽 나누기 (결정)**: 메시지 목록은 `Slice`(전체 개수를 세지 않고 `hasNext`만)로 돌려주고, 쪽 번호(offset)가 아니라 기준점(`MessageCursor`: 시각 + ID, 이 메시지보다 오래된 것)으로 읽는다. 쪽 번호로 나누면 새 메시지가 올 때 같은 메시지가 겹치거나 빠진다. 기본 크기는 50, 최신부터 읽고 한 쪽 안은 오래된 순으로 돌려준다. `limit + 1`개를 읽어 `hasNext`를 정한다.
- **QueryDSL**: `Q` 클래스는 엔티티가 있는 `domain`에서 생성되어야 하므로 `domain`이 컴파일할 때 `querydsl-apt`(jpa)가 돌아야 하고 `querydsl-jpa`가 필요하다(`optional`). `JPAQueryFactory` 빈과 사용은 `infrastructure`에 둔다.
- **조회 구현은 Tuple 대신 생성자 프로젝션 (결정)**: 컬럼을 `Tuple`로 꺼내 `row.get(...)` 하지 않는다. `Projections.constructor`로 구현체 안의 행 `record`(또는 View)에 바로 담고, 임베디드 ID·VO(`space.id`, `message.sharedFrom` 등)는 `.value`를 벗기지 않고 경로 그대로 고른다. 부모별로 모으는 조회는 `transform(GroupBy.groupBy(..).as(GroupBy.list(..)))`를 쓴다. QueryDSL이 `getConstructors()`(public만)로 생성자를 찾으므로 행 `record`는 `public`이어야 한다. `private`으로 두면 실행 때 "생성자 없음"으로 실패한다(컴파일은 통과).
- **스캔은 `@EnableNexus` 하나로 (결정)**: 실행 모듈(`was` 등)의 시작 클래스에 `@EnableNexus`(infrastructure)만 붙인다. 이것이 `ApplicationConfiguration`(application 빈 스캔)과 `InfrastructureConfiguration`(`@EntityScan` domain, 인프라 빈·JPA 저장소 스캔, `JPAQueryFactory`, S3)을 가져온다. 각 스캔 범위는 그 모듈 안에서 선언한다. domain에는 Spring 설정을 두지 않는다. 엔티티 매핑은 영속성 설정이므로 infrastructure가 맡는다.
- **스키마는 Flyway (결정)**: 테이블은 `infrastructure/src/main/resources/db/migration`의 SQL로 만든다(`V1__init.sql` ~ `V5__space_open_to_all.sql`). Hibernate는 `ddl-auto: validate`로 엔티티와 맞는지만 확인한다. 엔티티를 바꾸면 새 `V{n}__*.sql`을 더한다(이미 적용된 파일은 고치지 않는다). 로컬 개발은 H2 파일 DB(`MODE=PostgreSQL`)이고 `db/local`의 시드(개발용 사용자)가 같이 돈다(`application-local.yaml`). 운영 DB는 정해지면 드라이버와 `db/migration`을 맞춘다.
- **유스케이스 모양 (첫 사례: 스페이스)**: `application/space`의 `SpaceCommandService`(쓰기, 트랜잭션)·`SpaceQueryService`(읽기)가 컨트롤러가 부르는 유일한 입구다. 서비스는 ① `SpaceAccess`로 권한(멤버·관리자·전역 관리자)을 확인하고 ② 도메인 메서드를 부르고 ③ 저장한 뒤 ④ 조회 포트로 `actor` 기준 View를 읽어 돌려준다. 다른 컨텍스트에 걸치는 일은 두 가지로 나눈다. 스테이지를 지우면 노드를 옮기는 일은 서비스가 순서를 짠다(옮긴 뒤에 지워야 하고 결과를 응답에 담는다). **스페이스 멤버가 바뀌면 방 멤버를 맞추는 일은 이벤트로 한다 (결정)**: `Space`가 기록한 `SpaceEvent`(`Created`·`MemberAdded`·`MemberRemoved`)를 messaging의 `SpaceChannelListener`(BEFORE_COMMIT)가 받아 `{key}-general` 방을 만들고 스페이스를 따라가는 방에 멤버를 넣고 뺀다. 서비스가 직접 방을 만지지 않으므로 같은 일을 두 곳에서 하지 않는다 (입·퇴장 시스템 메시지는 남기지 않는다). 컨트롤러(`was/web`)는 요청을 도메인 값으로 바꾸고 응답 DTO로 풀어 줄 뿐이다. 도메인 ID(record)를 그대로 내보내면 `{value: ...}`가 되므로 응답은 DTO를 거친다.
- **실시간은 포트 + 사용자별 큐 하나 + AFTER_COMMIT (결정)**: `application/realtime`의 `RealtimePublisher`(포트)와 `RealtimeEvent`(무엇을 알릴지)만 `application`이 안다. 구현은 `was/websocket`의 `StompRealtimePublisher`이고 사용자마다 `/user/queue/events` 하나로 `{type, payload}`를 보낸다. 방마다 토픽을 두지 않는 이유: `message.created`에 "받는 사람의" unread가 들어가 사람마다 값이 다르고, 방 토픽은 구독 권한 검사(`ChannelInterceptor`)가 따로 필요하며 멤버가 아닌 사람이 구독하면 새기 때문이다. 알림을 보내는 리스너(`MessageRealtimeListener`, `ChannelRealtimeListener`)는 **AFTER_COMMIT**이다 (롤백된 일이 알려지지 않게). BEFORE_COMMIT 리스너(색인·시스템 메시지)와 달리 도메인 일과 같은 트랜잭션이 아니므로 실패해도 되돌리지 않고 로그만 남긴다. 서버가 한 대일 때만 맞는 메모리 브로커이고, 여러 대가 되면 외부 브로커(릴레이)로 바꾼다.
- **STOMP 인증은 CONNECT에서 (결정)**: 브라우저의 WebSocket은 핸드셰이크에 헤더를 못 붙인다. `StompAuthenticationInterceptor`가 CONNECT에서 사용자를 정해 `Principal`(이름 = 사용자 ID)로 붙인다. 로그인 세션이 있으면 그 사용자, `local` 프로파일은 CONNECT 헤더 `X-User-Id`. 구독은 `/user/queue/events`만 허용한다.
- **안 읽은 수는 저장 마지막에 올린다**: `incrementUnreadExcept`는 `clearAutomatically`라 영속성 컨텍스트를 비운다. 메시지 서비스는 엔티티를 고치고 저장한 **뒤 마지막에** 이 갱신을 부르고, 그 뒤에는 엔티티를 고치지 않는다.
- **`application`의 의존**: `domain`, `spring-security-crypto`(`PasswordEncoder`)뿐이다. 웹·Jackson·Validation은 `was`, QueryDSL은 `domain`(생성)과 `infrastructure`(사용)에 둔다.
- **`infrastructure` 패키지 (결정)**: `repository/{컨텍스트}`(JPA 저장소와 어댑터), `storage/s3`(`S3FileStorage`, `S3StorageProperties`, `S3StorageConfiguration`), `image`(`ImageIoThumbnailMaker`), `presence`(`InMemoryPresenceStore`), `mail`(예정), `converter`. `storage`가 역할이고 `s3`가 기술이라 개발용 로컬 디스크 구현(`storage/local`)을 더해도 구조가 안 깨진다. Garage에 붙일 때는 path-style, `endpointOverride`, 임의의 `region`을 쓰고, 체크섬은 `WHEN_REQUIRED`로 낮춘다(최신 SDK의 기본 CRC 체크섬을 S3 호환 저장소가 거부할 수 있다). 버킷은 앱이 만들지 않고 Garage에서 미리 만들어 둔다.
- **이벤트 리스너**는 받는 쪽 컨텍스트 패키지에 둔다 (예: `application.work.NodeActivityListener`). 컨텍스트끼리는 서비스를 직접 부르지 않고 이벤트로 연결한다.

- **domain 모듈에 Spring·JPA를 넣을지**: 순수 Java로 두고 infrastructure에 JPA 엔티티를 따로 두면 깨끗하지만 매핑 코드가 두 배다. JPA 애노테이션만 domain에 허용하는 절충도 흔하다. 어느 쪽이든 domain이 Spring Bean·웹 타입을 모르게만 하면 된다.
- **테스트**: 도메인 단위 테스트는 만들지 않는다(1.3). 프론트 규칙(`nodeRules.ts`, `todoRules.ts`)과 서버 결과가 같은지 확인하는 테스트가 필요해지면 개발자가 정한다.
- **경계 검사**: ArchUnit으로 "work 패키지는 messaging 패키지를 import하지 않는다(이벤트·ID만)" 같은 규칙을 테스트로 둔다.
- **API DTO**: 응답 모양은 프론트 `types.ts`를 따른다. 애그리거트를 그대로 직렬화하지 말고 DTO로 바꾼다(`unread`, `readBy`, `linkedNodeIds`, `FileRef.url`처럼 조립하는 값이 있으므로).

## 9. 결정과 남은 질문

### 결정됨

| 주제 | 결정 | 반영 |
|---|---|---|
| 용어 | 노드 보드 → **캔버스**, 컬럼(Status) → **스테이지(Stage)**, 대표 노드 → **루트 노드**, Todo → **Focus**, Activity → **NodeActivity**. 스페이스·타임라인·링크는 그대로 | 전체 (웹앱 화면 글자·주소 `/canvas`도 변경) |
| 멘션·노드 언급 | 본문에 ID를 넣는다 (`@[이름](u3)`, `#[NX-104](id)`) | 5장 "본문 참조 형식" |
| 스페이스 키 | 바뀔 수 있다. 내부 ID와 표시 키를 나눈다 | Space.key·keyHistory, Node.number |
| 노드 삭제 | 소프트 삭제 + 되살리기. 스페이스 멤버 누구나. 하위는 한 단계 위로, 스레드는 닫고, 참조는 "삭제된 노드" | 4.3 "노드 삭제·되살리기" |
| 메시지 삭제 | 소프트 삭제, 본인만. 답장·공유는 "삭제된 메시지" | Message.deletedAt |
| 안 읽은 수 | 멤버별 카운터로 저장 | ChannelMember.unreadCount |
| 스레드 알림 | 스레드에 쓴 사람 모두 (보낸 사람 제외) | 4.7, ChannelMember.participated |
| 노드 쓰기 권한 | 스페이스 멤버만 | 4.3 "쓰기 권한" |
| 노드 목록 | 당분간 스페이스 노드 전부를 한 번에 준다 (삭제된 노드는 뺀다). 느려지면 아래 "노드 전부 없이 그리기" 순서로 바꾼다 | 노드 목록 API, 9장 아래 |
| 파일 저장 | S3 호환 Garage를 서비스 이미지 안에 둔다 | 4.6 |
| 메일 | SMTP 설정은 property, 개발하면서 정한다 | 4.7 |
| 알림 설정 | 서버가 판단한다 | NotificationPreference |
| 원본 메시지 | 기억한다 | Node.originMessageId |
| 이름 통일 | API·프론트도 `spaces`/`Space`로 | 아래 "웹앱·API에 남은 일" |
| 파일 업로드 | 업로드가 끝나야 저장 | 4.6 |
| 루트 안에 둘지 따로 둘지 | 성능이 먼저. 개수에 상한이 없거나 자주 바뀌거나 동시에 바뀌거나 페이지로 읽으면 DDD를 깨더라도 따로 둔다 | 1.1 |
| 인증 | 서버 세션 + 비밀번호(bcrypt)와 외부 계정(OAuth2/OIDC, Keycloak 먼저)을 한 계정에 여러 개 연결. 연결은 직접. 이메일 검증·실패 횟수 잠금은 하지 않는다. `loginId`는 유지(유일, 가입 후 변경 가능), 이메일은 유일하지 않다 | 4.1 User |
| 가입·시스템 관리자 | 누구나 가입(가입 화면 열어 둠). **맨 처음 계정은 처음 실행 화면에서 설정 코드로만** 만든다: 서버가 시작할 때 사용자가 없으면 일회용 코드를 로그(WARN)에 찍고, `POST /auth/setup`이 코드를 확인한 뒤 `SYSTEM_ADMIN`을 만든다(`SetupService`). 사용자가 없을 때 일반 가입·외부 계정 새로 만들기는 409. 서버에 붙어 있는 사람만 관리자가 되게 하려고 (역할 변경·비활성화 불가) | 4.1 |
| 사용자 목록 | `GET /users`는 퇴사자도 `active: false`로 준다. 고르는 목록(멘션·담당자·초대)은 웹이 뺀다. 퇴사자가 담당인 노드는 담당자를 안 정한 노드와 같이 "담당자 없음"으로 눈에 띄게(퇴사한 사람 이름은 옆에), 목록에 없는 계정은 "알 수 없는 사용자" | 4.1 |
| 노드 담당자 | 없어도 된다 (`assigneeId` null = 담당자 없음, 백로그). 수정 API는 null이 "바꾸지 않음"이라 비울 때는 빈 문자열(`""`)을 보낸다 (V3 마이그레이션) | 4.3 Node |
| 나와의 대화 | 사용자마다 처음부터 하나 있다. 사용자가 생기는 길이 여러 곳(가입·외부 계정·처음 실행·시드)이라 내 방 목록(`GET /channels`)을 볼 때 없으면 만든다 | 4.5 |
| 노드 상태 알림 받는 사람 | 바뀐 노드 담당자 + 그 스페이스를 **즐겨찾기한 멤버**(즐겨찾기 = 구독). 한 요청에서 나온 스테이지 변경(다시 열린 상위 포함)은 사람마다 알림 하나로 묶는다 (`TransactionBatches`) | 4.7 |
| 노드 접속 표시 | 끄는 동안(캔버스 카드·간트 행·막대) MOVE, 미리보기에서 설명을 고치는 동안 EDIT. 열어 보기만은 알리지 않는다. 다른 사람 것만 테두리 색 + "이서연 이동 중" | 4-5 (backend-api) |
| 로그인 세션·principal | 세션에는 `AuthenticatedUser`(사용자 ID)만 둔다 (비밀번호·외부 계정 로그인 모두 같은 형식, 직렬화가 작다). 컨트롤러는 `@NexusUserPrincipal NexusUser`로 받고, `NexusUserPrincipalAspect`(`@Aspect`, `spring-boot-starter-aspectj`)가 요청마다 `UserView`와 연결된 `ExternalIdentity`를 읽어 채운다 (비활성이 되면 그 요청에서 세션을 끝내고 401). CSRF는 쓰지 않는다. 로그인 실패는 없는 아이디·비밀번호 오류·비밀번호 없는 계정·비활성을 메시지로 나눠 모두 401로 준다. 가입하면 바로 로그인된 상태가 된다. 외부 로그인 뒤 돌아갈 주소는 `nexus.auth.allowed-redirect-uris`에 있는 것만(지금은 `*`) | 4.1 |
| 사용자 비활성 | 지우지 않고 `deactivatedAt`. `SYSTEM_ADMIN`은 비활성 불가 | 4.1 |
| 아바타 색 | 서버는 팔레트를 모르고 `#rrggbb` 형식만 검사. 없으면 웹앱이 `userId`로 계산 | 4.1 |
| 노드 ID | API `id` = 내부 ID, 표시 키는 `key`로 따로 준다 (키 바꾸기는 나중에 만들지만 미리 나눈다) | 4.3 Node, 아래 "웹앱·API에 남은 일" |
| 즐겨찾기 | 사람마다 따로, `Space` 밖의 `SpacePreference`에 둔다 (1.1 "자주 바뀐다") | 4.2 |
| 노드 트리 경계 | 노드마다 애그리거트 + `NodeGraph` 도메인 서비스. 트리와 얽힌 `Node` 메서드는 package-private이라 `NodeGraph`만 부른다. 결과는 `NodeGraphChange`, 이벤트는 서비스가 낸다. 담당자는 스페이스 멤버만, 깊이 제한 없음(순환만 막음), 삭제된 노드는 형제 정렬에서 뺀다. 형제 순서는 문자열 키(`RankKey`)라 옮길 때 그 노드만 바뀐다. 노드 쓰기는 모두 `NodeSequence` 잠금 뒤에 읽는다 | 4.3 |
| 대화방과 멤버 | `Channel`과 `ChannelMember`를 별도 애그리거트로 둔다 (안 읽은 수는 원자 갱신). `CHANNEL`은 항상 스페이스에 속하고, `#KEY-general`·스레드는 스페이스 멤버를 따라간다(직접 못 나감, 숨기기만). 수동 스레드 종료·열기는 방 멤버 누구나. 이름 변경은 그 방 멤버 | 4.5 |
| 시스템 메시지 | `Message.kind`(`USER`·`SYSTEM`)와 `systemType`(세부 종류)으로 가린다. 작성자가 null인지로 가리지 않는다: 시스템 메시지의 `authorId`는 그 일을 한 사람이다(V4 이전 것은 null). 문장은 남길 때 서버가 만든다. 안 읽은 수를 올리지 않고, 검색·공유·노드 연결·삭제 대상이 아니다 (V4 마이그레이션) | 4.5 |
| 메시지 | `Message`는 파일·연결을 자식 엔티티(`MessageFile`, `MessageLink`)로 둔다. 색인(`MessageNodeRef`, `MessageMention`)은 `Posted`·`LinksReplaced`로 통째로 다시 만들고 `BEFORE_COMMIT`으로 같은 트랜잭션에서 갱신. 이벤트를 또 만들어 내는 리스너가 생기면 그것은 동기 `@EventListener`로 둔다 |
| 파일 | `StoredFile`은 정보만 갖고 내용은 저장소에 둔다. 저장 키(`files/{yyyy}/{MM}/{fileId}`, `thumbs/{fileId}`)는 도메인이 정한다. 100MB 초과는 413. 포트 `FileStorage`·`ThumbnailMaker`는 `application`에 두고 구현(`S3FileStorage`, `ImageIoThumbnailMaker`)은 `infrastructure`에 둔다 | 4.6 |
| 스레드 상태 | 스레드의 `closed`는 스레드 자신의 상태다. 노드 완료·재오픈과 무관하게 열려 있고 방 멤버가 직접 닫고 연다. 삭제된 노드의 스레드는 목록에서 숨기고 쓰기를 막는다 (`ThreadListener`와 노드→스레드 동기화는 두지 않는다) | 4.5 | 4.5, 6 |
| 노드 첨부 | `NodeAttachment`(직접 올린 파일)와 `NodeFileHidden`(숨긴 대화 파일)을 별도 애그리거트로 둔다. 이벤트는 애그리거트가 기록. 떼기·숨기기는 올린 사람·스페이스 `MANAGER`·전역 `ADMIN`. 숨김 되돌리기는 없다 | 4.3 |
| 로그인 수단 분리 | `User`(프로필·역할·활성)와 `UserCredential`(비밀번호 해시, 외부 계정, 마지막 로그인)을 나눈다. 로그인 때마다 바뀌는 값과 해시를 사용자 목록 읽기에서 떼기 위해서 | 4.1 |
| 노드 활동 기록 | 이벤트를 받는 리스너 하나(`NodeActivityListener`, BEFORE_COMMIT)가 남긴다. 이벤트는 `NodeGraph`가 `NodeGraphChange.events`로 만든다. 문장은 남길 때 만들어 저장한다. 규칙으로 다시 열린 상위도 남긴다 | 4.3 |
| 컬렉션 노출 | 컬렉션은 수정할 수 없는 뷰로만 내보낸다 | 1.2 |
| 컬렉션 저장 | `@ElementCollection`·`@CollectionTable`을 쓰지 않는다. 자식 `@Entity` + `@OneToMany`(cascade ALL, orphanRemoval) | 1.2 |
| 서버 테스트 | 도메인 단위 테스트를 만들지 않는다. 기존 도메인 테스트는 모두 지웠다 | 1.3 |
| 스페이스 권한 | 멤버에 `SpaceRole`(`MANAGER`/`MEMBER`). 키·멤버·스테이지 삭제·보관은 `MANAGER`, 그 밖의 편집은 멤버 전원. 전역 `ADMIN`은 멤버가 아니어도 관리. 스페이스는 누구나 만든다. 검사는 서비스가 한다 | 4.2 |
| 스페이스 보관 | 지우지 않고 `archivedAt`으로 읽기 전용. 영구 삭제는 아직 없다 | 4.2 |
| 전체 공개 스페이스 | `Space.openToAll` + 실제 멤버 행. 전역 관리자만 켜고 끌 수 없다. 켜면 활성 사용자 전부, 새 가입자는 `UserRegistered`로 자동 추가. 멤버 제거 불가. 암묵 멤버(행 없음)안은 담당자 고르기·스페이스 방이 멤버 행을 쓰므로 버렸다 | 4.2 |
| 완료 스테이지 개수 | 여러 개 가능, 하나 이상. 완료 스테이지를 지우면 노드는 남은 완료 스테이지로 | 4.2 |
| 스페이스 편집 메서드 | 멤버·스테이지는 통째로 교체하지 않고 의도 단위 메서드로 나눈다 | 4.2 메서드 |
| 관리자 역할 | 서버가 준다 (공급자 클레임을 쓰지 않는다). `SYSTEM_ADMIN`·`ADMIN`·`USER` | 4.1 User.role |
| 휴지통 보관 | 삭제 뒤 1개월 지나면 영구 삭제. 그 노드의 스레드 채널과 메시지도 같이 지운다 | 4.3 "노드 되살리기" |

### 남은 질문

개발하면서 생기는 질문은 여기에 더한다.

- **스테이지 색 검사(Space)**: 지금 코드는 서버가 `StageColors` 팔레트(10가지)로 거르고 밖의 값은 버린다. 사용자 아바타 색처럼 서버는 `#rrggbb` 형식만 검사하고 팔레트는 웹앱만 알게 하면 팔레트를 바꿀 때 서버 배포가 필요 없다. 어느 쪽으로 할지 `Space`를 정할 때 같이 정한다.

- **보관 스페이스의 나머지**: 웹은 보관 스페이스를 스페이스 화면 아래에 접어 두고, 허브·상단 전환 메뉴에서 뺀다(결정). 보관된 스페이스의 채널·스레드·알림을 어떻게 할지, 영구 삭제를 둘지는 정하지 않았다.
- **다음에 할 것 (결정)**: 알림 설정 서버 저장(`GET·PUT /api/me/notification-preferences`), 마감 임박 알림(`DUE`)·메일(예약 작업 `batch/` 모듈이 생긴 뒤). 접속했을 때의 마감 임박은 웹 허브 카드가 먼저 보여 준다(내 담당, 3일 이내, 지난 것 포함).

### 참고: 노드 전부 없이 그리기 (나중에 느려지면)

지금은 전부 받기로 했다(결정). 노드가 많아져 느려지면 아래 순서로 바꾼다.

| 전부가 필요한 곳 | 이유 | 전부 없이 하려면 |
|---|---|---|
| 캔버스 "전체 노드" 보기, 가족 연결선 | 모든 카드를 한 화면에 그린다 | 루트 노드만 먼저 받고, 펼칠 때 그 가족(`/nodes?rootId=`)을 받는다 |
| 진행률, "루트 노드 · 하위 N개" | 하위 전체를 세야 한다 | 서버가 계산해 노드 응답에 `progress`·`descendantCount`를 붙인다 |
| 필터(담당자·마감·스프린트) | 프론트가 거른다 | 서버 쿼리로 거른다 (`?assignee=&due=`) |
| 낙관적 갱신 규칙(`nodeRules.ts`) | 상위 재오픈·형제 순서를 프론트가 미리 계산 | 서버 응답(`updated`)만 반영한다. 화면 반응이 응답만큼 늦다 |

- 서버의 `NodeGraph`는 어느 쪽이든 그 노드의 상위 체인·형제·하위만 읽으면 되므로 전부를 읽지 않아도 된다(재귀 쿼리로 관련 노드만).
- 사내 도구에서 한 스페이스 노드가 수천 개 안쪽이면 전부 받는 쪽이 단순하고 빠르다(노드 하나 ≈ 300바이트, 2천 개 ≈ 0.6MB, gzip이면 더 작음). 바꿀 때는 위 표 순서(루트 먼저 → 서버 계산 값 → 서버 필터)로 한다.

### 웹앱·API 완료 및 남은 일

**완료됨 (`docs/nexus-canvas-web/api-gap.md` 참고)**
- 경로·타입 통일(`/api/spaces`, `/api/focuses`, `Space`, `Stage`, `Focus`, `features/spaces/`), 노드 내부 ID·표시 키(`key`)·`rank` 순서 키, 본문 참조(`#[NX-104](id)`·`@[이름](id)`), 로그인(가입·처음 실행·외부 로그인·계정 연결), 실시간(STOMP + 노드 이동·편집 접속 표시), 노드 삭제·휴지통, 삭제된 메시지·시스템 메시지(`kind`/`systemType`), 전체 공개 스페이스·여러 완료 스테이지 반영 완료. (웹 일부 화면 폴더 `features/kanban`, `features/calendar`, `features/schedule`, `features/todo`와 `Activity` 타입명만 옛 이름 유지)

**남은 일**
- **알림 설정 API 연동**: `GET/PUT /api/me/notification-preferences` 구현 및 웹 `NotificationPrefs` 연동 (도메인·테이블은 있음)
- **예약 작업 모듈 (`batch/`)**: 마감 임박 알림(`DUE`), 중요 알림 메일(SMTP), 삭제 후 30일 경과 노드 영구 삭제, 미연결 고아 파일 정리
- **사용자 설정의 로그인 수단 관리** (요청만 받아 둠, 아직 만들지 않았다)
  - 연결된 외부 계정 목록, 연결 해제, 다른 공급자 연결, 비밀번호 정하기·바꾸기
  - 도메인은 이미 있다: `UserCredential.unlinkIdentity`·`setPassword`·`removePassword`(마지막 로그인 수단은 해제 거부). 필요한 것은 API(`GET/DELETE /api/me/identities`, `PUT /api/me/password` 등)와 웹 설정 화면
  - 예전에 외부 계정으로만 만든 계정(비밀번호 없음)은 여기서 비밀번호를 정해야 아이디로 로그인할 수 있다. 지금 새로 만드는 계정은 비밀번호를 같이 정한다 (`pending/create`)
- **비밀번호 재설정**: 메일 발송·토큰 검증·재설정 API 및 화면 (`PasswordResetToken` 도메인·테이블은 있음)
- **노드 표시 키로 열기**: 주소 `/nodes/NX-104`(예전 키 포함)를 서버가 내부 ID로 찾아 여는 지원
- **추가 개발건 (`nexus-canvas-server/README.md`)**: 스페이스와 캔버스 1:N 분리(캔버스 즐겨찾기), 노드 태그 및 검색, 노드 복제
