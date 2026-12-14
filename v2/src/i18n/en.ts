// English is the source of truth; ja.ts must provide exactly these keys.
export const en = {
  'meta.title': 'Aqours — Love Live! Sunshine!! Fan Tribute',
  'lang.label': 'Language',

  'nav.members': 'Members',
  'nav.units': 'Units',
  'nav.music': "Setlist",
  'nav.journey': "Timeline",
  'nav.home': 'Aqours — back to top',

  'hero.seriesLogo': 'assets/logo/Lovelive_sunshine_en.webp',
  'hero.seriesLogoAlt': 'Love Live! Sunshine!! — School idol project',
  'hero.eyebrowTag': "Fan tribute",
  'hero.tagline': 'Shine with us — here, now, by the sea.',
  'hero.play': "Play from M01",

  'about.h2': 'Aqours of Uchiura',
  'about.lead':
    "Aqours is the school idol group of Uranohoshi Girls' High School in Uchiura, Numazu, Shizuoka. Its nine members are three first years, three second years and three third years.",
  'about.foot': 'Nine members, three sub-units, since 2015.',

  'members.h2': "The nine of Uranohoshi",
  'members.lead': "Choose a ticket to open her profile.",
  'members.open': 'Open {name}',
  'members.prev': 'Previous member',
  'members.next': 'Next member',
  'members.close': 'Close',
  'members.signature': "{name}'s signature",

  'profile.cv': 'Voice (CV)',
  'profile.birthday': 'Birthday',
  'profile.zodiac': 'Zodiac',
  'profile.grade': 'Grade',
  'profile.height': 'Height',
  'profile.blood': 'Blood type',
  'profile.color': 'Image color',
  'profile.unit': 'Sub-unit',
  'profile.trademark': 'Trademark',
  'grade.1': '1st year',
  'grade.2': '2nd year',
  'grade.3': '3rd year',

  'blurb.01': 'The leader who started Aqours.',
  'blurb.02': 'A gifted pianist and composer who transferred from Tokyo and found her courage beside the sea.',
  'blurb.03': 'The warm, level-headed diver who keeps everyone steady and grounded.',
  'blurb.04': 'The dignified council president hiding a deeply idol-loving heart.',
  'blurb.05': 'Sporty and sunny — happiest on the water or stitching new costumes.',
  'blurb.06': 'A self-proclaimed fallen angel with an irresistible flair for drama.',
  'blurb.07': 'A gentle bookworm opening up to a whole new world, zura.',
  'blurb.08': 'The school director and hotel heiress, known for her “Shiny!”',
  'blurb.09': 'Dia’s shy younger sister, an idol fan for as long as she can remember.',

  'subunits.h2': "Three units",
  'subunits.lead': 'Aqours also sings as three sub-units of three members each.',
  'subunits.single': "Unit single {n}",
  'subunit.tagline.CYaRon!': 'Chika, You and Ruby. Their debut single, “Genki Zenkai DAY! DAY! DAY!”, came out in May 2016.',
  'subunit.tagline.AZALEA': 'Hanamaru, Kanan and Dia. Their debut single, “Torikoriko PLEASE!!”, came out in May 2016.',
  'subunit.tagline.Guilty Kiss': 'Riko, Yoshiko and Mari. Their debut single, “Strawberry Trapper”, came out in June 2016.',

  'disc.h2': "Setlist",
  'disc.playThis': "Play {title}",
  'disc.cover': '{title} cover art',

  'np.region': 'Music player',
  'np.loading': 'Loading…',
  'np.nowPlaying': 'Now playing',
  'np.prev': 'Previous track',
  'np.play': 'Play',
  'np.pause': 'Pause',
  'np.next': 'Next track',
  'np.close': 'Close player',
  'np.minimize': 'Minimize player',
  'np.expand': 'Show player',
  'np.seek': 'Seek',
  'np.error': "Couldn't reach Spotify.",
  'np.openSpotify': 'Open in Spotify',
  'np.retry': 'Retry',
  'np.previewNote': 'Full tracks need a Spotify login; otherwise you hear a preview.',

  'journey.h2': 'Timeline',

  'hero.penlight': "{name}: open profile",
  'hero.penlights': "Penlights — choose a member",
  'disc.lead': 'Ten Aqours songs, 2015 to 2024, in release order.',
  'np.onAir': "On air",

  'rainbow.h2': "Aqours Rainbow",
  'rainbow.caption': "At the Finale LoveLive! at Belluna Dome in June 2025, fans set their penlights to paint an Aqours Rainbow across the audience on both days.",

  'np.live': "Live spectrum",
  'np.liveStarting': "In the prompt, choose “This tab” and keep “Share tab audio” on. Only the sound is used; nothing is recorded or sent.",
  'np.liveHelp': "To see the real spectrum, choose “This tab” and keep “Share tab audio” on.",
  'np.liveNoAudio': "No sound was shared. Choose “This tab” and keep “Share tab audio” on.",
  'np.liveError': "Couldn't start the live spectrum; showing the standard one.",

  'foot.mark': 'Aqours',
  'foot.sub': "Uranohoshi Girls' High School, Uchiura, Numazu",
  'foot.note':
    'A fan-made tribute celebrating Aqours from Love Live! Sunshine!! Aqours, its characters, and music are the property of their respective rights holders.',
} as const

export type Key = keyof typeof en
export type Dict = Record<Key, string>
