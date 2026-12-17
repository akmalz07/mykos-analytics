"""Zero-dependency HTTP & SQLite Analytics API server for MyKos Analytics.

Run:
    python app.py
Then open http://127.0.0.1:8084 in your browser.
"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import urllib.parse

from analytics_lab.pipeline import (
    affordability_summary,
    load_dataset,
    personal_budget_analysis,
    run_sql_query,
)

WEB_DIR = Path(__file__).resolve().parent / "web"


class MyKosHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def _send_json(self, payload: dict, status: int = 200) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json({"status": "ok", "engine": "sqlite-numpy-mykos"})
            return
        if parsed.path == "/api/dataset":
            self._send_json({"rows": load_dataset()})
            return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(body.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json({"error": "Invalid JSON body"}, status=400)
            return

        try:
            if parsed.path == "/api/summary":
                self._send_json(affordability_summary(int(data.get("year", 2026))))
                return

            if parsed.path == "/api/budget":
                self._send_json(
                    personal_budget_analysis(
                        gross_salary_rm=float(data.get("gross_salary_rm", 4500)),
                        state=str(data.get("state", "Selangor")),
                        year=int(data.get("year", 2026)),
                        downpayment_pct=float(data.get("downpayment_pct", 10.0)),
                    )
                )
                return

            if parsed.path == "/api/sql":
                self._send_json(run_sql_query(str(data.get("sql", ""))))
                return

            self._send_json({"error": "Not found"}, status=404)
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=400)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run MyKos Analytics web server.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address")
    parser.add_argument("--port", type=int, default=8084, help="Port number")
    args = parser.parse_args()

    os.chdir(str(Path(__file__).resolve().parent))
    server = ThreadingHTTPServer((args.host, args.port), MyKosHandler)
    print(f"MyKos Analytics running at http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down MyKos Analytics.")
        server.server_close()


if __name__ == "__main__":
    main()
