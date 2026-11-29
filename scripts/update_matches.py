#!/usr/bin/env python3
"""Fetch selected football fixtures from ESPN and attach matching Btolat goal videos."""
from __future__ import annotations

import json
import logging
import re
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

OUTPUT = Path("matches-data.json")
CAIRO = ZoneInfo("Africa/Cairo")
BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
GOALS_URL = "https://mobile.btolat.com/video/type/15/أهداف-المباريات"

# Only competitions requested for the platform.
LEAGUES = [
    "egy.1", "egy.cup", "eng.1", "esp.1",
    "caf.nations", "uefa.euro", "fifa.world", "caf.confed",
]
LEAGUE_NAMES = {
    "egy.1": "الدوري المصري",
    "egy.cup": "كأس مصر",
    "eng.1": "الدوري الإنجليزي",
    "esp.1": "الدوري الإسباني",
    "caf.nations": "كأس الأمم الأفريقية",
    "uefa.euro": "كأس أمم أوروبا",
    "fifa.world": "كأس العالم",
    "caf.confed": "كأس الكونفدرالية",
}

# Conservative Arabic aliases: a video is attached only when BOTH teams are found.
TEAM_ALIASES = {
    "liverpool": ["ليفربول"], "everton": ["ايفرتون", "إيفرتون"],
    "arsenal": ["ارسنال", "أرسنال"], "manchester city": ["مانشستر سيتي"],
    "manchester united": ["مانشستر يونايتد"], "tottenham hotspur": ["توتنهام"],
    "chelsea": ["تشيلسي"], "newcastle united": ["نيوكاسل"],
    "brighton & hove albion": ["برايتون"], "brighton": ["برايتون"],
    "sunderland": ["سندرلاند"], "brentford": ["برينتفورد"],
    "crystal palace": ["كريستال بالاس"], "fulham": ["فولهام"],
    "afc bournemouth": ["بورنموث"], "bournemouth": ["بورنموث"],
    "aston villa": ["استون فيلا", "أستون فيلا"], "west ham united": ["وست هام"],
    "nottingham forest": ["نوتنجهام فورست", "نوتنغهام فورست"],
    "real madrid": ["ريال مدريد"], "barcelona": ["برشلونة"],
    "atletico madrid": ["اتلتيكو مدريد", "أتلتيكو مدريد"],
    "athletic club": ["اتلتيك بلباو", "أتلتيك بلباو"],
    "real sociedad": ["ريال سوسيداد"], "sevilla": ["اشبيلية", "إشبيلية"],
    "valencia": ["فالنسيا"], "villarreal": ["فياريال"],
    "osasuna": ["اوساسونا", "أوساسونا"], "girona": ["جيرونا"],
    "al ahly": ["الاهلي", "الأهلي"], "zamalek": ["الزمالك"],
    "pyramids": ["بيراميدز"], "ceramica cleopatra": ["سيراميكا كليوباترا"],
    "ismaily": ["الاسماعيلي", "الإسماعيلي"], "maniema union": ["مانيما"],
    "singida black stars": ["سينجيدا بلاك ستارز", "سينجيدا"],
    "usm alger": ["اتحاد العاصمة"], "club sportiv sfaxien": ["الصفاقسي"],
    "wydad": ["الوداد"], "rivers united": ["ريفرز يونايتد"],
    "young africans": ["يانج افريكانز", "يانج أفريكانز"],
}

def normalize(value: str) -> str:
    value = str(value or "").lower()
    value = value.translate(str.maketrans({"أ":"ا", "إ":"ا", "آ":"ا", "ى":"ي", "ة":"ه"}))
    value = re.sub(r"[ًٌٍَُِّْـ]", "", value)
    return re.sub(r"[^a-z0-9\u0600-\u06ff]+", " ", value).strip()

def team_terms(name: str) -> list[str]:
    key = normalize(name)
    for known, aliases in TEAM_ALIASES.items():
        known_key = normalize(known)
        if key == known_key or key.endswith(" " + known_key) or known_key in key:
            return [normalize(name), *[normalize(alias) for alias in aliases]]
    return [key] if key else []

class VideoLinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self._href = ""
        self._text = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            attrs = dict(attrs)
            self._href = attrs.get("href", "")
            self._text = []

    def handle_data(self, data):
        if self._href:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href:
            match = re.search(r"/video/(\d+)", self._href)
            title = " ".join(" ".join(self._text).split())
            if match and title:
                url = self._href if self._href.startswith("http") else "https://mobile.btolat.com" + self._href
                self.links.append({"id": match.group(1), "title": title, "url": url})
            self._href = ""
            self._text = []

def attach_btolat_videos(matches, session):
    try:
        response = session.get(GOALS_URL, timeout=20)
        response.raise_for_status()
        response.encoding = response.apparent_encoding
        parser = VideoLinkParser()
        parser.feed(response.text)
        videos = parser.links
        print(f"Btolat page: HTTP {response.status_code}, {len(response.text)} characters, {len(videos)} video links parsed.")
        print("Btolat examples: " + " | ".join(video["title"] for video in videos[:5]))
    except Exception as exc:
        logging.warning("Btolat goals page unavailable: %s", exc)
        return

    attached = 0
    for match in matches:
        home_terms = team_terms(match.get("home_team", ""))
        away_terms = team_terms(match.get("away_team", ""))
        if not home_terms or not away_terms:
            continue
        for video in videos:
            title = normalize(video["title"])
            if not (any(term and term in title for term in home_terms)
                    and any(term and term in title for term in away_terms)):
                continue
            # Prefer full match goals/highlights or match summaries, not single-goal clips.
            if not any(word in title for word in ("اهداف مباراه", "ملخص مباراه", "اهداف وملخص")):
                continue
            match["video_url"] = video["url"]
            match["video_title"] = video["title"]
            match["video_source"] = "Btolat"
            attached += 1
            break
    print(f"Attached Btolat goal videos to {attached} matches.")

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
        "competition": league_name or LEAGUE_NAMES.get(league_code) or event.get("name", "مباريات أخرى"),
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
    session.headers.update({
        "User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishFixtures/1.0)",
        "Accept": "application/json,text/html,*/*",
    })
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
            league_items = payload.get("leagues") or []
            league_name = (league_items[0].get("name") if league_items else "") or LEAGUE_NAMES.get(league, "")
            for event in payload.get("events") or []:
                parsed = parse_event(event, league_name, league)
                if parsed and parsed["id"]:
                    matches.append(parsed)
        except Exception as exc:
            failures.append(f"{league}: {exc}")
            logging.warning("ESPN source %s failed: %s", league, exc)

    if not successful_sources:
        raise RuntimeError("All ESPN scoreboard requests failed; previous match data was preserved. " + "; ".join(failures))

    unique = {match["id"]: match for match in matches}
    matches = sorted(unique.values(), key=lambda item: item["time"])
    attach_btolat_videos(matches, session)

    payload = {
        "source": "ESPN fixtures and scores; Btolat match goals",
        "source_url": "https://www.espn.com/soccer/",
        "video_source_url": GOALS_URL,
        "date": now.strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(matches),
        "coverage": successful_sources,
        "matches": matches,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    video_count = sum(1 for match in matches if match.get("video_url"))
    print(f"Saved {len(matches)} selected matches; attached {video_count} Btolat videos.")
    if failures:
        print("Unavailable competitions: " + "; ".join(failures))

if __name__ == "__main__":
    main()
