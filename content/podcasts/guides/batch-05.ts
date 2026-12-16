import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_05: Record<string, PodcastGuide> = {
  'killers-cults-and-queens': {
    checkedOn: D,
    about: [
      'Killers, Cults and Queens is a British conversation show that mixes true crime with the paranormal and pop culture. It began in September 2022 with episodes on the Slenderman stabbing and the "Pizza Bomber" case, and has run in seasons since.',
      'Alongside the cases, a lighter strand called "The Spooky Sleepover" covers ghost stories, internet oddities and strange news, and there are episodes on British hauntings such as the Enfield Poltergeist and the BBC’s Ghostwatch.',
    ],
    format: 'Hosts chatting through a case or a spooky topic, in episodes of about 35 to 50 minutes. Many releases in the feed are extras rather than main episodes.',
    suits: 'Listeners who like their true crime mixed with ghost stories and a relaxed, gossipy tone. It is not a show for detailed or sober reporting.',
    start: 'Start with "The dark case of the Slenderman Stabbing" or "The bizarre case of The Pizza Bomber" from the first season.',
    order: 'any',
    compare: [
      { slug: 'morbid', title: 'Morbid', note: 'The best-known mix of crime and the creepy, from the US.' },
      { slug: 'i-could-murder-a-podcast', title: 'I Could Murder a Podcast', note: 'Another British conversation show, all crime.' },
    ],
  },

  'the-trail-went-cold': {
    checkedOn: D,
    about: [
      'The Trail Went Cold is Robin Warder’s weekly show about unsolved cases: murders, disappearances and unidentified people, from around the world and across the decades. He has made it since February 2016, and the numbered episodes passed 510 in December 2026.',
      'Each episode sets out the facts of a case and ends with Warder’s own view of the theories. Recent episodes often pair two related cases, for example "Margaret Penny and Claire Acocks".',
    ],
    format: 'A single narrator, scripted, followed by analysis. Early episodes were under half an hour; recent ones are often an hour or more.',
    suits: 'Listeners who like cold cases and want a clear summary plus a considered opinion. It is a summary of published information, not original investigation.',
    start: 'Start with "The Trail Went Cold - Episode 1 - Aeileen Conway", or search the feed for a case you know.',
    order: 'any',
    compare: [
      { slug: 'the-vanished', title: 'The Vanished', note: 'Missing-person cases told with families’ help.' },
      { slug: 'crime-junkie', title: 'Crime Junkie', note: 'Covers many of the same unsolved cases in a two-host format.' },
    ],
  },

  'rough-diamond': {
    checkedOn: D,
    about: [
      'Rough Diamond is a 2026 series, presented by the comedian Josie Long, about David Knight, a 24-year-old window cleaner arrested in 1965 after a very large uncut diamond was stolen from the Natural History Museum in London. There was no evidence placing him at the scene, and the officers who said he confessed were themselves under suspicion.',
      'The series follows Knight’s life before and after the theft and the question of police corruption. Six episodes were released between September and October 2026.',
    ],
    format: 'A narrated, reported series of half-hour episodes, with Long’s personal, light touch.',
    suits: 'Listeners who like heists, 1960s London and stories about police misconduct, told without gore.',
    start: 'Start with "Diamond Dave" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'swindled', title: 'Swindled', note: 'More crime without violence at its centre.' },
      { slug: 'murder-mile-uk-true-crime', title: 'Murder Mile', note: 'London crime history, one case per episode.' },
    ],
  },

  'ridiculous-crime': {
    checkedOn: D,
    about: [
      'Ridiculous Crime, from iHeartPodcasts, is about absurd crimes: thefts, scams and schemes that went spectacularly wrong. It started in February 2022 and has passed 500 episodes.',
      'Hosts Zaron Burnett and Elizabeth Dutton cover cases such as fake deaths, art forgery and police stings, alongside listener mailbag episodes and quizzes.',
    ],
    format: 'A comedic conversation of about an hour, with each episode built around one story.',
    suits: 'Listeners who want something light, with little violence. It is played for laughs, so expect jokes over detail.',
    start: 'Try "How Not to Fake Your Death...Badly!" or an early episode, "Buzzy Undressed: Theft from Behind the Scenes at Disney".',
    order: 'any',
    compare: [
      { slug: 'scam-goddess', title: 'Scam Goddess', note: 'Comedy about con artists, with a guest each week.' },
      { slug: 'swindled', title: 'Swindled', note: 'Fraud and corporate crime told seriously.' },
    ],
  },

  cults: {
    checkedOn: D,
    about: [
      'Cults was a Parcast series, released as a Spotify Original, about the leaders and members of controversial groups, from the Manson Family and Heaven’s Gate to lesser-known movements in Asia and Europe. It ran from September 2017 to November 2022, with a daily spin-off strand in between.',
      'It is a finished archive of about 320 episodes. Most groups are covered in two parts, and the last episodes covered Jonestown and the Waco siege.',
    ],
    format: 'Scripted narration in episodes of 30 to 55 minutes, usually two per group.',
    suits: 'Listeners who want an overview of many groups. For depth on a single group, choose a dedicated series.',
    start: 'Start with "“The Manson Family” - Charles Manson", then its part two. For the later episodes, try "Waco Siege & Branch Davidians Pt. 1".',
    order: 'any',
    warnings: ['Abuse within groups, including of children', 'Mass deaths and suicide'],
    compare: [
      { slug: 'heavens-gate', title: 'Heaven’s Gate', note: 'One group, told over nine episodes.' },
      { slug: 'uncover-cbc', title: 'Uncover', note: 'CBC investigations, several of them into cults.' },
    ],
  },

  'criminal-broads': {
    checkedOn: D,
    about: [
      'Criminal Broads is a true crime and history show about women on the wrong side of the law, hosted by Tori Telfer, author of "Lady Killers: Deadly Women Throughout History". Subjects range from poisoners and cult leaders to swindlers, burglars and fake mediums.',
      'It started in May 2018 and releases irregularly, about 90 episodes so far. Recent episodes covered the outlaw Belle Starr in two parts.',
    ],
    format: 'Narrated episodes of 25 to 45 minutes, many set in the nineteenth and early twentieth centuries.',
    suits: 'Listeners who like historical crime and women’s history, told with wit. Few episodes deal with recent cases.',
    start: 'Start with "Pretty Little Kansas Girl: Kate Bender" or "Queen of the Outlaws: Belle Starr, Part One".',
    order: 'any',
    compare: [
      { slug: 'crimes-of-the-centuries', title: 'Crimes of the Centuries', note: 'Historical cases of all kinds, one per episode.' },
      { slug: 'this-feels-criminal-a-true-crime-podcast-formerly-killer-queens', title: 'This Feels Criminal', note: 'Women killers in its earlier form, now broader and modern.' },
    ],
  },

  'bone-valley': {
    checkedOn: D,
    about: [
      'Bone Valley is an investigative series from Lava for Good, which makes shows about the justice system. Its first season, from 2022, followed the journalist Gilbert King’s investigation into the conviction of Leo Schofield for the murder of his wife in Polk County, Florida.',
      'Later seasons have taken on other cases, each with its own investigators. The sixth, "The Devil’s Quarry II", released in late 2026, returns to the disappearance of 17-year-old Robin Murphy from Carmel, New York, more than 30 years ago, reported by the journalist Paul Solotaroff.',
    ],
    format: 'A narrative documentary in chapters of 35 to 60 minutes. Each season is one case; listen to it in order.',
    suits: 'Listeners who want serious, long-form investigative journalism about convictions and cold cases.',
    start: 'Start season one with "Chapter 1 | God Help Us".',
    order: 'series-in-order',
    compare: [
      { slug: 'in-the-dark', title: 'In the Dark', note: 'Investigative journalism about a prosecution, with similar care.' },
      { slug: 'undisclosed', title: 'Undisclosed', note: 'Lawyers re-examining convictions.' },
    ],
  },

  believed: {
    checkedOn: D,
    about: [
      'Believed is an NPR and Michigan Radio series from 2018 about how Larry Nassar, a doctor for USA Gymnastics and Michigan State University, abused hundreds of girls and young women for years, and why so many adults did not act on their reports. It was reported by Kate Wells and Lindsey Smith.',
      'It focuses on survivors, parents, investigators and the prosecutor, and on how the case finally came to court.',
    ],
    format: 'Nine reported episodes of 17 to 35 minutes, with an epilogue. It is a single story, so listen in order.',
    suits: 'Listeners who want to understand institutional failure in an abuse case. It treats survivors with care, but the subject is very difficult.',
    start: 'Start with "The Good Guy" and listen in order.',
    order: 'in-order',
    warnings: ['Sexual abuse of children and young women, described by survivors'],
    compare: [
      { slug: 'in-the-dark', title: 'In the Dark', note: 'How authorities failed in another case, at length.' },
      { slug: 'the-retrievals', title: 'The Retrievals', note: 'Patients who were not believed about their pain.' },
    ],
  },

  'australian-true-crime': {
    checkedOn: D,
    about: [
      'Australian True Crime is hosted by Meshel Laurie, a comedian and broadcaster, and released by Bravecasting. Since May 2019 it has covered Australian cases through interviews with journalists, investigators, survivors and sometimes people who committed crimes.',
      'The feed holds more than 800 items. Main episodes are often accompanied by a short "Shortcut" version, and there are "True Crime Tonight" episodes on current issues.',
    ],
    format: 'Interview-led conversation of about 35 to 60 minutes, with shorter cut-down editions.',
    suits: 'Listeners who want Australian cases from the people closest to them. Non-Australians may need some background.',
    start: 'Start with an early interview, "Karlie and Khandalyce: The Lost Girls with Ava Benny-Morrison - #101", or a recent case such as "The Cousins Who Disappeared".',
    order: 'any',
    compare: [
      { slug: 'casefile-true-crime', title: 'Casefile', note: 'Narrated Australian and international cases, without interviews.' },
      { slug: 'the-teachers-pet', title: 'The Teacher’s Pet', note: 'A single Australian case reported in depth.' },
    ],
  },
}
