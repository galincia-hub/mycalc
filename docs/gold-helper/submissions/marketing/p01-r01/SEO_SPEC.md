# Phase 1 SEO 명세 v1.0 (검수 후보)
기준 2026-11-28 KST / CONTRACT v0.1 / 페이지 및 경로 후보 유지. 검색량과 순위는 미검증이며 본 문서는 Google 순위 보장 또는 출시 지시가 아니다.

## 페이지별 검색 의도
| ID | 경로 후보 | 대표 키워드 | 의도 | 보조 키워드 | 연관 page_id | 색인 후보 |
|---|---|---|---|---|---|---|
| P01 | /gold/ | 금값 도우미 | 내 금값 확인 | 금값, 내 금값 | P02,P04,P07 | 승인 후 후보 |
| P02 | /gold/price/ | 오늘 금시세 | 현재 고시가 확인 | 금 한 돈 가격, 오늘 금값, 순금 1g | P03,P05,P06,P08 | 승인 후 후보 |
| P03 | /gold/weight/ | 금 한 돈 몇 g | 단위 환산 | 1돈 g, 반돈 g, 돈 그램 변환 | P02,P04,P07 | 승인 후 후보 |
| P04 | /gold/dol-ring/ | 돌반지 팔 때 가격 | 제품별 매입 추정 | 돌반지 한돈 가격, 돌반지 3개 팔기 | P03,P07,P09 | 승인 후 후보 |
| P05 | /gold/18k/ | 18K 금시세 | 순도별 매입 추정 | 18K 팔때 시세, 18K 한돈 | P06,P07,P08 | 승인 후 후보 |
| P06 | /gold/14k/ | 14K 금시세 | 순도별 매입 추정 | 14K 팔때 시세, 14K 한돈 | P05,P07,P08 | 승인 후 후보 |
| P07 | /gold/jewelry/ | 금목걸이 팔기 | 보유 장신구 매입 추정 | 금반지 팔기, 금팔찌 매입가 | P05,P06,P09 | 승인 후 후보 |
| P08 | /gold/buy-sell/ | 금 살때 팔때 차이 | 차이 원인 이해 | 금 매입가 판매가 차이 | P02,P07,P09 | 승인 후 후보 |
| P09 | /gold/sell-guide/ | 금은방 매입가격 | 판매 준비 및 견적 비교 | 금 팔 때 준비, 금은방 견적 | P02,P04,P07 | 승인 후 후보 |
| P10 | /gold/my-gold/ | 없음 | 출시 알림 관심 등록 | 없음 | P01,P07 | 초기 noindex 권고 |
| SYS | /gold/privacy/ | 없음 | 안내 | 없음 | P10 | 초기 noindex 권고 |
title/meta/H1/한 줄 답/CTA는 COPY.json을 정본 후보로 참조. P01은 브랜드·상황 탐색, P02는 시세 질의에 집중해 중복 최소화. P05/P06은 순도별 직접 답, P07은 품목별 무게/순도 입력과 비교로 분리. P03은 환산이 목적이며 가격은 P02로 연결. P08은 가격 차이 이유, P09는 실제 견적 비교 준비에 집중. 각 페이지의 본문에는 결과 기준, 입력 방법, 한계, 관련 페이지를 포함한다. P10은 검색 유입이 아니라 관심 등록 도착지. 99개 후보는 이 9개 페이지와 동일한 목록으로 간주하지 않는다.

## 경쟁 콘텐츠 관찰 (2026-11-28 공개 웹 확인, 순위 및 트래픽 미확인)
- https://www.exgold.co.kr/: 순도별 살 때/팔 때 시세 표 관찰. P02/P05/P06은 방향·시각·단위를 분명히 하고 상황별 결과로 연결.
- https://www.18kgoldprice.com/: 순도별 시세와 계산 기능 및 출처·고시 시각 안내가 이미 존재. 단순 계산만으로 차별화된다고 가정하지 않음.
- https://m.ssgold.co.kr/shopinfo/faq.html: FAQ에서 돈/g 및 순도 설명 확인. P03은 간단한 환산 결과, P04/P07은 실제 제품 상황 중심.
- https://open.krx.co.kr/contents/OPN/01/01050206/OPN01050206.jsp: 금 현물시장 공식 안내. 소매 귀금속 가격과 거래소 가격 혼동 금지.
- P04/P07/P08/P09의 쿼리별 SERP 상위 10개 전수조사·검색량·경쟁도는 미실시. 표의 키워드는 기존 조사 기반 의도 가설.

## 출시 전 SEO 검수 요청 (DEV/MASTER, 적용 금지)
- 고유한 title/meta/H1 및 본문을 초기 HTML에서 읽을 수 있도록 제공. 실제 검색 결과 제목·설명은 Google이 선택할 수 있다.
- 각 고유 공개 경로의 canonical, 정상 HTTP 200, 모바일 가독성, 의미 있는 내부 a href 링크 검수. 동일/유사 URL에 canonical 제안; P10/SYS noindex 별도 검토.
- 검수본은 색인하지 않으며 noindex는 접근 통제가 아니다. 운영 sitemap/index/robots 변경은 승인 이후 Grok 담당.
- 고시 출처·시각·조건 미확보 시 가격 노출 중단. 자동 생성된 얇은 중복 페이지 및 시세 키워드 반복 금지.
- GSC에서 페이지/검색어별 노출·클릭·CTR·색인 상태를 출시 후 관찰. 성과 예측치 없음.
근거: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
https://developers.google.com/search/docs/appearance/title-link
https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
