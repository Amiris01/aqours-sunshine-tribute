# V3 design audit: generic "AI slop" patterns

Second pass, 2026-12-04. The first pass (gradient text, glass blur, tracked all-caps labels,
glow shadows, hover zoom, sparkle glyphs, em dashes in copy) is guarded by
`src/test/design-rules.test.ts`; this pass by `src/test/slop-rules.test.ts`.

## Research

Fetched by script (curl) and read in full:
- Anthropic, frontend-design skill (github.com/anthropics/skills, `skills/frontend-design/SKILL.md`): names the
  template chrome that appears whatever the subject: eyebrow labels over every heading, meta strings joined
  with middle dots, "WORD — fragment" labels, "→" appended to links, numbered markers on content that is not a
  sequence, fade-and-slide-up entrances on every section, hover transitions on every card, one accented word
  in a headline.
- pixelslop AI-slop pattern catalogue (npm `pixelslop` 0.3.8) and the ux-skill "Anti-AI slop ban list"
  (github.com/Laith0003/ux-skill wiki): hype verbs, round-number stat lines, fade-up on every element.

Read through a fetch agent: 925studios (AI slop web design guide; fonts and gradients), Sailop
(AI slop encyclopedia), the DEV write-up of the frontend-design rewrite, Kosta Canatselis (Spot the slop),
Pangram (signs of AI writing, measured rates: em dashes ~10×, triads ~4×, "not just X but Y" ~3×),
Build to Launch (120-page audit). Vendor percentages were not verified and were not relied on.

## Audit method

1. Static scan of `src/` for class and copy patterns (gradients, radius, shadows, blur, uppercase,
   tracking, arrows, middle dots, em dashes, `whileInView`, hover lifts).
2. The built page in Chrome (en and ja, 1440 px and 390 px): every visible element's computed style
   (fonts, radius, shadow, gradients, backdrop-filter, background-clip, text-transform, letter-spacing,
   size), every visible string by section, headings with their neighbours, every link and button.
3. The accessibility tree (CDP `Accessibility.getFullAXTree`): no unnamed buttons, links or images.
4. Section screenshots before and after, both languages, desktop and phone.

Already clean: no Inter / Roboto / Poppins (Bricolage Grotesque + M PLUS 2), no purple-blue gradients,
no glass, no gradient text, no pill buttons (the round elements are colour dots and the sun), no emoji
icons, no counting-up numbers, no typing headlines.

## Changed

| Tell | Was | Now |
|---|---|---|
| Eyebrow kicker over a heading | "Uranohoshi Girls' High School · Uchiura, Numazu" over the hero; "Sunset · Uchiura" over the dusk line | removed (the About text says where they are) |
| Middle-dot meta strings | "First track · M01"; "360 UR cards · Open the album" | "First track"; one link, "See all 360 cards in the album" |
| Arrow appended to link text | "Open the album →"; "Skip to the live ↓" | no arrows |
| "WORD — fragment" labels | scrapbook captions "Chika — Train"; member view "No.02 — CYaRon!" | name over set name; unit alone |
| Numbered markers that are not a sequence | "No.01"…"No.09" and "08.01" on member pages; "02 03 05 06 07" on menu links | unit and birthday in words ("August 1", "8月1日"); plain menu links |
| Same label under every heading | each section title repeated in the other language beneath it | title once, in the chosen language |
| Fade/slide-up on scroll everywhere | members dealt in one by one, units slide in, timeline rows fade up, the About text lit word by word (unlit words at 16% opacity) | all present on arrival; motion kept for the hero entrance, the dusk scrub, the Rainbow encore and the scrapbook depth |
| Card lift on hover | album cards and member-view thumbnails rose 2 px | the border darkens instead (raised penlights and unit members stepping forward stay: they mean something) |
| Hype copy and stat line | "sun-soaked", "legendary", "single radiant dream"; "Nine girls, one shining sea."; "Nine members, three sub-units, since 2015." | plain: who they are, where, how it began, what they try to do |
| Redundant information | Rainbow: a date line repeating the caption | removed |
| Inconsistent possessive | "Aqours's" and "Aqours'" | "Aqours'" |
| Dead copy | unused `hero.eyebrowTag` ("Fan tribute") | removed |
| Scrolling text marquee | a looping "Shine!! 輝こう" strip at the top of the footer | removed (with the Marquee component and its CSS); the page now ends on the nine-colour house lights and the credits |

Effect on scrolling (4× CPU throttle, whole page): frames over 20 ms 1.6% → 0.5%; average 133 → 147 fps.

## Kept on purpose

- "M01"–"M10" in the setlist: the Japanese live-setlist convention, and the songs are a sequence.
- The year headings in the timeline (a real sequence).
- Card tints, the sunset sky and the stage gradients: they depict something (colour, sky, light).
- The hero tagline and the dusk line: specific to the site's day-to-night story, not stock phrases.

## Colour and motion (third pass, 2026-12-04)

The day half was one pale paper colour end to end. It now passes through a day in Uchiura,
with a palette sampled by script from the official art the site ships (the Aqours logo:
blue #3299e9 and its offset shadow #355e93; the beach-at-golden-hour key visuals: sea, sand, peach):

| Section | Light |
|---|---|
| Hero | morning sky over the bay; the name in the logo's blue with its offset shadow |
| About | deep water (Suruga Bay blue), ending at a shoreline into noon |
| Members, Units | noon light |
| Scrapbook | afternoon sand, a fixed paper grain |
| Album | late afternoon, flowing into the sunset |

Every text colour on every day background is checked to 4.5:1 by `src/test/palette.test.ts`.

Motion follows the researched rule (one orchestrated moment, plus motion that answers the visitor):
- The opening: the sun rises out of the bay, the letters of the name surface in turn, the nine come up
  on the beach. CSS keyframes on transform and opacity (compositor, no per-frame JavaScript).
- The sea: three swells drifting sideways (transform only), paused off screen, still under reduced motion.
- A member's card grows into her profile and shrinks back on close (View Transitions API).
- Album cards slide to their new places when the filter changes (names applied only for the transition).
- Nothing fades up on scroll; no hover lifts; no glow shadows (the first sun draft had one; removed).

Frame rate, production build, CPU slowed 4×: the opening runs at the display rate with no frame over
20 ms; scrolling the whole page averages ~146 fps with 0.6% of frames over 20 ms and no long tasks;
every section idles at the display rate. Found and fixed on the way: the setlist's ASCII cover was
animating during page load while off screen (now starts when visible, and redraws a fifth of its
cells per frame instead of all of them); the first member profile paused ~350 ms inside the morph while
its code loaded (now loaded and mounted in idle time; first open 55 ms at normal speed). Each click
still costs one frame while React renders the new view (≤ 55 ms at normal speed).

## ASCII (fourth pass, 2026-12-04)

- Setlist cover: the ASCII-scramble-then-image reveal is gone. The selected single is shown as a
  CD: its jacket, and the disc (label printed with the same art) sliding out from behind it when
  the song is chosen and spinning while it plays, stopping in place on pause. CSS transform only;
  under reduced motion the disc sits out, still. The AsciiImage component and its helpers were removed.
- Dusk: the noise-band characters are replaced by a scene in characters: stars that come out as the
  sky darkens (two layers that twinkle in turn), the swell in rows of strokes (fine at the horizon,
  longer nearer), and the setting sun's reflection laid across the water, fading once it has set.
- Bug fixed on the way: the dusk's two-stop opacity ramps were mis-mapped by Motion's hardware
  scroll path, so the stars and the nine penlights faded in and then out again before the setlist.
  Explicit end stops keep them on the JavaScript path; they now hold to the end.

## Fifth pass (2026-12-04): slop re-check and modern motion

Slop re-check (scripted, rendered page, en and ja): no middle-dot meta strings, appended arrows,
"WORD — fragment" labels, numbered markers, hype words, gradient text, glass blur, tracked
all-caps labels or unnamed controls. Lines ending in "!" are song titles and the sign-off.

Generic research (Utsubo award-judging guide, School of Motion, coroboros award-site research,
Chrome I/O 2026 web UI): choreography and easing over quantity; scroll as pacing; small motion that
answers an action; OKLCH/OKLab gradient blending; compositor-only properties; 60 fps on mid-range
devices. Named clichés to avoid: bento grids, heavy parallax as the main effect, custom cursors,
template layouts. None are used.

Added:
- Top bar steps out of the way while reading down and returns on any scroll up (never near the top,
  with the phone menu open, or with keyboard focus inside).
- Nav links draw an underline on hover and focus; main actions dip slightly when pressed.
- Timeline: a line fills down beside the years as they are read (CSS scroll-driven, view timeline;
  static full line where unsupported or under reduced motion).
- The day's gradients blend in OKLab (no muddy midpoints).

Frame rate after these, production build, CPU slowed 4×: sections at rest 154-165 fps (Rainbow 83+
while the encore plays), scrolling ~128-136 fps average with no long tasks, opening ≤ 0.5% frames over 20 ms.

## Sixth pass (2026-12-04): the second generation of tells

### What "AI slop" means here
Not one colour or font. A model fills every choice nobody made with the most likely answer, so pages converge
("distributional convergence", Anthropic). Banning a look moves the default: purple and Inter gave way to cream,
serif or characterful grotesques. The test for each element is whether it was chosen for *this* subject.

### Read in full
- Anthropic: frontend-design SKILL.md (current) and "Improving frontend design through Skills" (Nov 2025), whose own
  font list suggests "Distinctive: Bricolage Grotesque, Newsreader".
- Adrian Krebs, "Scoring Show HN submissions for AI design patterns" (1,590 pages) and the source of every check in
  github.com/AdrianKrebs/design-slop-cop. `slop-fonts.js` lists Bricolage Grotesque by name.
- The impeccable detector's catalogue (62 rules, `antipatterns.json`); taste-skill 2.5's "Never" list.
- Wikipedia, "Signs of AI writing"; Build to Launch (120 pages measured); Sailop (21 signs); Monstric; Illos; noqode;
  TeneX; ploy; 77Labs (with Y Combinator's design review); visiodesign (fonts); stopslop issue 89.
- Japanese: 伊藤健一 (20項目), Uravation, ホームリー.
These are mostly practitioners' lists, not studies. No single sign proves anything; the stack does.

### Method
A script read the computed style of every text run and box on the built page (1440, 820 and 390 px, en and ja, plus
the member and card views) and a Python auditor scored it against the rules, then every screen was looked at.
Before: 16 rules hit, 682 findings. After: 5 rules, all depicting something (below).

### Changed
| Tell | Was | Now |
|---|---|---|
| AI-listed display font | Bricolage Grotesque | M PLUS Rounded 1c Black: fat and round like the Aqours logo, one face for Latin and Japanese |
| Brand name typed in the display font | "Aqours" in letters | the group's own logo |
| Cream surfaces, paper grain | sand scrapbook with noise, cream album | sky blue, then mikan orange, flat |
| Stock tagline | "Shine with us, here and now, by the sea." | “I want to shine!!” / 「輝きたい!!」, the title of episode 1 |
| Promotional character blurbs | "blossoms under the stage lights", "lives loud and shines even louder" | facts from ja.wikipedia's character entries: who writes the lyrics, whose family runs the inn |
| Link preview | em dashes, "Nine hearts, nine colors, one shining sea" | what is on the page |
| Generated line field | noise "sea chart" behind hero, dusk and profiles | removed |
| Lines that follow the scroll | progress line in the bar, filling line by the timeline | removed |
| Label over a heading | unit above the name in profiles (and again in the table) | once, in the table |
| Gradient washes, soft shadows, scan lines | card tints, caption fades, shadows under cut-out art, stripes on the side screens | flat colour, caption under the art, no shadow |
| Tinted near-black | #050608 | black |
| Legibility | 10-11 px labels; headings set at 0.9 | 12 px minimum; 1.05 |

### Kept, and why
- Glows and gradients in the sunset, moonrise and Rainbow hall: they are light sources in a scene.
- Endless motion there and in the hero's sea: waves, stars, a spinning disc. Stops off screen and under reduced motion.
- "Purple" in the Rainbow: Mari's image colour. The dark fade behind names on the member cards: white on Hanamaru's
  yellow is unreadable without it.
- M01-M10, the timeline's years, square corners, smooth scrolling (the owner asked for it).

## Three.js (2026-12-04)

The hero's bay, the sunset-to-moonrise and the Rainbow hall are three.js scenes (`src/features/sea`, `src/features/rainbow/hall3d.ts`).
- One model of the sky draws the dome and is what every wave mirrors, so the light on the water belongs to the sun and moon.
- One canvas, one WebGL context: it moves to whichever of the three is coming up. The library (about 145 kB gzipped) loads when the
  page is idle, never before the first picture. The hand-drawn versions stay underneath: they show first, and for good without
  WebGL or a GPU, when data saving is on, under reduced motion, or if the device takes the GPU away.
- Cloud, ripples and the moon's face are baked once into textures. Working them out per pixel froze built-in graphics for 0.8 s.
- A canvas that only touches the edge of the screen must not draw (`loop.ts`): those frames pile up on the GPU.

## Seventh pass (2026-12-04): the Rainbow's stage, and a re-check by eye

Rainbow: the crowd starts below the stage with open floor between (`crowdTop` in `arena.ts`, guarded by a test). The nine-colour
backdrop is gone from the main screen, the arc, the beams and the close-ups: the screen stays the sea and the rainbow is the crowd's.
The stage is empty until the roll-call; each girl comes up on her number as her colour lights, in the same order.

The script (`slop_audit.py`) had nothing new to say, so every screen was looked at (desktop English, phone Japanese, both dialogs):

| Tell | Was | Now |
|---|---|---|
| Wave-shaped section divider | under About | a plain edge |
| Meta strip | "M01 / Debut single / 2015" under the CD, repeating the row beside it | removed |
| The same thing twice | "Brightest Melody" over "Brightest Melody" (three songs) | once |
| Colour that stands for nothing | dots in arbitrary member colours in the timeline | bold text only |
| Neon cyan on black | first song's accent and Play button | the logo's blue |
| Label over a heading | "UR #955" over the name on a card | under it |
| Mixed spelling and capitals | "colour" and "Image Color", "Blood Type" | American, sentence case |

Also fixed: a light line between the moonlit sea and the setlist on phones; 浦の星女学院 split across lines in Japanese; and a freeze of up to
2 s when scrolling on after stopping with only a strip of the hall showing (frames piled up on the GPU unseen; see `gpuQueue.ts`).

## Eighth pass (2026-12-10): layout audit and polish

Run with the design-audit and unslop skills, by eye on fresh screenshots (1440×900 English, 390×844 Japanese).
The earlier passes left no classic tells (no gradient text, glows, emoji, tracked caps, hype copy), so this was
polish: rhythm, collisions and weight. Font, palette, logo and the sections' order were kept.

Done:
| Where | Was | Now |
|---|---|---|
| Hero | the sun overlapped the Aqours logo (desktop and phone) and touched the series logo | `heroSunBox` (`sea/morning.ts`) places it from the logo's real width: in the free sky right of the logo on wide screens, just above the horizon under the logo on phones; the drawn and three.js suns share it |
| Section rhythm | paddings of 80/96/128/144/160 px chosen per section | 96 px on phones, 128 px from `md`, in every section with its own background |
| Members | 24 px between columns, 96 px between rows: the grid read as three separate strips | one gap both ways |
| Units | page-colour strips with borders between the three coloured bands; logos at one height, so the wide AZALEA wordmark was twice the size of the others | bands meet edge to edge; logos are capped by width and height, so they look about the same size |
| Timeline | live milestones in bold with nothing saying why | one weight |

Checked after: 296 tests pass; scrolling the whole page (Intel UHD) averages 157 fps, 0.4% slow frames, no long tasks.

Left as suggestions (not done):
- Rainbow: before the encore the two side screens are black boxes at 25% and look unfinished; they could show the main screen's sea.
- Dusk: as the sticky scene scrolls away, the moonlit sea ends on a hard line above the setlist; a fade tied to the scene's end would hide it.
- Units on phones: a tall empty band above the trio's heads (the art box keeps its 1.6 aspect).
- Album filters on phones wrap into four rows; one scrolling row would be shorter.
- Hero player card truncates the song title ("Kimi no Kok…").

## Ninth pass (2026-12-10): the screens behind clicks

Unslop and design-audit again, this time on the member page, card viewer, phone menu, scrapbook and footer, plus the
saved script (`slop_audit.py`, 6 sizes/languages). The script found the same 5 rules as before, all kept on purpose (scene light,
the sea's and stars' motion, the CD spin, Mari's purple spotlight, "Heart" in a song title).

| Where | Was | Now |
|---|---|---|
| Member page and member cards | signatures as white strokes in a neon halo (made for dark screens): on the light page a coloured glow blur | the core strokes alone, in harbour-navy ink (`public/assets/sign/ink/`, made from the originals), like a pen signature |
| Card viewer | a chip repeating the title's name on every single-member card | shown only on the 4 cards with more than one girl |
| Footer | "Shine!!" / 「輝け!!」 sign-off in display type: a slogan echoing nothing on the page | removed; the nine-colour house lights and the credits close the page |
| Rainbow caption | "21–22 June 2025" (British order on an American-spelled page) | "June 21–22, 2025" |

## Tenth pass (2026-12-10): type scale, then a brutal re-read

Type: one scale. Desktop went from 15 rendered sizes to 10 (12, 14, 16, 18, 20, 24, 30, 36, 60, 96); three fluid tokens in
`@theme` (`--text-display` 96, `--text-title` 60, `--text-lead` 36 at 1440 px and up). Weights 400/700/900 only (500 dropped
and no longer downloaded). Footer credits 12 → 14 px. Every glyph renders from the two web fonts (checked per node), none from system fonts.

Brutal re-read, asking of each element "was this chosen for Aqours, or is it what a generator puts on every page?":

| Tell | Was | Now |
|---|---|---|
| The same giant header on every section | 96 px heavy title + lead sentence, seven times | section titles at 60 px; 96 px only for the About statement |
| Copy that explains the UI | "Pick a member to see her profile."; "Filter by member or set, or see the art before idolizing." | removed; the album lead keeps only the fact |
| Scattered tilted polaroids | 14 cards pinned at angles with drop shadows and parallax depth, repeating the album just below | Scrapbook section removed (`Scrapbook.tsx`, `scrapLayout.ts`, their tests) |
| Shade under text on art | dark gradient + text shadow behind names on member cards; band height animated on hover | name under the picture in ink; hover darkens the frame |
| Avatar on a coloured circle | member profile art on a flat disc | the card's own page grown: paper, her colour as the floor (the card morphs into it) |
| Label pills under people | name chips with colour dots under each unit member (the names are already beside the logo); 8 px hover lift | removed; a thin rule under her column on hover/focus |
| Slogan over a scene | "When the sun sets, the live begins." over the moonrise | no visible line (screen-reader heading "Evening in Uchiura") |
| Motif repeated | nine-colour stripe in the footer (4th use after shore penlights, stands, stage edge) | a plain rule over the credits |
| Orb | drawn hero sun as a radial-gradient ball | flat mikan disc (the three.js sun replaces it once loaded) |
| Empty panels | Rainbow side screens black before the encore | the Aqours logo, as a dome's screens show between songs |
| Heading equal to its content | "Timeline" and the years both 60 px | years 36/48 px |

After: 291 tests pass; scrolling the page on the Intel UHD averages 162 fps, 0.4% slow frames, no long tasks.

## Polish pass, 2026-12-10 (unslop audit of the whole page)

Verdict: light slop, so this was polish only. The palette, fonts, layout and scenes stayed.

| Tell | Was | Now |
|---|---|---|
| Every heading shouting | display face at 900 on every section title | 700 (`.font-display`), the same weight as bold body text: two weights in all (guarded) |
| Captions under 14 px | `text-xs` (12 px) in 14 places | 14 px minimum (guarded) |
| Three date formats | "2016.05.11", "August 1", "02" | `formatDate`: "May 11, 2016" / "2016年5月11日"; timeline months written out |
| Periods on headings and fragments | "…a town by the sea."; English timeline lines | no period (Japanese sentences keep 。) |
| Uneven section rhythm | 256 px of black between Setlist and Timeline, 160 px above "Three units" but 80 px below | 128 px between sections, 48 px from a heading block to its content |
| Rainbow title on top of the rig | 40 px | 96 px (64 on phones); the menu's scroll offset moved with it |
| Tagline floating mid-left | "I want to shine!!" at the logo's middle, at the page edge | under the logo, on its centre line (left on phones, where the sun is) |
| Off-grid nudges | 9 px, 150 px | 8 px, 152 px |

Kept: the "!!" in official names and the catchphrase; the unit logos' katakana (part of the official art).

## Unslop re-check, 2026-12-10 (afternoon)

Verdict: no slop left (9 sizes, weights 400/700, 2 fonts, no tracking, no italic, no `hover:scale`/`transition-all`/pulse;
remaining gradients are scene light). Three refinements applied:

| Where | Was | Now |
|---|---|---|
| Hero player card | 240 px, title truncated ("Kimi no Kok…") | 320 px, title on up to two lines |
| Rainbow caption | 14 px muted grey, styled as a footnote | 18 px in the night text colour, 56ch: the same lead style as other sections |
| Album filters on phones | 10 buttons wrapping into four rows | one row that scrolls sideways (wraps again from `md`) |

## Combined pass, 2026-12-10 (design-audit + typography + ui-ux-pro-max + taste-skill), with an audit loop

| Where | Was | Now |
|---|---|---|
| Card viewer | its own layout (smaller art centred in a 1152 px box, arrows under the text) | the member page's frame: 1360 px, art left, arrows on the art, "UR #955 · 1 / 360" as meta; picture and text centred as one group on phones |
| Units heading | on the members' pale ground, cut off from the bands | on the first unit's colour, flowing into the CYaRon! band |
| Member cards | name · unit · birthday | name · birthday (the unit has its own section) |
| English copy | 12 straight apostrophes beside curly quotes | ’ throughout (`en.ts`, `discography.ts`) |
| Timeline | 14rem year column, month floating 260 px away | 10rem |
| Album → dusk | 128 px padding below "Show 48 more" before the sky | 64 px |
| Dusk scene | 230/300svh | 200/250svh (about 25% less scrolling) |
| Hero | no fact on the first screen | "Nine school idols from Uchiura, Numazu" under the tagline on wide screens only (narrower heroes have no clear sky; About says it next) |

Audit loop: round 1 caught the fact line over heads at 820 and over the sun at 390/360, and a gap in the phone card viewer;
round 2 and 3 (EN and JA, 6 sizes) clean. Checked and left: hero player card covers dress, no face, at every size; the Spotify
error bar reads clearly; the filter row's sideways scroll is inside its own box. Scroll: 146 fps average, 0.4% slow frames (headless, this machine).

## Re-audit with all skills, 2026-12-10

Clean apart from two header details, both fixed: the EN / 日本語 buttons were 40 px tall (now 44 px, the touch minimum),
and the "Aqours" wordmark had `tracking-wide` on lowercase (removed: letterspacing is for capitals only).
Kept: the general `transition` class in 23 places (a fixed property list, not `transition-all`); phone penlights at 42 px wide
(above the 24 px AA minimum; nine at 44 px don't fit in 390 px).

Member cards on phones (2026-12-10): rows were 12 px apart, so each name sat as close to the card below as to its own
picture, and "Hanamaru Kunikida" wrapped one card taller than the rest. Now 32 px between rows (12 px columns kept) and
the surname on its own line under the first name; all nine cards the same height at 390 and 360.

Member page on phones (2026-12-10): it was forced into one screen with no scrolling; at 360×740 the name overlapped the
picture and arrows, and "See her N cards" was cut off and unreachable. Phones now scroll: a fixed-height picture
(min(52svh, 440px)), then her profile with 24 px between blocks, the signature shown, the close button fixed. A new member
starts at the top, and swipe-down closes only from the top. Tablets and desktop keep the one fixed page.

Hero fact line removed again (2026-12-10): at 1920 px and wider the lineup (sized by width) rises into the line
(placed by height), so "Nine school idols from Uchiura, Numazu" sat on the girls' heads. About says the same fact
next. Still open: at 2560×1300 the tagline itself touches the heads (older than today's changes).

## Unslop pass across V1, V2 and V3, 2026-12-14

Five parallel audits (V1, V2, V3 day, V3 album and music, V3 night) found light slop in all three versions; the user
chose polish mode for all three and a factual copy rewrite. V3 changes:
the album says "1 card" for one-card sets and shows a member's ten cards without a "Show 2 more" button; the album lead
says what it holds now (ten UR cards per member); the heading-to-content gap is 48 px in every section; the hero girls
no longer drift on scroll (the sun keeps a smaller drift); the player visualizer has no glow; player and viewer controls
are at least 44 px; the replay button presses in 140 ms like every other control; the close-up screens stop cycling
while off screen; the penlight hover no longer tweens a blur; the dusk sky stops repainting once the live covers it;
`tabular-nums` only where digits are; the 。 is gone from the Japanese About heading.
