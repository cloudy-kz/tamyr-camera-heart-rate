"""Static server for local use; with --data it also streams evaluation recordings frame by frame, uncompressed.

  python tools/serve.py                     # app on http://localhost:8737
  python tools/serve.py --data path/to/mcd  # adds /data/* for tools/eval.html
"""
import argparse, http.server, json, os, re
from datetime import datetime
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ap = argparse.ArgumentParser(); ap.add_argument("--port", type=int, default=8737); ap.add_argument("--data")
A = ap.parse_args()

class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128   # the default of 5 refuses connections while a page loads its files in parallel
    daemon_threads = True

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm"}
    protocol_version = "HTTP/1.1"
    cap = {}
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass
    def end_headers(s):
        s.send_header("Cache-Control", "no-store"); super().end_headers()
    def out(s, b, kind="application/json"):
        s.send_response(200); s.send_header("Content-Type", kind); s.send_header("Content-Length", str(len(b))); s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        if not (A.data and s.path.startswith("/data/")): return super().do_GET()
        p = s.path[6:]
        if p == "manifest": return s.out(open(os.path.join(A.data, "manifest.json"), "rb").read())
        m = re.fullmatch(r"([\w-]+)/(times|ppg|frames/(\d+)/(\d+))", p)
        if not m: return s.send_error(404)
        base = os.path.join(A.data, m[1])
        if m[2] == "times":
            t = [datetime.fromisoformat(l.split(maxsplit=1)[1].strip()).timestamp() for l in open(base + ".meta") if len(l.split()) == 3]
            return s.out(json.dumps([round(x - t[0], 4) for x in t]).encode())
        if m[2] == "ppg": return s.out(json.dumps([float(l.split()[0]) for l in open(base + ".ppg") if l.strip()]).encode())
        import cv2
        a, n = int(m[3]), int(m[4]); c = H.cap.get(m[1])
        if not c or c[1] != a:
            c = [cv2.VideoCapture(base + ".avi"), 0]; H.cap.clear()
            while c[1] < a and c[0].grab(): c[1] += 1
        buf = []
        for _ in range(n):
            ok, f = c[0].read()
            if not ok: break
            c[1] += 1; size = f.shape; buf.append(cv2.cvtColor(f, cv2.COLOR_BGR2RGBA).tobytes())
        H.cap[m[1]] = c
        s.send_response(200); b = b"".join(buf); s.send_header("Content-Length", str(len(b)))
        if buf: s.send_header("X-Size", f"{size[1]}x{size[0]}")
        s.end_headers(); s.wfile.write(b)

print(f"http://localhost:{A.port}", flush=True)
Server(("127.0.0.1", A.port), H).serve_forever()
