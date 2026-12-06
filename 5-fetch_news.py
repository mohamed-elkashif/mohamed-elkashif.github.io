"""يجيب أخبار الإسكندرية من أخبار Google (RSS مجاني بدون مفتاح) ويكتبها في news.json"""
import json, sys, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone

URL = "https://news.google.com/rss/search?q=" + urllib.parse.quote("الإسكندرية when:7d") + "&hl=ar&gl=EG&ceid=EG:ar"
req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())
items, seen = [], set()
for it in root.iter("item"):
    title = (it.findtext("title") or "").strip()
    src = (it.findtext("source") or "").strip()
    if " - " in title:
        head, tail = title.rsplit(" - ", 1)
        title, src = head, src or tail
    if not title or title in seen:
        continue
    seen.add(title)
    try:
        date = parsedate_to_datetime(it.findtext("pubDate")).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        date = ""
    items.append({"title": title, "source": src, "link": (it.findtext("link") or "").strip(), "date": date})
items.sort(key=lambda x: x["date"], reverse=True)
if not items:
    sys.exit("no items")
out = {"updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "items": items[:20]}
json.dump(out, open("news.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(items), "items")
