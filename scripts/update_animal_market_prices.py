#!/usr/bin/env python3
"""Refresh poultry and fish market snapshots from their public sources."""
import json
import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

POULTRY_URL = "https://www.elmorshdledwagn.com/prices/l2"
FISH_URL = "http://www.oboormarket.org.eg/Prices_ar.aspx"
FISH_NAME = re.compile(r"بلط|بوري|جمبري|سردين|ماكريل|قشر\\s*بياض|مكرونة|موسى|سبيط|كاليماري|سابيا|كابوريا|مرجان|بربون|دنيس|شعور|وقار|قاروص|لوت|كسكمري|باغة|سمك", re.IGNORECASE)
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishMarketPrices/1.0)"}


def number(value):
    match = re.search(r"-?\d+(?:\.\d+)?", (value or "").replace(",", "."))
    return float(match.group()) if match else None


def refresh_poultry(now):
    response = requests.get(POULTRY_URL, headers=HEADERS, timeout=45)
    response.raise_for_status()
    soup = BeautifulSoup(response.content, "html.parser")
    heading = soup.find("h1")
    heading_text = heading.get_text(" ", strip=True) if heading else ""
    date_match = re.search(r"(\d{2})-(\d{2})-(\d{4})", heading_text)
    data_date = f"{date_match.group(3)}-{date_match.group(2)}-{date_match.group(1)}" if date_match else now.date().isoformat()

    items = []
    table = soup.find("table")
    if not table:
        raise RuntimeError("Poultry source table was not found.")
    mode = "single"
    for tr in table.find_all("tr"):
        cells = [td.get_text(" ", strip=True) for td in tr.find_all(["td", "th"])]
        if not cells:
            continue
        if cells[0].strip() == "الصنف":
            mode = "single" if len(cells) > 1 and "سوق" in cells[1] else "range"
            continue
        if len(cells) < 3:
            continue
        name = cells[0].strip()
        first = number(cells[1])
        second = number(cells[2])
        indicator = cells[3].strip() if len(cells) > 3 else ""
        if not name or first is None:
            continue
        item = {"name": name, "indicator": indicator}
        if mode == "single":
            item["price"] = first
            item["price_label"] = "سعر السوق"
        elif first == 0 and (second or 0) == 0:
            item["price"] = None
            item["note"] = "السعر غير معلن بالمصدر"
        elif second == 0:
            item["max_price"] = first
            item["note"] = "الحد الأدنى غير محدد بالمصدر"
        else:
            item["max_price"] = first
            item["min_price"] = second
        items.append(item)

    if len(items) < 15:
        raise RuntimeError(f"Poultry data incomplete: only {len(items)} rows parsed.")
    return {
        "source_name": "المرشد للدواجن",
        "source_url": POULTRY_URL,
        "checked_at": now.isoformat(timespec="seconds"),
        "checked_date": now.date().isoformat(),
        "data_date": data_date,
        "items": items,
        "item_count": len(items),
    }


def refresh_fish(now):
    response = requests.get(FISH_URL, headers=HEADERS, timeout=45)
    response.raise_for_status()
    soup = BeautifulSoup(response.content, "html.parser")
    items = []
    for card in soup.select(".card"):
        heading = card.select_one(".card-header h5")
        price_box = card.select_one(".card-title")
        if not heading or not price_box:
            continue
        name = heading.get_text(" ", strip=True)
        if not FISH_NAME.search(name):
            continue
        prices = [number(node.get_text(" ", strip=True)) for node in price_box.select("strong")]
        if len(prices) < 2 or prices[0] is None or prices[1] is None:
            continue
        package_node = card.select_one(".card-block p strong")
        package = package_node.get_text(" ", strip=True) if package_node else ""
        items.append({
            "name": name,
            "min_price": min(prices[0], prices[1]),
            "max_price": max(prices[0], prices[1]),
            "indicator": package,
            "price_date": now.date().isoformat(),
        })
    if len(items) < 20:
        raise RuntimeError(f"Official Obour fish data incomplete: only {len(items)} rows parsed.")
    return {
        "source_name": "سوق العبور الرسمي",
        "source_url": FISH_URL,
        "checked_at": now.isoformat(timespec="seconds"),
        "checked_date": now.date().isoformat(),
        "data_date": now.date().isoformat(),
        "items": items,
        "item_count": len(items),
    }

def write_json(filename, payload):
    Path(filename).write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    now = datetime.now(ZoneInfo("Africa/Cairo"))
    poultry = refresh_poultry(now)
    fish = refresh_fish(now)
    write_json("poultry-market-prices.json", poultry)
    write_json("fish-market-prices.json", fish)
    print(f"Poultry: {poultry['item_count']} items, source date {poultry['data_date']}")
    print(f"Fish: {fish['item_count']} items, source date {fish['data_date']}")


if __name__ == "__main__":
    main()
