import type { Localized } from '@shared/content/types'

export interface Milestone {
  /** Year or year.month; the month is written out per language (lib/format formatDate). */
  date: string
  /** A big stage moment (dome lives, Kōhaku, the finale) rather than an announcement. */
  live?: boolean
  text: Localized
}

// Verified milestones only (spec "Journey timeline"). Neutral about status after the finale.
export const timeline: Milestone[] = [
  // Announced 2015-02-26 in 電撃G's magazine (its April issue); the name Aqours was chosen
  // by fan vote and published 2015-06-30, the group's founding day (ja.wikipedia "Aqours" 略歴).
  { date: '2015.02', text: { en: 'Love Live! Sunshine!! is announced', ja: '「ラブライブ！サンシャイン!!」プロジェクト発表。' } },
  { date: '2015.06', text: { en: 'The name “Aqours” is chosen by fan vote', ja: 'ファン投票でグループ名が「Aqours」に決定。' } },
  { date: '2015.10', text: { en: 'Debut single “Kimi no Kokoro wa Kagayaiteru kai?”', ja: 'デビューシングル「君のこころは輝いてるかい？」発売。' } },
  { date: '2016.07', text: { en: 'TV anime season 1 airs, set in Uchiura, Numazu', ja: 'TVアニメ第1期放送開始。舞台は沼津・内浦、浦の星女学院。' } },
  { date: '2017.10', text: { en: 'TV anime season 2', ja: 'TVアニメ第2期放送開始。' } },
  { date: '2018.11', live: true, text: { en: '4th LoveLive! at Tokyo Dome', ja: '東京ドームで4thライブ。' } },
  { date: '2018.12', live: true, text: { en: 'Special performance on NHK Kōhaku Uta Gassen', ja: 'NHK紅白歌合戦に出演。' } },
  { date: '2019.01', text: { en: 'The School Idol Movie: Over the Rainbow', ja: '劇場版『Over the Rainbow』公開。' } },
  { date: '2019', live: true, text: { en: 'First Love Live! Asia tour; 5th LoveLive! at MetLife Dome', ja: 'シリーズ初のアジアツアー、メットライフドームで5thライブ。' } },
  { date: '2023.07', text: { en: 'Spin-off anime Yohane the Parhelion', ja: 'スピンオフアニメ『幻日のヨハネ』放送開始。' } },
  { date: '2025.06', live: true, text: { en: 'Finale LoveLive! ~Eikyuu stage~ at Belluna Dome', ja: 'ベルーナドームで「Finale LoveLive! ～永久stage～」。' } },
]
