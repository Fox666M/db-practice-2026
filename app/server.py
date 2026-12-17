import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import psycopg

folder = Path(__file__).resolve().parent


class Handler(BaseHTTPRequestHandler):
    def reply(self, body, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/history":
            with psycopg.connect() as db:
                customers = db.execute("""
                    SELECT cust_id, tariff FROM cust
                    WHERE tariff IN ('Mini','Middle','Maxi')
                    ORDER BY cust_id LIMIT 50
                """).fetchall()
                rows = db.execute("SELECT entry FROM net_history ORDER BY id DESC LIMIT 20")
                data = {"customers": customers, "history": [row[0] for row in rows]}
            self.reply(json.dumps(data).encode(), "application/json")
        elif self.path in ("/", "/index.html", "/flow.js", "/ui.js"):
            name = self.path[1:] or "index.html"
            mime = "text/javascript" if name.endswith(".js") else "text/html"
            self.reply((folder / name).read_bytes(), mime)
        else:
            self.send_error(404)

    def do_POST(self):
        if self.path != "/history" or self.headers.get("Origin") != "http://127.0.0.1:8077":
            return self.send_error(403)
        length = int(self.headers.get("Content-Length", 0))
        if not 0 < length < 100000:
            return self.send_error(400)
        entry = json.loads(self.rfile.read(length))
        if not all(key in entry for key in ("data", "time", "values")):
            return self.send_error(400)
        with psycopg.connect() as db:
            db.execute("INSERT INTO net_history(entry) VALUES (%s)", (json.dumps(entry),))
        self.reply(b"{}", "application/json")


if __name__ == "__main__":
    with psycopg.connect() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS net_history (
            id serial PRIMARY KEY, entry jsonb NOT NULL
        )""")
    print("http://127.0.0.1:8077")
    HTTPServer(("127.0.0.1", 8077), Handler).serve_forever()
