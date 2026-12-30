#!/usr/bin/env python3
"""
C9 SKYBREAKER — Offline Event Booth Kiosk Server.
Serves the zero-dependency 60-FPS arcade game on localhost for offline Cloud9
fan-booth stations where venue Wi-Fi is unavailable.
"""

from __future__ import annotations

import argparse
import http.server
import pathlib
import socketserver
import webbrowser


def main() -> int:
    parser = argparse.ArgumentParser(description="Launch C9 SKYBREAKER Offline Booth Kiosk")
    parser.add_argument("--port", type=int, default=8090, help="Local HTTP port (default: 8090)")
    parser.add_argument("--open", action="store_true", help="Open default browser automatically")
    args = parser.parse_args()

    docs_dir = pathlib.Path(__file__).resolve().parent.parent / "docs"

    class KioskHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *h_args, **h_kwargs):
            super().__init__(*h_args, directory=str(docs_dir), **h_kwargs)

    socketserver.TCPServer.allow_reuse_address = True
    url = f"http://127.0.0.1:{args.port}"
    with socketserver.TCPServer(("127.0.0.1", args.port), KioskHandler) as httpd:
        print(f"C9 SKYBREAKER Offline Event Booth Kiosk running at {url}")
        if args.open:
            webbrowser.open(url)
        httpd.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
