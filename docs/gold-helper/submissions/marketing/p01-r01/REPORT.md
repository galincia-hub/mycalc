# [GH][MKT][p01-r01] 마케팅 인벤토리 및 Phase 1 콘텐츠 검수
- 담당: WP-3 MKT / 2026-11-28 KST
- 기준: gold-helper-integration @ ec9d84fbf3fe813cdf062633181a45c252a5f5ab; MASTER_RULES/MASTER_PROGRESS/CONTRACT 전부 열람.
- 작업 범위: 인벤토리, 기존 문구 보존·재사용, P01~P10/SYS 카피·SEO·출처·측정 초안. 상태: 제출 후보, MASTER 검수/승인 전.

## 기존 결과물 인벤토리
| 파일/버전 | 위치 및 열람 | 상태/조치 |
|---|---|---|
| gold_helper_MK01_brand_v1.0.md | 기존 대화 원본, 열람 완료 (file_000000005a2c82068103a489cc6a45ea) | MK01 1차 완료; 대표 및 홈 문구 재사용, 승인 전. 비공개 내부 평가·전략 원문은 대화 원본에 보존; 공개용 발췌만 제출 |
| 보완요청_프롬프트.md / v2 | 라이브러리 원문, 열람 완료 (file_00000000e33482069ab95f91e2284352) | 기존 키워드/상황/연관 클릭 조사 재사용; 원시 검색량 증거 미확보, 수치 재게시 금지 |
| gold_helper_v4_1_prototype.html | 기존 대화 원본, 카피 관련 함수/예시 열람 (file_000000009fc882069e8c126633f35d2f) | DEV 소관 참고; Phase 2/3 기능 카피 이연; 수정/복제하지 않음 |
| gold_helper_v4_1_progress_20261128.md | 기존 대화 원본, 열람 완료 (file_00000000e76c8206b7e33d08ed6f17f6) | 과거 시연 검수 이력 보존; 현재 계약과 구분 |
| 디자인 시스템 v1 | 라이브러리 검색에서 존재 확인, 전문 미열람 | DESIGN 소관, 재작성 없음 |
| 99개 콘텐츠, 20개 관리 항목, v4.1 패키지 5개 | 프로젝트/라이브러리 및 integration 탐색 | 원본 미확보, 대조 미완료 |
| 기존 MKT PR/제출 | integration 트리 및 base 대상 PR 목록 조회 | 확인 시점 없음 |

## 제출 파일
- [COPY.json](./COPY.json)
- [SEO_SPEC.md](./SEO_SPEC.md)
- [CONTENT_SOURCES.md](./CONTENT_SOURCES.md)
- [ANALYTICS_SPEC.md](./ANALYTICS_SPEC.md)
- [manifest.json](./manifest.json)
- [REPORT.md](./REPORT.md)
원본 삭제/덮어쓰기 없음. 신규 문서만 담당 경로에 추가. 공개 저장소에 적합한 신규 카피 및 출처, 계약 수준의 명세만 등록; 실제 이메일/계정/시세/내부 점수 없음. 기존 원본은 별도 대화/라이브러리에 보존하며 공개 PR에 전문을 복제하지 않음.

## 완료/변경/미결
- 완료: 126개 카피 레코드 / 11개 ID, P01~P09 검색 의도, P10 알림 초안, 8개 공통 이벤트 정의. MK01 후보 문구 재사용. 현재 출시 단계에 맞춰 회원·실제 자산등록 CTA를 출시 알림으로 제한 (기존 장기 기획 삭제 아님).
- 검수: JSON 직렬화, page_id 허용 목록/키 유일성 확인 (126/126), P01~P09 title/H1/description/hero.answer 및 관련 링크, P10 신청 상태, 가상·지연·미제공·이론값 구분 확인. 실제 화면 390/1440, 렌더링, 시세 권리, 이벤트 송수신, 검색 순위, 개인정보 정책은 미검수.
- MASTER 결정: 대표 슬로건·route·신규 보조 키(data.demo/result.theoretical/result.input_error/waitlist.email_label/waitlist.demo/waitlist.disabled), 동적 값 및 동의/보유기간/철회·확인 정책 승인. 공통 문서는 수정하지 않음.
- DEV 전달: 계약 키 바인딩/조건별 문구 및 가격 없을 때 금액 숨김, P10 비활성 기본, 측정 케이스 테스트. DESIGN 전달: 결과/출처/CTA 가독성 및 모바일 문구 길이·오류 상태 검수.
- 배포: repo 내 Netlify 설정/Actions 경로 미발견; 호스팅 대시보드의 자동 프리뷰 정책 확인 불가. 문서만 제출하며 공개 프리뷰 직접 생성·실행 금지, 배포 승인 없음.
- 다음: MASTER PR 검수 → 99개 원본 확보 → 검색 의도/경쟁 콘텐츠 추가 검수 → DEV/DESIGN 교차 연결. 실제 운영 변경/광고/발송/2·3차 개발 없음.

## MK 누적 진도 (상태는 제출자 평가)
| ID | 상태 |
|---|---|
| MK01 | 기존 1차 완료, 승인 대기 |
| MK02 | 고객 유형별 상세 분석 대기 |
| MK03 | Phase 1 카피 제출 후보 |
| MK04 | P01~P09 SEO 초안, 99개 원본/정량 검증 미결 |
| MK05 | Phase 1 출시 알림 메시지 초안; 회원/자산 전환은 2차 이연 |
| MK06 | 후속, 실제 자산 재방문 이연 |
| MK07 | 후속 |
| MK08 | 후속 |
| MK09 | Phase 1 측정 명세 초안 |
| MK10 | 후속, 수익화 미착수 |

상위 기획 64%, 본개발 0% 유지 (MASTER만 갱신). 자체 진척률 임의 산정 없음. 마케팅 제출 버전 v1.1.
HEAD SHA는 자기 자신을 포함한 파일에 고정하면 순환 참조가 되므로 제출 후 PR의 실제 head를 기준으로 검증하고 PR 본문/댓글에 기록. REPORT는 base SHA와 상대 파일 링크를 고정한다.
