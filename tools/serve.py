"""Local dev server: like `python3 -m http.server`, but tells browsers not to
reuse cached files without checking. Otherwise a phone can mix fresh and
stale ES modules after a change, and the app fails to start."""

import http.server
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    http.server.test(HandlerClass=NoCacheHandler, port=port)
