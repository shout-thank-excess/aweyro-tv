#!/usr/bin/env python3
"""Local companion server for My TV 2.4. Uses yt-dlp search; no YouTube API key."""
from __future__ import annotations
import json, sqlite3, threading, time
from datetime import datetime, date
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DB = ROOT / "data" / "mytv.sqlite3"
DB.parent.mkdir(exist_ok=True)
LOCK = threading.Lock()
DISCOVERY_BATCH_SIZE = 10
DAILY_NEW_VIDEO_LIMIT = 50
DAILY_SEARCH_ATTEMPT_LIMIT = 5
STATUS = {"running": False, "last_run": None, "message": "Not searched today", "current": "", "done": 0, "total": 0, "counts": {}, "errors": {}}
CHANNELS = {
    "Movies": ["full movies official films"],
    "Documentaries": ["full documentary science history nature"],
    "Technology": ["technology science engineering latest tech"],
    "Music": ["official music video live music performance"],
    "Education": ["educational lecture lesson science mathematics"],
    "News": ["world news current affairs"],
    "Sports": ["sports highlights live match"],
    "Gaming": ["gaming gameplay esports"],
    "Travel": ["travel destinations culture"],
    "Food & Cooking": ["cooking recipes food"],
    "Science & Nature": ["science wildlife nature"],
    "Comedy": ["comedy stand up sketches"],
    "History & Culture": ["history documentary world culture"],
    "Health & Fitness": ["health fitness exercise science"],
    "Animals": ["wildlife animals nature documentary"],
    "Art & Design": ["art design drawing creative process"],
    "Business & Finance": ["business finance economics explained"],
    "DIY & Crafts": ["DIY crafts woodworking projects"],
    "Kids & Family": ["family friendly educational videos"],
    "Podcasts & Interviews": ["long form podcast interview"],
}
LANGUAGE_NAMES = {
    "en": "English", "es": "Spanish", "hi": "Hindi", "fr": "French",
    "ar": "Arabic", "pt": "Portuguese", "ru": "Russian", "ja": "Japanese",
    "ko": "Korean", "zh": "Chinese", "de": "German", "bn": "Bengali",
    "ur": "Urdu", "ta": "Tamil", "te": "Telugu", "it": "Italian",
    "tr": "Turkish", "id": "Indonesian", "th": "Thai",
}


class ClosingConnection(sqlite3.Connection):
    def __exit__(self, exc_type, exc_value, traceback):
        try:
            return super().__exit__(exc_type, exc_value, traceback)
        finally:
            self.close()


def build_search_query(topic: str, preferred_language: str = "auto") -> str:
    if not preferred_language or preferred_language.lower() == "auto":
        return topic.strip()
    language = LANGUAGE_NAMES.get(preferred_language.lower(), preferred_language)
    return f"{topic.strip()} in {language}"


def valid_preferred_language(value: str) -> bool:
    return bool(value.strip()) and len(value) <= 80 and not any(ord(char) < 32 or ord(char) == 127 for char in value)


def connect():
    con = sqlite3.connect(DB, timeout=30, factory=ClosingConnection)
    con.row_factory = sqlite3.Row
    con.execute("""CREATE TABLE IF NOT EXISTS videos (
        channel TEXT NOT NULL, video_id TEXT NOT NULL, title TEXT NOT NULL,
        duration INTEGER, url TEXT NOT NULL, discovered_on TEXT NOT NULL,
        PRIMARY KEY(channel, video_id))""")
    con.execute("""CREATE TABLE IF NOT EXISTS runs (
        channel TEXT NOT NULL, run_date TEXT NOT NULL, found INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(channel, run_date))""")
    run_columns = {row["name"] for row in con.execute("PRAGMA table_info(runs)")}
    if "attempts" not in run_columns:
        con.execute("ALTER TABLE runs ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0")
    con.execute("""CREATE TABLE IF NOT EXISTS channels (
        name TEXT PRIMARY KEY, created_on TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'migration')""")
    con.execute("""CREATE TABLE IF NOT EXISTS play_history (
        channel TEXT NOT NULL, video_id TEXT NOT NULL, played_at TEXT NOT NULL,
        position_seconds INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(channel, video_id))""")
    con.execute("""CREATE TABLE IF NOT EXISTS app_preferences (
        key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_on TEXT NOT NULL)""")
    con.execute("""CREATE TABLE IF NOT EXISTS legacy_imports (
        browser_store_key TEXT PRIMARY KEY, imported_on TEXT NOT NULL,
        channel_count INTEGER NOT NULL, video_count INTEGER NOT NULL,
        history_count INTEGER NOT NULL DEFAULT 0)""")
    con.commit()
    return con


def search_channel(
    channel: str,
    queries: list[str],
    preferred_language: str = "auto",
    batch_limit: int = DISCOVERY_BATCH_SIZE,
) -> int:
    today = date.today().isoformat()
    with connect() as con:
        row = con.execute(
            "SELECT found,attempts FROM runs WHERE channel=? AND run_date=?",
            (channel, today),
        ).fetchone()
        already_found = row["found"] if row else 0
        attempts = row["attempts"] if row else 0
    remaining_today = min(
        max(0, DAILY_NEW_VIDEO_LIMIT - already_found),
        max(0, min(DISCOVERY_BATCH_SIZE, batch_limit)),
    )
    if attempts >= DAILY_SEARCH_ATTEMPT_LIMIT:
        return 0
    if not remaining_today:
        return 0
    with connect() as con:
        con.execute(
            """INSERT INTO runs(channel,run_date,found,attempts) VALUES(?,?,0,1)
               ON CONFLICT(channel,run_date) DO UPDATE SET attempts=attempts+1""",
            (channel, today),
        )
    try:
        import yt_dlp
    except ImportError as exc:
        raise RuntimeError("yt-dlp is not installed. Run: python -m pip install -r requirements.txt") from exc
    found = 0
    opts = {"quiet": True, "no_warnings": True, "extract_flat": True,
            "skip_download": True, "ignoreerrors": True, "playlistend": remaining_today,
            "socket_timeout": 20, "extractor_retries": 1, "retries": 1}
    with yt_dlp.YoutubeDL(opts) as ydl:
        # A channel is topped up in bounded batches under one daily new-video cap.
        seen = set()
        for query in queries:
            remaining = remaining_today - found
            if remaining <= 0:
                break
            language_query = build_search_query(query, preferred_language)
            info = ydl.extract_info(f"ytsearch{remaining}:{language_query}", download=False) or {}
            for item in info.get("entries") or []:
                if not item:
                    continue
                vid = item.get("id")
                if not vid or vid in seen:
                    continue
                seen.add(vid)
                title = item.get("title") or "YouTube video"
                duration = item.get("duration")
                url = f"https://www.youtube.com/watch?v={vid}"
                with connect() as con:
                    cur = con.execute("INSERT OR IGNORE INTO videos(channel,video_id,title,duration,url,discovered_on) VALUES(?,?,?,?,?,?)",
                                      (channel, vid, title, duration, url, today))
                    if cur.rowcount:
                        found += 1
                        con.execute(
                            """INSERT INTO runs(channel,run_date,found,attempts) VALUES(?,?,1,0)
                               ON CONFLICT(channel,run_date) DO UPDATE
                               SET found=MIN(found+1,?)""",
                            (channel, today, DAILY_NEW_VIDEO_LIMIT))
                    if found >= remaining_today:
                        break
    return found


def run_discovery(channels: list[dict[str, str]], preferred_language: str):
    with LOCK:
        if STATUS["running"]:
            return
        STATUS.update(running=True, current="", done=0, total=len(channels),
                      message="Discovering today's videos…", counts={}, errors={})
    today = date.today().isoformat()
    try:
        for item in channels:
            channel = item["name"]
            query = item["topic"]
            queries = item.get("topics") or CHANNELS.get(channel, [query])
            STATUS["current"] = channel
            STATUS["message"] = f"Searching {channel}…"
            try:
                count = search_channel(
                    channel,
                    queries,
                    preferred_language,
                    int(item.get("limit", DISCOVERY_BATCH_SIZE)),
                )
                STATUS["counts"][channel] = count
            except Exception as exc:
                STATUS["errors"][channel] = str(exc)
            STATUS["done"] += 1
            STATUS["message"] = f"Today's discovery: {STATUS['done']} of {STATUS['total']} channels processed"
        failures = len(STATUS["errors"])
        message = "The requested discovery batches are complete."
        if failures:
            message = f"Discovery completed with {failures} channel error(s); retry is available."
        STATUS.update(running=False, current="", last_run=datetime.now().astimezone().isoformat(), message=message)
    except Exception as exc:
        STATUS.update(running=False, current="", message=f"Discovery stopped: {exc}")


def read_library(channel_names=None) -> dict[str, list[dict]]:
    with connect() as con:
        if channel_names:
            placeholders = ",".join("?" for _ in channel_names)
            rows = con.execute(
                f"SELECT channel,video_id,title,duration,url,discovered_on FROM videos "
                f"WHERE channel IN ({placeholders}) ORDER BY discovered_on DESC",
                channel_names,
            ).fetchall()
            grouped = {name: [] for name in channel_names}
        else:
            rows = con.execute(
                "SELECT channel,video_id,title,duration,url,discovered_on "
                "FROM videos ORDER BY discovered_on DESC"
            ).fetchall()
            grouped = {name: [] for name in CHANNELS}
    for row in rows:
        grouped.setdefault(row["channel"], []).append(dict(
            id=row["video_id"],
            title=row["title"],
            duration=row["duration"],
            url=row["url"],
            discoveredOn=row["discovered_on"],
        ))
    return grouped


def migrate_legacy_state(store_key: str, state: dict) -> dict:
    channels = state.get("channels")
    if not isinstance(store_key, str) or not store_key:
        raise ValueError("A browser store key is required")
    if not isinstance(channels, list):
        raise ValueError("Legacy state must contain a channels list")

    today = date.today().isoformat()
    now = datetime.now().astimezone().isoformat()
    channel_count = 0
    video_count = 0
    history_count = 0
    with connect() as con:
        for channel in channels:
            if not isinstance(channel, dict):
                continue
            name = str(channel.get("name") or "").strip()
            if not name:
                continue
            cur = con.execute(
                "INSERT OR IGNORE INTO channels(name,created_on,source) VALUES(?,?,?)",
                (name, today, "browser-localStorage"))
            channel_count += cur.rowcount
            for video in channel.get("videos") or []:
                if not isinstance(video, dict):
                    continue
                video_id = str(video.get("id") or "").strip()
                if not video_id:
                    continue
                title = str(video.get("title") or "YouTube video").strip()
                duration = video.get("duration")
                if duration is not None:
                    try:
                        duration = max(0, int(duration))
                    except (TypeError, ValueError):
                        duration = None
                url = str(video.get("url") or f"https://www.youtube.com/watch?v={video_id}")
                cur = con.execute(
                    "INSERT OR IGNORE INTO videos(channel,video_id,title,duration,url,discovered_on) "
                    "VALUES(?,?,?,?,?,?)",
                    (name, video_id, title, duration, url, str(video.get("discoveredOn") or today)))
                video_count += cur.rowcount

        history = state.get("playHistory") or {}
        if isinstance(history, dict):
            for channel_name, items in history.items():
                if not isinstance(items, dict):
                    continue
                for video_id, played_at in items.items():
                    try:
                        timestamp = int(played_at) / 1000
                        played_iso = datetime.fromtimestamp(timestamp).astimezone().isoformat()
                    except (TypeError, ValueError, OverflowError, OSError):
                        played_iso = now
                    cur = con.execute(
                        "INSERT OR IGNORE INTO play_history(channel,video_id,played_at,position_seconds) "
                        "VALUES(?,?,?,?)",
                        (str(channel_name), str(video_id), played_iso, 0))
                    history_count += cur.rowcount

        position = state.get("lastPosition")
        if isinstance(position, dict):
            try:
                channel_index = int(position["channel"])
                channel_name = str(channels[channel_index].get("name") or "")
                video_index = int(position["video"])
                video = (channels[channel_index].get("videos") or [])[video_index]
                seconds = max(0, int(position.get("seconds") or 0))
                con.execute(
                    "UPDATE play_history SET position_seconds=? "
                    "WHERE channel=? AND video_id=?",
                    (seconds, channel_name, str(video.get("id") or "")))
            except (KeyError, IndexError, TypeError, ValueError):
                pass

        language = state.get("language")
        if isinstance(language, str) and language.strip():
            con.execute(
                "INSERT INTO app_preferences(key,value,updated_on) VALUES(?,?,?) "
                "ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_on=excluded.updated_on",
                ("spoken_language", language.strip(), now))

        con.execute(
            "INSERT INTO legacy_imports(browser_store_key,imported_on,channel_count,video_count,history_count) "
            "VALUES(?,?,?,?,?) "
            "ON CONFLICT(browser_store_key) DO UPDATE SET "
            "imported_on=excluded.imported_on,channel_count=excluded.channel_count,"
            "video_count=excluded.video_count,history_count=excluded.history_count",
            (store_key, now, len(channels), video_count, history_count))
    return {
        "storeKey": store_key,
        "channelCount": channel_count,
        "videoCount": video_count,
        "historyCount": history_count,
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        print("[My TV] " + fmt % args)

    def send_json(self, data, status=200):
        raw = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path == "/api/status":
            with connect() as con:
                today = date.today().isoformat()
                rows = con.execute("SELECT channel,COUNT(*) AS n FROM videos GROUP BY channel").fetchall()
                daily_rows = con.execute(
                    "SELECT channel,found,attempts FROM runs WHERE run_date=?",
                    (today,),
                ).fetchall()
                daily = {r["channel"]: r["found"] for r in daily_rows}
                attempts = {r["channel"]: r["attempts"] for r in daily_rows}
                all_counts = {r["channel"]: r["n"] for r in rows}
                imports = [dict(r) for r in con.execute(
                    "SELECT browser_store_key,imported_on,channel_count,video_count,history_count "
                    "FROM legacy_imports")]
            self.send_json({**STATUS, "today": today, "daily": daily, "attempts": attempts,
                            "all_counts": all_counts, "legacy_imports": imports})
            return
        if path == "/api/library":
            requested = parse_qs(parsed.query).get("channels", [""])[0]
            channels = [name for name in requested.split(",") if name]
            self.send_json(read_library(channels or None))
            return
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/migrate":
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length > 2_000_000:
                    self.send_json({"error": "Migration payload is too large"}, 413)
                    return
                payload = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
                result = migrate_legacy_state(
                    str(payload.get("storeKey") or "my-tv-2.0-state"),
                    payload.get("state") if isinstance(payload.get("state"), dict) else {})
                self.send_json({"migrated": True, **result})
            except (json.JSONDecodeError, UnicodeDecodeError, ValueError) as exc:
                self.send_json({"error": str(exc)}, 400)
            return
        if path != "/api/discover":
            self.send_json({"error": "Not found"}, 404)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 100_000:
                self.send_json({"error": "Discovery request is too large"}, 413)
                return
            payload = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
            requested = payload.get("channels")
            if requested is None:
                requested = [{"name": name, "topic": queries[0]} for name, queries in CHANNELS.items()]
            if not isinstance(requested, list) or not requested or len(requested) > 50:
                self.send_json({"error": "Discovery requires between 1 and 50 channels"}, 400)
                return
            channels = []
            seen = set()
            for item in requested:
                if not isinstance(item, dict):
                    self.send_json({"error": "Each channel must include a name and topic"}, 400)
                    return
                name = str(item.get("name") or "").strip()
                topic = str(item.get("topic") or name).strip()
                if not name or not topic or name.casefold() in seen:
                    self.send_json({"error": "Channel names and topics must be non-empty and names unique"}, 400)
                    return
                seen.add(name.casefold())
                try:
                    batch_limit = int(item.get("limit", DISCOVERY_BATCH_SIZE))
                except (TypeError, ValueError):
                    self.send_json({"error": "Each channel batch limit must be a whole number from 1 to 10"}, 400)
                    return
                if batch_limit < 1 or batch_limit > DISCOVERY_BATCH_SIZE:
                    self.send_json({"error": "Each channel batch limit must be from 1 to 10"}, 400)
                    return
                raw_topics = item.get("topics", [topic])
                if (not isinstance(raw_topics, list) or not 1 <= len(raw_topics) <= 5
                        or any(not isinstance(value, str) or not value.strip() or len(value) > 160
                               for value in raw_topics)):
                    self.send_json({"error": "Each channel must include 1 to 5 non-empty search topics of at most 160 characters"}, 400)
                    return
                topics = list(dict.fromkeys(value.strip() for value in raw_topics))
                channels.append({"name": name, "topic": topic, "topics": topics, "limit": batch_limit})
            preferred_language = str(payload.get("preferredLanguage") or "auto")
            if not valid_preferred_language(preferred_language):
                self.send_json({"error": "The preferred search language is invalid"}, 400)
                return
        except (json.JSONDecodeError, UnicodeDecodeError, ValueError) as exc:
            self.send_json({"error": str(exc)}, 400)
            return

        today = date.today().isoformat()
        with connect() as con:
            eligible = []
            for item in channels:
                row = con.execute(
                    "SELECT found,attempts FROM runs WHERE channel=? AND run_date=?",
                    (item["name"], today),
                ).fetchone()
                found = row["found"] if row else 0
                attempts = row["attempts"] if row else 0
                if found < DAILY_NEW_VIDEO_LIMIT and attempts < DAILY_SEARCH_ATTEMPT_LIMIT:
                    eligible.append(item)
        if not eligible:
            self.send_json({"started": False, "message": "The daily discovery limit has been reached for these channels."})
            return
        if STATUS["running"]:
            self.send_json({"started": False, "message": "Today's discovery is already running."})
            return
        threading.Thread(target=run_discovery, args=(eligible, preferred_language), daemon=True).start()
        self.send_json({"started": True, "message": "The requested discovery batches started."}, 202)


if __name__ == "__main__":
    print("My TV 2.4 running at http://localhost:8000")
    print("Keep this terminal open while using the app. Press Ctrl+C to stop.")
    ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
