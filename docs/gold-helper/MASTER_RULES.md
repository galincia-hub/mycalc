# 금값 도우미 — 협업 운영 규정 v1.0
기준: 2026-11-28 KST / 서비스 v4.2 Phase 1 / MASTER 관리.
이 문서는 공개 저장소에 둘 수 있는 작업 규칙이며 개인정보·인증정보·비공개 원본은 넣지 않는다.

## 1. 목표와 권한
1차는 검색 유입 및 포트폴리오 출시 알림 수요 검증. 회원/실제 자산관리/투자분석/2·3차 개발 제외. 기존 v4.1 기획 및 99개 후보/20개 관리 항목 원본은 보존하며 원본 미확보 부분을 추정 확정하지 않는다.
MASTER는 기획 정본, 페이지/데이터/콘텐츠 계약, 디자인·카피·프로토타입 검수 및 통합, 진행표와 결정 로그를 관리한다. 개발 담당은 기능 시연 및 개발 명세를 담당하며 운영 개발/배포는 하지 않는다. 디자인 담당은 디자인 시스템과 시각 산출물, 마케팅 담당은 페이지별 카피·SEO·전환·측정을 담당한다. 최종 퍼블리셔 Grok Bot/Orca는 승인된 단일 인계 패키지로 실제 구현 및 검수/배포를 수행한다. 실제 운영 배포는 별도 소유자 승인 필요.

## 2. GitHub 제출·격리
저장소 galincia-hub/mycalc (public). 기본 master는 운영용; 직접 push, merge, force push, 배포 설정 변경 금지. 기본 브랜치 기준 SHA 94b8fa7332dc0874007ffc5f64e4b479937d1e8f. 작업 기준 gold-helper-integration; 각자 이 브랜치 최신 HEAD를 읽고 기존 PR/파일을 확인한 후 gold-helper-dev-<작업ID>, gold-helper-design-<작업ID>, gold-helper-marketing-<작업ID>로 분기. PR base는 gold-helper-integration만. 기본은 Draft PR. MASTER만 검수 후 통합. 충돌/정책 변경은 PR에서 조율, 타 담당 파일 직접 수정 금지. 실제 제품 URL, sitemap, index, admin, counter, Netlify, DB는 건드리지 않는다. 브랜치 자동 프리뷰 가능성을 사전 확인하며 공개 프리뷰 생성/공개 테스트는 승인 없이 하지 않는다. 저장소 공개이므로 PR/브랜치/커밋도 공개라는 점 유의. 비공개 전략, 실제 이메일, 키/토큰, 계정정보, 권리 미확인 이미지/자료 금지. 공개 적합성 불명확하면 별도 승인된 비공개 경로에 보관하고 공개 PR에는 파일 ID 및 상태만. noindex는 접근 통제가 아니다.

## 3. 담당별 경로
docs/gold-helper/MASTER_RULES.md (공통 규정 및 직무 프롬프트)
docs/gold-helper/MASTER_PROGRESS.md (MASTER만 갱신, 승인/변경 이력 포함)
docs/gold-helper/CONTRACT.md (MASTER만 확정하는 공통 스키마)
docs/gold-helper/submissions/dev/<작업ID>/ (시연 HTML, 기능명세, 테스트, REPORT.md)
docs/gold-helper/submissions/design/<작업ID>/ (디자인 토큰, 화면/컴포넌트, 에셋 권리, REPORT.md)
docs/gold-helper/submissions/marketing/<작업ID>/ (카피 JSON/CSV, SEO, 콘텐츠 출처, REPORT.md)
docs/gold-helper/release/ (MASTER가 승인본만 모으는 인계 패키지)
모든 파일 UTF-8, 영문 소문자 파일명 권장, 작업ID 예: p01-r01. 같은 작업ID 내 수정은 Git 이력으로 추적하고 기존 승인본은 덮어쓰지 않는다. 파일이 여러 개면 manifest.json에 상대경로, 역할, 버전, 상태, 페이지ID, 출처/권리, 검수 결과를 기재. 외부 디자인 링크는 실제 접근 가능 여부와 수정권/원본 보관 여부 명기. 이미지/바이너리는 공개 사용권 확인 후 필요한 것만 등록. 링크만으로 파일 전달 완료 처리 금지.

## 4. 작업 시작과 종료 (모든 담당 공통)
시작: 최신 MASTER_RULES, MASTER_PROGRESS, CONTRACT를 읽는다. 기존 작업/파일/PR/승인 상태/의존성 파악. 자신의 기존 결과물 원본을 확인하여 재작업 금지. 먼저 현재 보유 파일 목록(파일명, 버전, 위치, 열람 여부, 완료/미결, 다음 작업)을 정리하고 기존 작업을 신규 제출 경로에 보존한다. 접근 불가 자료를 읽었다고 보고하지 않는다.
작업: Phase 1 경계와 페이지 ID 준수. 공통 계약 변경은 제안만 하며 승인 전 임의 적용 금지. 다른 담당 산출물은 참고용으로 읽되 덮어쓰지 않는다. 막히지 않는 부분은 먼저 진행. 본개발/유료서비스/실제 개인정보 수집·메일 발송/배포 금지.
종료: 자가검수 후 파일과 REPORT.md를 커밋하고 Draft PR 생성. REPORT.md 필수: 담당, 작업ID, 기준 브랜치/커밋, 작업 범위, 파일 목록 및 링크, 이전 작업 보존 여부, 완료/미결, 변경사항과 근거, 의존성/충돌, 테스트 결과와 미실시 항목, 다음 작업, MASTER 결정 필요 사항. PR 제목 [GH][DEV|DESIGN|MKT][작업ID] 작업명. PR URL/HEAD SHA와 파일 목록을 MASTER에게 전달. PR/권한/업로드 실패는 BLOCKED로 보고하며 완료로 표기 금지.
작업 상태: INVENTORY → WORKING → SUBMITTED → REVIEW → APPROVED 또는 REVISION/BLOCKED. APPROVED는 MASTER만 결정. 제출자는 자기 PR에 보완 커밋 가능; 승인 후 변경은 새 작업ID.

## 5. MASTER 검수 및 통합
PR별 실제 diff/파일 열람/버전/출처/권리/범위/스키마 검사. DEV: 390/1440, 메뉴·입력·환산·가격 출처 및 오류·알림 시연·noindex·PII 미수집. DESIGN: 두 화면폭, 토큰/상태/접근성/실물 에셋 권리, 카피 수용성. MKT: 페이지 ID, 고유 검색 의도/title/H1/본문/CTA, 근거/일자/과장 금지, 이벤트 명. 교차 검수는 동일 페이지ID와 content key 기준으로 디자인·카피·기능을 연결; 불일치 시 MASTER 결정 로그 및 변경 요청. 승인본만 integration으로 통합, 단일 릴리스 매니페스트에 각 PR/커밋/파일 경로 및 버전 고정. 진행표 갱신. 원본 보존. 실제 릴리스 전 Grok에 승인된 패키지만 전달하고, 작업 완료/테스트/롤백 증거를 회수. 소유자 질문은 비용·개인정보·데이터 권리·사업 범위·실배포 등 중대 결정만 모아서 요청. 현재 자동 감시나 채팅간 자동 통신은 전제하지 않으며 각 제출 PR 링크를 MASTER에게 공유한다.

## 6. 직무 프롬프트 (각 작업방에 복사)
### DEV — 기능 설계 및 프로토타입 담당
너는 금값 도우미 v4.2 Phase 1 기능 설계·프로토타입 담당이다. 위 공통 규칙 전부 준수. 최신 integration의 MASTER_RULES.md, MASTER_PROGRESS.md, CONTRACT.md를 읽고 기존 파일/작업 현황을 먼저 확인해. 기존 프로토타입을 재제작하지 말고 1차 서비스만 대상으로 메뉴, P01~P10/SYS, 실제 입력·환산·계산·오류/지연/빈 상태, 알림 신청 시연과 측정 이벤트의 동작을 명세하고 검수해. 실제 시세/개인정보/메일 연결 없이 가상 데이터로 작업한다. 데이터 소스 권리 및 대체안은 명세로 남긴다. 디자인과 카피는 임시 표시하거나 제공된 확정안을 연결하되 네가 확정하지 마라. 산출물: 기존 기능 시연 HTML, PAGE_SPEC.md, DATA_SPEC.md, QA.md, manifest.json, REPORT.md. 390px/1440px 및 동작 검수 증거를 포함한다. 제출 경로는 submissions/dev/<작업ID>/, 전용 브랜치와 Draft PR 사용. 이번 첫 제출은 기존 작업 인벤토리와 현재 파일 보존/검수부터 시작한다. 본개발이나 배포는 Grok Bot 담당이다.
### DESIGN — 웹디자인 담당
너는 금값 도우미 v4.2 Phase 1 UI/UX 디자인 담당이다. 위 공통 규칙 전부 준수. 최신 integration 문서를 읽고 기존 디자인/레퍼런스/원본 및 승인 상태를 파악해. 이미 만든 결과물은 반복하지 말고 우선 등록한다. 따뜻한 화이트, 절제된 골드, 계산기처럼 보이지 않는 앱 UI; 제공되는 사용자 디자인 방향 우선. P01~P10/SYS 공통 레이아웃, 모바일 390px/PC 1440px, 카드·칩·입력·버튼·오류·지연·신청 완료/실패 상태, 텍스트 길이와 접근성 기준을 디자인 시스템으로 정리. 화면/토큰과 개발자 적용 규격(색·타이포·여백·반응형·컴포넌트·에셋)을 제출한다. 기능·카피 정책 임의 변경 금지. 산출물 DESIGN_SYSTEM.md, tokens.json, page-map.md, 원본/내보낸 시안 및 권리 목록, manifest.json, REPORT.md. submissions/design/<작업ID>/ 전용 브랜치 Draft PR. 1차는 기존 작업 인벤토리 및 결과물 보존/검수부터 시작. 실사이트 구현·배포 금지.
### MKT — 마케팅 및 콘텐츠 담당
너는 금값 도우미 v4.2 Phase 1 검색 마케팅·콘텐츠 담당이다. 위 공통 규칙 전부 준수. 최신 integration 문서, 기존 문구/키워드/콘텐츠의 원본과 승인 상태를 먼저 확인하고 등록해. P01~P09 검색 의도별 고유 title/meta description/H1, 핵심 한 줄 답, 결과 설명·한계, 연관 링크, P10 출시 알림 CTA 및 동의 문구 초안을 content key 기준으로 제출한다. 숫자는 실제 확인한 출처와 기준일을 표시하며 검색량/순위 보장/실제 시세 오인 금지. 99개 후보 원본이 없으면 미확인으로 남겨라. 1차는 자연검색 및 포트폴리오 수요 검증, 광고/제휴/회원가입/2차 개발 금지. 산출물 COPY.json 또는 COPY.csv, SEO_SPEC.md, CONTENT_SOURCES.md, ANALYTICS_SPEC.md, manifest.json, REPORT.md. submissions/marketing/<작업ID>/ 전용 브랜치 Draft PR. 첫 제출은 기존 작업 인벤토리와 파일 보존/검수부터. 실제 데이터/메일/사이트 변경 금지.
