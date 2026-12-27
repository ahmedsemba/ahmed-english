#!/usr/bin/env python3
"""Publish today's football fixtures from FilGoal for Cairo time."""
import json
import re
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

CAIRO = ZoneInfo("Africa/Cairo")
OUT = Path("matches-today.json")
SOURCE_URL = "https://www.filgoal.com/matches?date={date}"


def fetch_today(day):
    url = SOURCE_URL.format(date=day.isoformat())
    request = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishPlatform/1.0)",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "ar,en;q=0.8",
    })
    with urllib.request.urlopen(request, timeout=40) as response:
        html = response.read().decode("utf-8", errors="replace")

    marker = "window.sportsEngineData.todayMatches"
    if marker not in html:
        raise RuntimeError("FilGoal page did not contain todayMatches data.")
    match = re.search(
        r"window\.sportsEngineData\.todayMatches\s*=\s*(\[.*?\])\s*;",
        html, flags=re.DOTALL
    )
    if not match:
        raise RuntimeError("Could not locate FilGoal todayMatches JSON.")
    fixtures = json.loads(match.group(1))
    if not isinstance(fixtures, list):
        raise RuntimeError("FilGoal returned an unexpected matches format.")
    return fixtures


def status_code(label):
    value = str(label or "").strip()
    if any(word in value for word in ("انتهت", "نهاية المباراة")):
        return "FT"
    if "لم تبدأ" in value:
        return "NS"
    if "تأجل" in value:
        return "PST"
    if "ألغ" in value:
        return "CANC"
    if "استراحة" in value:
        return "HT"
    if any(word in value for word in ("الشوط", "مباشر", "دقيقة")):
        return "LIVE"
    return "LIVE" if value else "NS"


def main():
    now = datetime.now(CAIRO)
    day = now.date()
    fixtures = fetch_today(day)
    try:
        kooora_matches = fetch_kooora_broadcasters()
        print(f\"Loaded broadcaster details for {len(kooora_matches)} Kooora match cards.\")
    except Exception as exc:
        # Fixtures remain available even if the separate broadcaster source is temporarily down.
        kooora_matches = []
        print(f\"Warning: broadcaster source unavailable: {exc}\")
    items = []

    for fixture in fixtures:
        raw_date = str(fixture.get("Date") or "")
        if not raw_date.startswith(day.isoformat()):
            continue
        home = str(fixture.get("HomeTeamName") or "").strip()
        away = str(fixture.get("AwayTeamName") or "").strip()
        league = str(fixture.get("ChampionshipName") or "").strip()
        if not home or not away or not league:
            continue
        try:
            local_date = datetime.fromisoformat(raw_date)
            if local_date.tzinfo is None:
                local_date = local_date.replace(tzinfo=CAIRO)
            else:
                local_date = local_date.astimezone(CAIRO)
        except ValueError as exc:
            raise RuntimeError("Invalid FilGoal kickoff time: " + raw_date) from exc

        current = fixture.get("CurrentMatchStatus") or {}
        status_label = current.get("MatchStatusName") or ""
        home_id = fixture.get("HomeTeamId")
        away_id = fixture.get("AwayTeamId")
        items.append({
            "id": fixture.get("Id"),
            "date": local_date.isoformat(),
            "timestamp": int(local_date.timestamp()),
            "status": status_code(status_label),
            "status_long": status_label,
            "elapsed": (current.get("TimeElapsed") or {}).get("Minutes"),
            "home": home,
            "away": away,
            "home_logo": f"https://semedia.filgoal.com/Photos/Team/Medium/{home_id}.png" if home_id else "",
            "away_logo": f"https://semedia.filgoal.com/Photos/Team/Medium/{away_id}.png" if away_id else "",
            "home_goals": fixture.get("HomeScore"),
            "away_goals": fixture.get("AwayScore"),
            "league": league,
            "country": "",
            "league_logo": "",
            "round": fixture.get("WeekOrRound") or "",
            "venue": "",
            "broadcasters": find_broadcasters(home, away, kooora_matches),
        })

    items.sort(key=lambda item: item["date"])
    payload = {
        "date": day.isoformat(),
        "updated_at": now.isoformat(timespec="seconds"),
        "updated_label": now.strftime("%Y-%m-%d %H:%M") + " بتوقيت القاهرة",
        "source": "FilGoal",
        "source_url": SOURCE_URL.format(date=day.isoformat()),
        "total_checked": len(fixtures),
        "count": len(items),
        "items": items,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Published {len(items)} fixtures from FilGoal for {day} (Cairo).")
    for item in items[:20]:
        print(f"{item['date']} | {item['league']} | {item['home']} - {item['away']} | {item['status_long']}")


if __name__ == "__main__":
    main()class KoooraBroadcastParser(HTMLParser):
    """Read each Kooora match card, teams and verified TV channel."""
    def __init__(self):
        super().__init__()
        self.matches = []
        self.current = None
        self.div_depth = 0
        self.capture = None
        self.text_buffer = []
        self.channel_url = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = (attrs.get("class") or "").split()
        if tag == "div" and "fco-match-list-item" in classes:
            if self.current:
                self._finish_match()
            self.current = {"id": attrs.get("data-match-id") or "", "teams": [], "channels": []}
            self.div_depth = 1
            return
        if not self.current:
            return
        if tag == "div":
            self.div_depth += 1
        if tag == "a" and "fco-tv-channel" in classes:
            self.channel_url = attrs.get("href") or ""
        if tag == "div" and "fco-team-name" in classes and "fco-full-name" in classes:
            self.capture = "team"
            self.text_buffer = []
        elif tag == "div" and "fco-tv-channel__name" in classes:
            self.capture = "channel"
            self.text_buffer = []

    def handle_data(self, data):
        if self.current and self.capture:
            self.text_buffer.append(data)

    def handle_endtag(self, tag):
        if not self.current or tag != "div":
            return
        if self.capture:
            value = " ".join("".join(self.text_buffer).split())
            if value and self.capture == "team":
                self.current["teams"].append(value)
            elif value and self.capture == "channel":
                if not any(x["name"] == value for x in self.current["channels"]):
                    self.current["channels"].append({"name": value, "url": self.channel_url})
                self.channel_url = ""
            self.capture = None
            self.text_buffer = []
        self.div_depth -= 1
        if self.div_depth <= 0:
            self._finish_match()

    def _finish_match(self):
        if self.current:
            self.matches.append(self.current)
        self.current = None
        self.div_depth = 0
        self.capture = None


def fetch_kooora_broadcasters():
    request = urllib.request.Request(KOOORA_URL, headers={
        "User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishPlatform/1.0)",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "ar,en;q=0.8",
    })
    with urllib.request.urlopen(request, timeout=40) as response:
        html = response.read().decode("utf-8", errors="replace")
    parser = KoooraBroadcastParser()
    parser.feed(html)
    parser.close()
    if not parser.matches:
        raise RuntimeError("Kooora returned no match cards; broadcaster data was not refreshed.")
    return parser.matches


def normalize_team(name):
    return " ".join(str(name or "").replace("\\u0640", "").split()).strip()


def find_broadcasters(home, away, kooora_matches):
    aliases = {"كوفنتري سيتي": "كوفينتري سيتي", "نوتنجهام فورست": "نوتنجهام فوريست"}
    home = aliases.get(normalize_team(home), normalize_team(home))
    away = aliases.get(normalize_team(away), normalize_team(away))
    for match in kooora_matches:
        teams = [normalize_team(x) for x in match.get("teams", [])]
        if len(teams) < 2:
            continue
        if (home == teams[0] and away == teams[1]) or (home == teams[1] and away == teams[0]):
            return match.get("channels", [])
    return []



def status_code(label):
    value = str(label or "").strip()
    if any(word in value for word in ("انتهت", "نهاية المباراة")):
        return "FT"
    if "لم تبدأ" in value:
        return "NS"
    if "تأجل" in value:
        return "PST"
    if "ألغ" in value:
        return "CANC"
    if "استراحة" in value:
        return "HT"
    if any(word in value for word in ("الشوط", "مباشر", "دقيقة")):
        return "LIVE"
    return "LIVE" if value else "NS"


def main():
    now = datetime.now(CAIRO)
    day = now.date()
    fixtures = fetch_today(day)
    items = []

    for fixture in fixtures:
        raw_date = str(fixture.get("Date") or "")
        if not raw_date.startswith(day.isoformat()):
            continue
        home = str(fixture.get("HomeTeamName") or "").strip()
        away = str(fixture.get("AwayTeamName") or "").strip()
        league = str(fixture.get("ChampionshipName") or "").strip()
        if not home or not away or not league:
            continue
        try:
            local_date = datetime.fromisoformat(raw_date)
            if local_date.tzinfo is None:
                local_date = local_date.replace(tzinfo=CAIRO)
            else:
                local_date = local_date.astimezone(CAIRO)
        except ValueError as exc:
            raise RuntimeError("Invalid FilGoal kickoff time: " + raw_date) from exc

        current = fixture.get("CurrentMatchStatus") or {}
        status_label = current.get("MatchStatusName") or ""
        home_id = fixture.get("HomeTeamId")
        away_id = fixture.get("AwayTeamId")
        items.append({
            "id": fixture.get("Id"),
            "date": local_date.isoformat(),
            "timestamp": int(local_date.timestamp()),
            "status": status_code(status_label),
            "status_long": status_label,
            "elapsed": (current.get("TimeElapsed") or {}).get("Minutes"),
            "home": home,
            "away": away,
            "home_logo": f"https://semedia.filgoal.com/Photos/Team/Medium/{home_id}.png" if home_id else "",
            "away_logo": f"https://semedia.filgoal.com/Photos/Team/Medium/{away_id}.png" if away_id else "",
            "home_goals": fixture.get("HomeScore"),
            "away_goals": fixture.get("AwayScore"),
            "league": league,
            "country": "",
            "league_logo": "",
            "round": fixture.get("WeekOrRound") or "",
            "venue": "",
        })

    items.sort(key=lambda item: item["date"])
    payload = {
        "date": day.isoformat(),
        "updated_at": now.isoformat(timespec="seconds"),
        "updated_label": now.strftime("%Y-%m-%d %H:%M") + " بتوقيت القاهرة",
        "source": "FilGoal",
        "source_url": SOURCE_URL.format(date=day.isoformat()),
        "total_checked": len(fixtures),
        "count": len(items),
        "items": items,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Published {len(items)} fixtures from FilGoal for {day} (Cairo).")
    for item in items[:20]:
        print(f"{item['date']} | {item['league']} | {item['home']} - {item['away']} | {item['status_long']}")


if __name__ == "__main__":
    main()
