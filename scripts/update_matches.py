#!/usr/bin/env python3
"""Publish a curated list of important football fixtures for Cairo's current day."""
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

CAIRO = ZoneInfo("Africa/Cairo")
OUT = Path("matches-today.json")
API_URL = "https://v3.football.api-sports.io/fixtures"
KEY = os.environ.get("API_FOOTBALL_KEY", "").strip()

# Main competitions requested by the platform owner, plus major continental events.
COMPETITION_RULES = [
    ({"egypt"}, ("premier league", "egyptian premier league", "egypt cup", "egypt cup", "league cup")),
    ({"england"}, ("premier league",)),
    ({"spain"}, ("la liga", "laliga")),
    ({"italy"}, ("serie a",)),
    ({"france"}, ("ligue 1",)),
    ({"turkey"}, ("super lig", "turkish super lig")),
    (set(), ("africa cup of nations", "caf confederation cup", "caf champions league")),
    (set(), ("uefa champions league", "champions league")),
    (set(), ("uefa europa league", "europa league")),
    (set(), ("fifa world cup", "world cup")),
    (set(), ("fifa u-20 world cup", "u20 world cup", "world cup u20", "fifa world cup u-20")),
    (set(), ("uefa super cup", "caf super cup", "african super cup")),
]

IMPORTANT_NATIONAL_TEAMS = {
    "egypt", "morocco", "algeria", "tunisia", "senegal", "nigeria",
    "ivory coast", "côte d'ivoire", "ghana", "cameroon", "south africa",
    "brazil", "argentina", "uruguay", "france", "england", "spain",
    "germany", "italy", "portugal", "netherlands", "belgium", "croatia",
    "japan", "south korea", "korea republic", "saudi arabia", "qatar",
    "united arab emirates", "uae", "usa", "united states", "mexico",
}

def norm(value):
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()

def selected(item):
    league = item.get("league") or {}
    name = norm(league.get("name"))
    country = norm(league.get("country"))
    teams = item.get("teams") or {}
    home = teams.get("home") or {}
    away = teams.get("away") or {}
    home_name = norm(home.get("name"))
    away_name = norm(away.get("name"))
    # Keep the explicitly requested men's FIFA U-20 World Cup, but exclude
    # youth/reserve and women's club fixtures even when the league title is generic.
    is_u20_world_cup = (
        "u20 world cup" in name or "world cup u20" in name or "world cup u 20" in name
    )
    youth_markers = ("u17", "u18", "u19", "u21", "u23", "under 17", "under 18", "under 19", "under 21", "under 23", "reserve", "youth")
    women_markers = ("women", "womens", "ladies")
    team_names = (home_name, away_name)
    def has_marker(value, markers):
        return any(
            re.search(r"(?:^| )" + re.escape(marker) + r"(?: |$)", value)
            for marker in markers
        )

    if has_marker(name, women_markers) or any(
        has_marker(team, women_markers) for team in team_names
    ):
        return False
    if not is_u20_world_cup and (
        has_marker(name, youth_markers)
        or any(has_marker(team, youth_markers) for team in team_names)
    ):
        return False
    for countries, names in COMPETITION_RULES:
        if any(part in name for part in names) and (not countries or country in countries):
            return True

    # Keep friendlies only when both sides are senior national teams and at least
    # one is a major African, Arab, Asian, or globally prominent national side.
    if "friendly" in name:
        teams = item.get("teams") or {}
        home = teams.get("home") or {}
        away = teams.get("away") or {}
        if home.get("national") and away.get("national"):
            h = norm(home.get("name"))
            a = norm(away.get("name"))
            if h in IMPORTANT_NATIONAL_TEAMS or a in IMPORTANT_NATIONAL_TEAMS:
                return True
    return False

def request_fixtures(day):
    query = urllib.parse.urlencode({"date": day.isoformat(), "timezone": "Africa/Cairo"})
    request = urllib.request.Request(
        API_URL + "?" + query,
        headers={"x-apisports-key": KEY, "Accept": "application/json", "User-Agent": "AhmedEnglishPlatform/1.0"},
    )
    last_error = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=35) as response:
                data = json.loads(response.read().decode("utf-8"))
            if data.get("errors"):
                raise RuntimeError("API-Football error category: " + ", ".join(str(k) for k in (data["errors"] if isinstance(data["errors"], dict) else ["unknown"])))
            fixtures = data.get("response")
            if not isinstance(fixtures, list):
                raise RuntimeError("Unexpected fixtures response format.")
            return fixtures
        except (urllib.error.URLError, TimeoutError, OSError, RuntimeError, ValueError) as exc:
            last_error = exc
            if attempt == 2:
                raise RuntimeError("Could not retrieve today's fixtures: " + str(exc)) from exc
            time.sleep(4 * (attempt + 1))
    raise RuntimeError(str(last_error))

def main():
    now = datetime.now(CAIRO)
    day = now.date()

    # The second scheduled run is a safety net. If the first run already
    # published today's data, skip the API call and preserve the daily quota.
    if os.environ.get("ONLY_IF_STALE", "").lower() == "true" and OUT.exists():
        try:
            existing = json.loads(OUT.read_text(encoding="utf-8"))
            if existing.get("date") == day.isoformat():
                print(f"Today's fixtures are already published for {day}; skipping API request.")
                return
        except (OSError, ValueError, TypeError):
            pass

    if not KEY:
        raise RuntimeError("GitHub secret API_FOOTBALL_KEY is missing.")
    all_fixtures = request_fixtures(day)
    chosen = [x for x in all_fixtures if selected(x)]
    chosen.sort(key=lambda x: ((x.get("fixture") or {}).get("date") or ""))

    items = []
    for item in chosen:
        fixture = item.get("fixture") or {}
        teams = item.get("teams") or {}
        league = item.get("league") or {}
        goals = item.get("goals") or {}
        home = teams.get("home") or {}
        away = teams.get("away") or {}
        status = fixture.get("status") or {}
        items.append({
            "id": fixture.get("id"),
            "date": fixture.get("date"),
            "timestamp": fixture.get("timestamp"),
            "status": status.get("short", "NS"),
            "status_long": status.get("long", ""),
            "elapsed": status.get("elapsed"),
            "home": home.get("name", "TBD"),
            "away": away.get("name", "TBD"),
            "home_logo": home.get("logo", ""),
            "away_logo": away.get("logo", ""),
            "home_goals": goals.get("home"),
            "away_goals": goals.get("away"),
            "league": league.get("name", ""),
            "country": league.get("country", ""),
            "league_logo": league.get("logo", ""),
            "round": league.get("round", ""),
            "venue": (fixture.get("venue") or {}).get("name", ""),
        })

    payload = {
        "date": day.isoformat(),
        "updated_at": now.isoformat(timespec="seconds"),
        "updated_label": now.strftime("%Y-%m-%d %H:%M") + " بتوقيت القاهرة",
        "source": "API-Football",
        "source_url": "https://www.api-football.com/",
        "total_checked": len(all_fixtures),
        "count": len(items),
        "items": items,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Published {len(items)} curated fixtures from {len(all_fixtures)} total fixtures for {day} (Cairo).")
    for match in items[:12]:
        print(f"{match['date']} | {match['league']} | {match['home']} - {match['away']}")

if __name__ == "__main__":
    main()
