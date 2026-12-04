# 금값 도우미 구글 로그인 설정 (2026-11-29 확인)

근거: [Supabase 구글 로그인 문서](https://supabase.com/docs/guides/auth/social-login/auth-google), Google 도움말 [브랜딩](https://support.google.com/cloud/answer/15549049) · [대상(Audience)](https://support.google.com/cloud/answer/15549945) · [인증 요건](https://support.google.com/cloud/answer/13464321).

## 1. 구글 클라우드 (이사님 구글 계정 필요)
| 순서 | 화면 | 넣을 값 |
|:-:|:--|:--|
| 1 | [개요](https://console.cloud.google.com/auth/overview) | 프로젝트 선택(없으면 새로 만들기) → 시작하기 |
| 2 | [브랜딩](https://console.cloud.google.com/auth/branding) | 앱 이름 `금값 도우미`, 사용자 지원 이메일(로그인한 계정 또는 그 계정이 관리하는 그룹만 선택 가능), 홈페이지 `https://mycalc.co.kr/gold/`, 개인정보처리방침 `https://mycalc.co.kr/gold/privacy/`, 승인된 도메인 `mycalc.co.kr` (리디렉션 URI의 `supabase.co`는 콘솔이 요구할 때만 추가), 개발자 연락처 이메일 |
| 3 | [대상](https://console.cloud.google.com/auth/audience) | 사용자 유형 **외부(External)**. 게시 상태는 '테스트'여도 기본 범위만 쓰면 누구나 경고 없이 로그인됨(Google 문서). 정식 공개 때 '앱 게시' 권장 |
| 4 | [데이터 액세스](https://console.cloud.google.com/auth/scopes) | `openid`(직접 추가), `.../auth/userinfo.email`, `.../auth/userinfo.profile` 세 개만. 더 넣지 않기 |
| 5 | [클라이언트](https://console.cloud.google.com/auth/clients) | 클라이언트 만들기 → 유형 **웹 애플리케이션** |
| | 승인된 JavaScript 원본 | `https://mycalc.co.kr` , `https://deploy-preview-17--mycalckr.netlify.app` |
| | 승인된 리디렉션 URI | `https://wblffwhxaqxtqjccmwig.supabase.co/auth/v1/callback` (이것 하나) |
| 6 | 만들기 완료 창 | **클라이언트 ID와 클라이언트 보안 비밀번호** 복사(비밀번호는 저장소·채팅에 올리지 않기) |

**브랜드 인증이 필요한가:** 기본 범위(openid·email·profile)만 쓰면 로그인 자체에는 인증이 필요 없음. 다만 외부·게시 상태에서 동의 화면에 앱 이름·로고를 띄우려면 브랜드 인증이 필요하고, 인증 전에는 도메인만 보임(지금 구조에서는 `wblffwhxaqxtqjccmwig.supabase.co`). 브랜드 인증을 하려면 `mycalc.co.kr`을 Google Search Console에서 소유 확인해야 하고, 홈페이지에 개인정보처리방침 링크가 있어야 함. 결과는 보통 몇 분, 추가 심사 시 영업일 며칠.

## 2. Supabase (대시보드)
[Auth → Providers](https://supabase.com/dashboard/project/wblffwhxaqxtqjccmwig/auth/providers) → **Google** 켜기 → Client IDs에 클라이언트 ID, Client Secret에 보안 비밀번호 → 저장. 같은 화면의 Callback URL이 위 리디렉션 URI와 같은지 확인.

## 3. 코드 변경 없음
버튼은 페이지를 열 때 `GET https://wblffwhxaqxtqjccmwig.supabase.co/auth/v1/settings`(공개 키)의 `external.google` 값을 읽음. 2번 저장 직후 `true`가 되면 "구글 로그인 (준비 중)" → "구글로 계속하기"로 자동 전환(새로고침 필요). 로그인 후 돌아올 주소 `https://…/gold/my-gold/`는 Supabase 돌아올 주소 허용 목록에 있어야 함.

## 누가 하나
| 단계 | 이사님만 | 이사님 로그인 브라우저에서 대신 가능 |
|:--|:--|:--|
| 구글 계정 로그인·2단계 인증, 클라우드 약관 동의, 프로젝트 소유 계정 결정 | ✅ | |
| 사용자 지원 이메일 선택(로그인한 계정만 고를 수 있음) | ✅ 계정 결정 | 선택 클릭 |
| 브랜딩·대상·범위·클라이언트 입력(1~5) | | ✅ 위 값 그대로 |
| 클라이언트 보안 비밀번호를 Supabase에 붙여넣기 | 승인 필요(비밀값) | ✅ 승인 시 |
| Supabase Google 켜기(인증 설정 변경) | 승인 필요 | ✅ 승인 시 |
| (선택) Search Console 도메인 소유 확인 — DNS TXT 추가 | ✅ 도메인 관리 계정 | |
