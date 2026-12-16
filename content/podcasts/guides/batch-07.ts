import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_07: Record<string, PodcastGuide> = {
  'bad-people-bbc': {
    checkedOn: D,
    about: [
      'Bad People is a BBC Radio 5 Live series, made with academic consultants from The Open University, about the science of why people do terrible things. Each episode takes a case, such as the Night Stalker or Wayne Couzens, and builds it around a question: who marries a serial killer, why do people confess, when do women kill.',
      'It ran from July 2020 to December 2024, with 125 numbered episodes. The feed also contains a spin-off series and promotions for other BBC shows.',
    ],
    format: 'Presenters, experts and case audio, in episodes of about 35 to 45 minutes. The question in the title is the real subject.',
    suits: 'Listeners who want to understand behaviour, not just hear a story. It is psychology and criminology for a general audience rather than investigative reporting.',
    start: 'Start with "1. The Nightstalker: Who marries a serial killer?", or any question that interests you, such as "63. No socks: Why do people confess their crimes?".',
    order: 'any',
    compare: [
      { slug: 'killer-psyche', title: 'Killer Psyche', note: 'Motive explained by a former FBI profiler.' },
      { slug: 'bang-to-rights', title: 'Bang to Rights', note: 'A psychologist on shocking cases, in a more sensational style.' },
    ],
  },

  'anatomy-of-murder': {
    checkedOn: D,
    about: [
      'Anatomy of Murder, from Audiochuck, looks at solved and unsolved homicides with the people who worked them. Every episode includes a victim’s family member, the prosecutor or an investigator. It started in October 2020 and has about 265 episodes.',
      'Some episodes carry a "From The Deck" label: they connect to Audiochuck’s The Deck, which covers cases from playing-card programmes in prisons. The feed’s most recent episode is from January 2026.',
    ],
    format: 'Narrated case accounts with interviews, about 40 to 50 minutes.',
    suits: 'Listeners who want the investigators’ and families’ view, and an account of how a case reached court.',
    start: 'Start with "The Man Beneath the Floorboards (Mark Koster)", or go back to the first episodes, such as "Little Girl Turned Sleuth".',
    order: 'any',
    compare: [
      { slug: 'the-deck', title: 'The Deck', note: 'Its companion show about cold cases on prison playing cards.' },
      { slug: 'crime-junkie', title: 'Crime Junkie', note: 'From the same company, in a two-host format.' },
    ],
  },

  'the-lady-vanishes': {
    checkedOn: D,
    about: [
      'The Lady Vanishes is an Australian series from 7NEWS and LiSTNR about Marion Barter, a Sydney woman who disappeared after travelling to the UK in 1997. It was presented by journalists Alison Sandy and Bryan Seymour, with help from Marion’s daughter Sally Leydon.',
      'It began in March 2019 and kept going as the case developed, with a long run of episodes following the coronial inquest. The feed has about 100 items, including promotions for other LiSTNR shows.',
    ],
    format: 'A reported serial with interviews and inquest coverage, typically about 50 minutes per episode.',
    suits: 'Listeners who want a single disappearance followed for years, including the legal process. It is long, so commit to it.',
    start: 'Start with "Episode 1: Left Behind" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'the-teachers-pet', title: 'The Teacher’s Pet', note: 'Another Australian disappearance investigated by journalists.' },
      { slug: 'australian-true-crime', title: 'Australian True Crime', note: 'Many Australian cases, through interviews.' },
    ],
  },

  'murder-they-wrote-with-laura-whitmore-and-iain-stirling': {
    checkedOn: D,
    about: [
      'Murder They Wrote is a BBC Radio 5 Live show in which the presenter Laura Whitmore and the comedian Iain Stirling, a married couple, pick a case each week and talk it through. It started in November 2023 and passed 140 episodes in December 2026.',
      'Cases are a broad mix of British and international, historical and modern: "The Green Bicycle Case", "Alice Diamond & The Forty Elephants", "The Winegate Scandal".',
    ],
    format: 'A friendly, comic conversation of about 30 to 40 minutes, plus mailbag and listener extras.',
    suits: 'Listeners who want a light, accessible entry point and lesser-known British cases. Not for anyone after depth.',
    start: 'Start with "1. A Deadly Honeymoon", or pick a recent case such as "143: Alice Diamond & The Forty Elephants".',
    order: 'any',
    compare: [
      { slug: 'murder-with-my-husband', title: 'Murder With My Husband', note: 'Another couple, an American one.' },
      { slug: 'all-killa-no-filla', title: 'All Killa No Filla', note: 'British comedians on serial killers.' },
    ],
  },

  'atlanta-monster': {
    checkedOn: D,
    about: [
      'Atlanta Monster is a 2018 series from Tenderfoot TV and iHeartPodcasts, hosted by Payne Lindsey, about the Atlanta child murders of 1979 to 1981, in which more than 25 Black children and young adults were killed. Wayne Williams was convicted of two of the adult murders and has always denied all of them.',
      'Ten main episodes were followed by bonus episodes, including listener questions and an interview with the FBI profiler John Douglas.',
    ],
    format: 'Narrative investigation with archive tape and interviews, about 45 minutes per main episode.',
    suits: 'Listeners who want to understand a case that still divides Atlanta. Lindsey reopens questions rather than settling them.',
    start: 'Start with "Boogeyman [1]" and listen to the numbered episodes in order.',
    order: 'in-order',
    warnings: ['The murders of children'],
    compare: [
      { slug: 'up-and-vanished', title: 'Up and Vanished', note: 'The same host and producers, on a different case.' },
      { slug: 'monster-btk', title: 'Monster: BTK', note: 'A later season of the Monster series.' },
    ],
  },

  'you-didnt-see-nothin': {
    checkedOn: D,
    about: [
      'You Didn’t See Nothin follows the journalist Yohance Lacour as he returns to the 1997 beating of Lenard Clark, a 13-year-old Black boy left in a coma by white teenagers in Chicago’s Bridgeport neighbourhood. Lacour reported on the case as a young man, and the series is part investigation, part memoir.',
      'It was released in early 2023 and won a Pulitzer Prize and a Peabody Award.',
    ],
    format: 'A personal narrative documentary in seven episodes of about 30 to 35 minutes.',
    suits: 'Listeners interested in racism, Chicago and how journalism works. It is about an assault and its aftermath, not a murder mystery.',
    start: 'Start with the first episode and listen in order.',
    order: 'in-order',
    warnings: ['Racist violence and racist language'],
    compare: [
      { slug: 'white-lies-npr', title: 'White Lies', note: 'Journalists reopen a civil-rights era killing.' },
      { slug: 'in-the-dark', title: 'In the Dark', note: 'Racism and justice, investigated at length.' },
    ],
  },

  'crime-story': {
    checkedOn: D,
    about: [
      'Crime Story is a CBC interview show presented by Kathleen Goldhar. Every other week she talks to someone who knows a case closely, often the journalist or documentary maker who investigated it, from Bone Valley’s Gilbert King to the makers of a NXIVM series.',
      'It started in 2023 and ran about 120 episodes, the last in August 2026. The feed now points listeners to CBC’s next show, When it All Went Wrong.',
    ],
    format: 'One long interview per episode, about 35 to 55 minutes.',
    suits: 'Listeners who want behind-the-scenes accounts of how stories were investigated, and a guide to other good shows.',
    start: 'Start with "Bone Valley: ‘Why is Leo Schofield still in jail?’" or "The Case of Lucy Letby".',
    order: 'any',
    compare: [
      { slug: 'someone-knows-something', title: 'Someone Knows Something', note: 'CBC’s long-form investigations, one case per season.' },
      { slug: 'bone-valley', title: 'Bone Valley', note: 'The series behind its first episode.' },
    ],
  },

  'true-crime-guys': {
    checkedOn: D,
    about: [
      'True Crime Guys is a comedy-leaning conversation show by two hosts who call themselves "somewhat charming smart-asses". Its public feed starts at episode 69 in April 2019; earlier episodes are on the hosts’ Patreon.',
      'Cases range from notorious killers, including a "Freeloader Series" on John Wayne Gacy, to small local stories, with "Headlines & Shenanigans" episodes on odd news.',
    ],
    format: 'Two hosts talking through a case, with theories and jokes. Older episodes ran well over an hour; recent ones are about half an hour.',
    suits: 'Listeners who want chat and speculation more than reporting.',
    start: 'Start with "#334 The Girl In The Phone Booth", or the earliest public episodes, such as "#70 Ken & Barbie Killers, Eh?".',
    order: 'any',
    compare: [
      { slug: 'true-crime-garage', title: 'True Crime Garage', note: 'Another pair of hosts with a relaxed, opinionated style.' },
      { slug: 'ridiculous-crime', title: 'Ridiculous Crime', note: 'Comedy about strange crimes.' },
    ],
  },

  'something-was-wrong': {
    checkedOn: D,
    about: [
      'Something Was Wrong, made by Tiffany Reese and Broken Cycle Media, is a docuseries about survivors of abuse, coercive relationships and fraud. Each season follows one survivor’s story, told mostly in their own words, as they discover what was happening to them and try to recover.',
      'Since 2019 it has run 26 seasons, plus short "Data Points" explainers on topics such as narcissistic abuse.',
    ],
    format: 'Survivor-led interviews edited into episodes of about 30 to 50 minutes. Each season is one story told across several episodes.',
    suits: 'Listeners who want to understand abuse from the inside, including how manipulation works. Many stories involve no criminal conviction.',
    start: 'Start with "S1 Ep1: There Were No Red Flags", or the first episode of any season.',
    order: 'series-in-order',
    warnings: ['Domestic abuse, sexual abuse and coercive control described by survivors'],
    compare: [
      { slug: 'crime-analyst-laura-richards', title: 'Crime Analyst', note: 'Coercive control from a criminal behavioural analyst.' },
      { slug: 'pretend', title: 'PRETEND', note: 'Deception and manipulation as long serials.' },
    ],
  },

  'once-upon-a-crime': {
    checkedOn: D,
    about: [
      'Once Upon a Crime is Esther Ludlow’s show, running since 2016, which groups cases into themed series, each named at the start of the episode title: "Lost and Found" on abductions, "Getting Away With Murder", "Spree Killers", and "That’s So Weird!" on strange stories.',
      'The feed holds more than 400 items, including live shows and specials.',
    ],
    format: 'One host telling a case, often with a co-host or guest, in episodes of about 25 to 60 minutes.',
    suits: 'Listeners who like to choose by theme and enjoy a mix of famous and offbeat cases.',
    start: 'Pick a series. "Lost and Found: Elizabeth Smart" is one of the first episodes.',
    order: 'any',
    compare: [
      { slug: 'crime-house-24-7', title: 'Crime House 24/7', note: 'Also organised by themed strands, with far more episodes.' },
      { slug: 'criminal-broads', title: 'Criminal Broads', note: 'Historical cases told with personality.' },
    ],
  },

  'man-in-the-window-golden-state-killer': {
    checkedOn: D,
    about: [
      'Man in the Window is a Los Angeles Times and Wondery series by the investigative reporter Paige St. John about the Golden State Killer, later identified as Joseph DeAngelo through genetic genealogy and arrested in 2018. It traces his crimes through the experiences of his victims.',
      'Eight episodes came out in 2019, with two more in December 2020 after DeAngelo pleaded guilty and was sentenced.',
    ],
    format: 'A narrative, reported serial of about 35 to 50 minutes per episode.',
    suits: 'Listeners who want the case told with respect for its victims. It deals directly with rape and murder.',
    start: 'Start with "Phantom in the Fog | 1" and listen in order.',
    order: 'in-order',
    warnings: ['Rape and murder, described by survivors and investigators'],
    compare: [
      { slug: 'monster-btk', title: 'Monster: BTK', note: 'Another serial killer series focused on victims.' },
      { slug: 'real-crime-profile', title: 'Real Crime Profile', note: 'Profilers analysing behaviour in cases like this.' },
    ],
  },
}
