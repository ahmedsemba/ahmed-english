#!/usr/bin/env python3
"""Refresh the platform's Arabic breaking-news list from Youm7's official RSS feed."""
import html
import json
import re
import time
import urllib.request
import urllib.error
import feedparser
from datetime import datetime
from email.utils import parsedate_to_datetime
from pathlib import Path
from zoneinfo import ZoneInfo

FEED_URL = "https://www.youm7.com/rss/SectionRss?SectionID=65"
OUTPUT = Path("news-data.json")
CAIRO = ZoneInfo("Africa/Cairo")


def clean_text(value):
    value = html.unescape(value or "")
    value = re.sub(r"<[^>]+>", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def parse_feed(xml_data):
    # feedparser is deliberately tolerant of imperfect RSS/XML responses.
    # Some Youm7 descriptions contain malformed markup that breaks strict XML parsers.
    parsed = feedparser.parse(xml_data)
    return parsed.entries


def cairo_label(value):
    try:
        dt = parsedate_to_datetime(value).astimezone(CAIRO)
        return dt.strftime("%Y-%m-%d %H:%M") + " بتوقيت مصر"
    except (TypeError, ValueError, OverflowError):
        return value


def main():
    request = urllib.request.Request(
        FEED_URL,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "Accept": "application/rss+xml, application/xml, text/xml, */*", "Accept-Language": "ar-EG,ar;q=0.9,en;q=0.8", "Referer": "https://www.youm7.com/", "Cache-Control": "no-cache"}
    )
    # Retry brief RSS outages instead of failing the scheduled refresh immediately.
    last_error = None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                xml_data = response.read()
            break
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
            if attempt == 4:
                raise RuntimeError("Youm7 RSS unavailable after 3 attempts: " + str(exc)) from exc
            time.sleep(5 * (attempt + 1))

    root = parse_feed(xml_data)
    print("RSS diagnostic:", {"entries": len(root), "first_entries": [{"keys": list(x.keys()), "link": x.get("link"), "title": x.get("title")} for x in root[:5]]})
    items = []
    for item in root:
        title = clean_text(item.get("title", ""))
        link = (item.get("link") or "").strip()
        description = clean_text(item.get("summary", item.get("description", "")))
        pub_date = (item.get("published") or item.get("updated") or "").strip()
        if not title or not link.startswith(("https://www.youm7.com/", "http://www.youm7.com/", "https://youm7.com/")):
            continue
        items.append({
            "category": "breaking",
            "title_ar": title,
            "summary_ar": description[:420],
            "url": link,
            "date_label": cairo_label(pub_date) if pub_date else "",
            "source": "اليوم السابع"
        })
        if len(items) >= 30:
            break

    if not items:
        raise RuntimeError("The RSS feed returned no usable news items; keeping the previous file. Parsed entries: " + str(len(root)))

    now = datetime.now(CAIRO)
    updated = now.isoformat(timespec="seconds")
    updated_label = now.strftime("%Y-%m-%d %H:%M") + " بتوقيت مصر"
    payload = {
        "updated_at": updated,
        "updated_label": updated_label,
        "source_url": FEED_URL,
        "items": items
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {len(items)} Arabic news items at {updated_label}")


if __name__ == "__main__":
    main()
