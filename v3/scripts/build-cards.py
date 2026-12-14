"""Turn raw LLSIF card extracts into V3's card assets and card index.

    python -I scripts/build-cards.py RAW_DIR
    python -I scripts/build-cards.py --trim     # re-apply the per-girl selection only

RAW_DIR is the output of fetch_llsif_extracts.py (extracts/, manifest.json) plus
gcards.json from https://kachagain.com/llsif/app/gcards.json (card ids per girl and rarity).
Writes:

    public/assets/cards/{id}.png       idolized render, the original 1024px PNG, untouched
    public/assets/cards/{id}_t.png     unidolized render (when the card has one), untouched
    public/assets/cards/{id}-s.png     320px thumbnail of each (and {id}_t-s.png)
    src/content/cards.json             [{id, members, set, setJa, unidolized}] (set null when unknown)

Only Aqours UR cards are kept, and only when every check agrees they are Aqours:
the card is listed under an Aqours girl, under no girl outside Aqours, comes from
a set the site files under Aqours, and is not from a set in EXCLUDED_SETS.
Cards whose art still has its background (not a cut-out) are left out too. Of what is
left, select() keeps PER_MEMBER solo cards per girl. Re-running skips files already written.
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

AQOURS = ("chika", "riko", "kanan", "dia", "you", "yoshiko", "hanamaru", "mari", "ruby")
THUMB = 320
# Party cards pair two girls, often an Aqours member with someone from another
# group, but the site tags each with only one of them. They can't be told apart
# from the data, so the whole set stays out.
EXCLUDED_SETS = {"Party Card URs"}
# The newest cards are missing from the site's set list, so neither their set nor
# the party-card rule can be checked from data. Each was checked by eye instead
# (2026-12-03): one Aqours girl each, except two pictures of two Aqours girls,
# issued as one card per girl. Their set is unknown and stays empty.
REVIEWED_UNLISTED = {
    **{cid: None for cid in (
        2995, 2996, 2997, 2999, 3000, 3001, 3005, 3006, 3007, 3015, 3016, 3017,
        3066, 3067, 3068, 3069, 3070, 3071, 3072, 3073, 3074, 3075, 3076, 3077,
        3104, 3105, 3106, 3116, 3117, 3118, 3119, 3120, 3121, 3122, 3123, 3124,
        3140, 3141, 3142, 3143, 3144, 3145, 3146, 3147, 3148, 3199, 3200, 3201,
        3240, 3241, 3242)},
    2989: ["kanan", "dia"], 2990: ["kanan", "dia"],
    3228: ["riko", "dia"], 3229: ["riko", "dia"],
}
ROOT = Path(__file__).resolve().parent.parent
CARDS_JSON = ROOT / "src" / "content" / "cards.json"
# Cards kept per girl (the album shows 9 x PER_MEMBER).
PER_MEMBER = 10
# The sets the page dresses the nine in (CAST in src/content/cards.ts); always kept.
CAST_SETS = {"Thanksgiving Pick-up URs", "Awaken the power", "6th Anniversary Limited URs", "Fantastic Departure!"}


def thumb(src: Path, dest: Path) -> None:
    if not dest.exists():
        im = Image.open(src).convert("RGBA").resize((THUMB, THUMB), Image.LANCZOS)
        im.save(dest, "PNG", optimize=True)


def is_cutout(src: Path) -> bool:
    """A transparent extract: at least a fifth of the image is see-through.
    A few cards on the site are full card art with the background still on."""
    alpha = Image.open(src).convert("RGBA").getchannel("A").resize((64, 64))
    return sum(alpha.histogram()[:16]) / (64 * 64) >= 0.2


# kachagain's sets.json carries many Aqours JP set names as literal "?" (lost upstream to a
# lossy encoding). Use a sourced name when we have one, else fall back to the English name.
# Names: schoolido.lu's Japanese collection labels (without 編), each checked against the
# corrupted name's length. "X限定のUR" for limited sets fits every "?" count. "Initial URs"
# stays English: no source confirmed it.
JA_SET_NAMES = {
    "Angel": "天使",
    "Animal": "動物",
    "Autumn Harvest": "実りの秋",
    "Cheerleader": "チアガール",
    "China Dress": "チャイナドレス",
    "Christmas": "クリスマス",
    "Circus": "サーカス",
    "Dancer": "踊り子",
    "Everlasting Summer": "常夏",
    "Fairytale": "おとぎ話",
    "Flower": "フラワー",
    "Halloween": "ハロウィン",
    "Haregi": "晴れ着",
    "Job": "職業",
    "Little Devil": "小悪魔",
    "Mermaid": "マーメイド",
    "Momijigari": "紅葉狩り",
    "New Year's": "お正月",
    "New Year's Eve": "年越し",
    "Punk Rock": "パンクロック",
    "Snow Fairy": "雪の精",
    "Soap Bubbles": "しゃぼん玉",
    "Steampunk": "スチームパンク",
    "Summer Beach": "サマービーチ",
    "Summer Night": "サマーナイト",
    "Swimsuit": "水着",
    "Teacher": "先生",
    "Time Travel": "タイムトラベル",
    "Town Musicians of Bremen": "ブレーメンの音楽隊",
    "Universe": "宇宙",
    "Valentines": "バレンタイン",
    "Wedding": "ウエディング",
    "Wonderland": "不思議の国",
    "Yukata": "浴衣",
    "Blu-Ray Limited URs": "BD限定のUR",
    "Citizen's Forest Camp Limited URs": "市民の森 キャンプ限定のUR",
    "School Unity Limited URs": "スクール・ユニティ限定のUR",
    "WATER BLUE NEW WORLD Limited URs": "WATER BLUE NEW WORLD限定のUR",
}


def ja_set_name(s: dict) -> str | None:
    jp = s["jpname"]
    if jp and "?" not in jp:
        return jp
    return JA_SET_NAMES.get(s["name"]) or s["name"]


def copy(src: Path, dest: Path) -> None:
    if not dest.exists():
        shutil.copyfile(src, dest)


def main() -> None:
    raw = Path(sys.argv[1])
    gcards = json.loads((raw / "gcards.json").read_text(encoding="utf-8-sig"))["gcards"]
    manifest = json.loads((raw / "manifest.json").read_text(encoding="utf-8"))

    tagged: dict[int, set[str]] = {}  # every girl a card is listed under, any rarity, any group
    for g in gcards:
        for ids in g["cards"].values():
            for cid in ids:
                tagged.setdefault(cid, set()).add(g["girl"])
    urs = {cid for g in gcards if g["girl"] in AQOURS for cid in g["cards"]["ur"]}

    sets = {c["id"]: s for s in manifest for c in s["cards"]}
    out = ROOT / "public" / "assets" / "cards"
    out.mkdir(parents=True, exist_ok=True)

    cards, missing, rejected = [], [], []
    for cid in sorted(urs):
        girls = tagged[cid]
        if not girls <= set(AQOURS):
            rejected.append((cid, sorted(girls)))
            continue
        idol = raw / "extracts" / f"{cid}.png"
        listed = cid in sets
        if not idol.exists() or not (listed or cid in REVIEWED_UNLISTED):
            missing.append(cid)
            continue
        s = sets[cid] if listed else {"name": None, "jpname": None}
        if REVIEWED_UNLISTED.get(cid):
            girls = set(REVIEWED_UNLISTED[cid])
        if s["name"] in EXCLUDED_SETS:
            rejected.append((cid, s["name"]))
            continue
        unidol = raw / "extracts" / f"{cid}_t.png"
        if not is_cutout(idol) or (unidol.exists() and not is_cutout(unidol)):
            rejected.append((cid, "no transparent background"))
            continue
        copy(idol, out / f"{cid}.png")
        thumb(idol, out / f"{cid}-s.png")
        if unidol.exists():
            copy(unidol, out / f"{cid}_t.png")
            thumb(unidol, out / f"{cid}_t-s.png")
        cards.append({
            "id": cid,
            "members": sorted(girls, key=AQOURS.index),
            "set": s["name"],
            "setJa": ja_set_name(s),
            "unidolized": unidol.exists(),
        })

    found = len(cards)
    cards = select(cards)
    write(cards, out)
    print(f"{len(cards)} cards written (of {found} found); {len(missing)} not downloaded yet; "
          f"{len(rejected)} left out: {rejected}")


def select(cards: list[dict]) -> list[dict]:
    """PER_MEMBER solo cards per girl: her CAST_SETS cards, then the rest spread evenly
    from her first card to her latest. Pair cards are left out so each girl has exactly
    PER_MEMBER."""
    kept: list[dict] = []
    for girl in AQOURS:
        solo = sorted((c for c in cards if c["members"] == [girl]), key=lambda c: c["id"])
        cast = [c for c in solo if c["set"] in CAST_SETS]
        if len(cast) != len(CAST_SETS):
            raise SystemExit(f"{girl}: expected a card from each of {sorted(CAST_SETS)}")
        rest = [c for c in solo if c not in cast]
        n = min(PER_MEMBER - len(cast), len(rest))
        kept += cast + [rest[int((i + 0.5) * len(rest) / n)] for i in range(n)]
    return sorted(kept, key=lambda c: c["id"])


def write(cards: list[dict], out: Path) -> None:
    # Drop art for cards no longer kept, so nothing unlisted ships.
    keep = {f"{c['id']}{v}" for c in cards for v in ("", "-s", "_t", "_t-s")}
    for f in out.glob("*.png"):
        if f.stem not in keep:
            f.unlink()
    CARDS_JSON.write_text(json.dumps(cards, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def trim() -> None:
    """Re-apply select() to the cards already built, without the raw extracts."""
    cards = select(json.loads(CARDS_JSON.read_text(encoding="utf-8")))
    write(cards, ROOT / "public" / "assets" / "cards")
    print(f"{len(cards)} cards kept")


if __name__ == "__main__":
    trim() if sys.argv[1:] == ["--trim"] else main()
