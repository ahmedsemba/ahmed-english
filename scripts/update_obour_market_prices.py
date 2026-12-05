#!/usr/bin/env python3
"""Fetch daily vegetable and fruit wholesale prices from Obour Market."""
import json
import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

SOURCE_URL = "http://www.oboormarket.org.eg/prices_today.aspx"
OUTPUT = Path("obour-market-prices.json")


def as_number(text):
    cleaned = (text or "").strip().replace(",", ".")
    match = re.search(r"-?\d+(?:\.\d+)?", cleaned)
    return float(match.group()) if match else None


def parse_card(card):
    title = card.select_one(".card-header h5") or card.find("h5")
    price_box = card.select_one(".card-title")
    if not title or not price_box:
        return None

    values = [as_number(node.get_text(" ", strip=True))
              for node in price_box.find_all("strong")]
    values = [value for value in values if value is not None]
    if not values:
        return None

    name = title.get_text(" ", strip=True)
    minimum = values[0]
    maximum = values[1] if len(values) > 1 and values[1] > 0 else None

    package_node = card.select_one(".card-block p strong")
    unit_node = card.select_one("span.status")
    chart_node = next(
        (a for a in card.find_all("a", href=True)
         if "chart.aspx" in a["href"].lower()),
        None
    )
    image_node = card.find("img", src=True)

    return {
        "name": name,
        "min_price": minimum,
        "max_price": maximum,
        "package": package_node.get_text(" ", strip=True) if package_node else "",
        "unit": unit_node.get_text(" ", strip=True) if unit_node else "كيلو",
        "chart_url": chart_node["href"] if chart_node else "",
        "image_url": image_node["src"] if image_node else ""
    }


def main():
    response = requests.get(
        SOURCE_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; ObourPricesBot/1.0)"},
        timeout=45
    )
    response.raise_for_status()
    response.encoding = response.apparent_encoding or "utf-8"
    soup = BeautifulSoup(response.text, "html.parser")

    cards = soup.select("div.card")
    items = [item for card in cards if (item := parse_card(card))]
    fruit_start = next(
        (i for i, item in enumerate(items) if "برتقال بلدى" in item["name"]),
        None
    )
    fish_start = next(
        (i for i, item in enumerate(items) if "بلطى 1" in item["name"]),
        None
    )

    if fruit_start is None or fish_start is None or fish_start <= fruit_start:
        raise RuntimeError("لم يتم التعرف على حدود أقسام الخضروات والفاكهة في صفحة المصدر.")
    vegetables = items[:fruit_start]
    fruits = items[fruit_start:fish_start]
    if len(vegetables) < 35 or len(fruits) < 30:
        raise RuntimeError(
            f"البيانات غير مكتملة: خضروات={len(vegetables)}، فاكهة={len(fruits)}"
        )

    now = datetime.now(ZoneInfo("Africa/Cairo"))
    payload = {
        "source_name": "سوق العبور الرسمي",
        "source_url": SOURCE_URL,
        "updated_at": now.isoformat(timespec="seconds"),
        "update_date": now.date().isoformat(),
        "vegetables": vegetables,
        "fruits": fruits,
        "item_count": len(vegetables) + len(fruits)
    }
    OUTPUT.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )
    print(
        f"Updated {OUTPUT}: {len(vegetables)} vegetable items, "
        f"{len(fruits)} fruit items."
    )


if __name__ == "__main__":
    main()
