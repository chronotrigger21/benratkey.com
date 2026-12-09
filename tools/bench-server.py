#!/usr/bin/env python3
"""Temporary bench server for the round 2 performance spike (docs/sketch-round-2.md, step 0d).

Serves ONLY the bench pages (sketches/r2-bench-*/) and the shared harness (sketches/_shared/) to
phones on the home LAN, and records each bench run the pages POST to /results as one JSON line in
bench-results/results.jsonl at the repo root. Everything else is a 404. Stdlib only, no root.

It is run by hand for one benchmarking session and stopped afterwards. It is never a service:
no systemd unit, no firewall or router changes. The gallery stays tailnet-only.

Start (from the repo root, ideally in tmux so it survives the SSH session):
    python3 tools/bench-server.py                 # http://192.168.0.132:8473/
    python3 tools/bench-server.py --bind 127.0.0.1 --port 8499   # local testing
Then on each phone (same Wi-Fi) open http://192.168.0.132:8473/ (redirects to /r2-bench-run/).

Stop: Ctrl-C in its terminal (or `pkill -f tools/bench-server.py`). Check nothing is left:
    ss -ltnp | grep 8473

Endpoints:
    GET  /                    -> 302 to /r2-bench-run/
    GET  /r2-bench-*/...      -> static files (index.html for a folder; no directory listings)
    GET  /_shared/...         -> static files
    GET  /results             -> {"ok": true, "server": "bench"}  (pages use it to detect this server)
    POST /results             -> JSON object, at most 64 KB; appended with server_ts and client_ip
"""
import argparse
import json
import os
import re
import sys
import threading
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ROOT = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SKETCHES = os.path.join(ROOT, "sketches")
RESULTS_DIR = os.path.join(ROOT, "bench-results")
RESULTS_FILE = os.path.join(RESULTS_DIR, "results.jsonl")
MAX_BODY = 64 * 1024
TOP = re.compile(r"^(r2-bench-[a-z0-9-]+|_shared)$")
WRITE_LOCK = threading.Lock()


class BenchHandler(SimpleHTTPRequestHandler):
    server_version = "benratkey-bench/1"
    sys_version = ""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=SKETCHES, **kwargs)

    # ---------- static files, allow-listed ----------
    def resolve(self, url_path):
        """Map a URL path to a real file under an allowed top folder, or None."""
        path = unquote(urlsplit(url_path).path)
        if "\x00" in path or "\\" in path:
            return None
        parts = [p for p in path.split("/") if p]
        if not parts or not TOP.match(parts[0]) or any(p in (".", "..") or p.startswith(".") for p in parts):
            return None
        top = os.path.realpath(os.path.join(SKETCHES, parts[0]))
        full = os.path.realpath(os.path.join(SKETCHES, *parts))
        # realpath also defeats symlinks that point outside the allowed folder
        if os.path.commonpath([top, full]) != top or os.path.commonpath([SKETCHES, top]) != SKETCHES:
            return None
        if os.path.isdir(full):
            if not path.endswith("/"):
                return ("redirect", path + "/")
            full = os.path.join(full, "index.html")
        return full if os.path.isfile(full) else None

    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/":
            self.send_response(HTTPStatus.FOUND)
            self.send_header("Location", "/r2-bench-run/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        target = self.resolve(self.path)
        if isinstance(target, tuple):
            self.send_response(HTTPStatus.MOVED_PERMANENTLY)
            self.send_header("Location", target[1])
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if not target:
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        try:
            f = open(target, "rb")
        except OSError:
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        fs = os.fstat(f.fileno())
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", self.guess_type(target))
        self.send_header("Content-Length", str(fs.st_size))
        self.send_header("Cache-Control", "no-store")  # phones must never run a stale harness
        self.end_headers()
        return f

    def list_directory(self, path):  # never list folders  # noqa: ARG002
        del path
        self.send_error(HTTPStatus.NOT_FOUND)
        return None

    # ---------- results ----------
    def do_GET(self):
        if urlsplit(self.path).path == "/results":
            return self.reply_json(HTTPStatus.OK, {"ok": True, "server": "bench"})
        return super().do_GET()

    def do_POST(self):
        if urlsplit(self.path).path != "/results":
            return self.reply_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "not found"})
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self.reply_json(HTTPStatus.LENGTH_REQUIRED, {"ok": False, "error": "Content-Length required"})
        if length < 0 or length > MAX_BODY:
            return self.reply_json(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, {"ok": False, "error": "body over 64 KB"})
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return self.reply_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "body is not JSON"})
        if not isinstance(data, dict):
            return self.reply_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "expected a JSON object"})
        data["server_ts"] = datetime.now(timezone.utc).isoformat(timespec="milliseconds")
        data["client_ip"] = self.client_address[0]
        line = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        with WRITE_LOCK:
            os.makedirs(RESULTS_DIR, exist_ok=True)
            with open(RESULTS_FILE, "a", encoding="utf-8") as f:
                f.write(line + "\n")
        sys.stderr.write(
            f"  result: {data.get('device')!s} | {data.get('page')} {data.get('tier')} run {data.get('run')} | "
            f"p50 {data.get('p50')} p95 {data.get('p95')} p99 {data.get('p99')} ms | from {data['client_ip']}\n"
        )
        return self.reply_json(HTTPStatus.CREATED, {"ok": True})

    def reply_json(self, status, obj):
        body = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def log_message(self, format, *args):  # noqa: A002 (name matches the base class)
        sys.stderr.write(f"{self.address_string()} {self.log_date_time_string()} {format % args}\n")


def main():
    ap = argparse.ArgumentParser(description="Temporary LAN server for the benratkey.com bench pages.")
    ap.add_argument("--bind", default="192.168.0.132", help="address to listen on (default: 192.168.0.132, the LAN address)")
    ap.add_argument("--port", type=int, default=8473, help="port (default: 8473)")
    a = ap.parse_args()
    httpd = ThreadingHTTPServer((a.bind, a.port), BenchHandler)
    httpd.daemon_threads = True
    print(f"bench server: http://{a.bind}:{a.port}/  (serving sketches/r2-bench-*/ and sketches/_shared/)")
    print(f"results -> {RESULTS_FILE}")
    print("Ctrl-C to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nstopped.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
