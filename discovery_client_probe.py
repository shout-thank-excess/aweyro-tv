#!/usr/bin/env python3
"""Read-only probe for comparing yt-dlp YouTube client behavior."""
from __future__ import annotations

import json

import yt_dlp


QUERIES = [
    "full movies official films",
    "full documentary science history nature",
    "technology science engineering latest tech",
]
CLIENTS = ("default", "tv", "tv_samsung", "tv_simply")


def make_options(client: str) -> dict:
    options = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "skip_download": True,
        "playlistend": 5,
        "ignoreerrors": True,
        "socket_timeout": 20,
        "extractor_retries": 1,
        "retries": 1,
    }
    if client != "default":
        options["extractor_args"] = {"youtube": {"player_client": [client]}}
    return options


def main() -> None:
    report = {}
    for client in CLIENTS:
        report[client] = {}
        try:
            with yt_dlp.YoutubeDL(make_options(client)) as ydl:
                for query in QUERIES:
                    info = ydl.extract_info(f"ytsearch5:{query}", download=False) or {}
                    entries = [item for item in (info.get("entries") or []) if item]
                    report[client][query] = [
                        {
                            "id": item.get("id"),
                            "title": item.get("title"),
                            "duration": item.get("duration"),
                        }
                        for item in entries
                    ]
        except Exception as exc:
            report[client]["error"] = f"{type(exc).__name__}: {exc}"
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
