# Phase 1 공통 계약 v0.3 (MASTER 검수 기준, 세부 정책 초안)
기준: v4.2 상위 기획. 경로 및 실제 스키마는 기존 운영 URL 중복·데이터 권한 확인 후 확정. 현재 계약은 산출물 연결용이며 운영 DB 생성 지시가 아니다.

| page_id | route 후보 | 메뉴 | 역할 |
|---|---|---|---|
| P01 | /gold/ | 홈 | 시세 요약/상황 진입 |
| P02 | /gold/price/ | 금시세 | 살 때/팔 때, 기준시각 |
| P03 | /gold/weight/ | 금값 확인 | 돈/g 환산 |
| P04 | /gold/dol-ring/ | 금값 확인 | 돌반지 수량/순도/중량 |
| P05 | /gold/18k/ | 금값 확인 | 18K 기준가/추정 |
| P06 | /gold/14k/ | 금값 확인 | 14K 기준가/추정 |
| P07 | /gold/jewelry/ | 금값 확인 | 장신구 금값 |
| P08 | /gold/buy-sell/ | 금시세 | 살 때 팔 때 차이 |
| P09 | /gold/sell-guide/ | 판매 안내 | 판매 체크리스트 |
| P10 | /gold/my-gold/ | 내 금 관리 | 준비 중/이메일 알림 |
| SYS | /gold/privacy/ | 하단 안내 | 개인정보 처리 안내 |

P01~P09 검색 후보, P10/SYS 초기 noindex 권고. URL 확정 및 기존 페이지 연결은 출시 승인 이후. 디자인/마케팅/개발 모두 동일 page_id 사용. 99개/20개 기존 원본은 미확보, 임의 변경 금지.

## 콘텐츠 키
카피 레코드: page_id, content_key, text_ko, source_url, verified_at, status, note. 키 예: seo.title, seo.description, hero.h1, hero.answer, result.label, result.disclaimer, data.as_of, data.stale, data.unavailable, cta.portfolio, cta.related, waitlist.consent, waitlist.success, waitlist.error. 각 키는 page_id 안에서 유일. 동적 값은 {price_krw}, {weight_g}, {quantity}, {as_of_kst}처럼 명명하고 디자인/개발과 합의. 가격·시각 임의 고정 금지. 데이터 없는 상태에도 자연스러운 카피.

## 디자인 계약
page_id + component_id + state. 기본 컴포넌트: header, price_summary, choice_chip, quantity_control, result_card, related_links, portfolio_cta, waitlist_form, footer. 상태 default/selected/disabled/loading/empty/stale/error/success(적용되는 경우). tokens.json: color, typography, spacing, radius, breakpoint 등. 390px/1440px 검수. 실제 디자인 값은 디자인 담당 제출 후 MASTER 확정.

## 시세 데이터 계약 (논리)
provider, source_url, rights_status, rights_evidence_ref, as_of_kst, collected_at_kst, unit, purity, direction, price_krw, status, verified_at. direction: customer_buy/customer_sell. unit: don/g (1돈=3.75g). purity: 24K/18K/14K. status: demo/fresh/stale/unavailable. 실제 값과 가상값 구분. 18K/14K 고시가가 없으면 이론값으로 명시 또는 직접 기준가 입력; 24K×함량 계산을 실제 매입가로 표시하지 않는다. 보석 등 비금속 중량 제외, 양수 중량/정수 양수 수량, 내부 정밀도 유지 및 최종 원단위 반올림. 48시간 지연 상한은 제안이며 휴일 정책과 함께 확정. 이용권 미확보시 실제 가격 노출 중단. 운영 JSON 위치와 저장 방식은 이관 상세명세에서 결정.

## 수요 측정 계약 (논리)
page_view, result_view, related_click, portfolio_cta_view, portfolio_cta_click, waitlist_submit_success, waitlist_verified, waitlist_withdrawal. 공통: page_id, event_name, event_time, 익명 session 식별(정책 승인 후), source_category, component_id(해당시). 이메일/이름/토큰 등 PII 분석 전송 금지. 실제 화면 노출 세션을 CTA 분모로, 중복/내부/봇 제외. 클릭/제출/확인 구분. 저장 성공 시에만 success. 이메일 대기명단 별도 안전한 서버 저장, 동의·철회·삭제·확인/중복 정책은 출시 전 결정. 시연 데이터만, 실제 수집/송신 금지.

## 파일 제출 계약
manifest.json 필수 필드: role, task_id, base_commit, version, status, files 배열. 각 파일: path(제출 폴더 상대), type, page_ids, source_or_rights, validation_status. REPORT.md와 PR의 실제 HEAD SHA는 일치하도록 관리. MASTER가 승인본의 SHA를 release manifest에 고정한다. 계약 변경은 PR에서 제안, 승인 후 CONTRACT.md 버전 갱신.

## MASTER 2026-11-28 — 통합 시연 보완 (v0.2)
- PR #7 디자인 9개 및 PR #8 마케팅 6개 파일은 인수 후보로 통합 승인, 제품 출시 및 디자인/카피 최종 승인 아님. P01~P10/SYS와 기존 route 후보 유지. GDS 토큰 및 COPY.json은 통합 시연 기준 후보.
- 추가 카피 키 data.demo, result.theoretical, result.input_error, waitlist.email_label, waitlist.demo, waitlist.disabled를 시연용으로 승인. cta.related 내 Pxx는 고객 화면에 그대로 표시하지 말고 해당 링크에 연결한다. 실제 신청/저장/이메일 확인/시연 성공 상태를 구분한다. 개인정보 정책 및 실제 저장/발송 미승인.
- P02 공개 시세 차트는 필수 출시 범위에 새로 추가하지 않는다. 기존 개인 자산 차트 개선은 Phase 2 backlog에만 보존. P10은 준비 중 안내와 알림 신청, 개인 자산 등록·계산/차트/회원 기능 없음. 가상 평가액을 실제 자산 수익률처럼 표시하지 않는다.
- 제출 manifest status는 SUBMITTED로 정규화 권고(기존 후보 기록 보존); REPORT는 base SHA, PR 메타데이터는 실제 HEAD SHA 정본으로 사용(자기 커밋 SHA의 순환 참조 방지). 다음 제출부터 적용.

## MASTER 2026-11-28 — ROUND 02 통합 시연 카피 (v0.3)
- PR #9 (HEAD 417683792f0465b553d86f571e51aedbe7d07147, merge 41cd7cea9944b59ea0dd39b02fe5a30765bcde7b)의 p01-r02/COPY.json 135개 및 LINK_MAP.json을 통합 시연 기준 후보로 승인. p01-r01은 역사 원본 보존, SEO_SPEC/CONTENT_SOURCES/ANALYTICS_SPEC은 p01-r01 유지. page_id/route 및 8개 이벤트 변경 없음.
- data.source: 기존 provider 필드를 표시 변수 {provider}로 연결하고 승인된 실제 source_url과 고시 기준시각/단위/순도/방향 표시. 권리/출처/시각 미확인 실제 가격 숨김. demo 출처는 가상으로 명시. stale/unavailable 기존 계약 유지. 이론값은 실제 매입가가 아님을 결과 영역에서 명시.
- LINK_MAP의 label만 고객에게 노출, page_id는 내부 링크 대상으로만 사용. note/식별자 미노출. 기존 라우트 후보 유지.
- waitlist.demo_success는 시연에만, waitlist.success는 실제 서버 저장 성공에만, waitlist.verified는 실제 이메일 확인 성공에만 사용. 시연에서 실제 성공/확인 이벤트 발행 금지. 실제 정책 승인 전 실제 신청/확인 상태 비활성. 실제 수집/발송/운영 연결/배포 승인 아님.
- DEV와 DESIGN은 이 기준으로 Phase 1 390/1440 및 상태별 QA를 제출. 기존 인수본 덮어쓰기 금지. 출시 문구/시각 최종 승인 및 운영 데이터·권리 정책은 별도 게이트.
