"""Run OE integration checks in isolated headless Chrome. Requires Python and Chrome."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import re
import shutil
import subprocess
import tempfile
import threading

root = Path(__file__).resolve().parents[1]
web = root.parent / "web"
finished = threading.Event()
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # The Chess Lab shell (/shell.js, /shell.css) and shared flags live one level up in web/.
        clean = path.split("?", 1)[0]
        if clean in ("/shell.js", "/shell.css") or clean.startswith("/assets/flags/"):
            return str(web / clean.lstrip("/"))
        return super().translate_path(path)

    def do_GET(self):
        if self.path == "/hold":
            finished.wait(40)
            self.send_response(204)
            self.end_headers()
        elif self.path == "/finished":
            finished.set()
            self.send_response(204)
            self.end_headers()
        elif self.path == "/test":
            finished.clear()
            page = (root.parent / "web/openings/index.html").read_text(encoding="utf8")
            script = (root / "tools/ui-smoke.js").read_text(encoding="utf8")
            data = page.replace("</body>", '<img hidden alt="" src="/hold"><script>' + script + "</script></body>").encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()
    def log_message(self, *args):
        pass

chrome = os.environ.get("CHROME_BIN") or shutil.which("google-chrome") or shutil.which("chromium") or r"C:\Program Files\Google\Chrome\Application\chrome.exe"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root.parent / "web/openings")))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    for width, height in [(1280, 960), (390, 844)]:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
            result = subprocess.run([chrome, "--headless", "--disable-gpu", "--no-first-run",
                "--disable-extensions", "--user-data-dir=" + profile, "--hide-scrollbars",
                f"--window-size={width},{height}", "--dump-dom",
                f"http://127.0.0.1:{server.server_port}/test"], capture_output=True, timeout=55)
            match = re.search(r'<pre id="test-result">(.*?)</pre>', result.stdout.decode("utf8"), re.S)
            print(width, match.group(1) if match else "Test did not finish")
            if not match or not match.group(1).startswith("PASS"):
                raise SystemExit(1)
finally:
    server.shutdown()

