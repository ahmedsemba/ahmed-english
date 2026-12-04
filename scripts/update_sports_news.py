#!/usr/bin/env python3
"""Refresh the first listing page of Rosa El Youssef's sports category only."""
import json, time, urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup

URL = "https://www.rosaelyoussef.com/category/62"
OUT = Path("sports-news-data.json")
CAIRO = ZoneInfo("Africa/Cairo")

def fetch():
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "ar-EG,ar;q=0.9,en;q=0.8",
        "Referer": "https://www.rosaelyoussef.com/",
        "Cache-Control": "no-cache",
    }
    request = urllib.request.Request(URL, headers=headers)
    last_error = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=35) as response:
                html = response.read()
            break
        except Exception as exc:
            last_error = exc
            if attempt == 3:
                raise RuntimeError(f"Rosa El Youssef unavailable: {exc}") from exc
            time.sleep(5 * (attempt + 1))
    soup = BeautifulSoup(html, "html.parser")
    cards = soup.select(".nclist .cont .card a[href]")
    items, seen = [], set()
    for card in cards:
        href = (card.get("href") or "").strip()
        if href.startswith("/"):
            href = "https://www.rosaelyoussef.com" + href
        if not href.startswith("https://www.rosaelyoussef.com/"):
            continue
        slug = href.rstrip("/").split("/")[-1]
        if not slug.isdigit() or href in seen:
            continue
        title_node = card.select_one("h3")
        title = title_node.get_text(" ", strip=True) if title_node else ""
        if not title:
            continue
        image_node = card.select_one("img")
        image = ""
        if image_node:
            image = image_node.get("src") or image_node.get("data-src") or ""
            if image.startswith("//"):
                image = "https:" + image
        date_node = card.select_one("time")
        date = date_node.get_text(" ", strip=True) if date_node else ""
        items.append({"title": title, "url": href, "image": image, "date": date})
        seen.add(href)
        if len(items) >= 30:
            break
    if not items:
        raise RuntimeError("No valid article cards found on the first sports listing page; previous data preserved.")
    now = datetime.now(CAIRO)
    return {
        "source": "بوابة روز اليوسف",
        "source_url": URL,
        "updated_at": now.isoformat(timespec="seconds"),
        "updated_label": now.strftime("%Y-%m-%d %H:%M") + " بتوقيت مصر",
        "items": items,
    }

def main():
    # GitHub Actions uses UTC. Two cron entries cover Cairo summer/winter time;
    # only the run that lands at 06:30 Cairo time should publish.
    import os
    now = datetime.now(CAIRO)
    if os.environ.get("GITHUB_EVENT_NAME") == "schedule" and (now.hour, now.minute) != (6, 30):
        print(f"Skipping alternate DST schedule at Cairo time {now:%H:%M}; the 06:30 run handles today's update.")
        return
    payload = fetch()
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Published {len(payload['items'])} first-page sports stories at {payload['updated_label']}")

if __name__ == "__main__":
    main()
