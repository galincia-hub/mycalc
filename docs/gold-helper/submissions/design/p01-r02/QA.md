# p01-r02 시각 QA
|항목|결과|
|---|---|
|390px 11페이지+상태|12/12 렌더|
|1440px 11페이지+상태|12/12 렌더|
|Chromium 글자폭/화면 경계 넘침|0/24 화면; getComputedTextLength/getBBox|
|크기/해시|qa-results.json, screen-index.json; tree SHA 대조 게이트|
|카피 키|93개 사용 키 COPY 존재|
|LINK_MAP|11 ID label/순서 일치|
|고객 Pxx 노출|없음; 상태보드는 QA 전용|
|정적 에셋|외부 이미지/스크립트/링크/전송 없음|
|실제 포트폴리오/자산 상세/신청|없음|
|기존 ZIP|16개 무결성 통과, 14개 공개 미등록|
Pretendard 미설치, Noto Sans CJK KR fallback. 전체 스크롤 SVG 로컬 Chromium 렌더, 대표/종합 시안 육안 검토. 실제 CSS/기기/키보드·스크린리더/중간폭/확대/입력·이벤트 검수 미실시.
## 색상 명암비 (sRGB, 일반 텍스트 목표 4.5:1)
- primary/surface: 6.11:1
- surface/primary: 6.11:1
- primary/selectedBackground: 5.18:1
- muted/background: 5.18:1
- muted/disabledBackground: 4.51:1
- text/surface: 15.75:1
- rise/surface: 5.93:1
- fall/surface: 6.56:1
전체 접근성 인증 아님. 외부 Netlify 자동 프리뷰 설정 미확인; 실행형 HTML/배포 설정 없음.
