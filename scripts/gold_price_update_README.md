# 금 시세 자동 갱신

GitHub Actions가 평일 16:00 KST에 KB국민은행 금시세 표의 첫 행으로 `gold/data/price.json`을 갱신합니다. 네이버 증권 KRX 금 종가는 기존 마지막 거래일 이후의 행만 날짜순으로 `gold/data/history.json`에 추가합니다.

KB 매입가와 매도가를 각각 기존 값과 비교하고, 새 네이버 종가를 각각 직전 행과 비교합니다. 변동폭이 10%를 초과하거나 KB 기준일이 과거이거나 기존 마지막 거래일이 응답 범위에서 빠진 상태로 새 종가가 도착하면 실행을 실패 처리합니다. 두 응답의 접근, 파싱과 검증이 모두 끝난 뒤 임시 파일을 만들어 교체합니다. 가격이 같아도 KB 기준일이 새로 고시되면 기준일을 갱신합니다.

갱신 워크플로는 변경된 시세 파일만 `[auto] gold price`로 커밋합니다. 푸시 직전에 원격 브랜치가 실행 시작 시점과 같은지 확인합니다. PR 검증 워크플로는 읽기 권한으로 두 출처의 접근과 파싱을 확인하고 작업 트리 상태를 출력합니다.

저장소 루트에서 Python 3으로 실행합니다.

```sh
python3 scripts/gold_price_update.py --dry-run
python3 scripts/gold_price_update.py
python3 -m unittest discover -s scripts/tests -v
```

`--dry-run`은 실제 HTTP 상태와 파싱 결과를 출력합니다. 기본 실행은 이 체크아웃의 시세 파일을 갱신합니다. GitHub Actions 화면에서 `Update gold prices` 워크플로를 수동 실행할 때 `dry_run`을 선택하면 접근과 파싱만 확인합니다.
