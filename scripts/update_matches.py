#!/usr/bin/env python3
"""Fetch today's public fixtures from YallaKora and write matches-data.json."""
from __future__ import annotations
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://www.yallakora.com"
MATCHES_URL = BASE_URL + "/matches-center"
OUTPUT = Path("matches-data.json")
CAIRO = ZoneInfo("Africa/Cairo")


def clean(node):
    return re.sub(r"\s+", " ", node.get_text(" ", strip=True)) if node else ""


def image_url(node):
    if not node:
        return ""
    return urljoin(BASE_URL, node.get("src") or node.get("data-src") or "")


def score_value(node):
    value = clean(node)
    return value if value and value not in {"-", "—"} else None


def main():
    response = requests.get(
        MATCHES_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishFixtures/1.0)"},
        timeout=30,
    )
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "html.parser")
    page_text = clean(soup)
    if "مباريات اليوم" not in page_text:
        raise RuntimeError("The expected YallaKora match-center page was not returned.")

    matches = []
    seen = set()
    for card in soup.select("div.matchCard"):
        competition = clean(card.select_one(".tourTitle h2")) or clean(card.select_one(".tourTitle"))
        competition_logo = image_url(card.select_one(".tourTitle img"))
        for item in card.select(".item"):
            home = clean(item.select_one(".teamA p"))
            away = clean(item.select_one(".teamB p"))
            if not home or not away:
                continue
            result = item.select_one(".MResult")
            score_nodes = result.select(".score") if result else []
            home_score = score_value(score_nodes[0]) if len(score_nodes) > 0 else None
            away_score = score_value(score_nodes[-1]) if len(score_nodes) > 1 else None
            time_text = clean(result.select_one(".time")) if result else ""
            status = clean(item.select_one(".matchStatus"))
            classes = item.get("class", [])
            if not status:
                if "live" in classes:
                    status = "مباشر"
                elif "finished" in classes or "ended" in classes:
                    status = "انتهت"
                else:
                    status = "لم تبدأ"
            link = item.select_one('a[href*="/match/"]')
            match_url = urljoin(BASE_URL, link.get("href", "")) if link else ""
            match_id = item.get("livescorematchid") or match_url or f"{competition}|{home}|{away}|{time_text}"
            if match_id in seen:
                continue
            seen.add(match_id)
            matches.append({
                "id": str(match_id),
                "competition": competition or "مباريات أخرى",
                "competition_logo": competition_logo,
                "home_team": home,
                "away_team": away,
                "home_logo": image_url(item.select_one(".teamA img")),
                "away_logo": image_url(item.select_one(".teamB img")),
                "home_score": home_score,
                "away_score": away_score,
                "time": time_text,
                "status": status,
                "channel": clean(item.select_one(".channel")),
                "round": clean(item.select_one(".date")),
                "url": match_url,
            })

    now_cairo = datetime.now(CAIRO)
    payload = {
        "source": "YallaKora",
        "source_url": MATCHES_URL,
        "date": now_cairo.strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(matches),
        "matches": matches,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(matches)} fixtures for {payload['date']}.")


if __name__ == "__main__":
    main()
