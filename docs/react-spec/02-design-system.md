# 02. 디자인 시스템 (기본 UI)

모든 화면이 쓰는 가장 작은 단위입니다. 도메인 지식 없이 props만으로 동작해야 합니다.

## 디자인 토큰 (`design/tokens.css`, 목업 `css/base.css`)
| 분류 | 토큰 |
|---|---|
| 색 | `--bg --panel --line --line-2 --text --text-2 --muted --pri --pri-2 --pri-soft --pri-ring --side --side-2 --ok --warn --bad` |
| 반경 | `--r` 10px, `--r-sm` 7px, 카드 12px, 패널 14px |
| 그림자 | `--sh-1` 카드, `--sh-2` 호버, `--sh-3` 팝업·모달 |
| 움직임 | `--ease`(기본), `--spring`(튀는 효과). `prefers-reduced-motion`이면 모든 애니메이션 끔 |
| 의미 색 | 내 담당 = 주황 `#f59e0b`, 스레드 = 보라 `#9333ea`, Todo = 초록 `#16a34a`, 가족 색 6종(대표 노드 순서대로) |

## 컴포넌트
| 컴포넌트 | Props | 메모 (목업) |
|---|---|---|
| `Icon` | `lucide-react` 컴포넌트를 바로 쓴다 (`IconName` 대신 `LucideIcon` 타입) | 인라인 SVG로 그려짐 (목업 `js/icons.js` 대체) |
| `Button` | `variant?: 'default'\|'primary'\|'ghost'; size?: 'sm'\|'md'\|'lg'; icon?: IconName; loading?` | 누르면 살짝 줄어듦 |
| `IconButton` | `icon; label` (hint로 사용) `; size?; bordered?; active?` | `label`은 반드시 넣는다 → ActionHint |
| `Avatar` / `AvatarStack` | `userId; size?` / `userIds; max?` | |
| `StatusBadge` | `nodeId` 또는 `status, color` | 점 + 이름 |
| `PriorityTag` | `priority` | 높음/보통/낮음 |
| `DueLabel` | `due; done?` | 지남 빨강, 2일 이내 주황 |
| `ProgressBar` | `value: number \| null; width?` | 진입 시 왼쪽에서 채워짐 |
| `Tag`, `Kbd`, `CountBadge` | | 안 읽은 수 등 |
| `SegmentedControl<T>` | `items: [T, label][]; value; onChange` | 목업 `NX.ui.seg` |
| `FilterChip` | `active; color; icon; onToggle` | |
| `Checkbox` | `checked; onChange; size?` | 체크 시 튀는 애니메이션 |
| `Switch` | `checked; onChange` | 설정 화면 |
| `TextInput`, `Select`, `DateInput`, `SearchInput` | 표준 + `onEnter?` | 한글 조합 중 Enter 무시(`isComposing`) 공통 처리 |
| `EmptyState` | `icon; text` | |
| `Modal` | `title; open; onClose; footer?; width?` | 열림·닫힘 애니메이션, Enter=확인, Esc=취소 |
| `ConfirmDialog` | `title; body; danger?; onConfirm` | |
| `Toast` / `useToast()` | `toast(text, { kind, link?, action? })` | 오른쪽 아래, 3.8초 |
| `ContextMenu` / `useContextMenu()` | `open(event, items: MenuItem[], title?)` | 우클릭·⋯ 버튼 공용 (`js/ctxmenu.js`) |
| `ActionHint` | `hint: { title?; desc?; keys?: [키, 설명][] }; children` | 0.35초 뒤 표시 (`js/tip.js`) |
| `Splitter` | `storageKey; defaultWidth; min; max` | 가운데 손잡이 버튼, 두 번 누르면 기본값 (`js/splitter.js`) |
| `Markdown` | `source; plain?` | `#노드`→`NodeChip`, `@이름`→멘션. 반드시 이스케이프 후 변환 |
| `MarkdownEditor` | `value; onChange; rows?` | 작성/미리보기 탭 + 서식 버튼 |
| `NodeChip` | `nodeId` | 상태 색 테두리. `NodeTarget` 포함 → 클릭 상세, 우클릭 메뉴 |
| `NodePicker` | `value: string[]; onChange; projectId?` | 검색 + 여러 개 선택, 트리 들여쓰기 |
| `MemberPicker` | `value: Id[]; onChange; fixed?: Id[]` | 이름 알약 토글 (프로젝트 생성) |

```ts
type MenuItem = { icon: LucideIcon; label: string; kbd?: string; danger?: boolean; run: () => void } | 'separator';
```
