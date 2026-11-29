#!/usr/bin/env python3
"""Fetch Youm7 breaking and sports RSS headlines and prepare bilingual learning cards."""
import json, re, time, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html import unescape

FEEDS = {
    "breaking": "https://www.youm7.com/rss/SectionRss?SectionID=65",
    "sports": "https://www.youm7.com/rss/SectionRss?SectionID=298",
}

def clean(value):
    value = re.sub(r"<[^>]+>", " ", value or "")
    return re.sub(r"\\s+", " ", unescape(value)).strip()

def translate(text):
    if not text:
        return ""
    url = "https://translate.googleapis.com/translate_a/single?" + urllib.parse.urlencode({
        "client": "gtx", "sl": "ar", "tl": "en", "dt": "t", "q": text[:900]
    })
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            data = json.loads(response.read().decode("utf-8"))
        return "".join(part[0] for part in data[0] if part and part[0])
    except Exception:
        return "English translation is temporarily unavailable."

def fetch_category(category, feed_url, updated_label):
    request = urllib.request.Request(feed_url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=25) as response:
        root = ET.fromstring(response.read())
    items = []
    for node in root.findall("./channel/item")[:6]:
        title = clean(node.findtext("title", ""))
        description = clean(node.findtext("description", ""))
        link = node.findtext("link", "")
        published = node.findtext("pubDate", "")
        if not title or not link:
            continue
        summary = description[:420] if description else title
        title_en = translate(title)
        summary_en = title_en if summary == title else translate(summary)
        try:
            dt = parsedate_to_datetime(published).astimezone(timezone.utc)
            date_label = dt.strftime("%Y-%m-%d %H:%M UTC")
        except Exception:
            date_label = ""
        items.append({
            "category": category,
            "title_ar": title,
            "summary_ar": summary,
            "title_en": title_en,
            "summary_en": summary_en,
            "source": "اليوم السابع",
            "url": link,
            "date_label": date_label,
            "updated_label": updated_label
        })
        time.sleep(0.2)
    return items

def main():
    now = datetime.now(timezone.utc)
    updated = now.strftime("%Y-%m-%d %H:%M UTC")
    all_items = []
    for category, feed in FEEDS.items():
        items = fetch_category(category, feed, updated)
        if not items:
            raise SystemExit(f"No items fetched for {category}; keeping previous news.")
        all_items.extend(items)
    with open("news-data.json", "w", encoding="utf-8") as output:
        json.dump({"updated_at": updated, "items": all_items}, output, ensure_ascii=False, indent=2)
    print(f"Saved {len(all_items)} Youm7 news items.")

if __name__ == "__main__":
    main()
