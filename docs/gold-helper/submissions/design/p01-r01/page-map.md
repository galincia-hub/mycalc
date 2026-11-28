# Phase 1 디자인 페이지 매핑 — CONTRACT v0.1
상태: 매핑 초안. 기존 v4.1 원본과 분리. route 후보 및 메뉴는 계약 그대로.
|page_id|route 후보|메뉴|시각 구성 후보 / 기존 대응|검수 상태|
|---|---|---|---|---|
|P01|/gold/|홈|header, price_summary, 상황 카드, portfolio_cta, footer; 기존 홈 시안 참고|Phase 1 재검수 대기|
|P02|/gold/price/|금시세|price_summary, choice_chip, related_links, portfolio_cta; 기존 금시세 참고|대기|
|P03|/gold/weight/|금값 확인|choice_chip, quantity_control, result_card, related_links, portfolio_cta; 기존 환산|대기|
|P04|/gold/dol-ring/|금값 확인|choice_chip, quantity_control, result_card, related_links, portfolio_cta; 기존 돌반지|대기|
|P05|/gold/18k/|금값 확인|price_summary, choice_chip, quantity_control, result_card, related_links, portfolio_cta; 기존 장신구 재사용 후보|대기|
|P06|/gold/14k/|금값 확인|P05 공통 패턴, 순도 및 데이터 차이만 반영|대기|
|P07|/gold/jewelry/|금값 확인|choice_chip, quantity_control, result_card, related_links, portfolio_cta|대기|
|P08|/gold/buy-sell/|금시세|price_summary, result_card, related_links, portfolio_cta; 매입/판매 비교 설명|대기|
|P09|/gold/sell-guide/|판매 안내|header, 체크리스트형 콘텐츠, related_links, portfolio_cta, footer|대기|
|P10|/gold/my-gold/|내 금 관리|header, waitlist_form, footer; 준비 중/알림 시연 (기존 실제 자산 기능 UI 대체가 아니라 1차 범위 제한)|별도 명세 필요|
|SYS|/gold/privacy/|하단 안내|header, 본문, footer|카피/개인정보 정책 대기|
P01~P09 검색 후보, P10/SYS 초기 noindex 권고(계약). noindex는 접근 통제가 아님.
모든 페이지는 390/1440 공통 검수 필요. 기존 5탭(홈/금시세/내 자산/금 이야기/거래 정보)은 역사 자료이며, 현재 메뉴는 위 계약 분류를 따른다. 카피 키 hero.h1, hero.answer, result.label, result.disclaimer, data.as_of, data.stale, data.unavailable, cta.portfolio, cta.related, waitlist.consent/success/error는 MKT/DEV/MASTER 협의용 자리로만 지정. 별도 마케팅 문구를 확정하지 않음.
