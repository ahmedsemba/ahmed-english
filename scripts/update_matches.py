#!/usr/bin/env python3
"""Fetch selected football fixtures, kickoff times, and scores."""
from __future__ import annotations

import json
import logging
import re
import hashlib
import unicodedata
from datetime import datetime, timezone, timedelta
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

OUTPUT = Path("matches-data.json")
CAIRO = ZoneInfo("Africa/Cairo")
BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"

# Only competitions requested for the platform.
LEAGUES = [
    "egy.1", "eng.1", "esp.1", "fra.1", "ita.1", "tur.1", "uefa.europa",
    "caf.nations", "uefa.euro", "fifa.world", "fifa.world.u20", "caf.confed",
]
LEAGUE_NAMES = {
    "egy.1": "الدوري المصري",
    "egy.cup": "كأس مصر",
    "eng.1": "الدوري الإنجليزي",
    "esp.1": "الدوري الإسباني",
    "fra.1": "الدوري الفرنسي",
    "ita.1": "الدوري الإيطالي",
    "tur.1": "الدوري التركي",
    "uefa.europa": "الدوري الأوروبي",
    "fifa.world.u20": "كأس العالم للشباب تحت 20 سنة",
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
    "aj auxerre": ["auxerre", "اكسير", "أوكسير"],
    "osasuna": ["اوساسونا", "أوساسونا"], "girona": ["جيرونا"],
    "al ahly": ["الاهلي", "الأهلي"], "zamalek": ["الزمالك"],
    "cd primeiro de agosto": ["primeiro de agosto", "1 agosto", "اول اغسطس"],
    "associacao black bulls": ["black bulls", "بلاك بولز"],
    "as maniema union": ["maniema union", "مانيما يونيون"],
    "club sportif sfaxien": ["club sportiv sfaxien", "sfaxien", "الصفاقسي"],
    "club sportiv sfaxien": ["club sportif sfaxien", "sfaxien", "الصفاقسي"],
    "pyramids": ["بيراميدز"], "ceramica cleopatra": ["سيراميكا كليوباترا"],
    "ismaily": ["الاسماعيلي", "الإسماعيلي"], "maniema union": ["مانيما"],
    "singida black stars": ["سينجيدا بلاك ستارز", "سينجيدا"],
    "usm alger": ["اتحاد العاصمة"], "club sportiv sfaxien": ["الصفاقسي"],
    "wydad": ["الوداد"], "rivers united": ["ريفرز يونايتد"],
    "young africans": ["يانج افريكانز", "يانج أفريكانز"],
    "paris saint-germain": ["باريس سان جيرمان", "باريس"],
    "bayern munich": ["بايرن ميونخ", "بايرن ميونيخ"],
    "inter milan": ["انتر", "إنتر", "انتر ميلان"],
    "ac milan": ["ميلان"],
    "juventus": ["يوفنتوس"],
    "napoli": ["نابولي"],
    "roma": ["روما"],
    "borussia dortmund": ["بوروسيا دورتموند", "دورتموند"],
    "rb leipzig": ["لايبزيج", "ليبزيج"],
    "bayer leverkusen": ["باير ليفركوزن", "ليفركوزن"],
    "porto": ["بورتو"],
    "benfica": ["بنفيكا"],
    "sporting cp": ["سبورتنج لشبونة", "سبورتينج"],
    "monaco": ["موناكو"],
    "lyon": ["ليون"],
    "marseille": ["مارسيليا"],
    "lille": ["ليل"],
    "al nassr": ["النصر"],
    "al hilal": ["الهلال"],
    "al ittihad": ["الاتحاد"],
    "al shabab": ["الشباب"],
    "al sadd": ["السد"],
    "esperance": ["الترجي"],
    "mamelodi sundowns": ["ماميلودي صن داونز", "صن داونز"],
    "pyramids fc": ["بيراميدز"],
    "hull city": ["هال سيتي"],
    "deportivo": ["ديبورتيفو"],
    "celta vigo": ["سيلتا فيجو"],
    "stade rennais": ["رين"],
    "toulouse": ["تولوز"],
    "real bamako": ["ريال باماكو"],
    "goztepe": ["جوزتيبي", "غوزتبه", "جوزتبه"],
    "trabzonspor": ["طرابزون سبور", "طرابزون"],
    "lecce": ["ليتشي"],
    "atalanta": ["أتالانتا", "اتالانتا"],
    "besiktas": ["بشكتاش"],
    "galatasaray": ["جالاتا سراي", "غلطة سراي", "جلطة سراي"],
    "cagliari": ["كالياري"],
}

def normalize(value: str) -> str:
    value = unicodedata.normalize("NFKD", str(value or "").lower())
    value = "".join(char for char in value if not unicodedata.combining(char))
    value = value.translate(str.maketrans({"أ":"ا", "إ":"ا", "آ":"ا", "ى":"ي", "ة":"ه", "ç":"c", "ñ":"n"}))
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

def attach_verified_highlights(session, matches):
    """Attach genuine match recaps only from explicitly approved official YouTube channels."""
    base_feed = "https://www.youtube.com/feeds/videos.xml"
    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "yt": "http://www.youtube.com/xml/schemas/2015",
    }
    # Channel IDs were checked against the channels' verified YouTube pages.
    official_channels = {
        "UCJUCcJUeh0Cz2xyKwkw5Q1w": "beIN SPORTS",
        "UCyGa1YEx9ST66rYrJTGIKOw": "UEFA",
        "UCTv-XvfzLX3i4IGWAm4sbmA": "LALIGA",
        "UCr5K057x3mHroPHsNk9OiwA": "CAF TV",
        "UCNyKhK1GI6CUbJ-BDtJ44DA": "Sports United",
    }
    excluded = re.compile(
        r"تحليل|تصريحات|ماذا|لماذا|كيف|مؤتمر|كواليس|توقعات|قبل المباراة|بعد المباراة|"
        r"analysis|reaction|preview|press conference|interview|prediction|"
        r"tactical|review|post.?match|pre.?match|podcast|shorts|reel|"
        r"top.?10|best goals|every goal|all goals|goal of the",
        re.IGNORECASE,
    )
    # Require a match-recap label; single-goal clips and generic football content do not qualify.
    highlight_words = ("ملخص", "highlights", "resumen", "recap", "extended highlights")

    def read_feed(channel_id, source_name):
        try:
            response = session.get(base_feed, params={"channel_id": channel_id}, timeout=10)
            response.raise_for_status()
            root = ET.fromstring(response.content)
        except Exception as exc:
            logging.info("YouTube feed unavailable for %s: %s", source_name, exc)
            return []
        found = []
        for entry in root.findall("atom:entry", ns):
            title = (entry.findtext("atom:title", default="", namespaces=ns) or "").strip()
            video_id = (entry.findtext("yt:videoId", default="", namespaces=ns) or "").strip()
            author_uri = ""
            author = entry.find("atom:author", ns)
            if author is not None:
                author_uri = author.findtext("atom:uri", default="", namespaces=ns) or ""
            entry_channel = (entry.findtext("yt:channelId", default="", namespaces=ns) or "").strip()
            if not video_id or not title:
                continue
            # Exact uploader identity is mandatory; never trust a title or search result alone.
            if entry_channel != channel_id and channel_id not in author_uri:
                continue
            normalized_title = normalize(title)
            if excluded.search(normalized_title):
                continue
            if not any(normalize(word) in normalized_title for word in highlight_words):
                continue
            found.append({
                "title": title,
                "url": "https://www.youtube.com/watch?v=" + video_id,
                "source": source_name,
                "video_id": video_id,
            })
        return found

    videos_by_url = {}
    for channel_id, source_name in official_channels.items():
        for video in read_feed(channel_id, source_name):
            videos_by_url[video["url"]] = video
    entries = list(videos_by_url.values())

    # YouTube's public watch-page metadata provides duration. If it cannot be checked,
    # fail closed rather than embedding a possibly short-form or unrelated upload.
    duration_cache = {}
    def video_duration_seconds(video):
        video_id = video["video_id"]
        if video_id in duration_cache:
            return duration_cache[video_id]
        try:
            response = session.get(
                "https://www.youtube.com/watch",
                params={"v": video_id},
                timeout=10,
            )
            response.raise_for_status()
            match = re.search(r'"lengthSeconds"\s*:\s*"(\d+)"', response.text)
            duration = int(match.group(1)) if match else 0
        except Exception as exc:
            logging.info("Could not verify YouTube duration for %s: %s", video_id, exc)
            duration = 0
        duration_cache[video_id] = duration
        return duration

    # Keep the manually curated fixture association supplied by the site owner.
    verified_overrides = {
        "401932110": {
            "url": "https://youtu.be/062zu5JHOWQ",
            "title": "ملخص الأهلي × CD Primeiro de Agosto",
            "source": "beIN SPORTS",
        },
    }
    attached = 0
    for match in matches:
        if "انتهت" not in str(match.get("status", "")):
            continue
        override = verified_overrides.get(str(match.get("id", "")))
        if override:
            match["video_url"] = override["url"]
            match["video_title"] = override["title"]
            match["video_source"] = override["source"]
            attached += 1

    for match in matches:
        if "انتهت" not in str(match.get("status", "")) or match.get("video_url"):
            continue
        home_terms = [term for term in team_terms(match.get("home_team", "")) if len(term) >= 3]
        away_terms = [term for term in team_terms(match.get("away_team", "")) if len(term) >= 3]
        if not home_terms or not away_terms:
            continue
        for video in entries:
            title = normalize(video["title"])
            padded_title = " " + title + " "
            home_found = any((" " + term + " ") in padded_title for term in home_terms)
            away_found = any((" " + term + " ") in padded_title for term in away_terms)
            if not (home_found and away_found):
                continue
            # 90 seconds is a conservative floor that removes most single clips/reels
            # while retaining legitimate concise match summaries published by leagues.
            if video_duration_seconds(video) < 90:
                continue
            match["video_url"] = video["url"]
            match["video_title"] = video["title"]
            match["video_source"] = video["source"]
            attached += 1
            break
    print(
        f"Attached {attached} match summaries from {len(official_channels)} approved official channels "
        f"({len(entries)} qualifying channel-feed uploads)."
    )
    for match in matches:
        if match.get("video_url"):
            print(
                f"VIDEO MATCH: {match.get('home_team')} - {match.get('away_team')} | "
                f"{match.get('video_source')} | {match.get('video_title')} | {match.get('video_url')}"
            )


class BtolatFixturesParser(HTMLParser):
    """Extract only Egyptian Premier League and Egypt Cup fixtures from Btolat's public score page."""
    def __init__(self):
        super().__init__()
        self.competition = ""
        self.heading_parts = None
        self.anchor = None
        self.anchors = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() in ("h2", "h3"):
            self.heading_parts = []
        elif tag.lower() == "a":
            self.anchor = {"href": dict(attrs).get("href", ""), "competition": self.competition, "parts": []}

    def handle_data(self, data):
        if self.heading_parts is not None:
            self.heading_parts.append(data)
        if self.anchor is not None:
            self.anchor["parts"].append(data)

    def handle_endtag(self, tag):
        if tag.lower() in ("h2", "h3") and self.heading_parts is not None:
            self.competition = " ".join(" ".join(self.heading_parts).split())
            self.heading_parts = None
        elif tag.lower() == "a" and self.anchor is not None:
            self.anchor["text"] = " ".join(" ".join(self.anchor["parts"]).split())
            self.anchors.append(self.anchor)
            self.anchor = None

def parse_btolat_egypt_fixtures(session):
    url = "https://mobile.btolat.com/match-score"
    try:
        response = session.get(url, timeout=20)
        response.raise_for_status()
        response.encoding = response.apparent_encoding
        parser = BtolatFixturesParser()
        parser.feed(response.text)
    except Exception as exc:
        logging.warning("Btolat match schedule unavailable: %s", exc)
        return []

    allowed = {
        normalize("الدوري المصري"): "الدوري المصري",
        normalize("كأس مصر"): "كأس مصر",
    }
    anchors = parser.anchors
    fixtures = []
    for index, item in enumerate(anchors):
        competition = allowed.get(normalize(item.get("competition", "")))
        text = normalize(item.get("text", ""))
        if not competition or not re.search(r"انتهت|لم تبدأ|لم تبدا|\d+\s*['’]\s*\d", text):
            continue
        if index == 0 or index + 1 >= len(anchors):
            continue
        home = anchors[index - 1]
        away = anchors[index + 1]
        if normalize(home.get("competition", "")) != normalize(item.get("competition", "")):
            continue
        if normalize(away.get("competition", "")) != normalize(item.get("competition", "")):
            continue
        home_name, away_name = home.get("text", "").strip(), away.get("text", "").strip()
        if not home_name or not away_name:
            continue

        status_text = item.get("text", "")
        status = "انتهت" if "انتهت" in status_text else "لم تبدأ" if "لم تبدأ" in status_text or "لم تبدا" in status_text else "مباشر"
        home_score = away_score = None
        score_match = re.search(r"انتهت\s+(\d+)\s+(\d+)", status_text)
        if not score_match:
            score_match = re.search(r"\d+\s*['’]\s*(\d+)\s+(\d+)", status_text)
        if score_match:
            home_score, away_score = score_match.group(1), score_match.group(2)
        time_match = re.search(r"(\d{1,2}:\d{2})", status_text)
        time_value = time_match.group(1) if time_match else "--:--"
        href = item.get("href", "")
        match_url = href if href.startswith("http") else "https://mobile.btolat.com" + href if href.startswith("/") else url
        raw_id = re.search(r"(\d+)", href)
        stable = raw_id.group(1) if raw_id else hashlib.sha1((competition + home_name + away_name).encode("utf-8")).hexdigest()[:12]
        fixtures.append({
            "id": "btolat-egy-" + stable,
            "competition": competition,
            "league_code": "",
            "competition_logo": "",
            "home_team": home_name,
            "away_team": away_name,
            "home_logo": "",
            "away_logo": "",
            "home_score": home_score,
            "away_score": away_score,
            "time": time_value,
            "status": status,
            "channel": "",
            "round": "",
            "url": match_url,
            "source": "Btolat",
        })
    print(f"Btolat Egyptian schedule: parsed {len(fixtures)} selected fixtures.")
    return fixtures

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


YALLAKORA_MATCH_CENTER = "https://www.yallakora.com/matches-center"
YALLAKORA_CHANNEL_PREFIX = re.compile(
    r"^(beIN\s*SPORTS(?:\s*(?:EXTRA\s*)?\d+)?|"
    r"(?:بى|بي)\s*ان\s*سبورت(?:\s*اكسترا)?\s*\d*|"
    r"ON\s*Time\s*Sports(?:\s*\d+)?|أون\s*تايم\s*سبورتس(?:\s*\d+)?|اون\s*تايم\s*سبورتس(?:\s*\d+)?|"
    r"Starz\s*Play(?:\s*App)?|MBC\s*Action|Shahid|"
    r"الكأس\s*\d+|قناة\s*الكأس\s*\d+|"
    r"الرياضية\s*المغربية(?:\s*\d+)?|الرياضية\s*السعودية(?:\s*\d+)?|"
    r"أبو\s*ظبي\s*الرياضية(?:\s*\d+)?|ابو\s*ظبي\s*الرياضية(?:\s*\d+)?)",
    re.IGNORECASE,
)
YALLAKORA_MATCH_LINK = re.compile(r"/match/(\d+)/", re.IGNORECASE)
YALLAKORA_TIME = re.compile(r"\b([01]?\d|2[0-3]):([0-5]\d)\b")
YALLAKORA_STATUSES = (
    "الشوط الأول", "الشوط الثاني", "استراحة", "انتهت",
    "لم تبدأ", "لم تبدا", "مباشر", "جارية", "تأجلت", "ألغيت",
)

def parse_yallakora_match_link(text):
    """Extract Arabic team labels and a broadcaster when YallaKora provides one."""
    value = re.sub(r"\s+", " ", str(text or "")).strip()
    value = value.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789"))
    time_match = YALLAKORA_TIME.search(value)
    if not time_match:
        return None

    status_position = -1
    status_value = ""
    for marker in YALLAKORA_STATUSES:
        position = value.find(marker)
        if position >= 0 and (status_position < 0 or position < status_position):
            status_position, status_value = position, marker
    if status_position < 0:
        return None

    prefix = value[:status_position].strip()
    channel_match = YALLAKORA_CHANNEL_PREFIX.match(prefix)
    channel = re.sub(r"\s+", " ", channel_match.group(0)).strip() if channel_match else ""
    body = value[status_position + len(status_value):].strip()
    time_text = time_match.group(0)

    scored = re.search(
        r"(.+?)\s+(\d+)\s*[-–]\s*(\d+)\s+" + re.escape(time_text) + r"\s+(.+)$",
        body,
    )
    if scored:
        home_name, away_name = scored.group(1).strip(), scored.group(4).strip()
    else:
        upcoming = re.search(
            r"(.+?)\s+" + re.escape(time_text) + r"\s+(.+)$",
            body,
        )
        if not upcoming:
            return None
        home_name, away_name = upcoming.group(1).strip(), upcoming.group(2).strip()

    if not home_name or not away_name or home_name == away_name:
        return None
    return {
        "home_team": home_name,
        "away_team": away_name,
        "time": time_text,
        "channel": channel,
    }

def same_team_name(source_name, yalla_name):
    source_terms = set(team_terms(source_name))
    yalla_terms = set(team_terms(yalla_name))
    if source_terms.intersection(yalla_terms) or normalize(source_name) == normalize(yalla_name):
        return True
    # A few YallaKora Arabic display names are longer than the aliases used by ESPN.
    extra_aliases = {
        "cd primeiro de agosto": ("بريميرو دي اوجوستو", "بريميرو دي أوجوستو"),
        "deportivo": ("ديبورتيفو لاكورونيا",),
        "as maniema union": ("أس مانيما يونيون", "اس مانيما يونيون"),
        "celta vigo": ("سيلتا فيغو",),
    }
    for known, aliases in extra_aliases.items():
        known_key = normalize(known)
        if normalize(source_name) == known_key:
            source_terms.update(normalize(alias) for alias in aliases)
        if normalize(yalla_name) in {normalize(alias) for alias in aliases}:
            yalla_terms.add(normalize(yalla_name))
    if source_terms.intersection(yalla_terms):
        return True
    # Accept a longer official Arabic display name containing a known short alias.
    return any(
        len(short) >= 5 and short in long
        for left in source_terms
        for right in yalla_terms
        for short, long in ((left, right), (right, left))
    )


def parse_yallakora_fixtures(session, match_date):
    """Read YallaKora's actual match-card DOM; its cards contain Arabic names and channels."""
    url = YALLAKORA_MATCH_CENTER
    date_value = match_date.strftime("%m/%d/%Y")
    try:
        response = session.get(
            url,
            params={"date": date_value},
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
                "Referer": "https://www.yallakora.com/",
            },
            timeout=30,
        )
        response.raise_for_status()
        soup = BeautifulSoup(response.content, "html.parser")
    except Exception as exc:
        logging.warning("YallaKora match center unavailable for %s: %s", match_date, exc)
        return []

    fixtures = []
    seen = set()
    for competition_card in soup.select(".matchCard"):
        title_node = competition_card.select_one(".tourTitle h2, .tourTitle")
        competition = title_node.get_text(" ", strip=True) if title_node else "مباريات أخرى"
        # This page is a football center; exclude other sports mixed into its listing.
        if any(term in normalize(competition) for term in ("كره السله", "كره يد", "كره الطائره")):
            continue
        for card in competition_card.select(".liItem"):
            link = card.select_one("a[href*='/match/']")
            if not link:
                continue
            href = link.get("href", "")
            id_match = re.search(r"/match/(\d+)/", href)
            if not id_match:
                continue
            match_id = id_match.group(1)
            if match_id in seen:
                continue

            home_node = card.select_one(".teamA p")
            away_node = card.select_one(".teamB p")
            result_node = card.select_one(".MResult")
            time_node = card.select_one(".MResult .time")
            status_node = card.select_one(".matchStatus")
            if not home_node or not away_node or not result_node:
                continue
            home_name = home_node.get_text(" ", strip=True)
            away_name = away_node.get_text(" ", strip=True)
            if not home_name or not away_name:
                continue

            time_value = time_node.get_text(" ", strip=True) if time_node else "--:--"
            time_value = time_value.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789"))
            if not re.search(r"\d{1,2}:\d{2}", time_value):
                time_value = "--:--"
            status_text = status_node.get_text(" ", strip=True) if status_node else ""
            status_norm = normalize(status_text)
            if "انتهت" in status_norm or "نهائي" in status_norm:
                status = "انتهت"
            elif any(word in status_norm for word in ("مباشر", "الشوط", "استراحه", "جاريه")):
                status = "مباشر"
            elif "تاجلت" in status_norm:
                status = "تأجلت"
            elif "الغيت" in status_norm:
                status = "ألغيت"
            else:
                status = "لم تبدأ"

            score_nodes = result_node.select("span.score")
            score_values = [
                node.get_text(" ", strip=True).translate(
                    str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
                )
                for node in score_nodes
            ]
            home_score = score_values[0] if len(score_values) > 0 and score_values[0].isdigit() else None
            away_score = score_values[-1] if len(score_values) > 1 and score_values[-1].isdigit() else None

            channel_node = card.select_one(".channel")
            channel = channel_node.get_text(" ", strip=True) if channel_node else ""
            round_node = card.select_one(".topData .date")
            round_name = round_node.get_text(" ", strip=True) if round_node else ""
            home_img = card.select_one(".teamA img")
            away_img = card.select_one(".teamB img")
            absolute_url = href if href.startswith("http") else "https://www.yallakora.com" + href
            fixtures.append({
                "id": "yallakora-" + match_id,
                "competition": competition,
                "league_code": "",
                "competition_logo": "",
                "home_team": home_name,
                "away_team": away_name,
                "home_logo": home_img.get("src", "") if home_img else "",
                "away_logo": away_img.get("src", "") if away_img else "",
                "home_score": home_score,
                "away_score": away_score,
                "time": time_value,
                "status": status,
                "channel": channel,
                "channel_source": "YallaKora" if channel else "",
                "round": round_name,
                "url": absolute_url,
                "source": "YallaKora",
            })
            seen.add(match_id)

    logging.info("YallaKora DOM parser: extracted %s fixtures for %s.", len(fixtures), match_date)
    return fixtures



def refresh_yallakora_match_details(session, matches, now):
    """Refresh already-started YallaKora fixtures directly from their official detail pages."""
    refreshed = 0
    for match in matches:
        url = str(match.get("url") or "")
        if not url.startswith("https://www.yallakora.com/") or "/match/" not in url:
            continue
        status_now = str(match.get("status") or "")
        # ESPN-confirmed scores/status must never be overwritten by a secondary detail page.
        if match.get("source") == "ESPN" or match.get("score_source") == "ESPN":
            continue
        is_u17 = "تحت 17" in str(match.get("competition") or "")
        if status_now in ("ألغيت", "تأجلت"):
            continue
        has_valid_score = (
            match.get("home_score") is not None
            and match.get("away_score") is not None
            and str(match.get("home_score")).isdigit()
            and str(match.get("away_score")).isdigit()
        )
        # Revisit a finished fixture when either score is missing; keep checking
        # U17 finishes for penalty details as before.
        if status_now == "انتهت" and has_valid_score and (match.get("score_detail") or not is_u17):
            continue
        try:
            kickoff = datetime.strptime(str(match.get("time") or ""), "%H:%M").time()
            kickoff_at = datetime.combine(now.date(), kickoff, tzinfo=CAIRO)
        except ValueError:
            continue
        if now < kickoff_at - timedelta(minutes=5):
            continue
        try:
            response = session.get(url, timeout=15)
            response.raise_for_status()
            soup = BeautifulSoup(response.content, "html.parser")
            result = soup.select_one(".mtchDtlsRslt")
            if not result:
                continue
            status_node = result.select_one("p.status")
            status_norm = normalize(status_node.get_text(" ", strip=True) if status_node else "")
            if "انتهت" in status_norm or "نهائي" in status_norm:
                match["status"] = "انتهت"
            elif any(word in status_norm for word in ("مباشر", "الشوط", "استراحه", "جاريه")):
                match["status"] = "مباشر"
            elif "تاجلت" in status_norm:
                match["status"] = "تأجلت"
            elif "الغيت" in status_norm:
                match["status"] = "ألغيت"
            score_nodes = result.select(".matchResult .result span.a, .matchResult .result span.b")
            scores = [node.get_text(" ", strip=True).translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")) for node in score_nodes]
            if len(scores) >= 2 and scores[0].isdigit() and scores[1].isdigit():
                match["home_score"], match["away_score"] = scores[0], scores[1]
            penalties = result.select_one(".penaltyRes")
            if penalties:
                penalty_text = penalties.get_text(" ", strip=True)
                if penalty_text:
                    match["score_detail"] = "ركلات الترجيح: " + penalty_text.strip("() ")
            if match.get("status") == "انتهت":
                refreshed += 1
        except Exception as exc:
            logging.info("YallaKora detail refresh skipped for %s: %s", url, exc)
    logging.info("Refreshed %s started/finished YallaKora match detail pages.", refreshed)
    return refreshed


def merge_espn_scores_into_yallakora(yalla_matches, espn_matches):
    """Use ESPN scores only when both teams and kickoff time identify one exact fixture."""
    merged = 0
    for yalla in yalla_matches:
        candidates = [
            event for event in espn_matches
            if event.get("time") == yalla.get("time")
            and same_team_name(event.get("home_team", ""), yalla.get("home_team", ""))
            and same_team_name(event.get("away_team", ""), yalla.get("away_team", ""))
        ]
        if len(candidates) != 1:
            continue
        event = candidates[0]
        if event.get("home_score") is not None and event.get("away_score") is not None:
            yalla["home_score"] = event["home_score"]
            yalla["away_score"] = event["away_score"]
            yalla["score_source"] = "ESPN"
        if event.get("status") in ("مباشر", "انتهت"):
            yalla["status"] = event["status"]
            yalla["score_source"] = "ESPN"
        merged += 1
    logging.info("ESPN scores safely matched to %s YallaKora fixtures.", merged)


def attach_yallakora_channels(session, matches, match_date):
    """Attach Egypt-facing broadcaster names from YallaKora's official match center."""
    date_value = match_date.strftime("%m/%d/%Y")
    url = YALLAKORA_MATCH_CENTER
    try:
        response = session.get(
            url,
            params={"date": date_value},
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
                "Referer": "https://www.yallakora.com/",
            },
            timeout=25,
        )
        response.raise_for_status()
        soup = BeautifulSoup(response.content, "html.parser")
    except Exception as exc:
        logging.warning("YallaKora channel source unavailable for %s: %s", match_date, exc)
        return

    yalla_rows = []
    seen = set()
    for link in soup.find_all("a", href=True):
        href = str(link.get("href") or "")
        id_match = YALLAKORA_MATCH_LINK.search(href)
        if not id_match:
            continue
        parsed = parse_yallakora_match_link(link.get_text(" ", strip=True))
        if not parsed:
            continue
        key = (id_match.group(1), parsed["channel"])
        if key in seen:
            continue
        seen.add(key)
        yalla_rows.append(parsed)

    attached = 0
    for match in matches:
        direct = [
            row for row in yalla_rows
            if same_team_name(match.get("home_team", ""), row["home_team"])
            and same_team_name(match.get("away_team", ""), row["away_team"])
        ]
        reversed_order = [
            row for row in yalla_rows
            if same_team_name(match.get("home_team", ""), row["away_team"])
            and same_team_name(match.get("away_team", ""), row["home_team"])
        ]
        candidates = direct if direct else reversed_order
        if len(candidates) > 1:
            same_time = [row for row in candidates if row["time"] == str(match.get("time") or "")]
            candidates = same_time
        if len(candidates) == 1:
            row = candidates[0]
            # Use YallaKora's Arabic team labels when its match row is an exact match.
            if direct:
                arabic_home, arabic_away = row["home_team"], row["away_team"]
            else:
                arabic_home, arabic_away = row["away_team"], row["home_team"]
            if re.search(r"[\u0600-\u06ff]", arabic_home) and re.search(r"[\u0600-\u06ff]", arabic_away):
                match["home_team"] = arabic_home
                match["away_team"] = arabic_away
            match["channel"] = row["channel"]
            if row["channel"]:
                match["channel_source"] = "YallaKora"
            else:
                match.pop("channel_source", None)
            attached += 1

    logging.info(
        "YallaKora broadcaster data: parsed %s match rows; attached %s channel names.",
        len(yalla_rows), attached,
    )

def parse_bein_matches(session, match_date):
    """Read today's Arabic fixtures, live scores, and match status from beIN's public match center."""
    url = "https://www.beinsports.com/ar-mena/نتائج-مباشرة-page_scores"
    response = session.get(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
            "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
            "Referer": "https://www.beinsports.com/ar-mena/",
        },
        timeout=30,
    )
    response.raise_for_status()
    soup = BeautifulSoup(response.content, "html.parser")
    fixtures = []
    seen = set()

    for file_list in soup.select("div.fileList"):
        group = file_list.find_parent("div", class_="bng-rounded-md")
        heading = group.find("h1", recursive=True) if group else None
        competition = heading.get_text(" ", strip=True) if heading else "مباريات أخرى"

        for wrapper in file_list.select("div.fileInput"):
            card = wrapper.select_one('[aria-label="بطاقة المباراة"]')
            if not card:
                continue
            teams = [node.get_text(" ", strip=True) for node in card.select(".bng-teamName")]
            if len(teams) < 2 or not teams[0] or not teams[1]:
                continue

            score_nodes = card.select(".bng-score")
            if len(score_nodes) < 2:
                continue
            score_values = [node.get_text(" ", strip=True) for node in score_nodes[:2]]
            middle_live = card.select_one(".bng-live")
            center_time = card.select_one(".bng-text-center")
            center_text = (middle_live or center_time).get_text(" ", strip=True) if (middle_live or center_time) else ""
            center_text = center_text.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789"))
            normalized_center = normalize(center_text)

            minute = ""
            minute_match = re.search(r"(\d{1,3})\s*['’′]", center_text)
            if minute_match:
                minute = minute_match.group(1)

            card_text = normalize(card.get_text(" ", strip=True))
            if middle_live:
                if re.search(r"\bft\b|انتهت|نهاية|نهائي", normalized_center):
                    status = "انتهت"
                elif re.search(r"\bht\b|استراحة", normalized_center):
                    status = "استراحة"
                else:
                    status = "مباشر"
            elif re.search(r"انتهت|نهائي", card_text):
                status = "انتهت"
            elif re.search(r"تاجلت", card_text):
                status = "تأجلت"
            elif re.search(r"الغيت", card_text):
                status = "ألغيت"
            else:
                status = "لم تبدأ"

            kickoff_match = re.search(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", center_text)
            kickoff = kickoff_match.group(0) if kickoff_match else "--:--"
            home_score = away_score = None
            if status in ("مباشر", "استراحة", "انتهت"):
                if all(re.fullmatch(r"\d{1,2}", value or "") for value in score_values):
                    home_score, away_score = score_values[0], score_values[1]

            team_info = card.select(".team-info")
            logos = []
            for info in team_info[:2]:
                img = info.select_one("img")
                logos.append((img.get("src") or img.get("data-src") or "") if img else "")
            while len(logos) < 2:
                logos.append("")

            identity = "|".join((match_date.isoformat(), competition, teams[0], teams[1]))
            stable_id = hashlib.sha1(identity.encode("utf-8")).hexdigest()[:16]
            if stable_id in seen:
                continue
            seen.add(stable_id)

            fixtures.append({
                "id": "bein-" + stable_id,
                "competition": competition,
                "league_code": "",
                "competition_logo": "",
                "home_team": teams[0],
                "away_team": teams[1],
                "home_logo": logos[0],
                "away_logo": logos[1],
                "home_score": home_score,
                "away_score": away_score,
                "time": kickoff,
                "status": status,
                "minute": minute,
                "channel": "",
                "round": "",
                "url": url,
                "source": "beIN SPORTS",
            })

    if not fixtures:
        raise RuntimeError("beIN page loaded but no match cards could be parsed; previous match data was preserved.")
    fixtures.sort(key=lambda item: item["time"] if item["time"] != "--:--" else "99:99")
    logging.info("Parsed %s fixtures from beIN Arabic match center for %s.", len(fixtures), match_date)
    return fixtures


def main():
    now = datetime.now(CAIRO)
    session = requests.Session()
    session.headers.update({
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/json,*/*",
        "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
    })

    source_used = ""
    matches = []
    try:
        matches = parse_bein_matches(session, now.date())
        if matches:
            source_used = "beIN SPORTS Arabic match center"
    except Exception as exc:
        logging.exception("Primary beIN source failed; trying YallaKora fallback: %s", exc)

    # Avoid leaving the previous JSON frozen if beIN blocks automated requests.
    if not matches:
        matches = parse_yallakora_fixtures(session, now.date())
        if matches:
            source_used = "YallaKora fallback (beIN temporarily unavailable)"

    if not matches:
        raise RuntimeError("Both beIN and YallaKora returned no fixtures. Existing published JSON was left untouched.")

    try:
        attach_yallakora_channels(session, matches, now.date())
    except Exception as exc:
        logging.warning("Optional YallaKora channel enrichment failed: %s", exc)

    payload = {
        "source": source_used,
        "source_url": "https://www.beinsports.com/ar-mena/نتائج-مباشرة-page_scores" if source_used.startswith("beIN") else YALLAKORA_MATCH_CENTER,
        "date": now.strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(matches),
        "coverage": [source_used],
        "matches": matches,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(matches)} fixtures from {source_used} for {now.date()}.")




def main():
    now = datetime.now(CAIRO)
    session = requests.Session()
    session.headers.update({
        "User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishFixtures/2.0)",
        "Accept": "text/html,application/xhtml+xml,application/json,*/*",
        "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
    })

    # beIN is now the authority for today's fixtures, scores, and match status.
    matches = parse_bein_matches(session, now.date())

    # Keep Egypt-facing TV channel labels when YallaKora has an exact team/time match.
    try:
        attach_yallakora_channels(session, matches, now.date())
    except Exception as exc:
        logging.warning("Optional YallaKora channel enrichment failed: %s", exc)

    payload = {
        "source": "beIN SPORTS Arabic match center; YallaKora used only for optional broadcaster labels",
        "source_url": "https://www.beinsports.com/ar-mena/نتائج-مباشرة-page_scores",
        "date": now.strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(matches),
        "coverage": ["beIN SPORTS"],
        "matches": matches,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(matches)} fixtures from beIN with scores/status where published.")

if __name__ == "__main__":
    main()
