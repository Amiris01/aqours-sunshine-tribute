# Aqours Tribute — V3

V3 builds on V2 ("Oceanic night", music-first) and brings in the members' card art
from Love Live! School idol festival: the nine on stage in the hero, card art on the
member tickets, and a card album of Aqours UR cards with a full-size viewer.
It is a standalone app; V1 (repo root) and V2 (`../v2`) are unchanged.

## Run

```bash
cd v3
npm install
npm run dev        # http://localhost:5173/aqours-sunshine-tribute/v3/
npm test           # vitest
npm run build      # type-check + build to v3/dist
npm run preview    # serve the build at /aqours-sunshine-tribute/v3/
```

## Card art

`public/assets/cards/` and `src/content/cards.json` are generated; don't edit them by hand.

```bash
# 1. Download the raw transparent extracts from kachagain.com (outside the repo).
python -I scripts/fetch-llsif-extracts.py ../../llsif-assets --group aqours --ids ../../llsif-assets/ur-ids.json
#    plus https://kachagain.com/llsif/app/gcards.json saved as ../../llsif-assets/gcards.json
# 2. Copy the Aqours URs in and write the card index.
python -I scripts/build-cards.py ../../llsif-assets
```

- Full-size art is the original 1024px PNG, untouched; thumbnails are 320px PNGs.
- Only Aqours cards are kept. Party Card URs are left out, because they pair an
  Aqours girl with someone from another group and the source tags only one of them.
  Cards whose extract still has its background are left out too.
- The newest cards (#2989 and up) aren't in the source's set list. They were
  checked by eye and are listed in `REVIEWED_UNLISTED` in `build-cards.py`; their set
  name is unknown and left empty.

Fan-made, non-commercial tribute. Love Live! Sunshine!!, Aqours, its characters,
logos and music belong to their respective rights holders. Card art is from
Love Live! School idol festival (KLab / Bushiroad); transparent extracts via
Kach Again (kachagain.com).
