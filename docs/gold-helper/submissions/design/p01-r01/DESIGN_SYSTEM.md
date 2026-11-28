# 금값 도우미 DESIGN — GDS 후보 / Phase 1 인수본
2026-11-28 KST | WP-2 | p01-r01 | v4.2 Phase 1 | REVIEW 전 초안
기준: [MASTER_RULES](../../../MASTER_RULES.md), [MASTER_PROGRESS](../../../MASTER_PROGRESS.md), [CONTRACT](../../../CONTRACT.md) v0.1.
## 승인 상태 및 범위
- 사용자 확정: 토스/뱅크샐러드 혼합을 모티브로 세 가지 비교 시안 제작. A/B/C 중 최종 선택 없음. B 홈+A 기능+C 포트폴리오는 담당자의 제안일 뿐이다.
- 따뜻한 화이트와 절제된 골드, 계산기처럼 보이지 않는 카드·칩 중심, 한 줄 답, 다음 클릭, 모바일 우선. 기존 v4.1 GDS v1.0 수치들은 미승인 후보로 보존한다.
- 최신 MASTER 기준 1차: 검색 유입 및 내 금 관리 출시 알림 수요 확인. 실제 회원/자산 등록·저장/포트폴리오/투자분석/2·3차 화면 신규 제작 금지. 기존 시안은 삭제하지 않고 역사 자료로 보존.
- 메뉴 및 page_id는 계약을 따른다. 기능, 카피, 데이터 스키마, route는 타 담당/MASTER 권한. 기존 예시 가격은 가상이며 운영 시세로 재사용 금지.
## 비교 시안 기록
|안|홈|자산 화면(보존만)|검수|
|---|---|---|---|
|A|큰 가격, 단순 전환, 상황 카드|기간 차트와 목록|총액과 항목 합산 불일치; 5열 가격 좁음|
|B|카드형, 기간별 변동, 등록 유도|차트와 보유목록, 인사이트|금색 장식 과다; 가격·중량 관계 불일치 가능; Phase 1 전환 문구 수정 필요|
|C|시세 및 자산 요약 중심|배분 도넛, 기간차트, 목록|실시간 표기 및 기간/수익률·배분 데이터 불일치; 실제 포트폴리오는 2차|
이미지 생성 시안은 정적 목업, 390px 검수 증거 또는 실제 데이터로 간주하지 않음. 비교 시안의 이미지 사용권은 공개 등록 전 확인.
## 토큰 후보
tokens.json이 기계 판독 후보. 기존 GDS 수치 기반이며 미승인. 390px: 좌우 20px, 1열 기본, 상황 타일 2열, 좁은 가격표는 3열 또는 행으로 분리. 1440px: max 1120px 중앙, 필요한 경우 2열, 좌우 여백 24px 이상. breakpoint 760px은 기존 후보. 페이지 H1 26/32px, H2 20/22px, H3 18px, 본문 16px, 보조 14px, 라벨 12px, 가격 36/40px, 숫자 tabular. 시스템 폰트 fallback; Pretendard 라이선스 확인 및 파일 배포는 별도. 4px 간격, 카드 radius20, 버튼14, 칩12. CTA56px, 선택44px, 스테퍼48px, 목록68px. 메인 색상 #805B20, warm white 배경, 상승/하락에 부호와 텍스트 병기. 그라데이션·과도한 그림자 지양.
## 컴포넌트 계약 (Phase 1 후보)
|component_id|규칙|상태|
|---|---|---|
|header|브랜드/현재 메뉴, 모바일 터치 영역 44px 이상, PC 동일 메뉴|default/selected|
|price_summary|금액·순도·단위·방향·출처 및 기준시각, demo와 실제 구분|default/loading/stale/empty/error|
|choice_chip|살/팔, 순도, 단위 등; 색 외 테두리/텍스트, aria-pressed|default/selected/disabled|
|quantity_control|양수 중량·양의 정수 수량; 직접 입력과 프리셋, 오류는 해당 필드 가까이|default/disabled/error|
|result_card|한 줄 답, 금액과 근거/범위/한계; 이론값은 매입가와 구분|default/loading/empty/stale/error|
|related_links|카피 담당 확정 문구, 현재 상황에서 다음 행동|default/disabled|
|portfolio_cta|1차에는 내 금 관리 출시 알림으로 연결; 실제 등록/회원 CTA 금지|default/disabled|
|waitlist_form|P10 시연만, 라벨·동의·오류·중복 상태 자리; 실제 입력 저장/발송 금지|default/disabled/loading/error/success|
|footer|SYS 안내 및 출처/면책 연결|default|
|chart (후보)|P02 시세 흐름이 MASTER/DEV에서 승인되는 경우만; 기간, 단위, 출처, 텍스트 요약, 빈/지연 표시. 개인 자산 차트 제외|default/loading/empty/stale/error|
기본 ID 이외 chart는 계약 확장 제안이며 임의 확정하지 않는다. page_id + component_id + state로 연결.
## 상태·접근성 명세 후보
- default: 금액/기준시각/방향이 읽히고 주요 행동 하나. selected: 색뿐 아니라 글자/테두리/선택 상태. disabled: 사유 보조 설명, 클릭 차단, 명확한 대비.
- loading: 자리 크기를 유지한 skeleton 또는 텍스트, 중복 제출 방지, 모션 감소 설정 준수. empty/unavailable: 0원으로 대체하지 않고 데이터 없음과 가능한 다음 행동. stale: 마지막 기준시각과 지연 명시, 오래된 값을 신선한 값처럼 표시 금지. error: 원인/재시도 위치, 입력값 유지 가능 여부는 DEV 계약에 따름. success: 시연 완료 표시, 실제 신청 저장/확인과 구분. 마케팅 문구는 content key 자리만 지정.
- 390/1440 검수, 키보드 포커스 2px 후보, 레이블과 오류 연결, 확대 200% 및 스크린리더, 모바일 safe area. 상태를 색만으로 전달하지 않음. 가격 자리수 증가와 줄바꿈, 기준시각·출처 긴 문자열, 작은 글씨 대비 확인. 오류/지연/success 시안 실제 제작은 다음 라운드(Phase 1 한정).
- 기존 GDS 대비 검산 기록: gold/white 6.11:1, gold/pale 5.18:1, muted/bg 5.18:1, ink/white 15.75:1, up/white 5.93:1, down/white 6.56:1. 전 상태 WCAG 준수 인증 아님.
## 승인 게이트
1. MASTER가 A/B/C 혹은 혼합 방향 선택 결과와 토큰 후보를 확정.
2. DEV/MKT와 P01~P10/SYS 계약 일치 확인. 특히 P10 알림 시연, data.demo/stale/unavailable, 카피 키와 개인정보 안내.
3. 390/1440에서 Phase 1 전 화면 및 상태별 디자인 검수. 권리 확인된 에셋만 사용. 이후 MASTER 승인 및 Grok Bot/Orca 이관. 이번 작업은 디자인 인벤토리와 명세 후보만 제출한다.
