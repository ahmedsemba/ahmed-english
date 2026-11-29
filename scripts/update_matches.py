#!/usr/bin/env python3
"""Fetch football fixtures and scores from ESPN's public soccer scoreboard."""
from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

OUTPUT = Path("matches-data.json")
CAIRO = ZoneInfo("Africa/Cairo")
BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
LEAGUES = [
    "eng.1", "esp.1", "ger.1", "ita.1", "fra.1",
    "uefa.champions", "uefa.europa", "usa.1", "bra.1", "fifa.world",
    "caf.confed",
]


def team_logo(team):
    logos = team.get("logos") or []
    if logos and isinstance(logos[0], dict):
        return logos[0].get("href", "")
    return team.get("logo", "")


def match_status(event):
    status = (event.get("status") or {}).get("type") or {}
    state = status.get("state", "")
    detail = status.get("detail") or status.get("shortDetail") or ""
    if state == "in":
        return "مباشر"
    if state == "post":
        return "انتهت"
    if state == "pre":
        return "لم تبدأ"
    return detail or "الحالة غير متاحة"


def local_time(value):
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(CAIRO).strftime("%H:%M")
    except (ValueError, AttributeError):
        return "--:--"


def parse_event(event, league_name, league_code):
    competitions = event.get("competitions") or []
    if not competitions:
        return None
    competition = competitions[0]
    competitors = competition.get("competitors") or []
    home = next((c for c in competitors if c.get("homeAway") == "home"), None)
    away = next((c for c in competitors if c.get("homeAway") == "away"), None)
    if not home or not away:
        return None
    home_team = home.get("team") or {}
    away_team = away.get("team") or {}
    date_value = event.get("date", "")
    broadcasts = competition.get("broadcasts") or []
    channel_names = []
    for broadcast in broadcasts:
        for name in broadcast.get("names") or []:
            if name and name not in channel_names:
                channel_names.append(name)
    links = event.get("links") or []
    event_url = next((link.get("href") for link in links if "summary" in (link.get("rel") or [])), "")
    if not event_url:
        event_url = next((link.get("href") for link in links if link.get("href")), "")
    return {
        "id": str(event.get("id", "")),
        "competition": league_name or event.get("name", "مباريات أخرى"),
        "league_code": league_code,
        "competition_logo": "",
        "home_team": home_team.get("displayName") or home_team.get("name") or "الفريق صاحب الأرض",
        "away_team": away_team.get("displayName") or away_team.get("name") or "الفريق الضيف",
        "home_logo": team_logo(home_team),
        "away_logo": team_logo(away_team),
        "home_score": home.get("score"),
        "away_score": away.get("score"),
        "time": local_time(date_value),
        "status": match_status(event),
        "channel": "، ".join(channel_names),
        "round": (event.get("season") or {}).get("name", ""),
        "url": event_url,
        "source": "ESPN",
    }


def main():
    now = datetime.now(CAIRO)
    date_key = now.strftime("%Y%m%d")
    session = requests.Session()
    session.headers.update({"User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishFixtures/1.0)", "Accept": "application/json"})
    matches = []
    successful_sources = []
    failures = []

    for league in LEAGUES:
        url = f"{BASE}/{league}/scoreboard"
        try:
            response = session.get(url, params={"dates": date_key}, timeout=20)
            response.raise_for_status()
            payload = response.json()
            successful_sources.append(league)
            league_name = ""
            league_items = payload.get("leagues") or []
            if league_items:
                league_name = league_items[0].get("name", "")
            for event in payload.get("events") or []:
                parsed = parse_event(event, league_name, league)
                if parsed and parsed["id"]:
                    matches.append(parsed)
        except Exception as exc:
            failures.append(f"{league}: {exc}")
            logging.warning("ESPN source %s failed: %s", league, exc)

    if not successful_sources:
        raise RuntimeError("All ESPN scoreboard requests failed; previous match data was preserved. " + "; ".join(failures))

    unique = {}
    for match in matches:
        unique[match["id"]] = match
    matches = sorted(unique.values(), key=lambda item: item["time"])

    payload = {
        "source": "ESPN public soccer scoreboard",
        "source_url": "https://www.espn.com/soccer/",
        "date": now.strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(matches),
        "coverage": successful_sources,
        "matches": matches,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(matches)} matches for {payload['date']} from {len(successful_sources)} ESPN competitions.")
    if failures:
        print("Unavailable competitions: " + "; ".join(failures))


if __name__ == "__main__":
    main()
