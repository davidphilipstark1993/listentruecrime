import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_08: Record<string, PodcastGuide> = {
  'lisk-long-island-serial-killer': {
    checkedOn: D,
    about: [
      'LISK: Long Island Serial Killer, from Mopac Audio and Glassbox Media, follows the Gilgo Beach investigation, which began with the disappearance of Shannan Gilbert in May 2010 and the discovery of the remains of several more women along Ocean Parkway.',
      'The first season (2020) told the victims’ stories before any arrest. The third followed the 2023 arrest of Rex Heuermann, who has been charged and has pleaded not guilty, through to the new charges announced in 2024.',
    ],
    format: 'A reported serial, about 35 to 45 minutes per episode, with bonus interviews and updates. Each season builds on the last.',
    suits: 'Listeners following the Gilgo Beach case who want the victims centred. The later seasons were made before any trial, so they describe allegations, not proven facts.',
    start: 'Start with "S1 Ep1: Shannan - Part 1" and listen in order.',
    order: 'series-in-order',
    warnings: ['Murders of women who were sex workers'],
    compare: [
      { slug: 'man-in-the-window-golden-state-killer', title: 'Man in the Window', note: 'Another long-running serial killer case told through its victims.' },
      { slug: 'the-fall-line', title: 'The Fall Line', note: 'Under-covered cases with victims and families at the centre.' },
    ],
  },

  'heavens-gate': {
    checkedOn: D,
    about: [
      'Heaven’s Gate is a ten-episode series from 2017, hosted by Glynn Washington of Snap Judgment, about the religious group whose 39 members died in a mass suicide near San Diego in 1997. It talks to relatives of members and to people who still believe in the group’s teachings.',
      'The series later became the basis of a four-part HBO Max documentary, "Heaven’s Gate: The Cult of Cults".',
    ],
    format: 'A narrative documentary, with archive recordings of the group’s leaders, in episodes of about 35 to 55 minutes.',
    suits: 'Listeners who want to understand why people joined and stayed, rather than a lurid account. It is one story in order.',
    start: 'Start with "1: The Seekers" and listen in order.',
    order: 'in-order',
    warnings: ['Suicide'],
    compare: [
      { slug: 'cults', title: 'Cults', note: 'Two-part overviews of many groups.' },
      { slug: 'uncover-cbc', title: 'Uncover', note: 'CBC investigations, several into cults.' },
    ],
  },

  'dateline-nbc': {
    checkedOn: D,
    about: [
      'The Dateline NBC podcast carries the audio of NBC’s long-running investigative programme, presented by correspondents including Keith Morrison, Lester Holt and Andrea Canning. The feed starts in May 2019 and holds nearly 900 items.',
      'Most episodes are full broadcast cases. The feed also carries "Talking Dateline" discussion episodes about a story, news round-ups and trailers for Dateline’s own serials.',
    ],
    format: 'Network television audio, reported and edited, about 40 minutes per case.',
    suits: 'Listeners who like Dateline’s storytelling and access to families and detectives. Some visual moments do not translate to audio.',
    start: 'Pick any case title, such as "The Betrayal of Sarah Stern", one of the first in the feed.',
    order: 'any',
    compare: [
      { slug: '48-hours', title: '48 Hours', note: 'CBS’s equivalent.' },
      { slug: 'the-thing-about-pam', title: 'The Thing About Pam', note: 'A Dateline story told as a full serial.' },
    ],
  },

  'love-trapped': {
    checkedOn: D,
    about: [
      'Love Trapped is a 2026 iHeartPodcasts and Glass Podcasts serial about Clayton Echard, a former star of The Bachelor, who was accused of fathering a child after a one-night encounter and spent years in court trying to prove the pregnancy claims were false. He discovers other men with similar experiences.',
      'Eighteen main episodes ran from February to November 2026, with bonus episodes, and a documentary has been announced.',
    ],
    format: 'A narrative documentary with interviews and court records, about 35 to 65 minutes per episode.',
    suits: 'Listeners who like stories about deception and the courts, with no violence at the centre.',
    start: 'Start with "America’s Most Hated Bachelor | EP 1" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'sweet-bobby', title: 'Sweet Bobby', note: 'Another years-long deception, told by the person it happened to.' },
      { slug: 'pretend', title: 'PRETEND', note: 'Long serials about people who lie.' },
    ],
  },

  three: {
    checkedOn: D,
    about: [
      'THREE is an Audiochuck series in which each season looks at a case involving three people. The first, in 2024, is about the murder of Skylar Neese in West Virginia.',
      'The second, in 2025 and hosted by Amanda Knox, re-examines the 1991 murder of Dana Ireland on Hawai‘i, for which three men were convicted and the convictions were later questioned.',
    ],
    format: 'A narrative season of about ten chapters, around 30 to 40 minutes each.',
    suits: 'Listeners who want a single case told carefully, and are interested in how convictions are reached and challenged.',
    start: 'Start season one with "Skylar Is Missing | Chapter 1", or season two with "Christmas in Hawai’i | Chapter 1".',
    order: 'series-in-order',
    warnings: ['The murder of a teenage girl (season one)', 'Sexual violence (season two)'],
    compare: [
      { slug: 'amanda-knox-hosts-doubt-lucy-letby', title: 'DOUBT: The Case of Lucy Letby', note: 'Knox’s later series questioning a conviction.' },
      { slug: 'bone-valley', title: 'Bone Valley', note: 'Re-examining convictions at length.' },
    ],
  },

  'true-crime-south-africa': {
    checkedOn: D,
    about: [
      'True Crime South Africa, from Killer Audio Creations, covers solved and unsolved cases from South Africa. The numbered episodes passed 210 in December 2026, alongside shorter "Spotlight" and bonus episodes.',
      'Cases run from serial murders, such as the ABC Killer, to recent killings, and the feed now carries multi-part series such as "The Billion Dollar Man".',
    ],
    format: 'A narrated case per episode, often long: 40 minutes to over an hour and a half.',
    suits: 'Listeners who want South African cases explained in depth. Outsiders may need to learn some local context along the way.',
    start: 'Start with "Episode 9 - The ABC Killer", or a recent case such as "Episode 214 The Murder of Anna Myburgh".',
    order: 'any',
    compare: [
      { slug: 'profiler-true-crime-africa', title: 'Profiler: True Crime Africa', note: 'Another South African show.' },
      { slug: 'casefile-true-crime', title: 'Casefile', note: 'A similar narrated, detailed approach to international cases.' },
    ],
  },

  suave: {
    checkedOn: D,
    about: [
      'Suave, from Futuro Media, won the 2022 Pulitzer Prize for audio reporting. The journalist Maria Hinojosa tells the story of David Luis "Suave" Gonzalez, who was sentenced to life without parole as a teenager, and of his release after the US Supreme Court ruled that such sentences for juveniles could be reconsidered.',
      'The series was released in 2021. The feed also carries episodes from other Futuro series.',
    ],
    format: 'A personal, narrative documentary built on a decades-long friendship, in episodes of about 30 to 40 minutes.',
    suits: 'Listeners interested in prisons, sentencing and life after release. It is about the aftermath of a crime, not the crime itself.',
    start: 'Start with "The Sentence - Ep. 1" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'wrongful-conviction-with-jason-flom', title: 'Wrongful Conviction', note: 'Interviews with people who spent years in prison for crimes they did not commit.' },
      { slug: 'you-didnt-see-nothin', title: 'You Didn’t See Nothin', note: 'Another Pulitzer-winning personal investigation.' },
    ],
  },

  'snapped-women-who-murder': {
    checkedOn: D,
    about: [
      'Snapped: Women Who Murder is the audio of Oxygen’s long-running television series, each episode about a woman accused or convicted of killing. The podcast started in September 2020 and adds an episode every Sunday.',
      'It draws on the show’s long archive; the feed also has bonus episodes, such as "Killer Couples", and trailers for other Oxygen series.',
    ],
    format: 'TV documentary audio, narrated with interviews, about 40 to 45 minutes.',
    suits: 'Listeners who like the television format and one case per episode. It is not original reporting.',
    start: 'Start with "Sheila Davalloo (Part 1)" or any recent case.',
    order: 'any',
    compare: [
      { slug: 'dateline-nbc', title: 'Dateline NBC', note: 'Another TV programme in audio form.' },
      { slug: 'criminal-broads', title: 'Criminal Broads', note: 'Women and crime, from history.' },
    ],
  },

  'the-piketon-massacre': {
    checkedOn: D,
    about: [
      'The Piketon Massacre, from iHeartPodcasts, follows the 2016 killings of eight members of the Rhoden family in Pike County, Ohio, and the prosecution of the Wagner family. It began in 2020 and ran for four seasons, the last covering George Wagner’s trial through to the verdict.',
    ],
    format: 'Reported episodes of about 35 to 60 minutes, increasingly built on courtroom coverage.',
    suits: 'Listeners who want a case followed from investigation to verdict. Early seasons were made before the trials and do not know their outcome.',
    start: 'Start with "Daddy’s Playing Zombie" and listen in order.',
    order: 'in-order',
    warnings: ['Murders of a family, including details of the scenes'],
    compare: [
      { slug: 'murdaugh-murders-podcast', title: 'Murdaugh Murders Podcast', note: 'Another family murder case followed through to trial.' },
      { slug: 'court-junkie', title: 'Court Junkie', note: 'Trials told from the court record.' },
    ],
  },

  'crime-beat': {
    checkedOn: D,
    about: [
      'Crime Beat is presented by Nancy Hixt, a Calgary crime reporter, who revisits Canadian cases she has covered over two decades. It has run in yearly seasons since 2019, reaching season eight in 2026, and has won Edward R. Murrow awards.',
      'Recent episodes include the murder of Dr Elana Fric and the case of the Ottey sisters.',
    ],
    format: 'A reporter’s narrated account with interviews, about 40 to 60 minutes.',
    suits: 'Listeners who want Canadian cases from someone who was in the courtroom.',
    start: 'Start with "Meika Jordan, The Broken Princess | 1", the first episode, or a recent case such as "Fatal façade — the murder of Dr. Elana Fric".',
    order: 'any',
    warnings: ['The first episode concerns the abuse and death of a child'],
    compare: [
      { slug: 'canadian-true-crime', title: 'Canadian True Crime', note: 'Canadian cases, narrated in depth.' },
      { slug: 'true-criminals-audio-bleach', title: 'True Criminals', note: 'A veteran crime reporter on British cases.' },
    ],
  },

  'crime-stories-with-nancy-grace': {
    checkedOn: D,
    about: [
      'Crime Stories with Nancy Grace is a daily news show from the former prosecutor and television host Nancy Grace, released with CrimeOnline and iHeartPodcasts. It started in January 2017 and has put out more than 5,700 items, including short daily "Crime Alert" bulletins.',
      'It concentrates on current American cases, often with guest experts such as the forensic specialist Joseph Scott Morgan.',
    ],
    format: 'Talk-show style discussion with guests, about 30 to 40 minutes, plus five-minute bulletins.',
    suits: 'Listeners who want daily updates on cases in the news. It is opinionated and frequently takes the prosecution’s side; titles can be sensational.',
    start: 'Start with the latest "Crime Alert" for a quick update, or any recent case episode.',
    order: 'any',
    compare: [
      { slug: 'serialously', title: 'Serialously', note: 'Round-ups of current cases, from a YouTube creator.' },
      { slug: 'law-and-crime-on-the-case', title: 'Law&Crime On The Case', note: 'Trial-focused coverage of current cases.' },
    ],
  },
}
