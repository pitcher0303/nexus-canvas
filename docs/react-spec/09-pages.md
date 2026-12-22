# 09. 그 밖의 화면

## HomePage
```
<HomePage>  왼쪽 ProjectListPanel(300px, 스크롤) · 오른쪽 ProjectSummary
```
| 컴포넌트 | 동작 |
|---|---|
| `ProjectListPanel` | 검색, [새 프로젝트], "즐겨찾기" → "활동순"(안 읽은 메시지·내 노드 많은 순). 행: 키, 이름, 진행률, 내 노드 수, 안 읽은 수, 별(hover 시) |
| `ProjectHero` | 키, 이름, 멤버, 바로가기(칸반·일정·캘린더·채팅), 설명(마크다운) |
| `StatCard` ×4 | 이 프로젝트의 내 노드(마감 임박) · 오늘 할 일(완료/전체) · 스프린트 진행률(남은 일) · 안 읽은 메시지(채널+스레드) |
| `MyNodesCard`, `TodayTodosCard`(`OverdueToTodayButton`), `SprintCard`, `RecentChatCard` | 행은 `NodeTarget` / `TodoRow` |

## CalendarPage
```
<CalendarPage>  data-split: 달력 ↔ 일정 패널 (Splitter 'calendar')
  <CalendarHeader/>  ‹ › 제목 [오늘] · 필터 칩: Todo · 노드 · 내 노드만 · 완료 노드 숨기기 · 일/주/월 · [패널 숨기기]
  <MonthView/> | <WeekView/> | <DayView/>
  <CalendarSide/>
```
| 컴포넌트 | 동작 |
|---|---|
| `WeekRow` | 한 주 = CSS grid. 1행 날짜(주 보기는 막대가 날짜를 가리지 않게 높게), 다음 줄들 = 막대 레인(겹치지 않게 배치), 마지막 줄 = 하루짜리 Todo |
| `CalendarBar` | 노드(시작~마감) 또는 기간 Todo(초록). 주를 넘으면 잘린 모양으로 이어짐. 마감 깃발 + 담당 아바타. `NodeTarget`/`TodoTarget(calendarBar)`. 끌기 = 날짜 이동(노드는 하위 함께, 기간 Todo는 길이 유지) |
| `DayCell` | 오늘·선택·주말 표시, hover 시 [+](→ `TodoQuickAdd`), 1일에 월 표시 |
| `MoreButton` | 월 보기에서 넘치면 "N개 더보기" → **그 주의 칸이 늘어난다**(페이지가 스크롤). [접기] |
| `DayView` | 할 일 / 이날 마감 / 진행 기간 중(몇 일째, 진행 막대) 3열 |
| `CalendarSide` | `MiniCalendar`(점 표시) + 선택한 날 일정: 할 일, `TodoInlineAdd`, 이날 마감 노드, 밀린 할 일(`OverdueToTodayButton`) |

## ProjectsPage
| 컴포넌트 | 동작 |
|---|---|
| `ProjectCard` | 키, 이름, 설명, 멤버, 노드·완료·컬럼 수, 진행률. 누르면 현재 프로젝트 전환 |
| `ProjectInfoCard` / `ProjectEditDialog` | 이름, 설명(`MarkdownEditor`) |
| `ProjectMemberList` | 멤버 행(역할, 진행 중 노드 수, [내보내기] → 토스트 [되돌리기]). 초대·내보내기는 프로젝트 채널 멤버와 동기화 |
| `ProjectInviteDialog` | 이름 검색 → 행마다 [초대] |
| `ProjectCreateDialog` | 이름, 키(영문 2~5, 중복 불가), 설명, 팀원(`MemberPicker`). 기본 컬럼 3개 + `#키-general` 채널 생성 |

## NotificationsPage
| 탭 | 컴포넌트 |
|---|---|
| 알림함 | `NotificationFilter`(전체·안 읽음·멘션·스레드·노드·할당·마감, 개수), `NotificationDayGroup`(오늘·어제·N일 전), `NotificationItem`, [이전 알림 더 보기](15개씩), [모두 읽음] |
| 알림 설정 | `NotificationPrefs`(브라우저 알림, 중요 알림 메일, 노드 상태 변경, 채널 모든 메시지, 1:1·그룹), `QuietHours`, 폐쇄망 안내, [브라우저 알림 테스트] |

## LoginPage
- 왼쪽 소개 패널 + 오른쪽 로그인 폼(아이디·비밀번호), "GitLab으로 계속하기", "Keycloak(사내 SSO)으로 계속하기".
