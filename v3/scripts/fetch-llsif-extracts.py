"""Download LLSIF transparent card extracts from kachagain.com.

Usage:
    python -I fetch_llsif_extracts.py OUT_DIR [--group aqours|muse|all] [--delay 1.0] [--limit N]

Reads https://kachagain.com/llsif/app/sets.json and fetches, per card id:
    /llsif/extracts/{id}.png     idolized render (always)
    /llsif/extracts/{id}_t.png   unidolized render (only for sets that have one)
Writes OUT_DIR/manifest.json (set name, JP name, card ids, files) for later curation.
Polite by default: one request at a time, delay between requests, backs off on 429,
skips files already on disk so it can be re-run to resume.
"""
import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE = "https://kachagain.com"
UA = {"User-Agent": "Mozilla/5.0 (fan-site asset fetch)"}


def get(url, retries=5):
    wait = 10
    for _ in range(retries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code in (429, 500, 502, 503):
                print(f"  {e.code} on {url}, waiting {wait}s", flush=True)
                time.sleep(wait)
                wait *= 2
                continue
            raise
        except urllib.error.URLError as e:
            print(f"  network error {e}, waiting {wait}s", flush=True)
            time.sleep(wait)
            wait *= 2
    raise RuntimeError(f"gave up on {url}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--group", default="aqours", choices=["aqours", "muse", "all"])
    ap.add_argument("--delay", type=float, default=1.0)
    ap.add_argument("--ids", help="JSON file with a list of card ids to fetch (others skipped)")
    ap.add_argument("--limit", type=int, default=0, help="stop after N cards (for a test run)")
    a = ap.parse_args()

    out = Path(a.out)
    (out / "extracts").mkdir(parents=True, exist_ok=True)
    sets = json.loads(get(f"{BASE}/llsif/app/sets.json").decode("utf-8-sig"))["sets"]
    if a.group != "all":
        sets = [s for s in sets if s.get("group") == a.group]

    only = set(json.load(open(a.ids))) if a.ids else None
    manifest, done = [], 0
    for s in sets:
        entry = {"id": s.get("id"), "name": s.get("name"), "jpname": s.get("jpname"),
                 "idolized_only": bool(s.get("idolized")), "cards": []}
        for cid in s["cards"]:
            if a.limit and done >= a.limit:
                break
            if only is not None and cid not in only:
                continue
            names = [f"{cid}.png"] + ([] if s.get("idolized") else [f"{cid}_t.png"])
            files = []
            for n in names:
                dest = out / "extracts" / n
                if not dest.exists():
                    data = get(f"{BASE}/llsif/extracts/{n}")
                    time.sleep(a.delay)
                    if data is None:
                        print(f"  missing {n}")
                        continue
                    dest.write_bytes(data)
                files.append(n)
            entry["cards"].append({"id": cid, "files": files})
            done += 1
            print(f"[{done}] {s.get('name')} #{cid}", flush=True)
        manifest.append(entry)
        (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"done: {done} cards -> {out}")


if __name__ == "__main__":
    sys.exit(main())
