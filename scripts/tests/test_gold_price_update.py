import io
import json
import os
import unittest
from contextlib import redirect_stderr, redirect_stdout
from datetime import date
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from scripts import gold_price_update as updater

FIXTURES = Path(__file__).with_name("fixtures")
KB_HTML = (FIXTURES / "kb.html").read_text(encoding="utf-8")
NAVER_JSON = (FIXTURES / "naver.json").read_text(encoding="utf-8")
PRICE = """{
  "source": "KB국민은행 금시세",
  "source_url": "https://obank.kbstar.com/quics?page=C023489",
  "date": "2026-12-21",
  "unit": "g",
  "prices": {
    "24k": { "buy": 160000.00, "sell": 155000.00 }
  }
}
"""
HISTORY = """{
  "source": "KRX 금시장 국내 금 종가(네이버 증권)",
  "source_url": "https://m.stock.naver.com/marketindex/metals/M04020000",
  "unit": "원/g",
  "rows": [
    ["2026-12-18", 159270],
    ["2026-12-21", 157520]
  ]
}
"""
NEW_ROWS = [
    ["2026-12-22", 155900],
    ["2026-12-23", 155750],
    ["2026-12-24", 157540],
]


class ParseTests(unittest.TestCase):
    def test_kb_uses_first_data_row(self):
        self.assertEqual(
            updater.parse_kb(KB_HTML),
            (date(2026, 12, 24), Decimal("157626.55"), Decimal("154505.25")),
        )

    def test_naver_parses_closes_and_calculates_additions(self):
        fetched = updater.parse_naver(NAVER_JSON)
        self.assertEqual(fetched[date(2026, 12, 24)], 157540)
        self.assertEqual(len(fetched), 4)
        existing = json.loads(HISTORY)["rows"]
        # The anchor establishes coverage. Its published close can differ from stored history.
        fetched[date(2026, 12, 21)] = 1
        fetched[date(2026, 12, 18)] = 1
        self.assertEqual(updater.history_additions(existing, fetched), NEW_ROWS)

    def test_exactly_ten_percent_is_allowed_in_both_directions(self):
        updater.check_change(Decimal("155000.10"), Decimal("170500.11"), "상승")
        updater.check_change(Decimal("155000.10"), Decimal("139500.09"), "하락")

    def test_duplicate_naver_dates_fail_parsing(self):
        items = json.loads(NAVER_JSON)
        with self.assertRaises(ValueError):
            updater.parse_naver(json.dumps(items + items[:1]))


class UpdateTests(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.data_dir = self.root / "data"
        self.data_dir.mkdir()
        self.price = self.data_dir / "price.json"
        self.history = self.data_dir / "history.json"
        self.summary = self.root / "summary"
        self.price.write_text(PRICE, encoding="utf-8")
        self.history.write_text(HISTORY, encoding="utf-8")
        self.responses = {updater.KB_URL: (200, KB_HTML), updater.NAVER_URL: (200, NAVER_JSON)}
        self.requests = []

    def fetch(self, url):
        self.requests.append(url)
        response = self.responses[url]
        if isinstance(response, Exception):
            raise response
        return response

    def run_update(self, *args, data_dir=None):
        stdout, stderr = io.StringIO(), io.StringIO()
        with (
            patch.dict(os.environ, {"GITHUB_STEP_SUMMARY": str(self.summary)}),
            redirect_stdout(stdout),
            redirect_stderr(stderr),
        ):
            result = updater.main(args, data_dir=data_dir or self.data_dir, fetch_response=self.fetch)
        return result, stdout.getvalue() + stderr.getvalue()

    def snapshot(self):
        return {
            path.name: (path.read_bytes(), path.stat().st_mtime_ns, path.stat().st_ino)
            for path in self.data_dir.iterdir()
        }

    def assert_rejected(self, expected):
        before = self.snapshot()
        result, output = self.run_update()
        self.assertEqual(result, 1)
        self.assertIn(expected, output)
        self.assertEqual(self.snapshot(), before)

    def test_updates_both_files_and_preserves_history_format(self):
        result, output = self.run_update()
        self.assertEqual(result, 0)
        self.assertIn("종가 3행 추가", output)
        self.assertIn("종가 3행 추가", self.summary.read_text(encoding="utf-8"))
        self.assertEqual(
            self.price.read_text(encoding="utf-8"),
            PRICE.replace("2026-12-21", "2026-12-24")
            .replace("160000.00", "157626.55")
            .replace("155000.00", "154505.25"),
        )
        existing_rows = json.loads(HISTORY)["rows"]
        self.assertEqual(json.loads(self.history.read_bytes())["rows"], existing_rows + NEW_ROWS)
        expected_suffix = ',\n    ["2026-12-22", 155900],\n    ["2026-12-23", 155750],\n    ["2026-12-24", 157540]\n  ]\n}\n'
        self.assertEqual(self.history.read_text(encoding="utf-8"), HISTORY.removesuffix("\n  ]\n}\n") + expected_suffix)

    def test_karat_sell_values_outside_24k_are_left_alone(self):
        text = self.price.read_text(encoding="utf-8")
        text = text.replace('"sell": 155000.00 }', '"sell": 155000.00 },\n    "18k": { "sell": 120000.00 },\n    "14k": { "sell": 90000.00 }', 1)
        self.price.write_text(text, encoding="utf-8")
        result, _ = self.run_update()
        self.assertEqual(result, 0)
        updated = self.price.read_text(encoding="utf-8")
        self.assertIn('"24k": { "buy": 157626.55, "sell": 154505.25 }', updated)
        self.assertIn('"18k": { "sell": 120000.00 }', updated)
        self.assertIn('"14k": { "sell": 90000.00 }', updated)
        self.assertIn('"date": "2026-12-24"', updated)

    def test_each_kb_price_is_checked_against_its_own_previous_price(self):
        for value, replacement, label in (
            ("157,626.55", "176,000.01", "KB 매입가"),
            ("154,505.25", "139,499.99", "KB 매도가"),
        ):
            with self.subTest(label=label):
                self.responses[updater.KB_URL] = (200, KB_HTML.replace(value, replacement))
                self.assert_rejected(label + " 변동폭")

    def test_naver_checks_first_new_close_against_stored_close(self):
        self.responses[updater.NAVER_URL] = (200, NAVER_JSON.replace("155,900", "141,767"))
        self.assert_rejected("네이버 종가 2026-12-22 변동폭")

    def test_naver_checks_later_close_against_immediately_preceding_close(self):
        self.responses[updater.NAVER_URL] = (200, NAVER_JSON.replace("155,750", "172,000"))
        self.assert_rejected("네이버 종가 2026-12-23 변동폭")

    def test_naver_rejects_gap_before_new_closes(self):
        self.responses[updater.NAVER_URL] = (200, json.dumps(json.loads(NAVER_JSON)[:-1]))
        self.assert_rejected("종가 누락 가능성")

    def test_older_kb_date_rejects_run_even_with_new_naver_closes(self):
        self.responses[updater.KB_URL] = (200, KB_HTML.replace("2026.12.24", "2026.12.20"))
        self.assert_rejected("KB 기준일이 기존 기준일보다 과거")

    def test_second_run_leaves_identical_files_untouched(self):
        self.assertEqual(self.run_update()[0], 0)
        before = self.snapshot()
        result, output = self.run_update()
        self.assertEqual(result, 0)
        self.assertIn("변경 없음", output)
        self.assertEqual(self.snapshot(), before)

    def test_old_naver_rows_leave_files_untouched(self):
        self.assertEqual(self.run_update()[0], 0)
        items = json.loads(NAVER_JSON)
        self.responses[updater.NAVER_URL] = (200, json.dumps(items[1:]))
        before = self.snapshot()
        self.assertEqual(self.run_update()[0], 0)
        self.assertEqual(self.snapshot(), before)

    def test_network_http_and_parse_failures_preserve_both_files(self):
        for url, response, expected in (
            (updater.NAVER_URL, URLError(TimeoutError()), "네트워크 오류"),
            (updater.NAVER_URL, HTTPError(updater.NAVER_URL, 503, "Unavailable", {}, None), "HTTP 503"),
            (updater.NAVER_URL, (503, NAVER_JSON), "HTTP 503"),
            (updater.NAVER_URL, (200, "{"), "응답 처리 실패"),
            (updater.KB_URL, (200, KB_HTML.replace("157,626.55", "오류")), "응답 처리 실패"),
            (updater.KB_URL, (200, KB_HTML.replace("매입가격", "매도가격", 1)), "응답 처리 실패"),
        ):
            with self.subTest(url=url, expected=expected, response_type=type(response)):
                original = self.responses[url]
                self.responses[url] = response
                self.assert_rejected(expected)
                self.responses[url] = original

    def test_second_replacement_failure_restores_first_file_contents(self):
        replace = Path.replace

        def fail_history_replacement(source, target):
            if source.name == "history.json":
                raise OSError("history replacement failed")
            return replace(source, target)

        with patch.object(Path, "replace", fail_history_replacement):
            result, output = self.run_update()
        self.assertEqual(result, 1)
        self.assertIn("history replacement failed", output)
        self.assertEqual(self.price.read_text(encoding="utf-8"), PRICE)
        self.assertEqual(self.history.read_text(encoding="utf-8"), HISTORY)
        self.assertCountEqual(self.data_dir.iterdir(), [self.price, self.history])

    def test_dry_run_reports_sources_without_touching_files_or_summary(self):
        before = self.snapshot()
        result, output = self.run_update("--dry-run")
        self.assertEqual(result, 0)
        self.assertEqual(self.requests, [updater.KB_URL, updater.NAVER_URL])
        self.assertIn("KB HTTP 200", output)
        self.assertIn("2026-12-24, buy 157626.55, sell 154505.25", output)
        self.assertIn("네이버 HTTP 200", output)
        self.assertIn("2026-12-24, 종가 157,540, 4건", output)
        self.assertEqual(self.snapshot(), before)
        self.assertFalse(self.summary.exists())
        self.assertEqual(self.run_update("--dry-run", data_dir=self.root / "missing")[0], 0)

    def test_dry_run_failure_does_not_write_files_or_summary(self):
        self.responses[updater.KB_URL] = (200, "<html></html>")
        before = self.snapshot()
        result, output = self.run_update("--dry-run")
        self.assertEqual(result, 1)
        self.assertIn("KB 응답 처리 실패", output)
        self.assertEqual(self.requests, [updater.KB_URL, updater.NAVER_URL])
        self.assertEqual(self.snapshot(), before)
        self.assertFalse(self.summary.exists())


if __name__ == "__main__":
    unittest.main()
