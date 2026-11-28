# [GH][MKT][p01-r02] ROUND 02 — 통합 문구 검수
- 담당 WP-3 / 기준 gold-helper-integration @ 9828b80d3fcd5c33e42a9765ee3d9fbe6bde3820 / 2026-11-28 KST
- MASTER_RULES, MASTER_PROGRESS, CONTRACT v0.2 열람. PR #8 인수 승인/병합 확인. DESIGN PR #7의 page-map 및 DESIGN_SYSTEM 열람; DEV 통합 시연 파일 미확보(현재 integration에 없음). 실제 화면 검수는 대기.
- 상태 SUBMITTED, 출시 승인 아님. 기존 p01-r01/COPY.json 및 ANALYTICS_SPEC.md 보존, 변경 없음. 이번 COPY.json은 승인 요청용 전체 스냅샷(승인 전 p01-r01 우선). LINK_MAP은 내부 매핑 보조 파일이며 공통 계약 변경 아님.

## 변경 요약
| 항목 | 변경 |
|---|---|
| cta.related | 11개 ID의 고객 문구에서 Pxx 제거; 기존 대상/순서/라벨 보존. LINK_MAP.json에 내부 ID 분리 |
| result.theoretical | P04~P07 4개 기존 문구에 실제 매입가 아님 명시 |
| data.source | 시세 관련 7개 ID 출처 표시용 신규 키 제안, 기존 provider/source_url 필드 사용 |
| waitlist.demo_success / waitlist.verified | P10 시연 성공 및 실제 이메일 확인 상태용 2개 신규 키 제안. 기존 waitlist.success 유지 |
| 나머지 | 기존 111개 레코드 그대로; SEO/이벤트/기능/디자인 변경 없음 |

## DEV/DESIGN 화면 연결 체크
- related_links: LINK_MAP의 각 label만 고객에게 보이고 page_id는 링크 대상 내부 매핑에만 사용. note/ID 노출 금지. 기존 라우트 계약 유지.
- waitlist_form: 현재 기본 disabled/준비 중, 가상 입력만 허용하는 시연에 waitlist.demo + waitlist.demo_success. 실제 이메일 입력/저장/송신 없음. 실제 정책 승인 이후 서버 저장 성공시에만 waitlist.success, 이메일 확인 성공시에만 waitlist.verified. 실패/중복은 success로 표현 금지. 실제 성공/확인 이벤트는 시연에서 발행하지 않음.
- price_summary/result_card: fresh는 가격·순도·단위·고객 살 때/팔 때·승인된 출처 링크·고시 기준시각(KST)을 함께 표시. data.as_of 기존 유지, as_of_kst를 한국시간 명시 가능한 값으로 표시, 수집시간과 혼동 금지. stale은 마지막 고시 기준시각+data.stale, 최신으로 표기 금지. 허용 지연 상한은 MASTER 확정 전 임의 적용 금지. unavailable은 data.unavailable 및 금액 숨김(0원/과거값 대체 금지). demo는 data.demo를 금액 가까이에, 실제 출처·현재 시각으로 오인 금지. 권리 미확보·출처/기준시각 미확인 실제 가격 노출 금지.
- 이론값: 직접 18K/14K 고시가와 구분; result.theoretical 전체 문구와 계산 기준/출처/기준시각을 함께 보이고 실제 매입가/예상 수령액으로 표기하지 않음. 보석 등 비금속 중량 제외. data.unavailable과 모순되는 이론값 노출 금지(승인된 기준가 있을 때만).
- P02 차트 추가 없음. P10 실제 포트폴리오/회원가입 없음. SYS 정책 확정 전 기존 안내 유지.
- 390/1440에서 긴 출처, 시각, 이론값 안내, 버튼/관련 링크 줄바꿈 및 가독성 확인 요청. 실제 화면 확인은 DEV 시연 제공 후.
- 분석: p01-r01/ANALYTICS_SPEC.md 그대로 유지. 8개 공통 이벤트 및 분모/PII 제외 기준 유지. 시연은 운영 지표와 분리, 실제 수집/메일 발송 금지.

## 검수
- 126개 원본 중 15개 텍스트 변경(관련 11, 이론값 4), 111개 완전 동일, 신규 후보 9개, 총 135개 고유키, 11 page_id 그대로. 필수 레코드 필드 및 링크 대상 확인. 실제 UI/이벤트 실행/데이터 권리/동의 정책 검증 미실시.
- MASTER 승인 필요: 신규 키 data.source, waitlist.demo_success, waitlist.verified 및 provider 표시 변수 합의. LINK_MAP은 연결 보조이며 기존 스키마/route 변경 없음. 이전 approved 인수본 대체는 MASTER 승인 이후만.
- 파일: [COPY.json](./COPY.json), [LINK_MAP.json](./LINK_MAP.json), [manifest.json](./manifest.json), [REPORT.md](./REPORT.md).
- 운영 master/서비스 코드/타 담당 파일/기존 승인본/배포 설정 미수정. 저장소에 자동 프리뷰 설정 파일 미발견, 호스팅 관리자 설정은 미확인. 공개 프리뷰 직접 생성·실행하지 않음.
- 다음: DEV/DESIGN 통합 시연 검수 대응만. 콘텐츠 대량 제작/SNS/광고/수익화 보류. MK01~10 기존 상태 유지, MK03 화면 적용 검수 2차 제출, MK09 기존 명세 유지. 마케팅 v1.2 통합 보완 후보, 전체 기획 64%/본개발 0%는 MASTER 기준 유지.
