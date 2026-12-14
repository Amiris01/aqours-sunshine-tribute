// Translation dictionaries for the Aqours tribute page (EN / JP).
//
// Both languages share the same flat string keys. English is the source of
// truth; Japanese mirrors it. Per-member blurbs are keyed by member number
// (`blurb.01`) and sub-unit taglines by unit name so the data shape in
// `data.js` stays untouched.
//
// Lookups go through `t(key)` (see LanguageContext): current lang → en → key.

export const translations = {
  en: {
    // --- document / meta ---
    'meta.title': 'Aqours — Love Live! Sunshine!! Fan Tribute',

    // --- language switcher ---
    'lang.en': 'EN',
    'lang.ja': '日本語',
    'lang.switchTo': 'Switch language',

    // --- hero ---
    // Series wordmark image (swaps with language) + a small tribute tag beside it.
    'hero.seriesLogo': '/assets/logo/Lovelive_sunshine_en.webp',
    'hero.seriesLogoAlt': 'Love Live! Sunshine!! — School idol project',
    'hero.eyebrowTag': 'Fan tribute',
    'hero.tagline': 'Nine school idols from Uchiura, Numazu',
    'hero.scrollCue': 'Scroll down',

    // --- about / intro ---
    'about.h2': "Aqours of Uranohoshi Girls' High School",
    'about.lead':
      "Aqours is the school idol group of Uranohoshi Girls' High School in Uchiura, Numazu, on the Shizuoka coast of Japan. Inspired by μ's and facing the closure of their school, nine students perform together as Aqours.",
    'about.foot': 'Nine members, three sub-units, since 2015.',

    // --- members header ---
    'members.h2': 'The nine members',
    'members.lead':
      'Three first years, three second years and three third years.',
    'roster.prev': 'Previous members',
    'roster.next': 'Next members',
    'member.artwork': '{name} artwork',
    'member.sign': '{name} signature',

    // --- member profile field labels ---
    'profile.cv': 'Voice (CV)',
    'profile.birthday': 'Birthday',
    'profile.zodiac': 'Zodiac',
    'profile.grade': 'Grade',
    'profile.age': 'Age',
    'profile.height': 'Height',
    'profile.blood': 'Blood type',
    'profile.trademark': 'Trademark',

    // --- member blurbs (keyed by member num) ---
    'blurb.01': 'The cheerful leader who turned one small wish into Aqours.',
    'blurb.02': 'A gifted pianist and composer who transferred from Tokyo and found her courage beside the sea.',
    'blurb.03': 'The warm, level-headed diver who keeps everyone steady and grounded.',
    'blurb.04': 'The dignified council president hiding a deeply idol-loving heart.',
    'blurb.05': 'Sporty and sunny — happiest on the water or stitching new costumes.',
    'blurb.06': 'A self-proclaimed fallen angel with a flair for drama.',
    'blurb.07': 'A gentle bookworm opening up to a whole new world, zura.',
    'blurb.08': 'The free-spirited school director and hotel heiress.',
    'blurb.09': 'Dia’s shy younger sister, an idol fan for as long as she can remember.',

    // --- sub-units ---
    'subunits.h2': 'Three sub-units',
    'subunits.lead': 'Aqours also performs as three sub-units of three members each.',
    'subunit.tagline.CYaRon!': 'Chika and You (2nd year) with Ruby (1st year).',
    'subunit.tagline.AZALEA': 'Kanan and Dia (3rd year) with Hanamaru (1st year).',
    'subunit.tagline.Guilty Kiss': 'Mari (3rd year), Riko (2nd year) and Yoshiko (1st year), one from each year.',

    // --- discography ---
    'disc.h2': 'Selected songs, 2015–2025',
    'disc.play': 'Play {title}',

    // --- now-playing bar ---
    'np.loading': 'Loading…',
    'np.nowPlaying': 'Now playing',
    'np.prev': 'Previous track',
    'np.play': 'Play',
    'np.pause': 'Pause',
    'np.next': 'Next track',
    'np.close': 'Close player',

    // --- footer ---
    'foot.mark': 'Aqours',
    'foot.sub': "Uranohoshi Girls' High School, Uchiura, Numazu",
    'foot.note':
      'A fan-made tribute to Aqours from Love Live! Sunshine!! Aqours, its characters and music are the property of their respective rights holders.',
  },

  ja: {
    // --- document / meta ---
    'meta.title': 'Aqours｜ラブライブ！サンシャイン!! ファントリビュート',

    // --- language switcher ---
    'lang.en': 'EN',
    'lang.ja': '日本語',
    'lang.switchTo': '言語を切り替える',

    // --- hero ---
    // Series wordmark image (swaps with language) + a small tribute tag beside it.
    'hero.seriesLogo': '/assets/logo/Lovelive_sunshine_jp.png',
    'hero.seriesLogoAlt': 'ラブライブ！サンシャイン!!　スクールアイドルプロジェクト',
    'hero.eyebrowTag': 'ファントリビュート',
    'hero.tagline': '沼津・内浦の9人のスクールアイドル',
    'hero.scrollCue': '下へスクロール',

    // --- about / intro ---
    'about.h2': '浦の星女学院のAqours',
    'about.lead':
      'Aqours（アクア）は、静岡県沼津市の内浦にある浦の星女学院のスクールアイドルグループです。μ’sに憧れ、閉校の危機に向き合いながら、9人の生徒がAqoursとして活動します。',
    'about.foot': 'メンバー9人、サブユニット3組、2015年から。',

    // --- members header ---
    'members.h2': '9人のメンバー',
    'members.lead':
      '1年生、2年生、3年生が3人ずつの9人です。',
    'roster.prev': '前のメンバー',
    'roster.next': '次のメンバー',
    'member.artwork': '{name}のイラスト',
    'member.sign': '{name}のサイン',

    // --- member profile field labels ---
    'profile.cv': '声優（CV）',
    'profile.birthday': '誕生日',
    'profile.zodiac': '星座',
    'profile.grade': '学年',
    'profile.age': '年齢',
    'profile.height': '身長',
    'profile.blood': '血液型',
    'profile.trademark': '特徴',

    // --- member blurbs (keyed by member num) ---
    'blurb.01': 'ひとつの小さな願いをAqoursに変えた、明るいリーダー。',
    'blurb.02': '東京から転校し、海辺で勇気を見つけた、才能あふれるピアニストで作曲担当。',
    'blurb.03': 'みんなを支え、地に足をつけさせる、温かく冷静なダイバー。',
    'blurb.04': 'アイドルを心から愛する気持ちを隠す、凛とした生徒会長。',
    'blurb.05': 'スポーティで陽気。海の上か、新しい衣装を縫っている時が一番幸せ。',
    'blurb.06': 'ドラマチックな振る舞いが得意な、自称堕天使。',
    'blurb.07': '新しい世界に心を開いていく、穏やかな読書家ずら。',
    'blurb.08': '自由奔放な理事長で、ホテルの令嬢。',
    'blurb.09': 'ダイヤの妹。人見知りで、生まれた頃からのアイドル好き。',

    // --- sub-units ---
    'subunits.h2': '3つのサブユニット',
    'subunits.lead': 'Aqoursは、3人ずつの3つのサブユニットとしても活動しています。',
    'subunit.tagline.CYaRon!': '2年生の千歌と曜、1年生のルビィ。',
    'subunit.tagline.AZALEA': '3年生の果南とダイヤ、1年生の花丸。',
    'subunit.tagline.Guilty Kiss': '3年生の鞠莉、2年生の梨子、1年生の善子。各学年から1人ずつ。',

    // --- discography ---
    'disc.h2': '主な楽曲（2015〜2025年）',
    'disc.play': '{title} を再生',

    // --- now-playing bar ---
    'np.loading': '読み込み中…',
    'np.nowPlaying': '再生中',
    'np.prev': '前の曲',
    'np.play': '再生',
    'np.pause': '一時停止',
    'np.next': '次の曲',
    'np.close': 'プレーヤーを閉じる',

    // --- footer ---
    'foot.mark': 'Aqours',
    'foot.sub': '沼津市内浦・浦の星女学院',
    'foot.note':
      'ラブライブ！サンシャイン!!のAqoursへのファンメイドのトリビュートです。Aqours、そのキャラクター、楽曲は各権利者に帰属します。',
  },
}
