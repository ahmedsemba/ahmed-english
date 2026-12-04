#!/usr/bin/env python3
"""Connectivity-only check for Elbalad sports category from a GitHub Actions runner.
Does not write to or modify any site data.
"""
import re
import sys
import urllib.request
from bs4 import BeautifulSoup

URL = "https://www.elbalad.news/category/5"
headers = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "ar-EG,ar;q=0.9,en;q=0.8",
    "Cache-Control": "no-cache",
}
req = urllib.request.Request(URL, headers=headers)
try:
    with urllib.request.urlopen(req, timeout=30) as response:
        status = response.status
        html = response.read()
        final_url = response.geturl()
except Exception as exc:
    print(f"ELBALAD_FETCH_FAILED: {type(exc).__name__}: {exc}")
    sys.exit(1)

soup = BeautifulSoup(html, "html.parser")
title = soup.title.get_text(" ", strip=True) if soup.title else "(no title)"
category_present = bool(soup.select_one('a[href="/category/5"], a[href="https://www.elbalad.news/category/5"]'))
article_links = []
seen = set()
for a in soup.select('a[href]'):
    href = a.get("href", "").strip()
    if href.startswith("/"):
        href = "https://www.elbalad.news" + href
    if not re.fullmatch(r"https://www\\.elbalad\\.news/\\d+", href):
        continue
    text = a.get_text(" ", strip=True)
    if len(text) < 12 or href in seen:
        continue
    seen.add(href)
    article_links.append((text, href))

print(f"HTTP_STATUS={status}")
print(f"FINAL_URL={final_url}")
print(f"PAGE_TITLE={title}")
print(f"SPORTS_CATEGORY_LINK_PRESENT={category_present}")
print(f"ARTICLE_LINKS_FOUND={len(article_links)}")
for text, href in article_links[:8]:
    print(f"ARTICLE: {text[:150]} | {href}")

if status != 200 or not category_present or not article_links:
    print("ELBALAD_TEST_FAILED: page or article links were not reliably detected.")
    sys.exit(1)

print("ELBALAD_TEST_PASSED: GitHub Actions runner can access the sports page and extract article links.")

# Trigger a second isolated connectivity run after workflow registration.
