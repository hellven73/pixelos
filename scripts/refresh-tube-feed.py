"""Refresh the public catalogue from YouTube's documented Atom channel feeds.
Only metadata is fetched. The YouTube player handles all playback and permissions.
An unsuccessful channel fetch preserves that channel's previous published snapshot.
"""
import concurrent.futures
import datetime
import json
import pathlib
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

CHANNELS = [
    ("UCAjipR1MDND0A7sPTH0yvvA", "Gaming"),
    ("UCLA_DiR1FfKNvjuUpBHmylQ", "Science"),
    ("UCsooa4yRKGN_zEE8iknghZA", "Learning"),
    ("UC1sELGmy5jp5fQUugmuYlXQ", "Gaming"),
    ("UCQk7fWv15ChjMJLCRVmtApw", "Sports"),
    ("UC_x5XG1OV2P6uZZ5FSM9Ttw", "Technology"),
    ("UCIOEiCUe61w47MzBfMHlziQ", "Music"),
    ("UCP-Ng5SXUEt0VE-TXqRdL6g", "Creativity"),
]
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "media": "http://search.yahoo.com/mrss/"}
PATH = pathlib.Path(__file__).resolve().parents[1] / "public" / "tube-feed.json"

def fetch(channel, full_length=False):
    channel_id, category = channel
    url = "https://www.youtube.com/feeds/videos.xml?" + (("playlist_id=UULF" + channel_id[2:]) if full_length else ("channel_id=" + channel_id))
    response = subprocess.run(["curl", "--fail", "--silent", "--show-error", "--max-time", "15", "--proto", "=https", url], capture_output=True, check=True)
    if len(response.stdout) > 1_000_000:
        raise ValueError("Unexpected feed size")
    root = ET.fromstring(response.stdout)
    name = root.findtext("a:author/a:name", namespaces=NS) or root.findtext("a:title", namespaces=NS) or ""
    if full_length and root.findtext("yt:playlistId", namespaces=NS) != "UULF" + channel_id[2:]:
        raise ValueError("Unexpected upload playlist")
    if not name:
        raise ValueError("Missing channel")
    items = []
    for e in root.findall("a:entry", NS):
        video_id = e.findtext("yt:videoId", namespaces=NS) or ""
        returned_channel = e.findtext("yt:channelId", namespaces=NS)
        title = e.findtext("a:title", namespaces=NS) or ""
        published = e.findtext("a:published", namespaces=NS) or ""
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id) or not title or returned_channel != channel_id:
            continue
        try:
            dt = datetime.datetime.fromisoformat(published)
            if dt > datetime.datetime.now(datetime.timezone.utc):
                continue
        except (ValueError, TypeError):
            continue
        item = {"id": video_id, "title": title[:240], "channel": name[:100], "channelId": channel_id,
                "category": category, "published": published}
        stats = e.find("media:group/media:community/media:statistics", NS)
        if stats is not None and (stats.get("views") or "").isdigit():
            item["views"] = int(stats.get("views"))
        if full_length:
            item["fullLength"] = True
        items.append(item)
    if not items:
        raise ValueError("No valid entries")
    return items[:15]

def refresh():
    before = json.loads(PATH.read_text()) if PATH.exists() else {"updatedAt": None, "channels": [], "videos": []}
    old = before.get("videos", [])
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    videos = []
    sources = []
    fetched = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        futures = {pool.submit(fetch, ch, full): (ch, full) for ch in CHANNELS for full in (False, True)}
        for future in concurrent.futures.as_completed(futures):
            (cid, category), full = futures[future]
            try:
                items = future.result()
                videos.extend(items)
                if not full:
                    sources.append({"id": cid, "name": items[0]["channel"], "category": category, "updatedAt": now})
                fetched += 1
                print(f"PixelTube: {items[0]['channel']} — {len(items)} {'regular videos' if full else 'public uploads'}")
            except Exception:
                previous = [v for v in old if v.get("channelId") == cid and (not full or v.get("fullLength") is True)]
                videos.extend(previous)
                if not full:
                    sources.extend([s for s in before.get("channels", []) if s.get("id") == cid])
                print(f"PixelTube: {category} {'regular video' if full else 'upload'} feed temporarily unavailable; retained {len(previous)} previous uploads")
    if not fetched:
        print("PixelTube: keeping last published catalogue.")
        return
    # Regular-video playlist membership is authoritative, regardless of fetch order.
    unique = {}
    for v in videos:
        if v["id"] not in unique or v.get("fullLength") is True:
            unique[v["id"]] = v
    result = {"updatedAt": now, "channels": sorted(sources, key=lambda c: c["name"]),
              "videos": sorted(unique.values(), key=lambda v: v["published"], reverse=True)}
    PATH.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(f"PixelTube: {len(unique)} verified-source video entries across {len(sources)} channels.")

if __name__ == "__main__":
    try:
        refresh()
    except Exception as e:
        print(f"PixelTube: feed refresh skipped ({type(e).__name__}); keeping existing snapshot.", file=sys.stderr)
