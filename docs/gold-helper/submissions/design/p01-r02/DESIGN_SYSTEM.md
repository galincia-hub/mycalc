# 금값 도우미 — GDS v1.1 Phase 1 최종 디자인 후보
WP-2 p01-r02 | v4.2 Phase 1 | MASTER 승인 대기 | 2026-11-28 KST
기준 [규칙](../../../MASTER_RULES.md), [진행](../../../MASTER_PROGRESS.md), [계약 v0.3](../../../CONTRACT.md), [R01](../p01-r01/DESIGN_SYSTEM.md).
## 1. 선택 결과
B안 균형형 카드 기본+A안 큰 금액/단순 칩 UX. C안 개인 자산 대시보드는 기존 원본 보존, 2차만. 후보 1개 선정, 신규 방향 탐색 없음. 과도한 골드/그라데이션/실시간 오인/합계 오류 배제. v4.1 원본·99개/20개 보존; Phase 1 계약 범위만. 실제 포트폴리오/회원/투자분석/차트 추가 없음.
## 2. 적용 규격
tokens.json 정본 후보. 기존 색·타이포·모서리·간격 유지: 배경 #F5F5F2, 카드 #FFFFFF, 본문 #20241F, 보조 #626960, 주행동 #805B20, 선택 #F5EBDD, 선 #E5E6E0, 상승 #B23A32/하락 #285F9B. 4px 간격, 카드20/버튼14/칩12, CTA 최소56·칩44·입력/스테퍼48·목록68px. 390px 좌우20(본문350), 1440px 중앙1120(주720+gap24+보조376), 모바일1열·상황타일2열, PC2열, breakpoint760. 헤더64, 모바일 하단 탭80(안전영역 추가, 구현 시 sticky; SVG는 전체 스크롤 끝). CTA 긴 카피 줄바꿈·높이 자동 증가. 본문16/보조14/라벨12/H1 26·32/H2 20·22/가격36·40, 숫자 tabular. Pretendard 우선, Noto Sans CJK KR/system fallback. SVG 줄간격 약1.48, 실제 CSS는 tokens 기준 DEV QA 필요.
## 3. 컴포넌트
|component_id|시각/상태 및 연결|
|---|---|
|header|계약 메뉴 5개, 선택 텍스트/밑줄, aria-current|
|price_summary|방향/단위/순도/가격/출처/시각/demo, loading/stale/empty/error; 값 없음 0원 금지|
|choice_chip|44px, 선택 배경+테두리/텍스트, aria-pressed, disabled|
|quantity_control|48px, 중량 양수/수량 양의 정수, 입력 라벨/오류 연결|
|result_card|한 줄 답·가상/이론가/한계, 긴 금액 줄바꿈, loading/stale/empty/error; 이론가 실제 매입가 아님|
|related_links|LINK_MAP label/순서/대상, page_id 비노출, 충분한 터치 영역|
|portfolio_cta|P01~P09에서 P10 출시 알림 안내, 실제 회원/자산 등록 아님|
|waitlist_form|입력/동의/개인정보 링크/버튼, demo 안내; disabled/loading/error/demo success, 실제 신청/확인 비활성|
|footer|SYS 연결|
상태 보드 8개: loading skeleton, stale, empty, 입력 error, 이론가, disabled, 신청 error 시연, demo success. 로딩 중 중복 행동 방지, 비활성 사유 표시, 오류 재시도 안내는 DEV/계약 조건에 따라 연결. 실제 서버 저장 waitlist.success와 이메일 확인 waitlist.verified는 승인 전 금지, demo_success만 시연. 색만으로 선택/오류/성공 구분 금지. focus2px offset3, 최소 터치44, labels/aria-live/role=alert/reduced motion DEV 적용·검수. 공개 시세 차트 보류.
## 4. 카피 및 데이터
PR #8 보존; 작업 중 #9 통합되어 계약 v0.3 최신 COPY/LINK_MAP 적용. 135개 원본 중 시각 사용 93개 고유 키. SEO 및 실제 성공/확인 등 비표시 키 삭제 없음. 화면별 키/크기 screen-index.json, 대상/순서/원본 SHA copy-binding.json. CTA·H1·답변·면책·상태 문구는 MKT 키 사용. 기능 레이블·섹션 제목은 디자인 표시이며 MKT 확인 필요. 24K 시연 판매 600,000원/돈, 구매 680,000원/돈, 3.75g/돈, 1g 구매 반올림. 돌반지 3개 1,800,000원; 18K/14K 시연 재료기준 600,000원에 75%/585 표시 가정(450,000/351,000원), 실제 매입가 아님. 시연 출처/시각 가상 표시, 실제 데이터 권리/출처 미확정이면 가격 숨김.
## 5. 검수 및 인계
[페이지](page-map.md) / [QA](QA.md) / [화면 인덱스](screen-index.json) / [권리](asset-rights.md). 실제 정적 SVG 24개(11 ID×2폭+상태 2개), 로컬 Chromium 렌더 기록 및 검수 원본 Git blob 해시 대조. 기능·스크린리더·기기 폰트·중간폭·200% 확대 미검수. render-source.js.txt는 정적 도형 원본, 웹사이트 코드 아님. MASTER 최종 승인 및 DEV/MKT 실제 연결 검수 대기.
