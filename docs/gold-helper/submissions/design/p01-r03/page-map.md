# C안 CSS 적용 매핑 (Phase 1)
계약 v0.3의 ID/route/카피 유지. 기존 #11 페이지/상태 명세 보존.
|대상|CSS 클래스 및 표현|
|---|---|
|공통 헤더/메뉴|.app-header .brand .bottom-nav .nav-item; 계약 메뉴 5개|
|P01/P02/P08 시세|.card .market-head .hero-amount .switch .market-quotes .quote; 권리 없으면 기준가 입력 및 안내, 가상 숫자/그래프 미노출|
|P03~P07 결과/입력|.card .card-heading .hero-amount .switch .outline-button .primary-button; 기존 기능/오류/단위 유지, 입력·상태는 DEV 기존 계약에 색/여백 적용|
|P09 판매 안내|.card .guide .asset-icon .tiles .tile; 기존 체크리스트|
|P10 내 금 관리|.card .teaser .primary-button; 준비 중/승인된 모드의 알림·관심 CTA만|
|SYS|.card .muted .outline-button; 개인정보 정책 유지|
|Phase 2 참고만|.allocation .donut .trend-card .periods .asset-list .asset-row .gain-badge; 실제 화면 구현 금지|
