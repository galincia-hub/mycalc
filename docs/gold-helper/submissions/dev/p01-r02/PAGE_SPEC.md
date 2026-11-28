# WP-1 Phase 1 기능 명세 v0.2
기준 CONTRACT v0.3 (작업 착수 v0.2) 및 MASTER_RULES, MASTER_PROGRESS. GDS/tokens와 COPY는 인수 승인된 시연 후보이며 출시 승인 아님. 기존 v4.1 카드·칩·단위환산 패턴을 Phase 1 계약으로 축소한 별도 HTML. 파일을 다운로드하여 로컬에서 열어 검토; 운영 URL/SEO/sitemap 변경 없음.
| ID | 경로 후보 | 기능 / 검수 |
|---|---|---|
| P01 | /gold/ | 24K 한 돈 고객 매입/판매 방향 전환, 상황 카드, 알림 CTA |
| P02 | /gold/price/ | 24K/18K/14K, 돈/g 기준가 및 기준시각, 결측 —; 18K/14K 구매가는 가상 미제공 |
| P03 | /gold/weight/ | 돈↔g 양방향, 프리셋·직접 중량, 시세 없어도 환산 |
| P04 | /gold/dol-ring/ | 순도/한 개 중량/동일 조건 수량, 고객 판매 추정. 서로 다른 반지는 각각 확인 |
| P05 | /gold/18k/ | 18K 고정, 돈/g·수량 선택, 직접 고시값 또는 명시된 이론값 |
| P06 | /gold/14k/ | P05 동일, 14K 고정 |
| P07 | /gold/jewelry/ | 반지/목걸이/팔찌, 순도와 금속중량/수량, 보석 제외 |
| P08 | /gold/buy-sell/ | 동일 출처·순도·중량의 살 때/팔 때 비교, 차액·한계 |
| P09 | /gold/sell-guide/ | 판매 체크리스트 선택, 매장별 조건 확인 |
| P10 | /gold/my-gold/ | 준비 중, 읽기 전용 고정 가상 이메일·동의·성공/실패/비활성 시연, 실제 수집/저장/메일 없음 |
| SYS | /gold/privacy/ | 정책 준비 중, 실제 수집 없음 |
페이지 ID는 hash 탐색으로 시연, 운영 URL 확정/서버 라우팅 금지. 상단/하단 메뉴 5개, P03 계열 그룹 및 P08 그룹 활성화. LINK_MAP.json의 label만 표시하고 page_id로 해당 화면 연결. 고유 title/meta/H1/hero.answer 및 시세/결과/CTA/동의는 COPY 키로 바인딩. 135개 레코드 모두 원본 그대로 HTML에 내장; 모든 레코드가 각 화면에서 동시에 노출되는 것은 아님. waitlist.success는 실제 서버 접수 문구라 예약, 시연은 waitlist.demo_success로 명시; waitlist.verified도 실제 확인 전용으로 예약. QA 및 입력 제어용 문구는 개발 임시 표현으로 MASTER/MKT 확정 필요. 입력 상한 10000(선택 단위), 수량 999는 시연 안전 한계 후보.
## 컴포넌트/디자인
header, price_summary, choice_chip, quantity_control, result_card, related_links, portfolio_cta, waitlist_form, footer. 해당 페이지 data-page-id, 컴포넌트 data-component-id, 주요 상태 data-state 및 aria-pressed, aria-live. 토큰 원본 내장 및 색/반경 연결, GDS 기준 760 breakpoint/1120 max width, 390 좌우 20 및 1열, 1440 2열, H1 26/32, 가격 36/40, CTA 56/칩 44/입력 48px. 이미지/외부 폰트 없음. 시연은 noindex,nofollow,noarchive, CSP로 network/form 차단. 접근통제는 아님. 검수용 상태 선택기는 출시 UI 제거 대상.
## 측정
CONTRACT/ANALYTICS_SPEC: page_view 실제 탐색, result_view 유효 입력 시(동일 결과 재렌더 억제), related_click 실제 링크, portfolio_cta_view 50% 가시성 1초 후보, portfolio_cta_click 선택. 메모리 내 가상 로그만, PII/세션 ID/전송 없음. waitlist_submit_success/verified/withdrawal은 실제 서버 결과가 전제되어 시연에서 발행하지 않음. success 시연은 접수/메일 완료가 아니다. 실제 중복·봇/내부 제외·분모·동의/철회/보유·삭제 정책은 출시 게이트.
## 바인딩 출처 고정
- integration 9828b80d3fcd5c33e42a9765ee3d9fbe6bde3820
- [GDS](../../design/p01-r01/DESIGN_SYSTEM.md), [tokens.json](../../design/p01-r01/tokens.json) blob 386c39e963bc3e1ef574b2a74b011460aeda8ca8
- [COPY.json](../../marketing/p01-r02/COPY.json) blob ba93a88b9dd6fb5d184195d7bd827b82a1052c26; [LINK_MAP.json](../../marketing/p01-r02/LINK_MAP.json) blob 22d183b82338d7047534383d126cacf5c912fc6c
- [CONTRACT v0.3](../../../CONTRACT.md) / 최신 integration 2e579a970d0eabab8fac61bab4ff9b8c2e289af2

ROUND02 추가: PR #9 병합이 작업 도중 이루어짐. data.source({provider}) 적용; P10 기본 disabled, QA에서 성공/실패를 명시적으로 선택. 실제 확인 상태와 이벤트 미발행.
