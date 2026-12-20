# 유튜브 실시간 판매 도우미(live-sales-helper)

## 1. 프로젝트 개요

- **한 줄 요약:** 유튜브 라이브 방송(다육이 등)의 실시간 판매·채팅·매출·라벨 출력·거래 명세서 작성을 통합 관리하는 웹 기반 운영 도구
- **핵심 목표:**
  - 스탭의 수기 입력 업무를 AI(음성 인식 + 채팅 자동 매칭)로 최소화 (**부분 수동 / 완전 자동 모드 선택 지원**)
  - `AnyDesk → 모바일 → 라벨 프린터`로 이어지던 수동 출력 과정을 원클릭(또는 자동) 출력으로 전환
  - **등록(승인)된 사용자만** 접속·사용할 수 있도록 접근 제어
- **운영 형태:** 홈 서버 PC 구동(Docker + Cloudflare Tunnel) 기반 웹 서비스 + 매장 PC용 경량 프린트 에이전트

## 2. 시스템 아키텍처 & 기술 스택

```
[매장 운영 PC / 스탭 브라우저]
   ├─ 웹 대시보드 (Next.js) ── HTTPS / WebSocket ── [홈 서버 PC]
   │    └─ (선택) 마이크/라인 오디오 스트림 전송 ──►  ├─ FastAPI (API / 실시간 제어)
   └─ 로컬 프린트 에이전트 (Python) ◄── WebSocket ──  ├─ AI 워커 (STT + LLM 파싱)
         │                                           ├─ YouTube 연동 (채팅 읽기/쓰기 · 스트림 오디오)
         ▼                                           └─ PostgreSQL (데이터 저장)
   [라벨 프린터 (USB / LAN / BLE)]
```

| **계층**          | **권장 기술**                                       | **역할**                                                                     |
| ----------------- | --------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Frontend**      | Next.js, React, Tailwind CSS                        | 방송(프로젝트) 목록, 매출 표, 실시간 채팅, 명세서 미리보기, 관리자 승인 화면 |
| **Backend**       | Python, FastAPI, WebSocket                          | REST API, 실시간 표/채팅 동기화, OAuth 및 권한 검증                          |
| **Database**      | PostgreSQL (또는 초기 SQLite)                       | 사용자, 방송(프로젝트), 매출 항목, 멘트 템플릿, 명세서 설정, 로그 저장       |
| **AI Pipeline**   | `faster-whisper` (로컬 무료 GPU) + Gemini API       | 방송 음성 STT 변환 → 품종/가격/번호 JSON 구조화                              |
| **Audio Capture** | Web Audio API(마이크) / `yt-dlp` + `ffmpeg`(스트림) | 상황에 따라 직접 마이크 또는 유튜브 라이브 오디오 선택 수신                  |
| **YouTube 연동**  | YouTube Data API v3 (+ OAuth 2.0) / `pytchat`       | 라이브 URL 연결, 채팅 읽기(공식 API 또는 `pytchat`), 채팅 쓰기(공식 API)     |
| **Print Agent**   | Python (`win32print` / `Pillow` / `bleak`)          | 매장 PC에서 라벨 인쇄 명령 수신 및 프린터 출력                               |
| **Infra**         | Docker Compose, Cloudflare Tunnel                   | 홈 서버 배포 및 외부 HTTPS 접속 연결                                         |

## 기능 명세

### 3.1. 사용자 인증 및 접근 제어 (등록된 사용자 전용)

- **로그인:** Google OAuth 2.0 로그인
- **상태 관리:** `PENDING`(대기) / `APPROVED`(승인) / `BLOCKED`(차단)
- **동작 방식:**
  - 최초 로그인 시 계정이 `PENDING` 상태로 등록되며 승인 대기 화면 노출
  - **관리자(`ADMIN`)** 전용 페이지에서 이메일/계정을 승인(`APPROVED`)해야 서비스 진입 가능
  - 백엔드 모든 API·WebSocket 엔드포인트에 `APPROVED` 상태 검증 미들웨어 적용
  - 관리자 계정은 코드 하드코딩 대신 환경변수(`ADMIN_EMAILS=toran16784@gmail.com`)로 관리
- **선택형 API 키 등록(BYOK):** 설정 화면에서 사용자가 본인 **YouTube Data API 키 / Gemini API 키**를 선택적으로 등록할 수 있으며, DB에 암호화 저장 (미입력 시 서버 기본 키 사용)

### 3.2. 방송(프로젝트) 관리 & 유튜브 방송 연결

- **프로젝트 단위 관리:** 방송 날짜와 시간을 기준으로 프로젝트 자동 생성(예: `2026-12-21 14:00 라이브`), 제목 수정 가능
- **방송 목록 화면:** 날짜·시간순으로 과거/진행 중 방송을 조회하고 선택해 진입
- **유튜브 URL 연결:** 방송 중인 유튜브 URL 입력 → `videoId` 파싱 → `activeLiveChatId` 자동 획득, 연결 상태(연결됨/끊김/오류) 표시
- **채팅 읽기 방식 및 속도 설정 (3시간 이상 장시간 방송 대응):**
  - **모드 선택:**
    - `공식 API (YouTube Data API v3)`: 안정성 우선. 사용자가 **예상 방송 시간**(예: 1시간 / 3시간 / 5시간 이상)과 읽기 간격(폴링 주기)을 선택
    - `pytchat (비공식 경량 리더)`: API 일일 할당량(10,000 units)을 소모하지 않기 위한 읽기 전용 옵션 _(유튜브 구조 변경 시 점검이 필요할 수 있다는 안내 표시)_
  - **할당량 도움말 UI:** 공식 API 선택 시 예상 방송 시간과 읽기 간격에 따른 **예상 소모 units**를 계산해 안내
    - 예: `5초 간격 × 3시간 ≈ 10,800 units (기본 일일 할당량 초과 주의)` → `10초 간격 권장` 또는 `pytchat 전환` 도움말 표시
  - 채팅 쓰기(버튼 전송)는 항상 공식 YouTube Data API v3(OAuth)로 처리

### 3.3. 유튜브 매출 관리 표

- **표 컬럼:** `번호`, `품종명`, `가격`, `구매자`, `상태`(임시/대기/판매완료/취소), `직배여부`(체크박스), `비고`, `작업`(라벨 출력 / 구매 감사 채팅 / 삭제)
- **조작 기능:**
  - `+ 행 추가` 및 셀 더블클릭 인라인 수정 (AI가 놓친 항목 즉시 보완)
  - 검색 및 필터(전체 / 미검토 / 미판매 / 판매완료 / 취소 / 직배)
  - 판매 완료 행에서 원클릭으로 **“{번호} / {품종명} {구매자}님 구매 감사합니다~”** 채팅 전송
  - 완전 자동 모드에서 발생한 변경 사항의 **실행 취소(Undo) / 변경 이력** 확인

### 3.4. 유튜브 채팅 연동 & 커스텀 버튼

- **실시간 채팅 창:** 방송 채팅을 실시간으로 수신하여 표시, 닉네임 클릭 시 대상 구매자로 선택
- **원클릭 멘트 버튼 (변수 치환 지원):**
  - `{buyer}님 어서오세요~`
  - `{buyer}님 여기로 문자 주세요~`
  - `{buyer}님 문의 주세요~`
  - `{buyer}님 직배 확인했습니다~`
  - `{number}번 / {item_name} {buyer}님 구매 감사합니다~`
- **멘트 관리:** 설정 화면에서 버튼 이름, 멘트 내용, 노출 순서를 직접 추가/수정/삭제

### 3.5. 직접 배달(직배) 목록

- 매출 관리 표의 `직배여부 = true`인 항목을 자동 집계
- **구매자별 그룹핑 뷰**로 누가 어떤 번호/품종을 직배 요청했는지 한눈에 확인

### 3.6. 구매자별 거래 명세서

- **기본 정보 (설정에서 수정 가능):**
  - 명세서 이름 (예: `아띠아 다육 거래 명세서`)
  - 판매자명 (예: `아띠아 다육`)
  - 안내 문구 (전화번호, 입금 계좌, 카드 가능 여부 등 텍스트)
- **자동 기입 항목:** 방송 날짜, 구매자 닉네임, 구매 품목 목록(순번 / 번호 / 품명 / 가격 / 비고), 총 수량, 총 금액
- **내보내기:** 인쇄(`window.print`), **PDF / PNG 이미지 저장**(문자·카톡 발송용)

### 3.7. AI 자동화 파이프라인 (부분 수동 / 완전 자동 선택)

- **운영 모드 선택 (방송별 설정 및 실시간 전환 가능):**
  - **부분 수동(반자동) 모드:**
    - AI 음성 인식 결과는 `DRAFT`(임시/미검토) 상태로 표에 올라가며, 스탭이 클릭/엔터로 확정·수정
    - 채팅 매칭 결과는 `구매 후보` / `취소 후보` / `직배 후보` 배지로 표시하고 스탭이 승인
  - **완전 자동 모드:**
    - 신뢰도 기준을 통과한 AI 음성 인식 결과를 즉시 `OPEN`(판매 대기) 상태로 등록
    - 명확한 채팅 명령(`12`, `12번`, `12 저요`, `12 취소`, `직배` `등`) 감지 시 **판매완료/취소/직배 상태를 자동 반영**
    - 판매 확정 시 **자동 라벨 출력** 및 **구매 감사 채팅 자동 전송** 토글 지원
    - 오인식·오동작 대비를 위해 **최소 신뢰도 임계값 설정**, **자동 변경 표시 배지**, **원클릭 되돌리기(Undo)** 제공
- **오디오 입력 소스 선택 (둘 다 구현, 상황에 따라 전환):**
  - **모드 A — 직접 마이크 / 라인 입력 (마이크 있을 때):** 방송 PC 마이크·믹서 소리를 브라우저(또는 로컬 에이전트)에서 실시간 캡처해 전송 → **지연 최소(1~3초)**
  - **모드 B — 유튜브 라이브 스트림 캡처 (마이크 없을 때 / 원격):** 서버에서 `yt-dlp` + `ffmpeg`으로 라이브 오디오 스트림을 3~5초 청크 단위로 캡처 → 별도 마이크 연결 없이 URL만으로 동작
- **음성 자동 등록 처리 흐름:**
  1. 선택된 오디오 소스에서 청크 수신
  2. `faster-whisper`로 음성 → 텍스트(STT) 변환 (홈 서버 RTX GPU 활용, 사용량 무제한·무료)
  3. Gemini API(Structured Output)로 `{ number, item_name, price, note, confidence }` 추출
  4. 자주 판매하는 다육이 품종 사전(단어장)을 프롬프트에 주입해 오인식 방지
  5. 선택된 운영 모드(`부분 수동` / `완전 자동`)에 따라 표에 반영 _(구현 시 실제 방송 음성으로 인식률 검증 필요)_
- **채팅 자동 매칭 처리 흐름:**
  1. 1차 정규식 매칭으로 비용과 지연 최소화 (`12`, `12번`, `12 저요` → 구매 / `12 취소` → 취소 / `직배` → 직배 표시)
  2. 모호한 문장만 LLM으로 보조 판별
  3. 동일 번호에 여러 명이 채팅할 경우 타임스탬프 순으로 1순위·대기 순번 기록
  4. 선택된 운영 모드(`부분 수동` / `완전 자동`)에 따라 후보 표시 또는 자동 확정 _(구현 시 매칭 구조 및 엣지 케이스 검증 필요)_

## **4. 핵심 DB 테이블 구조**

| **테이블명**        | **주요 컬럼**                                                                                                                                                                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`             | `id`, `email`, `name`, `role` (`ADMIN`/`USER`), `status` (`PENDING`/`APPROVED`/`BLOCKED`), `youtube_api_key_enc`, `gemini_api_key_enc`, `created_at`                                                                                                                                                       |
| `broadcasts`        | `id`, `user_id`, `youtube_url`, `video_id`, `live_chat_id`, `title`, `started_at`, `expected_duration_hours`, `chat_reader_mode` (`API`/`PYTCHAT`), `polling_interval_sec`, `audio_source` (`MIC`/`STREAM`), `automation_mode` (`SEMI_AUTO`/`FULL_AUTO`), `auto_print_label`, `auto_send_thanks`, `status` |
| `sales_items`       | `id`, `broadcast_id`, `seq_number`, `item_name`, `price`, `buyer_name`, `is_direct_delivery`, `status` (`DRAFT`/`OPEN`/`SOLD`/`CANCELLED`), `note`, `source` (`MANUAL`/`AI_VOICE`), `confidence`, `updated_at`                                                                                             |
| `sales_audit_logs`  | `id`, `sales_item_id`, `action` (`CREATE`/`UPDATE`/`AUTO_SELL`/`AUTO_CANCEL`/`UNDO`), `before_json`, `after_json`, `created_at`                                                                                                                                                                            |
| `chat_templates`    | `id`, `user_id`, `label`, `message_template`, `sort_order`                                                                                                                                                                                                                                                 |
| `invoice_settings`  | `id`, `user_id`, `title`, `seller_name`, `contact_info`, `account_info`, `payment_note`                                                                                                                                                                                                                    |
| `label_templates`   | `id`, `user_id`, `name`, `width_mm`, `height_mm`, `layout_json`                                                                                                                                                                                                                                            |
| `custom_vocabulary` | `id`, `user_id`, `term` (자주 파는 다육이 품종명 사전)                                                                                                                                                                                                                                                     |

## 5. 권장 프로젝트 폴더 구조 (모노레포)

```
live-sales-helper/
├─ frontend/                 # Next.js 웹 대시보드
│  ├─ src/app/
│  │  ├─ (auth)/login/       # 로그인 및 승인 대기 화면
│  │  ├─ admin/              # 사용자 승인 관리 페이지
│  │  ├─ broadcasts/         # 날짜·시간별 방송(프로젝트) 목록 및 생성
│  │  ├─ broadcast/[id]/     # 메인 운영 화면 (매출 표 + 채팅 + 버튼 + 모드 토글)
│  │  ├─ delivery/           # 직배 목록 화면
│  │  ├─ invoices/           # 구매자별 거래 명세서 미리보기/다운로드
│  │  └─ settings/           # 멘트 버튼, 명세서 정보, 품종 사전, 라벨, API 키(BYOK)
│  └─ src/components/        # SalesTable, ChatPanel, InvoiceCard, AudioSourceToggle 등
├─ backend/                  # FastAPI 서버
│  ├─ app/
│  │  ├─ api/                # REST 라우터 (auth, broadcasts, sales, chat, invoice, settings)
│  │  ├─ ws/                 # 실시간 대시보드 & 프린트 에이전트 & 마이크 오디오 WebSocket
│  │  ├─ services/
│  │  │  ├─ youtube_api.py   # URL 파싱, 공식 API 채팅 읽기/쓰기, 할당량 계산
│  │  │  ├─ youtube_pytchat.py # pytchat 기반 비공식 채팅 읽기
│  │  │  ├─ audio_capture.py # yt-dlp/ffmpeg 스트림 캡처 및 마이크 청크 수신
│  │  │  ├─ ai_voice.py      # faster-whisper STT + Gemini 구조화 파싱
│  │  │  ├─ chat_matcher.py  # 정규식/LLM 기반 구매·취소·직배 매칭 & Undo
│  │  │  └─ label_render.py  # 라벨 이미지/명령어 생성
│  │  ├─ models/             # DB 모델
│  │  └─ main.py
│  └─ Dockerfile
├─ print-agent/              # 매장 PC용 경량 프린트 에이전트
│  ├─ agent.py               # WebSocket 수신 → 로컬 프린터 출력
│  └─ config.env             # 서버 주소, 인증 토큰, 프린터 이름
└─ docker-compose.yml
```

## 6. 단계별 개발 로드맵

1. **1단계 (기반 & MVP):** Google 로그인 + 승인제(`APPROVED`, `ADMIN_EMAILS`) + 날짜·시간별 방송 프로젝트 관리 + 유튜브 URL/채팅 연결(공식 API & `pytchat` 전환, 속도 도움말) + 매출 관리 표(수동 입력/수정) + 채팅 버튼 + 직배 목록
2. **2단계 (명세서 & 라벨):** 구매자별 거래 명세서(PNG/PDF 출력) + 로컬 프린트 에이전트 연동(`라벨 뽑기` 자동화)
3. **3단계 (채팅 자동화):** 채팅 기록 실시간 감지(번호·취소·직배) + `부분 수동 / 완전 자동` 모드 전환 + Undo 이력
4. **4단계 (음성 AI & 오디오 이중화):** 마이크 직결 + 유튜브 스트림 캡처 구현 → `faster-whisper` + 품종 사전 기반 Gemini 파싱 → `부분 수동 / 완전 자동` 반영 및 실방송 인식률 검증
