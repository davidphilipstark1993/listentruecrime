import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_01: Record<string, PodcastGuide> = {
  morbid: {
    checkedOn: D,
    about: [
      'Morbid is a two-host conversation show that mixes true crime with creepy history and the occasionally paranormal. One host, Alaina Urquhart, has worked as an autopsy technician, and that background shows in how the pair talk through causes of death and forensic detail. The other, Ash Kelley, is a hairstylist, and much of the appeal is the back-and-forth between them.',
      'It has been running since May 2018 and is one of the largest catalogues in the genre, with more than 900 episodes in the feed. Recent releases cover cases such as the Lake Waco murders and Leopold and Loeb, alongside historical oddities. Listener-submitted stories run as a separate strand called Listener Tales.',
    ],
    format: 'One host has researched the case and tells it to the other, who reacts. Episodes typically run about an hour, and bigger cases are split into numbered parts. The tone is jokey between the facts, and the humour sits right next to the grim material.',
    suits: 'Listeners who like a chatty, friendly pair and plenty of forensic detail. If you want a neutral, reported documentary, or find joking near real victims uncomfortable, a narrated show such as Casefile is a better fit.',
    start: 'Pick a single case you know a little about: the feed’s recent "Leopold and Loeb: The Murder of Bobby Franks" is self-contained. For a multi-part story, start at part one, as with "The Lake Waco Murders".',
    order: 'any',
    warnings: ['Detailed descriptions of injuries and autopsy findings', 'Explicit language (the feed is marked explicit)'],
    compare: [
      { slug: 'my-favorite-murder', title: 'My Favorite Murder', note: 'The best-known two-friends format; looser and more personal, with less forensic detail.' },
      { slug: 'rotten-mango', title: 'Rotten Mango', note: 'One host rather than two, longer episodes, and more cases from outside the US.' },
      { slug: 'last-podcast-on-the-left', title: 'Last Podcast on the Left', note: 'Also mixes crime with the macabre, but louder and more comedic.' },
    ],
  },

  'last-podcast-on-the-left': {
    checkedOn: D,
    about: [
      'Last Podcast on the Left is a comedy-led show about the darkest corners of history: serial killers and cults sit alongside demonology, conspiracy theories and atrocities. It is made by the Last Podcast Network and has been releasing episodes for over a decade; its numbered main series passed episode 690 in December 2026.',
      'The big subjects get long multi-part runs. In late 2026 the main series spent several episodes on King Leopold II and the Congo Free State, and older runs in the feed include a long series on the Black Death. Shorter "Side Stories" episodes cover news items and stranger material between them.',
    ],
    format: 'One host has done the research and reads it out while the others react and riff. Main episodes usually run over an hour; long subjects stretch to four or five parts. Expect bits, running jokes and deliberately offensive humour.',
    suits: 'Listeners who want horror-comedy and will happily spend five hours on one subject. It is a poor choice if you want sombre, victim-focused coverage, or a clear separation between history and jokes.',
    start: 'Begin at part one of any multi-part subject, for example "Episode 456: The Black Death Part I", and keep going in order. Side Stories episodes can be skipped or dipped into.',
    order: 'any',
    warnings: ['Offensive and very explicit humour about real deaths', 'Graphic violence, including mass atrocities'],
    compare: [
      { slug: 'morbid', title: 'Morbid', note: 'Similar mix of crime and the macabre, but gentler and more focused on cases.' },
      { slug: 'lore', title: 'Lore', note: 'The folklore and dark-history side, told straight with no comedy.' },
    ],
  },

  'true-crime-obsessed': {
    checkedOn: D,
    about: [
      'True Crime Obsessed is a recap show: each episode, Patrick Hinds and Gillian Pensavalle pick a true crime documentary or docuseries and talk through it from start to finish. It began in May 2017 with episodes on The Imposter and Catfish and has passed 650 releases in its current feed.',
      'The source material ranges widely. Recent episodes cover television series and Netflix-style documentaries, often credited in the title, for example "Witness to Murder (from 48 Hours)". It works as a guide to what is worth watching, and as company for people who have already watched.',
    ],
    format: 'Two friends, a documentary, and an hour or so of commentary. It is funny and opinionated, and the hosts take clear sides on the people in the documentaries. Some episodes are shorter bonus discussions.',
    suits: 'People who watch a lot of true crime television and want someone to discuss it with. It does no reporting of its own: if you want new facts about a case, choose an investigative series instead.',
    start: 'Find the episode on a documentary you have already seen, so the spoilers do not matter. The first, "The Imposter", shows the format at its simplest.',
    order: 'any',
    warnings: ['Spoils the documentaries it covers', 'Strong opinions about real, sometimes unconvicted people'],
    compare: [
      { slug: 'true-crime-garage', title: 'True Crime Garage', note: 'Another conversational pair, but telling cases rather than recapping documentaries.' },
      { slug: 'my-favorite-murder', title: 'My Favorite Murder', note: 'Same friendly, comic energy, built around cases the hosts research themselves.' },
    ],
    sources: [{ label: 'True Crime Obsessed: the show’s current feed (Audioboom)', url: 'https://audioboom.com/channels/4929680.rss' }],
  },

  'rotten-mango': {
    checkedOn: D,
    about: [
      'Rotten Mango is Stephanie Soo’s solo deep-dive show. Since June 2020 it has covered well-known cases and many that are rarely told in English, with a strong run of stories from South Korea, Japan, China and South-East Asia. The feed holds about 580 episodes.',
      'More recent episodes have moved towards internet-era cases: online predators, YouTubers and influencers, with long, descriptive titles that tell you exactly what the episode is about.',
    ],
    format: 'One host, telling one case per episode, at length: most episodes run more than an hour. Soo narrates conversationally and does not skip unpleasant detail, which the show itself warns about.',
    suits: 'Listeners who want cases they have not heard before, especially from Asia, and are comfortable with graphic accounts. If you prefer short episodes or lighter treatment, look elsewhere.',
    start: 'The first episode, "#1- Toy Box Killer", sets out the approach. For the Asian cases the show is known for, try "#2- 44 Days Of Hell – The Murder of Junko Furuta", but read the content note first.',
    order: 'any',
    warnings: ['Detailed accounts of torture, sexual violence and the abuse of children', 'Several episodes concern cases involving minors'],
    compare: [
      { slug: 'morbid', title: 'Morbid', note: 'Also long and detailed, with two hosts and more US cases.' },
      { slug: 'casefile-true-crime', title: 'Casefile', note: 'Equally thorough, but narrated neutrally with no personal commentary.' },
    ],
  },

  'today-in-true-crime': {
    checkedOn: D,
    about: [
      'Today in True Crime took one date at a time and told a crime story connected to it: a murder, a heist, an assassination attempt, an arrest. It was a Parcast series released as a Spotify Original and ran daily from August 2019 to the end of August 2022.',
      'With more than 1,100 episodes, it is now a finished archive rather than a current show. The range is very broad, from Victorian murders to art thefts and political violence, which makes it a good sampler.',
    ],
    format: 'Short, scripted and narrated: most episodes are between 8 and 20 minutes, each named after the date and the event, such as "August 20, 1966: The Lead Masks Case".',
    suits: 'Anyone who wants a quick story on a commute, or a way to discover cases to explore at length elsewhere. Because each episode is short, it rarely goes deep.',
    start: 'Search the feed for today’s date, or start with "August 20, 1966: The Lead Masks Case", one of the first episodes.',
    order: 'any',
    compare: [
      { slug: 'killer-stories-with-harvey-guillen', title: 'Serial Killers / Killer Stories', note: 'Also from Parcast, with longer episodes on a single killer.' },
      { slug: 'crime-at-bedtime', title: 'Crime at Bedtime', note: 'Another bite-sized narrated show, still releasing new episodes.' },
    ],
  },

  'true-crime-garage': {
    checkedOn: D,
    about: [
      'True Crime Garage is a long-running conversation show in which Nic and "the Captain" talk through a case, often over a beer. Its current feed starts in September 2016 and holds nearly 1,000 episodes; the numbering in episode titles passed 970 in December 2026.',
      'Many cases are covered in two or more parts. The show has returned to big cases as they develop, with its own multi-part runs on the Murdaugh murders, and two separate two-part series on Asha Degree, in 2021 and 2025.',
    ],
    format: 'Two hosts and a relaxed, opinionated style, with episodes of about 50 to 60 minutes. Part numbers are written into the titles, such as "Emma Fillipoff /// Part 1".',
    suits: 'Listeners who like a casual, blokey conversation and cases discussed at length, including the hosts’ own theories. Less suited to anyone who wants a neutral, tightly edited documentary.',
    start: 'Start any case at its "Part 1". The two-part "Emma Fillipoff" episodes near the start of the feed are a good example of the format.',
    order: 'any',
    warnings: ['Explicit language (the feed is marked explicit)'],
    compare: [
      { slug: 'criminology', title: 'Criminology', note: 'Also two hosts and multi-part cases, but less banter and a weekly Saturday release.' },
      { slug: 'generation-why', title: 'Generation Why', note: 'A similar pair-of-friends format with more emphasis on theories.' },
    ],
  },

  'crime-at-bedtime': {
    checkedOn: D,
    about: [
      'Crime at Bedtime, from host Jack Laurence, is designed to be listened to while falling asleep. Each episode tells one story, from famous murders such as Harold Shipman’s to strange historical cases, and some episodes stray into the unexplained, such as reincarnation claims and hauntings.',
      'It started in May 2024 and releases very often, with dozens of new episodes every quarter. The feed is split into two seasons, and the second (from February 2026) has been running alongside the first.',
    ],
    format: 'Calm, single-voice narration, deliberately unhurried. Episodes usually last 20 to 30 minutes.',
    suits: 'People who use podcasts to fall asleep, or want low-intensity storytelling. Because episodes are short, they summarise rather than investigate.',
    start: 'One of the first episodes, "Sea Waif - Terry Jo Duperrault", shows the style. Pick any title that interests you.',
    order: 'any',
    compare: [
      { slug: 'dead-sleep', title: 'Dead Sleep', note: 'Also made for bedtime, with a stated no-gore approach.' },
      { slug: 'today-in-true-crime', title: 'Today in True Crime', note: 'Equally short episodes in a brisker, scripted style.' },
    ],
  },

  criminology: {
    checkedOn: D,
    about: [
      'Criminology is a case-by-case show from Mike Ferguson and Mike Morford, released by Emash Digital. Since 2017 it has covered famous cases at length, often splitting a single case into a run of episodes, as its first series did (titles like "A Killer Strikes" and "A Killer Deciphered").',
      'Recent episodes have covered the Leongatha mushroom murders in Australia and the Guy family case. The feed also carries trailers for other Emash shows, so not everything in it is Criminology.',
    ],
    format: 'Two hosts walking through the facts in order, with less tangent than most chat-format shows. Episodes run about 50 minutes, and new ones appear on Saturdays.',
    suits: 'Listeners who want structured, detailed retellings of well-known cases without much comedy. It mainly retells published sources rather than reporting new information.',
    start: 'For one complete case, start at the beginning of the first series: "A Killer Strikes", then "A Killer Deciphered". For a single episode, try "The Leongatha Mushroom Murders".',
    order: 'series-in-order',
    compare: [
      { slug: 'true-crime-all-the-time', title: 'True Crime All the Time', note: 'From the same network, covering one case per episode.' },
      { slug: 'true-crime-garage', title: 'True Crime Garage', note: 'Similar length and multi-part style, with more banter.' },
    ],
  },

  'real-crime-profile': {
    checkedOn: D,
    about: [
      'Real Crime Profile brings together people from three sides of crime work: Jim Clemente, a former FBI profiler; Laura Richards, a criminal behavioural analyst who used to work at New Scotland Yard; and Lisa Zambetti, a casting director on Criminal Minds. They analyse behaviour in real cases rather than narrating them.',
      'It started in January 2016 with a run of episodes on Making a Murderer and now distributes through Wondery, with more than 640 numbered episodes. Long-running series have included interviews with Denise Huskins and Aaron Quinn.',
    ],
    format: 'A discussion panel, sometimes with guests. Episodes are around 25 to 60 minutes; recent ones are shorter. It assumes you know the basic facts of a case.',
    suits: 'Listeners who want to understand why people acted as they did, from investigators’ points of view. Newcomers to a case may want a narrative show first.',
    start: 'The first episodes, beginning with "#1: Making a Murderer: The Arrest of Steven Avery", show the method on a well-known case. The "VICTIM F" interview series is a fuller example.',
    order: 'any',
    compare: [
      { slug: 'criminology', title: 'Criminology', note: 'Tells the case; Real Crime Profile analyses it. They pair well.' },
      { slug: 'the-prosecutors', title: 'The Prosecutors', note: 'The courtroom and legal side, from two former prosecutors.' },
    ],
  },

  '48-hours': {
    checkedOn: D,
    about: [
      '48 Hours is the audio version of the CBS News investigative programme, which has been on television since 1988. The podcast feed goes back to 2015 and now holds well over 1,100 episodes, adding several a week.',
      'Most episodes are full broadcast hours about a single case, often murders and wrongful convictions, built on CBS correspondents’ interviews with families, detectives and lawyers. The feed also carries "Post Mortem" episodes, where the team discusses a story after it airs.',
    ],
    format: 'Television audio, so it is reported and edited rather than chatty: about 40 minutes per broadcast episode, shorter for the discussion episodes.',
    suits: 'Listeners who like network-news reporting and access to the people involved. Because it is a TV soundtrack, some moments rely on pictures you cannot see.',
    start: 'Pick any case title. Then listen to its "Post Mortem" episode, if there is one, for the reporters’ discussion, as with "The Missing Fiancée" and "Post Mortem | The Missing Fiancée".',
    order: 'any',
    compare: [
      { slug: 'dateline-nbc', title: 'Dateline NBC', note: 'NBC’s equivalent, with the same TV-to-audio format.' },
      { slug: '20-20', title: '20/20', note: 'ABC News’s long-form crime broadcasts, also in audio.' },
    ],
  },
}
