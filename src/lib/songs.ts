export interface Song {
  id: string
  title: string
  /** Digit keys: 1-7 = do..ti, 8 = high do, 9 = high re, 0 = low so. */
  notes: string
}

export const SONGS: readonly Song[] = [
  { id: 'star', title: '小星星', notes: '115566544332215544332554433211556654433221' },
  { id: 'tiger', title: '两只老虎', notes: '12311231345345565431565431101101' },
  { id: 'lamb', title: '小羊羔', notes: '3212333222355321233322321' },
]
