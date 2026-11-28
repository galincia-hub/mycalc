# Phase 1 수요 측정 명세 v1.0 (제안, 연결 없음)
목적: Google 자연검색 유입 → 결과 이용 → 출시 알림 관심 → 유효 신청을 분리 측정. CONTRACT 이벤트 이름 유지.

| event_name | 트리거 | component_id 예 | 중복 기준 |
|---|---|---|---|
| page_view | 해당 page_id 실제 방문 | header | 같은 탐색 재렌더 제외 |
| result_view | 유효한 계산/환산 결과 최초 표시 또는 입력 변경 후 새 결과 표시 | result_card | 동일 입력 재렌더 제외; KPI는 세션 단위 |
| related_click | 실제 관련 페이지 링크 클릭 | related_links | 동일 동작 중복 전송 방지 |
| portfolio_cta_view | CTA 실제 노출 (가시성 기준은 승인 후보: 50% 이상 1초) | portfolio_cta | 동일 페이지/세션 1회 |
| portfolio_cta_click | CTA 선택 | portfolio_cta | 이벤트 중복 방지, KPI 세션 중복 제거 |
| waitlist_submit_success | 서버 저장 성공 응답 확인 | waitlist_form | 중복 신청 성공으로 계수하지 않음 |
| waitlist_verified | 확인 절차 성공 (정책 승인 이후) | waitlist_form | 유효 신청 1건 |
| waitlist_withdrawal | 철회 처리 성공 (정책 승인 이후) | waitlist_form | 처리 완료 1건 |

공통 필드: page_id,event_name,event_time,source_category,component_id(해당 시),익명 session 식별(정책 승인 후). 관련 클릭 대상 page_id 추가 필요 시 계약 변경 제안만. PII(이메일/이름/토큰/원본 입력/자유 텍스트/전체 URL query) 분석 전송 금지. source_category는 Google organic/기타 organic/direct/referral 등 제한 값 제안; 분류 정의는 DEV·MASTER 승인 필요. 개인정보 정책 승인 전 실제 세션 식별 및 수집 금지. 가상 이벤트는 운영 KPI와 혼합 금지.

## KPI 정의
| 지표 | 분자 / 분모 |
|---|---|
| Google 자연검색 | GSC 클릭·노출·CTR=클릭/노출, 페이지별 집계. GA 등 방문 세션과 동일하지 않음 |
| 결과 이용률 | result_view가 있는 P03~P07 세션 / 해당 페이지 방문 세션; P02 단순 조회 별도 |
| 관련 클릭률 | related_click 세션 / 해당 페이지 방문 세션 |
| 포트폴리오 관심률 | CTA click 세션 / CTA view 세션 (동일 기간/페이지, 실제 노출 분모) |
| 알림 신청 전환율 | 저장 성공 세션 / P10 방문 세션 |
| 확인 전환율 | 확인된 유효 신청 / 중복 제외 저장 성공 신청 (동일 신청 코호트) |
| 철회율 | 철회된 유효 신청 / 해당 코호트 확인 신청 |

봇·내부·테스트 제외, 세션/신청 중복 제외, 0 분모는 N/A. 기간은 KST 일/주 집계. 최초 2주 동안 기준선 관찰 후 가설/실험 검토(목표 수치 미확정). 클릭은 관심, 접수는 신청, 확인은 유효 수요이며 실제 자산 등록/회원 전환으로 해석하지 않는다. 출시 알림 신청·철회·확인 처리는 별도 안전한 서버 정책이 확정된 이후에만 실제로 가능하다.

## 검수 케이스 (DEV 실행 요청, 미실시)
1. 단순 방문/유효 결과/입력 오류 구별. 2. 노출 전 CTA view 금지, 클릭 중복 제거. 3. 실패·중복 신청 success 금지. 4. 확인/철회 분리. 5. 이메일 및 입력 데이터가 로그/분석으로 전달되지 않는지 확인. 6. 가상 이벤트 및 내부/봇 제외. 실제 이벤트 SDK, 이메일 수집·발송, 서비스 배포 없음.
