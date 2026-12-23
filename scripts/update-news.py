#!/usr/bin/env python3
"""Refresh Arabic breaking news by reading Youm7's public section page."""
import html
import json
import re
import time
import urllib.request
import urllib.error
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

SOURCE_URL = "https://www.youm7.com/Section/%D8%A3%D8%AE%D8%A8%D8%A7%D8%B1-%D8%B9%D8%A7%D8%AC%D9%84%D8%A9/65/1"
OUTPUT = Path("news-data.json")
CAIRO = ZoneInfo("Africa/Cairo")


def clean_text(value):
    value = html.unescape(value or "")
    value = re.sub(r"<[^>]+>", " ", value)
    return re.sub(r"\\s+", " ", value).strip()


class Youm7NewsParser(HTMLParser):
    """Collect article links whose title is rendered inside an h3."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_h3 = False
        self.h3_depth = 0
        self.current_href = ""
        self.current_text = []
        self.in_anchor = False
        self.items = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "h3":
            self.in_h3 = True
            self.h3_depth = 1
            self.current_href = ""
            self.current_text = []
        elif self.in_h3:
            if tag == "h3":
                self.h3_depth += 1
            if tag == "a":
                self.in_anchor = True
                self.current_href = attrs.get("href", self.current_href)

    def handle_endtag(self, tag):
        if self.in_h3 and tag == "a":
            self.in_anchor = False
        if self.in_h3 and tag == "h3":
            self.h3_depth -= 1
            if self.h3_depth <= 0:
                title = clean_text(" ".join(self.current_text))
                href = self.current_href.strip()
                if title and href:
                    url = urljoin("https://www.youm7.com", href)
                    if "/story/" in url and url.startswith("https://www.youm7.com/"):
                        self.items.append({"title": title, "url": url})
                self.in_h3 = False
                self.h3_depth = 0

    def handle_data(self, data):
        if self.in_h3:
            self.current_text.append(data)


def fetch_page():
    request = urllib.request.Request(
        SOURCE_URL,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "ar-EG,ar;q=0.9,en;q=0.8",
            "Referer": "https://www.youm7.com/",
            "Cache-Control": "no-cache",
        },
    )
    last_error = None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return response.read().decode("utf-8", errors="replace")
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
            if attempt == 4:
                raise RuntimeError("Youm7 news page unavailable: " + str(exc)) from exc
            time.sleep(5 * (attempt + 1))
    raise RuntimeError("Youm7 news page unavailable: " + str(last_error))


def main():
    page = fetch_page()
    parser = Youm7NewsParser()
    parser.feed(page)
    # Preserve the first occurrence of each article URL.
    seen = set()
    items = []
    for article in parser.items:
        if article["url"] in seen:
            continue
        seen.add(article["url"])
        items.append({
            "category": "breaking",
            "title_ar": article["title"],
            "summary_ar": "",
            "url": article["url"],
            "date_label": "",
            "source": "اليوم السابع",
        })
        if len(items) >= 30:
            break

    if not items:
        raise RuntimeError("No Youm7 article links were found on the breaking-news page; previous data was kept.")

    now = datetime.now(CAIRO)
    updated = now.isoformat(timespec="seconds")
    updated_label = now.strftime("%Y-%m-%d %H:%M") + " بتوقيت مصر"
    payload = {
        "updated_at": updated,
        "updated_label": updated_label,
        "source_url": SOURCE_URL,
        "items": items,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(f"Updated {len(items)} Youm7 articles at {updated_label}")


if __name__ == "__main__":
    main()
