"""Update the KB gold quote and append Naver KRX gold closes."""

import argparse
import json
import os
import re
import shutil
import sys
from datetime import date, datetime, time
from decimal import Decimal
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import URLError
from urllib.request import Request, urlopen

DATA_DIR = Path(__file__).resolve().parents[1] / "gold" / "data"
KB_URL = "https://obank.kbstar.com/quics?page=C023489"
NAVER_URL = "https://api.stock.naver.com/marketindex/metals/M04020000/prices?page=1&pageSize=30"
USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
NUMBER = r"(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)"


class KBTable(HTMLParser):
    def __init__(self):
        super().__init__()
        self.notice = None
        self.table = False
        self.finished = False
        self.effective_date = None
        self.headers = []
        self.first_row = None
        self.row = []
        self.cell = None

    def handle_starttag(self, tag, attrs):
        if self.finished:
            return
        if tag == "p" and not self.table:
            self.notice = []
        elif tag == "table" and dict(attrs).get("summary") == "조회 결과 보기":
            self.table = True
        elif self.table and tag == "tr":
            self.row = []
        elif self.table and tag in ("th", "td"):
            self.cell = []

    def handle_data(self, data):
        if self.notice is not None:
            self.notice.append(data)
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag == "p" and self.notice is not None:
            notice = "".join(self.notice).strip()
            if notice.startswith("고시기준일"):
                match = re.fullmatch(r"고시기준일\s*:\s*([0-9]{4}\.[0-9]{2}\.[0-9]{2})", notice)
                self.effective_date = match[1].replace(".", "-") if match else None
            self.notice = None
        elif self.table and tag in ("th", "td") and self.cell is not None:
            value = "".join(self.cell).strip()
            if tag == "th":
                self.headers.append(value)
            else:
                self.row.append(value)
            self.cell = None
        elif self.table and tag == "tr" and self.row and self.first_row is None:
            self.first_row = self.row
        elif self.table and tag == "table":
            self.table = False
            self.finished = True


def parse_date(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise ValueError("날짜 형식이 YYYY-MM-DD가 아닙니다")
    return date.fromisoformat(value)


def parse_kb(html):
    table = KBTable()
    table.feed(html)
    table.close()
    expected_headers = ("적용시간", "기준가격", "매입가격", "매도가격", "금가격", "원달러환율")
    if (
        not table.finished
        or len(table.headers) != len(expected_headers)
        or not all(header.startswith(expected) for header, expected in zip(table.headers, expected_headers))
        or not table.first_row
        or len(table.first_row) != len(expected_headers)
    ):
        raise ValueError("KB 금시세 표의 열 또는 첫 데이터 행을 확인할 수 없습니다")
    effective_date = parse_date(table.effective_date)
    applied_time, _, buy, sell, _, _ = table.first_row
    if not re.fullmatch(r"[0-9]{2}:[0-9]{2}:[0-9]{2}", applied_time):
        raise ValueError("KB 적용시간 형식이 올바르지 않습니다")
    time.fromisoformat(applied_time)
    prices = []
    for value in (buy, sell):
        if not re.fullmatch(NUMBER + r"\.[0-9]{2}", value):
            raise ValueError("KB 매입·매도가 형식이 올바르지 않습니다")
        prices.append(positive_decimal(Decimal(value.replace(",", ""))))
    return effective_date, *prices


def parse_naver(body):
    items = json.loads(body)
    if not isinstance(items, list) or not items:
        raise ValueError("네이버 종가 응답이 비어 있거나 배열이 아닙니다")
    rows = {}
    for item in items:
        traded_at, close = item["localTradedAt"], item["closePrice"]
        if "T" not in traded_at or not re.fullmatch(NUMBER, close):
            raise ValueError("네이버 거래일시 또는 종가 형식이 올바르지 않습니다")
        traded_date = parse_date(traded_at.split("T", 1)[0])
        datetime.fromisoformat(traded_at)
        close = int(close.replace(",", ""))
        if traded_date in rows or close <= 0:
            raise ValueError("네이버 종가 응답에 중복 날짜 또는 0 이하의 종가가 있습니다")
        rows[traded_date] = close
    return rows


def positive_decimal(value):
    if type(value) not in (int, Decimal):
        raise ValueError("가격이 숫자가 아닙니다")
    value = Decimal(value)
    if not value.is_finite() or value <= 0:
        raise ValueError("가격이 유한한 양수가 아닙니다")
    return value


def check_change(previous, current, label):
    previous, current = positive_decimal(previous), positive_decimal(current)
    if abs(current - previous) * 10 > previous:
        raise ValueError(f"{label} 변동폭이 10%를 초과합니다 ({previous} → {current})")


def updated_price(original, data, quote):
    effective_date, buy, sell = quote
    old_date = parse_date(data["date"])
    if effective_date < old_date:
        raise ValueError(f"KB 기준일이 기존 기준일보다 과거입니다 ({effective_date} < {old_date})")
    old_prices = data["prices"]["24k"]
    check_change(old_prices["buy"], buy, "KB 매입가")
    check_change(old_prices["sell"], sell, "KB 매도가")
    if (effective_date, buy, sell) == (old_date, old_prices["buy"], old_prices["sell"]):
        return original

    data["date"] = effective_date.isoformat()
    old_prices.update(buy=buy, sell=sell)
    rendered = original
    value_pattern = r'(?:"[^"]*"|-?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)'
    rendered, count = re.subn(r'("date"\s*:\s*)' + value_pattern, lambda m: m[1] + json.dumps(data["date"]), rendered)
    if count != 1:
        raise ValueError("price.json에서 date 값을 한 곳에서 찾을 수 없습니다")
    # buy/sell은 24k 객체 안에서만 바꾼다(18k·14k에 sell 값이 있어도 영향 없음).
    block = re.search(r'"24k"\s*:\s*\{[^{}]*\}', rendered)
    if not block:
        raise ValueError("price.json에서 24k 항목을 찾을 수 없습니다")
    inner = block.group(0)
    for key, value in (("buy", f"{buy:.2f}"), ("sell", f"{sell:.2f}")):
        inner, count = re.subn(rf'("{key}"\s*:\s*)' + value_pattern, lambda m: m[1] + value, inner)
        if count != 1:
            raise ValueError(f"price.json 24k에서 {key} 값을 한 곳에서 찾을 수 없습니다")
    return rendered[:block.start()] + inner + rendered[block.end():]


def history_additions(existing, fetched):
    if not existing:
        raise ValueError("기존 종가에 기준으로 삼을 마지막 거래일이 없습니다")
    last_date = None
    for day, close in existing:
        traded_date = parse_date(day)
        if (last_date and traded_date <= last_date) or type(close) is not int or close <= 0:
            raise ValueError("기존 종가의 날짜 순서 또는 가격이 올바르지 않습니다")
        last_date = traded_date

    additions = []
    previous = existing[-1][1]
    new_dates = sorted(day for day in fetched if day > last_date)
    if new_dates and last_date not in fetched:
        raise ValueError(f"네이버 응답에 기존 마지막 거래일 {last_date}이 없어 종가 누락 가능성이 있습니다")
    for day in new_dates:
        close = fetched[day]
        check_change(previous, close, f"네이버 종가 {day}")
        additions.append([day.isoformat(), close])
        previous = close
    return additions


def append_history(original, additions):
    end = re.search(r"(\r?\n)  \]\s*}\s*\Z", original)
    if not end:
        raise ValueError("history.json에서 기존 rows의 닫는 대괄호를 찾을 수 없습니다")
    newline = end[1]
    appended = "".join("," + newline + "    " + json.dumps(row) for row in additions)
    return original[:end.start()] + appended + original[end.start():]


def write_updates(data_dir, updates):
    if not updates:
        return
    # Stage and validate every file before replacing either destination.
    with TemporaryDirectory(prefix=".gold-update-", dir=data_dir) as temporary:
        staging = Path(temporary)
        for path, rendered, expected in updates:
            staged = staging / path.name
            staged.write_bytes(rendered.encode("utf-8"))
            if json.loads(staged.read_bytes(), parse_float=Decimal) != expected:
                raise ValueError(f"{path.name} 임시 파일 검증 실패")
            shutil.copymode(path, staged)
            shutil.copy2(path, staging / (path.name + ".original"))

        replaced = []
        try:
            for path, _, _ in updates:
                (staging / path.name).replace(path)
                replaced.append(path)
        except OSError:
            for path in reversed(replaced):
                (staging / (path.name + ".original")).replace(path)
            raise


def update_files(data_dir, quote, fetched):
    price_path, history_path = (data_dir / name for name in ("price.json", "history.json"))
    original_price = price_path.read_bytes().decode("utf-8")
    original_history = history_path.read_bytes().decode("utf-8")
    price = json.loads(original_price, parse_float=Decimal)
    history = json.loads(original_history)
    rendered_price = updated_price(original_price, price, quote)
    additions = history_additions(history["rows"], fetched)

    updates = []
    if rendered_price != original_price:
        updates.append((price_path, rendered_price, price))
    if additions:
        history["rows"].extend(additions)
        updates.append((history_path, append_history(original_history, additions), history))
    write_updates(data_dir, updates)
    names = ", ".join(path.name for path, _, _ in updates)
    return f"갱신 파일 {names}, 종가 {len(additions)}행 추가" if updates else "변경 없음"


def fetch(url):
    request = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(request, timeout=30) as response:
        return response.status, response.read().decode(response.headers.get_content_charset() or "utf-8")


def read_sources(fetch_response):
    results, errors = [], []
    for label, url, parse in (("KB", KB_URL, parse_kb), ("네이버", NAVER_URL, parse_naver)):
        try:
            status, body = fetch_response(url)
            print(f"{label} HTTP {status}")
            if status != 200:
                raise ValueError(f"HTTP {status}")
            result = parse(body)
            if label == "KB":
                day, buy, sell = result
                print(f"KB 기준일 {day}, buy {buy:.2f}, sell {sell:.2f}")
            else:
                latest = max(result)
                print(f"네이버 최신 날짜 {latest}, 종가 {result[latest]:,}, {len(result)}건")
            results.append(result)
        except URLError as error:
            status = getattr(error, "code", None)
            errors.append(f"{label} HTTP {status}" if status else f"{label} 네트워크 오류 ({type(error.reason).__name__})")
        except (OSError, HTTPException, ValueError, LookupError, TypeError) as error:
            errors.append(f"{label} 응답 처리 실패 ({type(error).__name__})")
    if errors:
        raise ValueError(", ".join(errors))
    return results


def report(message):
    print(message)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        try:
            with open(summary, "a", encoding="utf-8") as output:
                output.write(message + "\n")
        except OSError:
            print("GitHub Actions 실행 요약을 기록할 수 없습니다", file=sys.stderr)


def main(argv=None, *, data_dir=DATA_DIR, fetch_response=fetch):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="원본 응답 접근과 파싱만 검증")
    args = parser.parse_args(argv)
    try:
        quote, closes = read_sources(fetch_response)
        if not args.dry_run:
            report(update_files(data_dir, quote, closes))
    except (OSError, ValueError, KeyError, TypeError) as error:
        message = f"갱신 실패: {error}"
        if args.dry_run:
            print(message, file=sys.stderr)
        else:
            report(message)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
