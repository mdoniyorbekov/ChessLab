"""Start Chess Lab locally: a private PostgreSQL cluster plus the Flask website on 127.0.0.1."""
import argparse
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
from urllib.parse import quote

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from psycopg import connect
from waitress import serve
from app import create_app
import storage
from puzzle_data import read_puzzles


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def binary_dir():
    configured = os.environ.get("PG_BIN")
    if configured:
        return Path(configured)
    found = shutil.which("pg_ctl")
    if found:
        return Path(found).parent
    base = Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "PostgreSQL"
    if base.is_dir():
        versions = sorted((p for p in base.iterdir() if p.name.isdigit()), key=lambda p: int(p.name), reverse=True)
        for version in versions:
            if (version/"bin/pg_ctl.exe").is_file():
                return version/"bin"
    raise SystemExit("Install PostgreSQL 16 or newer, or set PG_BIN to its bin directory.")


def local_settings(state):
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    settings = state / "settings.json"
    if settings.exists():
        return json.loads(settings.read_text())
    config = dict(port=free_port(), db_password=secrets.token_urlsafe(32), secret=secrets.token_urlsafe(48),
                  admin_password=secrets.token_urlsafe(18))
    # O_EXCL avoids replacing credentials on concurrent starts.
    with os.fdopen(os.open(settings, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as handle:
        json.dump(config, handle)
    return config


def prepare(state, settings, pg):
    cluster = state / "postgres"
    if not (cluster / "PG_VERSION").is_file():
        with tempfile.NamedTemporaryFile(dir=state, mode="w", delete=False) as temp:
            temp.write(settings["db_password"] + "\n")
            pwfile = temp.name
        try:
            subprocess.run([pg/"initdb", "-D", cluster, "-U", "lab_owner", "--auth=scram-sha-256",
                            "--locale=C", "--encoding=UTF8", "--pwfile", pwfile], check=True)
        finally:
            Path(pwfile).unlink(missing_ok=True)
    if int((cluster / "PG_VERSION").read_text().strip()) < 16:
        raise SystemExit("The course database requires PostgreSQL 16 or newer.")
    status = subprocess.run([pg/"pg_ctl", "-D", cluster, "status"], capture_output=True)
    if status.returncode != 0:
        options = f"-h 127.0.0.1 -p {int(settings['port'])}"
        subprocess.run([pg/"pg_ctl", "-w", "-D", cluster, "-l", state/"postgres.log", "-o", options, "start"], check=True)
    base = f"postgresql://lab_owner:{quote(settings['db_password'], safe='')}@127.0.0.1:{int(settings['port'])}/"
    with connect(base+"postgres", autocommit=True) as conn:
        if not conn.execute("SELECT 1 FROM pg_database WHERE datname='cau_chess'").fetchone():
            conn.execute("CREATE DATABASE cau_chess")
    url = base+"cau_chess"
    with storage.connect(url) as conn:
        storage.initialize(conn)
        if not conn.execute("SELECT 1 FROM puzzles LIMIT 1").fetchone():
            with (PROJECT / "data/puzzles.csv").open(encoding="utf-8-sig", newline="") as snapshot:
                added, _ = storage.import_records(conn, read_puzzles(snapshot))
            print(f"Loaded {added:,} puzzles.", flush=True)
    return url


def main():
    default = Path(os.environ.get("LOCALAPPDATA", Path.home()/".local/share")) / "CAU-Chess-Tactics-Lab"
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--state-dir", type=Path, default=default)
    cli.add_argument("--port", type=int, default=5080)
    cli.add_argument("--prepare-only", action="store_true")
    cli.add_argument("--stop-db", action="store_true")
    cli.add_argument("--show-access", action="store_true", help="Display local administrator and pgAdmin credentials.")
    args = cli.parse_args()
    state = args.state_dir.resolve()
    pg = binary_dir()
    if args.stop_db:
        if (state/"postgres/PG_VERSION").is_file():
            subprocess.run([pg/"pg_ctl", "-D", state/"postgres", "-m", "fast", "stop"], check=True)
        return
    settings = local_settings(state)
    if args.show_access:
        print(f"Admin username: lab_admin\nAdmin password: {settings['admin_password']}\n"
              f"PostgreSQL: 127.0.0.1 port {settings['port']}, database cau_chess, user lab_owner\n"
              f"Database password: {settings['db_password']}")
        return
    url = prepare(state, settings, pg)
    if args.prepare_only:
        print("Local Chess Lab database ready.")
        return
    os.environ.update(DATABASE_URL=url, SECRET_KEY=settings["secret"], ADMIN_USERNAME="lab_admin",
                      ADMIN_PASSWORD=settings["admin_password"])
    print(f"Training: http://127.0.0.1:{args.port}/\nAdministration: http://127.0.0.1:{args.port}/admin\n"
          "Use --show-access for local credentials. Press Ctrl+C to stop the web server.", flush=True)
    serve(create_app(), host="127.0.0.1", port=args.port)


if __name__ == "__main__":
    main()
