# Phase 1 page map — CONTRACT v0.3 / p01-r02
모든 route 기존 후보 유지. 실제 연결/변경 없음. 모든 페이지 header/footer 공통. 정적 시안의 클릭·입력·이벤트 구현은 DEV 책임.
|page_id|route 후보|메뉴|구성|390px|1440px|
|---|---|---|---|---|---|
|P01|/gold/|홈|price_summary, choice_chip, related_links, portfolio_cta; 상황별 타일|[보기](screens/p01-390.svg)|[보기](screens/p01-1440.svg)|
|P02|/gold/price/|금시세|price_summary, choice_chip, related_links, portfolio_cta; 1돈/1g, 고객 방향|[보기](screens/p02-390.svg)|[보기](screens/p02-1440.svg)|
|P03|/gold/weight/|금값 확인|choice_chip, quantity_control 후보, result_card, related_links, portfolio_cta|[보기](screens/p03-390.svg)|[보기](screens/p03-1440.svg)|
|P04|/gold/dol-ring/|금값 확인|choice_chip, quantity_control, result_card, related_links, portfolio_cta|[보기](screens/p04-390.svg)|[보기](screens/p04-1440.svg)|
|P05|/gold/18k/|금값 확인|P04 공통 입력·이론가 상태|[보기](screens/p05-390.svg)|[보기](screens/p05-1440.svg)|
|P06|/gold/14k/|금값 확인|P04 공통 입력·585 이론가 상태|[보기](screens/p06-390.svg)|[보기](screens/p06-1440.svg)|
|P07|/gold/jewelry/|금값 확인|P04 공통 + 제품 종류, 비금속 제외|[보기](screens/p07-390.svg)|[보기](screens/p07-1440.svg)|
|P08|/gold/buy-sell/|금시세|price_summary, result_card, related_links, portfolio_cta|[보기](screens/p08-390.svg)|[보기](screens/p08-1440.svg)|
|P09|/gold/sell-guide/|판매 안내|체크리스트, related_links, portfolio_cta|[보기](screens/p09-390.svg)|[보기](screens/p09-1440.svg)|
|P10|/gold/my-gold/|내 금 관리|waitlist_form, related_links, footer; 실제 제출 비활성|[보기](screens/p10-390.svg)|[보기](screens/p10-1440.svg)|
|SYS|/gold/privacy/|하단 안내|정책 미확정 안내, related_links, footer|[보기](screens/sys-390.svg)|[보기](screens/sys-1440.svg)|
핵심 검수 P01/P02/P04/P09/P10, 나머지는 공통 템플릿 변형. P01~P09 검색 후보; P10/SYS noindex 후보. P03 한 돈 프리셋 정적 예시, 자유 입력/역환산 DEV 연결 검수 대상. P10 실제 신청/성공/확인 비활성. P01~P09 portfolio_cta는 P10. 연관링크 label/target/order는 copy-binding.json 및 #9 LINK_MAP. [상태 390](screens/states-390.svg) / [상태 1440](screens/states-1440.svg). 내부 상태 식별자 보드는 QA 전용.
