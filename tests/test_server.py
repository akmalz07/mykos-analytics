"""End-to-end integration tests for MyKos Analytics web server, SQL API, and DOM wiring."""

import json
from pathlib import Path
import re
import threading
import unittest
import urllib.request
from http.server import ThreadingHTTPServer

from app import MyKosHandler

ROOT = Path(__file__).resolve().parent.parent


class TestMyKosServerAndFrontend(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), MyKosHandler)
        cls.port = cls.server.server_address[1]
        cls.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()

    def _post(self, path: str, payload: dict) -> dict:
        req = urllib.request.Request(
            f"http://127.0.0.1:{self.port}{path}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with self.opener.open(req) as resp:
            self.assertEqual(resp.status, 200)
            return json.loads(resp.read().decode("utf-8"))

    def test_dom_element_ids_exist(self) -> None:
        html = (ROOT / "web" / "index.html").read_text(encoding="utf-8")
        html_ids = set(re.findall(r'id="([^"]+)"', html))
        for js_file in (ROOT / "web" / "js").glob("*.js"):
            src = js_file.read_text(encoding="utf-8")
            for target_id in re.findall(r'getElementById\("([^"]+)"\)', src):
                self.assertIn(
                    target_id,
                    html_ids,
                    f"{js_file.name} references missing HTML id '{target_id}'",
                )

    def test_static_assets_served(self) -> None:
        assets = [
            "/",
            "/styles.css",
            "/js/main.js",
            "/js/dataset.js",
            "/js/overview-ui.js",
            "/js/affordability-ui.js",
            "/js/sql-studio-ui.js",
            "/api/health",
            "/api/dataset",
        ]
        for path in assets:
            with self.opener.open(f"http://127.0.0.1:{self.port}{path}") as resp:
                self.assertEqual(resp.status, 200)
                if path.endswith(".js"):
                    self.assertIn("javascript", resp.headers.get("Content-Type", ""))
                self.assertGreater(len(resp.read()), 0)

    def test_api_endpoints(self) -> None:
        summ = self._post("/api/summary", {"year": 2026})
        self.assertEqual(summ["state_count"], 16)

        bud = self._post("/api/budget", {"gross_salary_rm": 4500, "state": "Selangor", "year": 2026})
        self.assertGreater(bud["dsr_pct"], 40.0)

        sql = self._post(
            "/api/sql",
            {"sql": "SELECT state, median_income_rm FROM malaysia_economy WHERE year = 2026 ORDER BY median_income_rm DESC LIMIT 3"},
        )
        self.assertEqual(sql["row_count"], 3)


if __name__ == "__main__":
    unittest.main(verbosity=2)
