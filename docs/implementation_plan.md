# Implementation Plan — 유튜브 실시간 판매 도우미 (live-sales-helper)

> 기준 문서: [spec.md](file:///d:/Workspace/01_Projects/live-sales-helper/docs/spec.md)  
> 규칙: [.agent/rules/project-rules.md](file:///d:/Workspace/01_Projects/live-sales-helper/.agent/rules/project-rules.md) — 위에서부터 순서대로 진행하고, 빌드/타입체크/테스트 확인 후 `[x]`로 표시하며 `docs/progress.md`에 기록한다.  
> 사전 메모:
> - 라벨 프린터 모델명은 아직 미확정이므로 **2단계에서는 임시 드라이런(이미지 파일 저장) 기반 프린트 에이전트**로 먼저 구현한다.
> - 자주 쓰는 품종명 사전(`custom_vocabulary`)과 멘트/말투 튜닝은 추후 입력할 수 있도록 기본 시드 데이터 및 설정 UI만 우선 제공한다.

---

## 1단계: 기반 & MVP

### 1.1 프로젝트 스캐폴딩 & 개발 환경
- [ ] 모노레포 기본 폴더 구조 생성 (`frontend/`, `backend/`, `print-agent/`, `docker-compose.yml`)
- [ ] Backend(FastAPI) 초기 프로젝트 구성 (`requirements.txt` 또는 `pyproject.toml`, `app/main.py`, `/health`, `.env.example`)
- [ ] Frontend(Next.js + React + Tailwind CSS) 초기 프로젝트 구성 및 `design-taste-frontend` 기준 디자인 토큰·공통 대시보드 레이아웃 설정
- [ ] `docker-compose.yml` 및 환경변수 템플릿(`ADMIN_EMAILS`, DB URL, OAuth, API 키 암호화 키 등) 작성

### 1.2 DB 스키마 & 모델 구현
- [ ] DB 연결 및 초기화(초기 SQLite / PostgreSQL 전환 가능 구조) 구성
- [ ] `users` 모델 구현 (`id`, `email`, `name`, `role`, `status`, `youtube_api_key_enc`, `gemini_api_key_enc`, `created_at`)
- [ ] `broadcasts` 모델 구현 (`youtube_url`, `video_id`, `live_chat_id`, `title`, `started_at`, `expected_duration_hours`, `chat_reader_mode`, `polling_interval_sec`, `audio_source`, `automation_mode`, `auto_print_label`, `auto_send_thanks`, `status`)
- [ ] `sales_items` 모델 구현 (`broadcast_id`, `seq_number`, `item_name`, `price`, `buyer_name`, `is_direct_delivery`, `status`, `note`, `source`, `confidence`, `updated_at`)
- [ ] `sales_audit_logs` 모델 구현 (`sales_item_id`, `action`, `before_json`, `after_json`, `created_at`)
- [ ] `chat_templates`, `invoice_settings`, `label_templates`, `custom_vocabulary` 모델 구현
- [ ] BYOK 외부 API 키(YouTube/Gemini) 암호화·복호화 유틸리티 구현 (평문 저장·로그 출력 금지)

### 1.3 사용자 인증 & 접근 제어
- [ ] Google OAuth 2.0 로그인 및 세션/토큰 발급 API 구현
- [ ] 최초 로그인 시 `PENDING` 등록 및 `ADMIN_EMAILS` 환경변수 기반 `ADMIN` 권한 판별 로직 구현
- [ ] 보호 API 및 WebSocket 엔드포인트용 `APPROVED` 상태 검증 의존성/미들웨어 적용 (`/health`, OAuth 로그인, 승인 대기 상태 조회 제외)
- [ ] 관리자 전용 사용자 목록 조회 및 승인/차단(`APPROVED`/`BLOCKED`) API 구현
- [ ] Frontend `/login` 화면 (Google 로그인 및 `PENDING`/`BLOCKED` 승인 대기 안내 화면) 구현
- [ ] Frontend `/admin` 관리자 사용자 승인 관리 페이지 구현
- [ ] Frontend `/settings` 내 선택형 BYOK API 키(YouTube Data API / Gemini API) 등록·삭제 UI 구현

### 1.4 방송(프로젝트) 관리 & 유튜브 연결
- [ ] 방송 프로젝트 CRUD REST API 구현 (날짜·시간 기준 기본 제목 자동 생성, 예: `2026-12-21 14:00 라이브`)
- [ ] 유튜브 URL 파싱(`videoId`) 및 `activeLiveChatId` 획득, 연결 상태(`연결됨`/`끊김`/`오류`) 관리 서비스 구현 (`services/youtube_api.py`)
- [ ] 공식 API 채팅 읽기/쓰기(OAuth) 서비스 및 일일 할당량(10,000 units) 계산 로직 구현
- [ ] `pytchat` 기반 비공식 읽기 전용 채팅 리더 서비스 구현 (`services/youtube_pytchat.py`)
- [ ] Frontend `/broadcasts` 날짜·시간순 방송 목록 및 생성/수정 화면 구현
- [ ] 방송별 유튜브 URL 연결 UI 및 채팅 읽기 모드(`공식 API` / `pytchat`) 전환 + 예상 방송 시간·읽기 간격 기반 할당량 도움말 UI 구현

### 1.5 매출 관리 표 & 실시간 채팅 / 멘트 버튼 & 직배 목록
- [ ] 매출 항목(`sales_items`) CRUD, 검색/필터 API 구현
- [ ] 실시간 대시보드 WebSocket 엔드포인트 구현 (매출 표 및 채팅 실시간 동기화)
- [ ] Frontend `/broadcast/[id]` 메인 운영 화면 레이아웃 구성 (`SalesTable`, `ChatPanel`, 원클릭 멘트 버튼 바)
- [ ] `SalesTable` 구현: 컬럼(`번호`, `품종명`, `가격`, `구매자`, `상태`, `직배여부`, `비고`, `작업`), `+ 행 추가`, 셀 더블클릭 인라인 수정, 검색 및 필터(전체/미검토/미판매/판매완료/취소/직배)
- [ ] `ChatPanel` 구현: 실시간 채팅 수신 표시, 닉네임 클릭 시 대상 구매자 선택
- [ ] 원클릭 멘트 버튼(변수 치환: `{buyer}`, `{number}`, `{item_name}`) 및 판매 완료 행 구매 감사 채팅 원클릭 전송 연동
- [ ] 멘트 템플릿(`chat_templates`) CRUD API 및 `/settings` 버튼 관리 UI 구현 (이름, 내용, 노출 순서)
- [ ] 직배 목록 자동 집계 API(`is_direct_delivery = true`) 및 `/delivery` 구매자별 그룹핑 뷰 구현

### 1.6 1단계 검증
- [ ] Backend 단위/통합 테스트 (`PENDING`/`BLOCKED` 차단, `ADMIN_EMAILS`, 방송/매출 CRUD, 할당량 계산) 통과
- [ ] Frontend 타입체크/빌드 통과 및 주요 화면 브라우저 반응형·동선 확인

---

## 2단계: 명세서 & 라벨

### 2.1 구매자별 거래 명세서
- [ ] 명세서 기본 정보(`invoice_settings`) 조회/수정 API 및 `/settings` UI 구현 (명세서 이름, 판매자명, 연락처, 입금 계좌, 카드 가능 여부 등 안내 문구)
- [ ] 방송별·구매자별 거래 명세서 집계 API 구현 (방송 날짜, 구매자 닉네임, 품목 목록, 총 수량, 총 금액)
- [ ] Frontend `/invoices` 구매자별 거래 명세서 미리보기 화면(`InvoiceCard`) 구현
- [ ] 명세서 내보내기 기능 구현: 인쇄(`window.print` 전용 스타일), PDF 저장, PNG 이미지 저장

### 2.2 라벨 템플릿 & 렌더링
- [ ] 라벨 템플릿(`label_templates`) CRUD API 및 `/settings` 기본 관리 UI 구현
- [ ] `backend/app/services/label_render.py` 라벨 이미지(Pillow 기반) 및 인쇄 페이로드 생성 서비스 구현

### 2.3 로컬 프린트 에이전트(임시 구현) & 연동
- [ ] 프린트 에이전트 전용 WebSocket 채널(인증 토큰 검증) 및 인쇄 작업 큐/상태 관리 구현
- [ ] `print-agent/agent.py` 경량 에이전트 임시 구현 (`config.env` 설정, 프린터 모델 미확정 시 로컬 이미지 파일 저장 드라이런 모드로 동작)
- [ ] `SalesTable` `작업` 컬럼의 `라벨 출력` 원클릭 버튼 연동 및 프린트 에이전트 연결 상태 배지 표시

### 2.4 2단계 검증
- [ ] 명세서 집계 정확도 및 인쇄/PDF/PNG 내보내기 동작 확인
- [ ] 프린트 에이전트 WebSocket 수신 및 드라이런 라벨 출력 파일 생성 확인

---

## 3단계: 채팅 자동화

### 3.1 채팅 자동 매칭 엔진
- [ ] `backend/app/services/chat_matcher.py` 1차 정규식 매칭 구현 (`12`, `12번`, `12 저요` → 구매 / `12 취소` → 취소 / `직배` → 직배 표시)
- [ ] 모호한 문장 판별용 Gemini LLM 보조 매칭 모듈 구현 (Structured Output)
- [ ] 동일 번호 다중 채팅 시 타임스탬프 순 1순위·대기 순번 기록 로직 구현
- [ ] 매칭 엣지 케이스 단위 테스트 작성 및 통과

### 3.2 부분 수동 / 완전 자동 모드 & Undo
- [ ] 방송별 운영 모드(`SEMI_AUTO` / `FULL_AUTO`) 실시간 토글 API 및 헤더 UI 구현
- [ ] `SEMI_AUTO` 동작 구현: `구매 후보` / `취소 후보` / `직배 후보` 배지 표시 및 스탭 승인/거절 동선
- [ ] `FULL_AUTO` 동작 구현: 명확한 명령 감지 시 판매완료/취소/직배 자동 반영 및 자동 변경 배지 표시
- [ ] `FULL_AUTO` 옵션 토글 연동: 자동 라벨 출력(`auto_print_label`), 구매 감사 채팅 자동 전송(`auto_send_thanks`)
- [ ] `sales_audit_logs` 기반 변경 이력 조회 및 원클릭 실행 취소(Undo) API & UI 구현

### 3.3 3단계 검증
- [ ] 모의 채팅 시퀀스로 `SEMI_AUTO` / `FULL_AUTO` 전환, 동일 번호 순번, Undo 복구 동작 검증

---

## 4단계: 음성 AI & 오디오 이중화

### 4.1 오디오 입력 소스 이중화
- [ ] `AudioSourceToggle` UI 및 방송별 오디오 소스(`MIC` / `STREAM`) 전환 API 구현
- [ ] 모드 A(직접 마이크/라인 입력): 브라우저 Web Audio API 캡처 → Backend WebSocket 청크 전송 구현
- [ ] 모드 B(유튜브 라이브 스트림 캡처): `backend/app/services/audio_capture.py`에 `yt-dlp` + `ffmpeg` 기반 3~5초 청크 캡처 워커 구현
- [ ] 오디오 수신 상태(대기/수신중/오류) UI 표시

### 4.2 음성 AI 파이프라인
- [ ] `backend/app/services/ai_voice.py`에 `faster-whisper` 로컬 STT 변환 서비스 구현 (GPU 활용 + 폴백 처리)
- [ ] 품종 사전(`custom_vocabulary`) CRUD API 및 `/settings` 관리 UI 구현
- [ ] Gemini API Structured Output 파싱 구현 (`{ number, item_name, price, note, confidence }`) 및 품종 사전 프롬프트 주입

### 4.3 매출 표 반영 & 안전장치
- [ ] 최소 신뢰도 임계값 설정 UI 및 필터링 로직 구현
- [ ] `SEMI_AUTO` 반영: `DRAFT`(임시/미검토) 상태 등록 및 클릭/엔터 확정·수정 UX 구현
- [ ] `FULL_AUTO` 반영: 임계값 통과 시 `OPEN`(판매 대기) 자동 등록, 자동 변경 배지 및 Undo 연동
- [ ] 매출 표에 등록 출처(`AI_VOICE`) 및 신뢰도 표시 UI 구현

### 4.4 실방송 검증 & 배포 준비
- [ ] 실제 방송 음성 샘플로 STT/파싱 인식률 검증 및 품종 사전·프롬프트·임계값 튜닝
- [ ] Docker Compose 통합 구동 및 Cloudflare Tunnel HTTPS/WebSocket 연동 점검
