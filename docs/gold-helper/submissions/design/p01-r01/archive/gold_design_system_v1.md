# 금값 도우미 — GDS v1.0 디자인 시스템 (승인 후보)
2026-11-28 | 서비스 v4.1 / Preview 02 | 모바일 390px / PC 1440px

## 근거 및 벤치마킹
기준 원본: gold_helper_v4_1_preview01.html, 실제 모바일 렌더링 gold_mobile_preview.png, 이전 작업 기록. 기존 5개 메뉴 및 10개 화면 유지.
- 토스 공식 TDS: https://tossmini-docs.toss.im/tds-mobile/ — typography, button, segmented control, list row, bottom sheet, BottomCTA. 공식 컴포넌트의 역할과 계층화 원칙을 참고. 특정 앱의 정확한 스타일 수치를 복제한 것이 아님.
- 뱅크샐러드: https://blog.banksalad.com/tech/building-brand-new-home-1/ — 공개된 자산 총액/목록/탭 UI 사례. 과거 공개 화면이므로 현재 최신 앱 전체를 의미하지 않음.
- 금방금방: https://apps.apple.com/kr/app/id1575200660 — 간편 감정, 금 자산 등록 경험. 실제 매매·인출은 제외.
- 한국금거래소: https://play.google.com/store/apps/details?id=com.koreagoldx.app.v2 — 귀금속별 시세 구분.
- 금시세 계산기 - 오늘의 금값: https://apps.apple.com/kr/app/id6813239505 — 포트폴리오, 기간별 평가액, 선택적 백업, 비회원 사용. 직접 경쟁 사례.
- Pretendard: https://github.com/orioncactus/pretendard — OFL 1.1. 로컬 폰트 우선, 없으면 시스템 폰트. 현재 외부 폰트 네트워크 연결 없음.
- WCAG 2.2: https://www.w3.org/TR/WCAG22/ — 일반 본문 최소 대비 4.5:1 목표. 전체 인증 검수는 아직 하지 않음.

## GDS 토큰 (자체 결정, 승인 대기)
| 항목 | 값 |
|---|---|
| 주요 CTA / 강조 | #805B20 |
| CTA 눌림 | #694A18 |
| 선택 배경 | #F5EBDD |
| 페이지 / 카드 | #F5F5F2 / #FFFFFF |
| 본문 / 보조 | #20241F / #626960 |
| 경계 | #E5E6E0 |
| 상승 / 하락 | #B23A32 / #285F9B (부호 병행) |
| 가격 | 36/40px (모바일/PC), 750, tabular nums |
| H1 / H2 | 26/32px · 20/22px, 750/700 |
| 홈 H1 | 23/24px, 750 (콤팩트 예외) |
| H3 / 본문 / 보조 / 라벨 | 18/16/14/12px |
| 간격 | 4/8/12/16/20/24/32px |
| 카드 / 기본 버튼 / 칩 radius | 20/14/12px |
| 주요 버튼 / 칩 / 스테퍼 / 목록 | 최소 56/44/48/68px |
| 모바일 / PC | 좌우 20px / 컨테이너 1120px |

대비 검산: gold/white 6.11:1, gold/pale 5.18:1, muted/bg 5.18:1, ink/white 15.75:1, up/white 5.93:1, down/white 6.56:1. 모든 컴포넌트 상태의 WCAG 충족을 보증하지 않음.

## 컴포넌트와 사용 규칙
| 컴포넌트 | 적용 및 원칙 | 상태 |
|---|---|---|
| Price card | 큰 금액, 시세 종류, 기준 중량, 예시 라벨 | 적용 |
| Segmented control | 살 때/팔 때 양자 선택 | 적용 |
| Choice chip | 순도/중량/수량/기간 선택, 선택 테두리 및 aria-pressed | 적용 |
| CTA | 행동을 나타내는 문구, 주요 행동 1개 원칙, 보조 액션 약한 색 | 적용 |
| Asset row | 아이콘, 이름, 순도/중량, 평가 금액, 상세 이동 | 적용 |
| Situation tile | 상황형 문구, 설명, 선형 아이콘 | 적용 |
| Stepper / input | 프리셋 우선, 직접 입력은 보조 | 적용 |
| Chart | 골드 선, 기간 칩, 가상 추세 구분, 상승/하락 부호 | 기존 유지 |
| Navigation | 5탭 유지; 현재 위치 색/굵기/aria-current | 적용 |
| Toast / empty state | 상태 안내 및 다음 행동 | 적용 |
| Bottom sheet | 짧은 선택을 화면 하단에서 수행 | 갤러리 시연, 제품 미적용 |
| Bottom CTA | 편집 화면 주요 행동 고정, 안전영역과 겹치지 않도록 | 후속 검수 후보 |
| Confirm dialog | 자산 삭제·취소의 공통 모달 | 제품은 기존 브라우저 확인 유지 |
| Skeleton / error / offline | 실제 시세 데이터 연결 전에 설계 | 후속 후보 |

## 화면 적용
홈 소개 문구 축소, 과한 골드 장식 제거, 5열 시세 스트립 모바일 3열로 개선, 1차 CTA 자산 등록·시세 상세는 보조 행동, 상황 카드 유지. 모든 화면에 공통 스타일 적용. 기존 금액 계산, 저장, 가상 가입, 자산 관리, 기간 차트 로직 및 콘텐츠 보존. PC 레이아웃 별도 검수 필요. 실제 99개 콘텐츠 원본과 대조 보류.

## 승인 기준
390px에서 주요 화면 가로 넘침 없음, 1440px에서 콘텐츠 배치 확인, 금액/기준/예시 식별 가능, 선택·삭제·등록·기간 이동 검수. 실제 휴대전화의 서체/안전영역/재접속 검수, 키보드·스크린리더·200% 확대 추가 검수 필요. 디자인 시스템 v1.0 승인 전 본개발 금지.

## 결과물
- gold_design_system_v1.html (독립형 컴포넌트 갤러리, 버튼 및 선택 시연)
- gold_design_tokens_v1.css (Preview 01 위에 적용하는 토큰·공통 스타일 패치)
- gold_helper_v4_1_preview02.html (기존 프로토타입 기반 디자인 반영)
- gold_gds_mobile_home.png, gold_gds_mobile_check.png, gold_gds_mobile_portfolio.png, gold_gds_desktop_home.png