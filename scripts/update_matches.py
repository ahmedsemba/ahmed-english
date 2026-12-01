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
        diagnostic = {
            "http_status": response.status_code,
            "content_type": response.headers.get("Content-Type", ""),
            "body_bytes": len(response.content),
            "page_title": soup.title.get_text(" ", strip=True) if soup.title else "",
            "fileList": len(soup.select("div.fileList")),
            "fileInput": len(soup.select("div.fileInput")),
            "match_cards": len(soup.select('[aria-label="بطاقة المباراة"]')),
            "team_names": len(soup.select(".bng-teamName")),
            "scores": len(soup.select(".bng-score")),
        }
        logging.error("beIN parser diagnostics: %s", json.dumps(diagnostic, ensure_ascii=False))
        raise RuntimeError("beIN returned no parseable match cards; see parser diagnostics above. Previous match data was preserved.")
    fixtures.sort(key=lambda item: item["time"] if item["time"] != "--:--" else "99:99")
    logging.info("Parsed %s fixtures from beIN Arabic match center for %s.", len(fixtures), match_date)
    return fixtures



def parse_winwin_matches(session, match_date):
    """Parse server-rendered match cards from Winwin's Arabic fixtures page."""
    url = "https://www.winwin.com/كرة-قدم/مواعيد-ونتائج-مباريات-اليوم-بث-مباشر"
    response = session.get(url, timeout=30)
    response.raise_for_status()
    soup = BeautifulSoup(response.content, "html.parser")
    fixtures = []
    seen = set()
    expected_date = match_date.isoformat()

    for card in soup.select("div.app-match-card"):
        link = card.select_one(":scope > a[href]")
        if not link:
            link = card.select_one("a[href]")
        href = (link.get("href") or "").strip() if link else ""
        if expected_date not in href:
            continue

        team_nodes = [
            node for node in card.select("p")
            if any("line-clamp-3" in str(cls) or "line-clamp-2" in str(cls) for cls in (node.get("class") or []))
        ]
        team_names = [node.get_text(" ", strip=True) for node in team_nodes if node.get_text(" ", strip=True)]
        if len(team_names) < 2:
            continue
        home_team, away_team = team_names[0], team_names[1]

        banner = card.select_one(".bg-gray-50 p")
        banner_text = banner.get_text(" ", strip=True) if banner else ""
        competition = banner_text.split("|", 1)[0].strip() if banner_text else ""
        if not competition:
            heading = card.find_previous(["h2", "h3"])
            competition = heading.get_text(" ", strip=True) if heading else "مباريات أخرى"

        score_nodes = []
        for node in card.select("p"):
            classes = node.get("class") or []
            if any("text-[2rem]" in str(cls) for cls in classes):
                value = node.get_text(" ", strip=True)
                if re.fullmatch(r"\d{1,2}", value):
                    score_nodes.append(value)
        score_nodes = score_nodes[:2]

        card_text = card.get_text(" ", strip=True)
        normalized = normalize(card_text)
        minute_match = re.search(r"['’′]\s*([0-9٠-٩۰-۹]{1,3})", card_text)
        if minute_match:
            minute = minute_match.group(1).translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789"))
            status = "مباشر"
        else:
            minute = ""
            if re.search(r"انتهت|نهائي|\bft\b|full time", normalized, re.IGNORECASE):
                status = "انتهت"
            elif re.search(r"تاجلت|تأجلت", card_text):
                status = "تأجلت"
            elif re.search(r"الغيت|ألغيت", card_text):
                status = "ألغيت"
            elif re.search(r"استراحة|\bht\b", normalized, re.IGNORECASE):
                status = "استراحة"
            else:
                status = "لم تبدأ"

        time_match = re.search(r"\b([01]?[0-9]|2[0-3]):([0-5][0-9])\b", card_text)
        kickoff = time_match.group(0) if time_match else "--:--"
        home_score = away_score = None
        if status in ("مباشر", "استراحة", "انتهت") and len(score_nodes) == 2:
            home_score, away_score = score_nodes

        channel_names = []
        channel_strip = card.select_one(".bg-secondary-10")
        if channel_strip:
            for img in channel_strip.select("img[alt]"):
                name = (img.get("alt") or "").strip()
                if name and name.lower() not in ("icon", "tv", "television") and name not in channel_names:
                    channel_names.append(name)

        logos = []
        for team_node in team_nodes[:2]:
            container = team_node.parent
            img = container.select_one("img") if container else None
            logos.append((img.get("src") or img.get("data-src") or "") if img else "")
        while len(logos) < 2:
            logos.append("")

        match_id = re.search(r"-((?:19|20)\d{2}-\d{2}-\d{2})$", href)
        stable_id = hashlib.sha1((expected_date + "|" + href).encode("utf-8")).hexdigest()[:16]
        if stable_id in seen:
            continue
        seen.add(stable_id)

        round_name = banner_text.split("|", 1)[1].strip() if "|" in banner_text else ""
        fixtures.append({
            "id": "winwin-" + stable_id,
            "competition": competition,
            "league_code": "",
            "competition_logo": "",
            "home_team": home_team,
            "away_team": away_team,
            "home_logo": logos[0],
            "away_logo": logos[1],
            "home_score": home_score,
            "away_score": away_score,
            "time": kickoff,
            "status": status,
            "minute": minute,
            "channel": "، ".join(channel_names),
            "round": round_name,
            "url": href if href.startswith("http") else "https://www.winwin.com" + href,
            "source": "Winwin",
        })

    if not fixtures:
        diagnostic = {
            "http_status": response.status_code,
            "content_type": response.headers.get("Content-Type", ""),
            "body_bytes": len(response.content),
            "page_title": soup.title.get_text(" ", strip=True) if soup.title else "",
            "match_cards": len(soup.select("div.app-match-card")),
            "date_links": sum(1 for a in soup.select("div.app-match-card a[href]") if expected_date in (a.get("href") or "")),
            "team_name_nodes": sum(1 for p in soup.select("div.app-match-card p") if any("line-clamp" in str(cls) for cls in (p.get("class") or []))),
            "keyword_counts": {term: response.text.count(term) for term in ("app-match-card", "مباريات اليوم", "مالي تحت 17 سنة", "لم تبدأ", "مباشر", "match-card", "ng-server-context")},
            "body_excerpt": response.text[max(0, response.text.find("مباريات اليوم") - 250):max(0, response.text.find("مباريات اليوم") - 250) + 1800] if "مباريات اليوم" in response.text else response.text[:1800],
        }
        logging.error("Winwin parser diagnostics: %s", json.dumps(diagnostic, ensure_ascii=False))
        raise RuntimeError("Winwin returned no parseable fixtures for today; previous match data was preserved.")

    fixtures.sort(key=lambda item: item["time"] if item["time"] != "--:--" else "99:99")
    logging.info("Parsed %s fixtures from Winwin for %s.", len(fixtures), match_date)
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

    # Winwin is the fixture, score, status, and broadcast-channel source.
    # Fail safely and preserve the last published file if parsing fails.
    matches = parse_winwin_matches(session, now.date())
    payload = {
        "source": "Winwin Arabic match center",
        "source_url": "https://www.winwin.com/كرة-قدم/مواعيد-ونتائج-مباريات-اليوم-بث-مباشر",
        "date": now.strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(matches),
        "coverage": ["Winwin Arabic match center"],
        "matches": matches,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(matches)} fixtures from Winwin for {now.date()}.")



if __name__ == "__main__":
    main()
