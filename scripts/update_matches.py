#!/usr/bin/env python3
"""Publish FilGoal matches for today and yesterday, including scores and TV channels.
The scheduled workflow refreshes both feeds every 15 minutes using Cairo local dates.
"""
import json
import re
import urllib.request
from html.parser import HTMLParser
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

CAIRO = ZoneInfo("Africa/Cairo")
OUT = Path("matches-today.json")
SOURCE_URL = "https://www.filgoal.com/matches?date={date}"
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr"
}


class Node:
    def __init__(self, tag, attrs=None):
        self.tag = tag
        self.attrs = dict(attrs or {})
        self.children = []


class FilGoalTreeParser(HTMLParser):
    """Build a small tolerant HTML tree so each match card can be read as a unit."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("#")
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, attrs))

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        if data:
            self.stack[-1].children.append(data)


def get_html(url):
    request = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "ar-EG,ar;q=0.9,en;q=0.8",
        "Referer": "https://www.filgoal.com/",
    })
    with urllib.request.urlopen(request, timeout=40) as response:
        return response.read().decode("utf-8", errors="replace")


def has_class(node, name):
    return name in node.attrs.get("class", "").split()


def descendants(node):
    for child in node.children:
        if isinstance(child, Node):
            yield child
            yield from descendants(child)


def find_class(node, name):
    return next((child for child in descendants(node) if has_class(child, name)), None)


def find_tag(node, tag):
    return next((child for child in descendants(node) if child.tag == tag), None)


def text_content(node):
    if node is None:
        return ""
    parts = []
    for child in node.children:
        parts.append(child if isinstance(child, str) else text_content(child))
    return " ".join(" ".join(parts).split())


def document_order(node):
    for child in node.children:
        if not isinstance(child, Node):
            continue
        yield child
        # A match card is parsed separately; do not visit its nested elements twice.
        if not has_class(child, "cin_cntnr"):
            yield from document_order(child)


def team_data(side_node):
    team_node = find_class(side_node, "team-clickable") or side_node
    name_node = find_tag(team_node, "strong")
    image_node = find_tag(team_node, "img")
    return (
        text_content(name_node),
        image_node.attrs.get("src", "") if image_node else ""
    )


def parse_score(side_node):
    score_node = find_tag(side_node, "b")
    value = text_content(score_node) if score_node else ""
    if not value or value == "-":
        return None
    try:
        return int(value)
    except ValueError:
        return None


def parse_kickoff(value, day):
    match = re.search(r"(\d{1,2})-(\d{1,2})-(\d{4})\s*-\s*(\d{1,2}):(\d{2})", value or "")
    if not match:
        raise RuntimeError("FilGoal match card has no readable kickoff date: " + str(value))
    day_num, month, year, hour, minute = map(int, match.groups())
    kickoff = datetime(year, month, day_num, hour, minute, tzinfo=CAIRO)
    if kickoff.date() != day:
        raise RuntimeError("FilGoal returned a match outside the requested date.")
    return kickoff


def status_code(label):
    value = str(label or "").strip()
    if any(word in value for word in ("انتهت", "نهاية المباراة")):
        return "FT"
    if "تأجل" in value:
        return "PST"
    if "ألغ" in value:
        return "CANC"
    if "استراحة" in value:
        return "HT"
    if any(word in value for word in ("لم تبدأ", "بعد قليل", "لم تبدأ بعد")):
        return "NS"
    return "LIVE" if value else "NS"


def parse_card(card, league, day):
    home_side = find_class(card, "f")
    away_side = find_class(card, "s")
    status_node = find_class(card, "m")
    aux = find_class(card, "match-aux")
    if not home_side or not away_side or not aux:
        return None

    link = next(
        (node.attrs.get("href", "") for node in descendants(card)
         if node.tag == "a" and re.search(r"/matches/\d+", node.attrs.get("href", ""))),
        ""
    )
    match_id = re.search(r"/matches/(\d+)", link)
    home, home_logo = team_data(home_side)
    away, away_logo = team_data(away_side)
    if not home or not away:
        return None

    channels = []
    venue = ""
    kickoff_text = ""
    for span in (node for node in descendants(aux) if node.tag == "span"):
        icon_refs = [
            child.attrs.get("xlink:href", child.attrs.get("href", ""))
            for child in descendants(span) if child.tag == "use"
        ]
        label = text_content(span)
        if any("fb_screen" in ref for ref in icon_refs):
            if label and label not in channels:
                channels.append(label)
        elif any("fb_calendar" in ref for ref in icon_refs):
            kickoff_text = label
        elif any("fb_field" in ref for ref in icon_refs):
            venue = label

    # FilGoal may include incomplete cards; skip them instead of aborting the update.
    if not kickoff_text:
        return None
    try:
        kickoff = parse_kickoff(kickoff_text, day)
    except RuntimeError:
        return None
    status_label = text_content(status_node)
    return {
        "id": int(match_id.group(1)) if match_id else None,
        "date": kickoff.isoformat(),
        "timestamp": int(kickoff.timestamp()),
        "status": status_code(status_label),
        "status_long": status_label,
        "elapsed": None,
        "home": home,
        "away": away,
        "home_logo": home_logo,
        "away_logo": away_logo,
        "home_goals": parse_score(home_side),
        "away_goals": parse_score(away_side),
        "league": league or "مباريات أخرى",
        "country": "",
        "league_logo": "",
        "round": "",
        "venue": venue,
        "broadcasters": [{"name": name, "url": ""} for name in channels],
        "filgoal_url": link,
    }


def fetch_matches(day):
    url = SOURCE_URL.format(date=day.isoformat())
    html = get_html(url)
    parser = FilGoalTreeParser()
    parser.feed(html)
    parser.close()

    items = []
    current_league = ""
    seen_ids = set()
    for node in document_order(parser.root):
        if node.tag == "h6":
            heading = text_content(node)
            if heading:
                current_league = heading
        if has_class(node, "cin_cntnr"):
            item = parse_card(node, current_league, day)
            if not item:
                continue
            identity = item["id"] or (
                item["date"], item["home"], item["away"]
            )
            if identity in seen_ids:
                continue
            seen_ids.add(identity)
            items.append(item)

    if not items:
        raise RuntimeError("FilGoal page returned no readable match cards; existing data was preserved.")
    return url, items


def make_payload(day, now, source_url, items):
    items.sort(key=lambda item: item["date"])
    return {
        "date": day.isoformat(),
        "updated_at": now.isoformat(timespec="seconds"),
        "updated_label": now.strftime("%Y-%m-%d %H:%M") + " بتوقيت القاهرة",
        "source": "FilGoal",
        "source_url": source_url,
        "broadcaster_source": "FilGoal",
        "count": len(items),
        "items": items,
    }


def main():
    now = datetime.now(CAIRO)
    today = now.date()
    source_url, today_items = fetch_matches(today)
    OUT.write_text(json.dumps(make_payload(today, now, source_url, today_items), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    channel_count = sum(bool(item["broadcasters"]) for item in today_items)
    print(f"Published {len(today_items)} FilGoal matches for {today} (Cairo); {channel_count} have TV channel data.")

    # Separate previous-day feed for the highlights page; preserve last good data on failure.
    yesterday = today - timedelta(days=1)
    yesterday_path = Path("matches-yesterday.json")
    try:
        yesterday_url, yesterday_items = fetch_matches(yesterday)
        payload = make_payload(yesterday, now, yesterday_url, yesterday_items)
        yesterday_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Published {len(yesterday_items)} FilGoal matches for yesterday ({yesterday}).")
    except Exception as error:
        print(f"Yesterday's feed was not refreshed; preserving last valid file: {error}")

    for item in today_items:
        channels = ", ".join(channel["name"] for channel in item["broadcasters"]) or "لم تُحدد في في الجول"
        print(f"{item['home']} - {item['away']} | {channels}")


if __name__ == "__main__":
    from datetime import timedelta
    main()
