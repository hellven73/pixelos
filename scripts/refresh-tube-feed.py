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
    ("UC4a-Gbdw7vOaccHmFo40b9g", "Learning"),
    ("UCX6b17PVsYBQ0ip5gyeme-Q", "Learning"),
    ("UCY1kMZp36IQSyNx_9h4mpCg", "Science"),
    ("UCHnyfMqiRRG1u-2MsSQLbXA", "Science"),
    ("UCpVm7bg6pXKo1Pr6k5kxG9A", "Science"),
    ("UCYO_jab_esuFRV4b17AJtAw", "Learning"),
    ("UCoxcjq-8xIDTYp3uz647V5A", "Learning"),
    ("UC9-y-6csu5WGm29I7JiwpnA", "Technology"),
    ("UCBa659QWEk1AI4Tg--mrJ2A", "Technology"),
    ("UC6107grRI4m0o2-emgoDnAA", "Science"),
    ("UCUHW94eEFW7hkUMVaZz4eDg", "Science"),
    ("UCZYTClx2T1of7BRZ86-8fow", "Science"),
    ("UC7_gcs09iThXybpVgjHZ_7g", "Science"),
    ("UCYeF244yNGuFefuFKqxIAXw", "Science"),
    ("UC2C_jShtL725hvbm1arSV9w", "Learning"),
    ("UC8butISFwT-Wl7EV0hUK0BQ", "Technology"),
    ("UCsBjURrPoezykLs9EqgamOA", "Technology"),
    ("UCfzlCWGWYyIQ0aLC5w48gBQ", "Technology"),
]
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "media": "http://search.yahoo.com/mrss/"}
PATH = pathlib.Path(__file__).resolve().parents[1] / "public" / "tube-feed.json"

def fetch(channel, kind="uploads"):
    channel_id, category = channel
    playlist = {"regular": "UULF", "shorts": "UUSH"}.get(kind)
    playlist_id = playlist + channel_id[2:] if playlist else None
    url = "https://www.youtube.com/feeds/videos.xml?" + (("playlist_id=" + playlist_id) if playlist_id else ("channel_id=" + channel_id))
    response = subprocess.run(["curl", "--fail", "--silent", "--show-error", "--max-time", "15", "--proto", "=https", url], capture_output=True, check=True)
    if len(response.stdout) > 1_000_000:
        raise ValueError("Unexpected feed size")
    root = ET.fromstring(response.stdout)
    name = root.findtext("a:author/a:name", namespaces=NS) or root.findtext("a:title", namespaces=NS) or ""
    if playlist_id and root.findtext("yt:playlistId", namespaces=NS) != playlist_id:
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
        if kind == "regular":
            item["fullLength"] = True
        elif kind == "shorts":
            item["isShort"] = True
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
    with concurrent.futures.ThreadPoolExecutor(max_workers=18) as pool:
        futures = {pool.submit(fetch, ch, kind): (ch, kind) for ch in CHANNELS for kind in ("uploads", "regular", "shorts")}
        for future in concurrent.futures.as_completed(futures):
            (cid, category), kind = futures[future]
            try:
                items = future.result()
                videos.extend(items)
                if kind == "uploads":
                    sources.append({"id": cid, "name": items[0]["channel"], "category": category, "updatedAt": now})
                fetched += 1
                print(f"PixelTube: {items[0]['channel']} — {len(items)} {kind}")
            except Exception:
                previous = [v for v in old if v.get("channelId") == cid and ((kind == "uploads" and not v.get("fullLength") and not v.get("isShort")) or (kind == "regular" and v.get("fullLength") is True) or (kind == "shorts" and v.get("isShort") is True))]
                videos.extend(previous)
                if kind == "uploads":
                    sources.extend([s for s in before.get("channels", []) if s.get("id") == cid])
                print(f"PixelTube: {category} {kind} feed temporarily unavailable; retained {len(previous)} previous uploads")
    if not fetched:
        print("PixelTube: keeping last published catalogue.")
        return
    # Regular-video playlist membership is authoritative, regardless of fetch order.
    unique = {}
    for v in videos:
        if v["id"] not in unique or v.get("fullLength") is True or (v.get("isShort") is True and not unique[v["id"]].get("fullLength")):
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
