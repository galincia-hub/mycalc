# WP-1 QA — 2026-11-28 KST / p01-r02
실제 GitHub 파일 blob ff64eb9e9bbb3adf243203bfa26aba2e70396551 (프로토타입 수정 커밋 93823d4f4e1c190f543b5bf781b96754afba63e0)을 재조회 후 inline JS를 추출해 DOM 모의 환경에서 실행했다. 실제 브라우저 레이아웃 시험과 동일하지 않다.
| 검수 항목 | 결과 | 증거 |
|---|---|---|
| COPY | PASS | 126/126 고유 page_id+content_key, 11개 페이지 title/H1, 미치환 동적 키 없음(초기 마크업) |
| P01~P10/SYS | PASS (함수 렌더링) | 모든 ID의 렌더 함수 호출 성공, 관련 링크 파싱 정상 |
| 환산 | PASS | 2돈 → 7.5g, 시세 없어도 환산 |
| 24K | PASS | 1돈×3개→1,800,000 가상 원 |
| 18K | PASS | 7.5g×1개→880,000 가상 원 |
| 14K 이론 | PASS | 1돈→351,000 가상 원, 이론 표시 |
| 순도/수량 오류 | PASS | unknown, 0개, 0 중량/소수 수량 계산 거절 |
| 결측/지연 | PASS | 결측 금액 미노출, stale 상태 표시 |
| P10 | PASS (모의 DOM 이벤트) | 가상 이메일 읽기 전용, 동의 전 비활성; 성공/실패/비활성 분기; 실제 신청 이벤트 없음 |
| 로그 | PASS (모의 DOM) | 28개 시연 이벤트, PII 및 waitlist_submit_success 없음 |
| noindex/CSP | 정적 확인 | noindex,nofollow,noarchive, connect-src none, form-action none |
| GDS 390/1440 | 규격 확인 | 760 breakpoint, 1120 max width, GDS 후보 CSS 일치. 실제 픽셀/넘침/터치 검수 아님 |
| 390px 실제 Chromium | BLOCKED | GitHub 원본 파일을 실행 환경으로 전송할 수 없음(직접 raw 다운로드 실패). 기존 v4.1 검수는 현재 증거 아님 |
| 1440px 실제 Chromium | BLOCKED | 동일 사유 |
| 가시성 50%/1초, 키보드·스크린리더·확대 | 미검수 | 실제 브라우저 필요 |
| 실제 API/DB/메일/운영 URL/SEO | 미실시 (금지) | 운영 연결 없음 |
브라우저 재현 절차: prototype.html을 로컬 다운로드하고 동일 파일로 390×844/1440×900에서 P01~P10/SYS 전 화면 접근, 메뉴 및 관련 링크, P03 단위와 수량/중량 오류, P04~P07 선택/직접입력, P02/P08 시세 결측/지연/오류, P10 동의 및 성공/실패/비활성, 콘솔 오류/가로 넘침/네트워크 및 로그 확인. qa-browser.py는 Playwright가 준비된 환경에서 수행할 검수 스크립트(미실행). MASTER 승인 조건: 양 폭 실제 검수 및 미결 보완. 본 제출은 기능 후보이지 최종 검수 완료가 아님.

## PR #9 / CONTRACT v0.3 보완 재검수
기준 integration 2e579a970d0eabab8fac61bab4ff9b8c2e289af2. 135/135 고유키, 11 ID의 LINK_MAP 연결 및 가상 공급자 카피, 직접/이론/결측/지연/미입력, P10 기본 비활성/승인 후보 demo_success/실패, 실제 성공/확인/철회 이벤트 미발행: 실제 제출 소스 JS 모의 DOM 재검수 24/24 PASS. 390/1440 실제 브라우저는 계속 BLOCKED; 이전 126개 검수 기록은 역사 이력. 새 QA 스크립트는 최신 카피에 맞게 수정하였으나 미실행.
