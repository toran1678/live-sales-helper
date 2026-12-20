# Project Rules — YouTube Live Sales Helper

## 1. Security & Access Control

- 모든 API 엔드포인트와 WebSocket 연결은 반드시 `APPROVED` 상태의 사용자 검증 의존성(middleware/dependency)을 거친다.
  - 예외: 헬스체크(`/health`), Google OAuth 로그인, 승인 대기 상태 조회
- 관리자 이메일은 코드에 절대 하드코딩하지 않고 환경변수(`ADMIN_EMAILS`, 콤마 구분)에서 읽어 판별한다.
- 사용자별 외부 API 키(BYOK: YouTube/Gemini)는 평문으로 저장하거나 로그에 출력하지 않는다.

## 2. Frontend UI / UX Guidelines

- UI 구현 시 `design-taste-frontend` 스킬을 항상 참고해 적용한다.
- 과한 그라데이션, 네온/보라색 AI 스타일, 불필요한 장식 요소를 금지한다.
- 실무 POS·운영 대시보드처럼 높은 가독성, 명확한 대비, 깔끔한 데이터 표(Table)와 빠른 원클릭 버튼 동선을 우선한다.
- 라이브 방송 중 오작동을 줄이기 위해 중요한 상태 변경(완전 자동 판매/취소 등)에는 시각적 배지와 Undo 동선을 둔다.

## 3. Workflow & Documentation

- `docs/implementation_plan.md`의 체크리스트(`- [ ]`)를 위에서부터 순서대로 진행한다.
- 각 작업 항목이 끝날 때마다 빌드/타입체크/테스트로 동작을 확인한 뒤:
  1. `docs/implementation_plan.md`에서 완료 항목을 `[x]`로 표시한다.
  2. `docs/progress.md`에 변경 사항, 수정 파일, 테스트 방법(결과)을 간단히 기록한다.
- 외부 API 키, 실제 라벨 프린터 모델명 등 사용자 확인이 꼭 필요한 사항이 있을 때만 멈추고 질문한다.
