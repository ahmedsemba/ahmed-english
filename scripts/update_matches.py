#!/usr/bin/env python3
"""Publish today's football fixtures and kickoff times only."""
from __future__ import annotations

import json
import logging
from datetime import datetime, timezone, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

OUTPUT = Path("matches-data.json")
CAIRO = ZoneInfo("Africa/Cairo")
WINWIN_ENDPOINT = "https://www.winwin.com/api/component_data/match_landing_section/82053"
SOURCE_URL = "https://www.winwin.com/كرة-قدم/مواعيد-ونتائج-مباريات-اليوم-بث-مباشر"


def fetch_today_fixtures(session: requests.Session, match_date):
    """Fetch the selected date's fixture list; never request live scores/progress."""
    date_text = match_date.isoformat()
    next_day = match_date + timedelta(days=1)
    params = {
        "path": "/matches",
        "v": "01",
        "date": match_date.strftime("%Y%m%d"),
        "from": date_text + "T05:00:00Z",
        "to": next_day.isoformat() + "T05:00:00Z",
    }
    response = session.get(WINWIN_ENDPOINT, params=params, timeout=30)
    response.raise_for_status()
    data = response.json()
    if not isinstance(data, list):
        raise RuntimeError("Winwin returned an unexpected fixture format.")

    fixtures = []
    seen = set()
    for group in data:
        if not isinstance(group, dict):
            continue
        league = group.get("league") or {}
        for item in group.get("matches") or []:
            if item.get("date") and item.get("date") != date_text:
                continue
            match_id = str(item.get("id") or "")
            if not match_id or match_id in seen:
                continue
            team1 = item.get("team1") or {}
            team2 = item.get("team2") or {}
            home = str(team1.get("name") or "").strip()
            away = str(team2.get("name") or "").strip()
            if not home or not away:
                continue
            seen.add(match_id)

            channels = []
            for channel in item.get("matchChannels") or []:
                name = str(channel.get("name") or "").strip()
                if name and name not in channels:
                    channels.append(name)

            fixtures.append({
                "id": "winwin-" + match_id,
                "competition": str(league.get("name") or "مباريات أخرى").strip(),
                "home_team": home,
                "away_team": away,
                "home_logo": team1.get("logo") or "",
                "away_logo": team2.get("logo") or "",
                "time": item.get("kickoffTime") or "--:--",
                "channel": "، ".join(channels) or "لم تُحدد بعد",
            })

    if not fixtures:
        raise RuntimeError(
            f"Winwin returned no fixtures for {date_text}; keeping the previous published file."
        )
    fixtures.sort(key=lambda item: item["time"] if item["time"] != "--:--" else "99:99")
    return fixtures


def main():
    now = datetime.now(CAIRO)
    session = requests.Session()
    session.headers.update({
        "User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishDailyFixtures/1.0)",
        "Accept": "application/json",
        "Accept-Language": "ar,en;q=0.8",
    })
    fixtures = fetch_today_fixtures(session, now.date())
    payload = {
        "source": "Winwin",
        "source_url": SOURCE_URL,
        "date": now.strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(fixtures),
        "matches": fixtures,
    }
    OUTPUT.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    logging.info("Published %s fixtures for %s.", len(fixtures), now.date())


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    main()
