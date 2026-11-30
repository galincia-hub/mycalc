# mycalc.co.kr — 작업 도구용 최소 안내 (Claude Code / Codex)

이 저장소는 공개 저장소입니다. 고객이 보는 화면과 코드만 둡니다.
기획·현황·우선순위·접속 정보 같은 내부 문서는 비공개 저장소 `galincia-hub/bot-worknotes`의
`newbiz/mycalc-docs/`에 있습니다(권한이 있는 작업자만 열람).

## 규칙
- 정적 HTML + Bootstrap 5 + Pretendard + 클라이언트 JS. UTF-8 필수.
- 디자인 규격은 `docs/DESIGN_RULES.md`. 새 페이지는 `tools/index.html` 스타일을 따릅니다.
- 방문 카운터는 `counter.html`의 스크립트를 그대로 씁니다. 키·토큰을 새 파일이나 문서에 복사하지 않습니다.
- 내부 문서(.md 기획·현황, 관리자 화면, 테스트 자료, DB 마이그레이션)를 이 저장소에 올리지 않습니다.
  `netlify.toml`이 배포 때 이런 파일을 빼지만, GitHub에서는 그대로 공개됩니다.
- 기존 계산기 JS 로직을 임의로 고치지 않습니다.
