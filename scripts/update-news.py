#!/usr/bin/env python3
"""Refresh the platform's Arabic breaking-news list from Youm7's official RSS feed."""
import html
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

FEED_URL = "https://www.youm7.com/rss/SectionRss?SectionID=65"
OUTPUT = Path("news-data.json")

def clean_text(value):
    value = html.unescape(value or "")
    value = re.sub(r"<[^>]+>", " ", value)
    return re.sub(r"\\s+", " ", value).strip()

def main():
    request = urllib.request.Request(
        FEED_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishNewsBot/1.0)"}
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        xml_data = response.read()

    root = ET.fromstring(xml_data)
    items = []
    for item in root.findall(".//item"):
        title = clean_text(item.findtext("title"))
        link = (item.findtext("link") or "").strip()
        description = clean_text(item.findtext("description"))
        pub_date = (item.findtext("pubDate") or "").strip()
        if not title or not link.startswith("https://www.youm7.com/"):
            continue
        date_label = ""
        if pub_date:
            try:
                date_label = parsedate_to_datetime(pub_date).astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
            except (TypeError, ValueError, OverflowError):
                date_label = pub_date
        items.append({
            "title_ar": title,
            "summary_ar": description[:420],
            "url": link,
            "date_label": date_label,
            "source": "اليوم السابع"
        })
        if len(items) >= 30:
            break

    if not items:
        raise RuntimeError("The RSS feed returned no usable news items; keeping the previous file.")

    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    payload = {"updated_at": now, "updated_label": now, "source_url": FEED_URL, "items": items}
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(f"Updated {len(items)} Arabic news items at {now}")

if __name__ == "__main__":
    main()
