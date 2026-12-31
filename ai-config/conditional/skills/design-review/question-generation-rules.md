# 질문 생성 규칙

취합 결과(docs/design-review-aggregated.md)에서 🔴 High Confidence 이슈와 🟡 Needs Review 이슈를 질문으로 변환하는 규칙.

## 질문 대상

다음 이슈만 질문으로 생성한다:
- 🔴 High Confidence: CRITICAL, MAJOR만
- 🟡 Needs Review: CRITICAL, MAJOR만

다음은 질문에서 제외한다:
- 🔴 High Confidence MINOR
- 🟡 Needs Review MINOR
- ⚪ Low Priority
- 📎 Low Confidence (참고용)

## 질문 파일 구조

```markdown
# Design 리뷰 결과 — 해결 방향 질문 (v{N})

> 대상: {Design 파일 경로}
> 취합 결과: docs/design-review-aggregated.md
> 생성일: {YYYY-MM-DD}

리뷰 결과를 바탕으로 아래 질문들에 답변해 주세요.
각 질문의 `[Answer]:` 태그 뒤에 선택한 알파벳을 입력해 주세요.
"Other"를 선택하시면 원하는 내용을 직접 설명해 주세요.

---

{질문 목록}
```

## 질문 생성 방법

### 이슈 → 질문 변환

각 이슈에 대해 다음 구조로 질문을 생성한다:

```markdown
## Question {번호}: {이슈 제목} ({이슈 번호}, {심각도})

**문제**: {이슈의 추론 과정을 1-2문장으로 요약}
**영향**: {이슈의 영향을 1문장으로 요약}

A) {해결 방안 1 — aggregated 결과의 '해결 방안'에서 도출}
B) {해결 방안 2 — 대안이 있으면 포함}
C) {해결 방안 3 — 필요 시}
D) 현행 유지 (이 이슈를 수용하고 변경하지 않음)
X) Other (please describe after [Answer]: tag below)

👉 **권장**: {권장 선택지 알파벳}) — {권장 이유 1문장}

[Answer]:
```

### 선택지 생성 규칙

1. **aggregated 결과의 '해결 방안' 필드를 기반으로** 선택지를 생성한다
2. 해결 방안에 여러 대안이 "또는"으로 나열된 경우, 각각을 별도 선택지로 분리한다
3. 해결 방안이 하나뿐인 경우에도 최소 2개 의미 있는 선택지를 제시한다:
   - 해당 방안 적용
   - 현행 유지 (변경하지 않음)
4. **"현행 유지"는 항상 포함**한다 (사용자가 해당 이슈를 수용할 수 있도록)
5. **"Other"는 반드시 마지막 선택지**로 포함한다 (MANDATORY)
6. 선택지는 최소 2개 + 현행 유지 + Other = 최소 4개
7. 선택지는 최대 5개 + 현행 유지 + Other = 최대 7개
8. 선택지는 상호 배타적이어야 한다
9. 억지로 선택지를 만들지 말 것 — 의미 있는 대안만 포함
10. **권장 선택지를 반드시 표시**한다. aggregated 결과의 해결 방안, 이슈 심각도, 가중점수, 서브에이전트 합의 수준을 종합하여 가장 적절한 선택지를 권장한다. 권장 이유를 1문장으로 기술한다.

### 이슈 순서

1. 🔴 High Confidence CRITICAL → MAJOR → MINOR 순
2. 🟡 Needs Review CRITICAL → MAJOR → MINOR 순
3. 동일 심각도 내에서는 가중점수 내림차순

### 관련 이슈 그룹핑

근본 원인이 같거나 해결 방안이 연동되는 이슈는 하나의 질문으로 묶을 수 있다.
묶는 경우 질문 제목에 관련 이슈 번호를 모두 명시한다.

예시:
```markdown
## Question 3: validator.ts 필수 필드 목록 완성 (G-03 + G-07, MAJOR)
```

단, 묶인 이슈의 심각도가 다르면 가장 높은 심각도를 표시한다.

## 질문 품질 기준

### 좋은 질문 예시
```markdown
## Question 1: MonitoringStack 독립 스택 누락 (G-01, CRITICAL)

**문제**: Requirements 요구사항 1은 6개 스택을 명시하지만, 요구사항 9는 Monitoring_Stack을 독립 주어로 7개 인수 기준을 기술합니다. Design은 Monitoring을 각 스택 내 Construct로 분산 처리하여 어느 요구사항도 완전히 충족하지 못합니다.
**영향**: 요구사항 9의 7개 인수 기준이 귀속 스택 없이 부유하며, 독립 배포 및 장애 격리가 불가합니다.

A) MonitoringStack을 7번째 독립 스택으로 추가하고 요구사항 1을 7개 스택으로 업데이트
B) MonitoringStack을 독립 스택으로 추가하되 요구사항 1은 현행 유지 (Design에서만 반영)
C) 현행 유지 — Monitoring을 각 스택 내 Construct로 분산 처리
X) Other (please describe after [Answer]: tag below)

👉 **권장**: A) — Requirements 내부 충돌을 해소하고 요구사항 9의 7개 인수 기준에 명확한 귀속 스택을 부여합니다.

[Answer]:
```

### 나쁜 질문 예시 (피할 것)
```markdown
## Question 1: G-01

이 이슈를 어떻게 하시겠습니까?

A) 수정
B) 무시
X) Other

[Answer]:
```

나쁜 이유: 문제 설명 없음, 구체적 해결 방안 없음, 선택지가 모호함.

## 답변 검증 규칙

### 미답변 검출
`[Answer]:` 뒤가 비어 있으면 미답변으로 처리.
```
"Question {번호}가 답변되지 않았습니다. 선택지 중 하나를 입력해 주세요."
```

### 유효하지 않은 답변 검출
`[Answer]:` 뒤의 값이 해당 질문의 선택지 알파벳에 없으면 유효하지 않음.
```
"Question {번호}의 답변 '{값}'이(가) 유효하지 않습니다. {유효 선택지 목록} 중 하나를 입력해 주세요."
```

### 모순 검출
답변 간 논리적 모순이 있는지 확인한다:
- 한 이슈에서 "독립 스택 추가"를 선택하고 관련 이슈에서 "현행 유지"를 선택한 경우
- 한 이슈에서 "Requirements 변경"을 선택하고 다른 이슈에서 "Requirements 기준 엄격 적용"을 선택한 경우

모순 발견 시:
1. `docs/design-review-clarification-v{N}.md` 파일 생성
2. 모순 내용을 설명하고 해결 질문을 제시
3. 사용자에게 clarification 파일 작성을 요청
