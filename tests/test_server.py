import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server


class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_db = server.DB
        server.DB = Path(self.temp_dir.name) / "mytv.sqlite3"
        server.STATUS.update(running=False, last_run=None, message="", current="", done=0, total=0, counts={}, errors={})

    def tearDown(self):
        server.DB = self.original_db
        self.temp_dir.cleanup()

    def test_language_codes_are_expanded_to_search_language_names(self):
        self.assertEqual(server.build_search_query("science videos", "hi"), "science videos in Hindi")
        self.assertEqual(server.build_search_query("science videos", "auto"), "science videos")
        self.assertEqual(server.build_search_query("films", "Kurdish"), "films in Kurdish")
        self.assertTrue(server.valid_preferred_language("Kurdish"))
        self.assertFalse(server.valid_preferred_language("x" * 81))

    def test_website_discovery_passes_language_and_custom_topics_to_search(self):
        calls = []

        def fake_search(name, topics, language, batch_limit):
            calls.append((name, topics, language, batch_limit))
            return 3

        channels = [{"name": "Custom Cinema", "topic": "independent films"}]
        with patch.object(server, "search_channel", side_effect=fake_search):
            server.run_discovery(channels, "hi")

        self.assertEqual(calls, [("Custom Cinema", ["independent films"], "hi", 10)])
        self.assertFalse(server.STATUS["running"])
        self.assertEqual(server.STATUS["counts"]["Custom Cinema"], 3)

    def test_one_channel_failure_does_not_abort_remaining_channels(self):
        calls = []

        def fake_search(name, _topics, _language, _batch_limit):
            calls.append(name)
            if name == "Failed":
                raise RuntimeError("temporary network error")
            return 2

        with patch.object(server, "search_channel", side_effect=fake_search):
            server.run_discovery([
                {"name": "Failed", "topic": "failure"},
                {"name": "Continued", "topic": "success"}
            ], "auto")

        self.assertEqual(calls, ["Failed", "Continued"])
        self.assertEqual(server.STATUS["errors"], {"Failed": "temporary network error"})
        self.assertEqual(server.STATUS["counts"]["Continued"], 2)
        self.assertFalse(server.STATUS["running"])

    def test_discovery_status_advances_channels_in_order(self):
        progress = []

        def fake_search(name, _topics, _language, _batch_limit):
            progress.append((
                server.STATUS["current"],
                server.STATUS["done"],
                server.STATUS["total"],
                server.STATUS["message"],
            ))
            return 1

        with patch.object(server, "search_channel", side_effect=fake_search):
            server.run_discovery([
                {"name": "First", "topic": "first"},
                {"name": "Second", "topic": "second"},
                {"name": "Third", "topic": "third"},
            ], "auto")

        self.assertEqual(progress, [
            ("First", 0, 3, "Searching First…"),
            ("Second", 1, 3, "Searching Second…"),
            ("Third", 2, 3, "Searching Third…"),
        ])
        self.assertEqual(server.STATUS["current"], "")

    def test_library_can_refresh_only_channels_with_completed_results(self):
        with server.connect() as con:
            con.executemany(
                """INSERT INTO videos(channel,video_id,title,duration,url,discovered_on)
                   VALUES(?,?,?,?,?,?)""",
                [
                    ("Movies", "abcdefghijk", "Film", 100, "https://youtube.com/watch?v=abcdefghijk", "2026-12-01"),
                    ("Technology", "lmnopqrstuv", "Gadget", 200, "https://youtube.com/watch?v=lmnopqrstuv", "2026-12-01"),
                ],
            )

        library = server.read_library(["Movies"])

        self.assertEqual(list(library), ["Movies"])
        self.assertEqual([video["title"] for video in library["Movies"]], ["Film"])

    def test_search_uses_language_name_in_yt_dlp_query(self):
        queries = []

        class FakeYoutubeDL:
            def __init__(self, _options):
                pass

            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def extract_info(self, query, download=False):
                queries.append(query)
                return {"entries": [{"id": "abcdefghijk", "title": "Sample"}]}

        fake_module = SimpleNamespace(YoutubeDL=FakeYoutubeDL)
        with patch.dict(sys.modules, {"yt_dlp": fake_module}):
            server.search_channel("Hindi Cinema", ["independent films"], "hi", batch_limit=4)

        self.assertEqual(queries, ["ytsearch4:independent films in Hindi"])

    def test_search_tries_topic_variants_until_batch_is_full(self):
        queries = []

        class FakeYoutubeDL:
            def __init__(self, _options):
                pass

            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def extract_info(self, query, download=False):
                queries.append(query)
                if query.endswith("first topic"):
                    entries = [{"id": "abcdefghijk", "title": "First result"}]
                else:
                    entries = [
                        {"id": "lmnopqrstuv", "title": "Second result"},
                        {"id": "wxyz0123456", "title": "Third result"},
                    ]
                return {"entries": entries}

        fake_module = SimpleNamespace(YoutubeDL=FakeYoutubeDL)
        with patch.dict(sys.modules, {"yt_dlp": fake_module}):
            found = server.search_channel(
                "Multi-topic",
                ["first topic", "second topic"],
                batch_limit=3,
            )

        self.assertEqual(found, 3)
        self.assertEqual(queries, ["ytsearch3:first topic", "ytsearch2:second topic"])

    def test_existing_daily_runs_schema_is_migrated_without_losing_counts(self):
        con = sqlite3.connect(server.DB)
        con.execute(
            """CREATE TABLE runs (
                channel TEXT NOT NULL, run_date TEXT NOT NULL,
                found INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY(channel, run_date))"""
        )
        con.execute(
            "INSERT INTO runs(channel,run_date,found) VALUES(?,?,?)",
            ("Legacy", server.date.today().isoformat(), 7),
        )
        con.commit()
        con.close()

        with server.connect() as migrated:
            row = migrated.execute(
                "SELECT found,attempts FROM runs WHERE channel='Legacy'"
            ).fetchone()
        self.assertEqual((row["found"], row["attempts"]), (7, 0))

    def test_refill_batches_add_ten_and_cannot_exceed_50_new_videos_per_day(self):
        queries = []
        batch_number = 0

        class FakeYoutubeDL:
            def __init__(self, _options):
                pass

            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def extract_info(self, query, download=False):
                nonlocal batch_number
                queries.append(query)
                start = batch_number * 10
                batch_number += 1
                return {"entries": [
                    {"id": f"{index:011d}", "title": f"Video {index}"}
                    for index in range(start, start + 10)
                ]}

        with patch.dict(sys.modules, {"yt_dlp": SimpleNamespace(YoutubeDL=FakeYoutubeDL)}):
            self.assertEqual(server.search_channel("Capped", ["query"]), 10)
            self.assertEqual(server.search_channel("Capped", ["query"]), 10)
            self.assertEqual(server.search_channel("Capped", ["query"]), 10)
            self.assertEqual(server.search_channel("Capped", ["query"]), 10)
            self.assertEqual(server.search_channel("Capped", ["query"]), 10)
            self.assertEqual(server.search_channel("Capped", ["query"]), 0)

        with server.connect() as con:
            row = con.execute("SELECT COUNT(*) AS n FROM videos WHERE channel='Capped'").fetchone()
            run = con.execute("SELECT found,attempts FROM runs WHERE channel='Capped'").fetchone()
        self.assertEqual(row["n"], 50)
        self.assertEqual(run["found"], 50)
        self.assertEqual(run["attempts"], 5)
        self.assertEqual(queries, ["ytsearch10:query"] * 5)

    def test_failed_search_attempts_are_bounded_and_reported(self):
        query_count = []

        class FakeYoutubeDL:
            def __init__(self, _options):
                pass

            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def extract_info(self, query, download=False):
                query_count.append(query)
                raise RuntimeError("temporary network error")

        with patch.dict(sys.modules, {"yt_dlp": SimpleNamespace(YoutubeDL=FakeYoutubeDL)}):
            for attempt in range(server.DAILY_SEARCH_ATTEMPT_LIMIT):
                with self.assertRaisesRegex(RuntimeError, "temporary network error"):
                    server.search_channel("Failed", ["query"])
            self.assertEqual(server.search_channel("Failed", ["query"]), 0)

        with server.connect() as con:
            run = con.execute("SELECT found,attempts FROM runs WHERE channel='Failed'").fetchone()
        self.assertEqual((run["found"], run["attempts"]), (0, server.DAILY_SEARCH_ATTEMPT_LIMIT))
        self.assertEqual(query_count, ["ytsearch10:query"] * server.DAILY_SEARCH_ATTEMPT_LIMIT)


if __name__ == "__main__":
    unittest.main()
