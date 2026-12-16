import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_04: Record<string, PodcastGuide> = {
  'crime-analyst-laura-richards': {
    checkedOn: D,
    about: [
      'Crime Analyst is presented by Laura Richards, a criminal behavioural analyst who previously worked for London’s Metropolitan Police and is known for campaigning on stalking and coercive control. The show looks at "why dunnit" as well as who, with particular attention to victims who are pushed to the margins of their own cases.',
      'It began in January 2021 with a multi-part case, "The Forgotten Victims", which was being re-released in remastered form in late 2026. Since then it has run nearly 400 episodes, many of them long interviews with guests such as journalists and investigators.',
    ],
    format: 'Analysis and interviews rather than narration, usually about an hour. Many cases run across several parts, numbered in the titles.',
    suits: 'Listeners interested in offender behaviour, domestic abuse and stalking, and how police missed warning signs. It can be heavy going if you just want a story told.',
    start: 'Start with "Ep 1: The Forgotten Victims | Part 01" and follow that case through, or pick a recent interview such as "Ep 397 When Survival Becomes the Crime with Justine van der Leun, pt 1".',
    order: 'series-in-order',
    warnings: ['Domestic abuse, coercive control and sexual violence discussed in depth'],
    compare: [
      { slug: 'real-crime-profile', title: 'Real Crime Profile', note: 'Richards’ earlier panel show with a former FBI profiler.' },
      { slug: 'killer-psyche', title: 'Killer Psyche', note: 'Another investigator’s view of motive, in a narrated format.' },
    ],
  },

  'youre-wrong-about': {
    checkedOn: D,
    about: [
      'You’re Wrong About revisits people and events that its host, the journalist Sarah Marshall, thinks have been misremembered. Crime is one strand among several: early episodes took on the Satanic Panic and "going postal", later ones the O.J. Simpson trial and the McDonald’s hot coffee case, alongside celebrity, politics and moral panics.',
      'It started in May 2018 and has about 280 episodes. Most now feature a guest, named in the title, such as "The Salem Witch Trials with Princess Weekes".',
    ],
    format: 'A long conversation, often 60 to 90 minutes, in which Marshall explains a story to a guest. It is warm, discursive and funny.',
    suits: 'Listeners who like media criticism and social history and enjoy seeing a familiar story from a new angle. It is not a true crime show in the usual sense: many episodes involve no crime at all.',
    start: 'Start with "The Satanic Panic", the first episode, or "The McDonald’s Hot Coffee Case".',
    order: 'any',
    compare: [
      { slug: 'slow-burn', title: 'Slow Burn', note: 'Another fresh look at events people think they know, more tightly produced.' },
      { slug: 'crimes-of-the-centuries', title: 'Crimes of the Centuries', note: 'Historical crimes in context, one per episode.' },
    ],
  },

  serialously: {
    checkedOn: D,
    about: [
      'Serialously is hosted by Annie Elise, who also runs the true crime YouTube channel "10 to Life". The podcast started in March 2023 with the case of Lori Vallow and Chad Daybell and now releases two or three times a week; its numbered episodes passed 450 in December 2026.',
      'Many episodes are round-ups of several cases in the news rather than one story, with long descriptive titles that list what is covered.',
    ],
    format: 'One host talking through the details: timelines, social media evidence and court developments. Episodes run about 50 to 60 minutes.',
    suits: 'Listeners who follow current American cases and want frequent updates. If you want carefully produced long-form storytelling, choose a narrative series instead.',
    start: 'Start with "1: The Case of Lori Vallow and Chad Daybell", or any recent round-up that covers a case you follow.',
    order: 'any',
    warnings: ['Episode titles and content describe violent and sexual crimes bluntly'],
    compare: [
      { slug: 'crime-house-24-7', title: 'Crime House 24/7', note: 'Even more frequent, organised into themed strands.' },
      { slug: 'court-junkie', title: 'Court Junkie', note: 'Focused on trials and court records.' },
    ],
  },

  'scam-goddess': {
    checkedOn: D,
    about: [
      'Scam Goddess is a comedy show about con artists, hosted by Laci Mosley with a different comedian guest each week. It started in September 2019 with Anna Sorokin, the fake heiress, and has passed 550 episodes from iHeartPodcasts.',
      'Cases range from famous frauds to small-time grifts, with regular "Fraud Friday" episodes and live shows.',
    ],
    format: 'A comic conversation: the host tells the scam, the guest reacts. Episodes are about an hour.',
    suits: 'Listeners who want something funny about crimes that are mostly non-violent. It is entertainment first, so do not expect a detailed or neutral account.',
    start: 'Start with "Scam Heiress Anna Sorokin with Paul F. Tompkins", the first full episode.',
    order: 'any',
    compare: [
      { slug: 'scamfluencers', title: 'Scamfluencers', note: 'Also about scams, focused on influencers, with more storytelling.' },
      { slug: 'swindled', title: 'Swindled', note: 'Fraud stories told straight, with sound design.' },
    ],
  },

  scamfluencers: {
    checkedOn: D,
    about: [
      'Scamfluencers, from Wondery and now an Audible Original, is about deception by people with influence: online personalities, founders, financiers and celebrities. The co-hosts are Scaachi Koul and Sarah Hagi.',
      'It started in April 2022 and has passed 240 numbered episodes. Stories are usually split into two or more parts, such as "Ballet’s Lethal Start-Up | Black Swan, Inc.". Recent subjects include Sean Combs.',
    ],
    format: 'One host tells the story to the other, with dramatised scenes. Episodes run about 40 to 55 minutes.',
    suits: 'Listeners interested in internet culture and the money behind it. Some subjects are celebrity scandals rather than crimes in the strict sense.',
    start: 'Start with "Ballet’s Lethal Start-Up | Black Swan, Inc. | Part One | 1".',
    order: 'any',
    compare: [
      { slug: 'scam-goddess', title: 'Scam Goddess', note: 'Scams played for laughs, with a guest comedian.' },
      { slug: 'the-dropout', title: 'The Dropout', note: 'One founder fraud followed in detail.' },
    ],
  },

  'the-retrievals': {
    checkedOn: D,
    about: [
      'The Retrievals is from Serial Productions and The New York Times, reported and hosted by Susan Burton. Its first season, released in 2023, is about patients at a Yale fertility clinic who went through egg retrievals in agony because a nurse had been stealing their fentanyl. It focuses on the patients and why their pain was not believed.',
      'The second season, in 2025, is not about a crime: it investigates why many patients feel severe pain during caesarean sections.',
    ],
    format: 'A tightly edited narrative documentary in numbered episodes of 35 to 55 minutes. Each season is its own story.',
    suits: 'Listeners who like the Serial style and medical stories, and anyone interested in how women’s pain is treated. The first season is the true crime one.',
    start: 'Start with "S01 Episode 1: The Patients" and listen in order.',
    order: 'series-in-order',
    warnings: ['Detailed accounts of medical pain and fertility treatment'],
    compare: [
      { slug: 's-town', title: 'S-Town', note: 'Another Serial Productions documentary about a single story.' },
      { slug: 'dr-death', title: 'Dr. Death', note: 'Patients harmed by a medical professional, told as a narrative series.' },
    ],
  },

  'death-in-ice-valley': {
    checkedOn: D,
    about: [
      'Death in Ice Valley is a BBC World Service and NRK series about the Isdal Woman, whose body was found in a valley near Bergen, Norway, in 1970 and who has never been identified. It was presented by Marit Higraff and Neil McCarthy.',
      'The main series was released in 2018. The feed adds a live episode from 2019 and a 2021 episode, "12. Anna and Angelina", following later developments.',
    ],
    format: 'A reported, narrated investigation in about ten half-hour episodes, inviting listeners to help with clues.',
    suits: 'Listeners who like cold-case mysteries with documents, forensics and Cold War intrigue. It does not end with a solution.',
    start: 'Start with "1. The Isdal Woman" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'the-missing-cryptoqueen', title: 'The Missing Cryptoqueen', note: 'Another BBC investigation into a woman whose fate is unknown.' },
      { slug: 'west-cork', title: 'West Cork', note: 'An unsolved European case, told at length.' },
    ],
  },

  'the-prosecutors': {
    checkedOn: D,
    about: [
      'The Prosecutors is hosted by Alice and Brett, two former prosecutors, and released by PodcastOne. Since May 2020 it has gone through cases with a lawyer’s eye for evidence, starting with the death of Elisa Lam.',
      'Main episodes are numbered (past 400 by December 2026) and many have a subtitle borrowed from a song, such as "The Disappearance of Tammy Lynn Leppert -- Every Breath You Take". Multi-part cases are marked in the title.',
    ],
    format: 'Two hosts discussing a case and its evidence, typically 60 to 80 minutes. The feed also carries trailers for other PodcastOne shows.',
    suits: 'Listeners who want the legal reasoning behind charges and verdicts. It is long and detailed, and assumes some patience.',
    start: 'Start with "2: Elisa Lam Part 1 -- Don’t Drink the Water" or a recent episode such as "406. The Death of Henry McCabe".',
    order: 'any',
    compare: [
      { slug: 'court-junkie', title: 'Court Junkie', note: 'Trials and court records, from a journalist rather than lawyers.' },
      { slug: 'real-crime-profile', title: 'Real Crime Profile', note: 'Behavioural analysis rather than legal analysis.' },
    ],
  },

  'the-thing-about-pam': {
    checkedOn: D,
    about: [
      'The Thing About Pam is a Dateline NBC podcast, presented by Keith Morrison, about the 2011 murder of Betsy Faria in Missouri. Her husband, Russ Faria, was convicted, and the series follows how the case unravelled and what it revealed about her friend Pam Hupp.',
      'The six-part series came out in September 2019, with later follow-ups. It inspired a 2022 television drama, and the feed has an episode about that adaptation.',
    ],
    format: 'A narrated serial with archive interviews, in short episodes of about 25 minutes.',
    suits: 'Listeners who like Dateline’s storytelling and want one twisting case told in order. It is short enough to finish in an afternoon.',
    start: 'Start with "1 - They’re Still Counting" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'dateline-nbc', title: 'Dateline NBC', note: 'The broadcast this series came from, one case per episode.' },
      { slug: 'missing-in-america', title: 'Dateline: Missing in America', note: 'Another Dateline podcast, about disappearances.' },
    ],
  },

  'court-junkie': {
    checkedOn: D,
    about: [
      'Court Junkie is a show about trials, started in August 2016 by the journalist Lauren Bright Pacheco. It draws on court documents and trial testimony to tell cases, and has covered claims of wrongful conviction, such as Melissa Calusinski’s in its first episodes.',
      'The feed now holds more than 400 episodes, including "Archives" re-releases of older cases alongside new trials, such as that of Matthew Farwell over the death of Sandra Birchmore.',
    ],
    format: 'Narrated episodes built from court records and interviews, about 30 to 60 minutes; big trials get longer episodes.',
    suits: 'Listeners who want to know what happened in court, not just what the headlines said.',
    start: 'Start with "Ep 1: Melissa Calusinski - A Shot At Freedom", or a recent trial such as "Sandra Birchmore and the Trial of Matthew Farwell".',
    order: 'any',
    compare: [
      { slug: 'the-prosecutors', title: 'The Prosecutors', note: 'Cases explained by two former prosecutors.' },
      { slug: 'undisclosed', title: 'Undisclosed', note: 'Lawyers re-examining convictions in detail.' },
    ],
  },

  'american-scandal': {
    checkedOn: D,
    about: [
      'American Scandal, from Wondery and now an Audible Original, dramatises scandals in American business, politics, sport and society. Each subject runs as a short series of episodes, beginning in 2018 with BALCO and the steroids scandal and continuing through stories such as Iran-Contra and Watergate.',
      'Not every subject is a crime story, but many are: recent series include "The Woman Who Sold Babies", about Georgia Tann, and "Bomb Factory in Suburbia".',
    ],
    format: 'Scripted drama scenes with narration, in episodes of about 35 to 45 minutes. Each series has its own title and numbered parts.',
    suits: 'Listeners who like dramatised history. Dramatised dialogue is reconstruction, not recorded fact, so it is best treated as an introduction.',
    start: 'Pick a series by title and start at part 1, for example "BALCO: Steroids and Snake Oil | 1".',
    order: 'series-in-order',
    compare: [
      { slug: 'slow-burn', title: 'Slow Burn', note: 'Political scandal, reported rather than dramatised.' },
      { slug: 'swindled', title: 'Swindled', note: 'Corporate wrongdoing, one case per episode.' },
    ],
  },

  'crime-world-nicola-tallant': {
    checkedOn: D,
    about: [
      'Crime World is an Irish show about organised crime, drugs and the underworld, founded by the crime journalist Nicola Tallant. It started in November 2020 with the hunt for Kevin Parle and has grown into a near-daily news service, with almost 2,000 items in the feed.',
      'Much of the recent output is short coverage of Irish court cases and gangland news, such as the Kinahan cartel, with longer investigations published as separate series on its website.',
    ],
    format: 'A mix of reported news items of about 15 minutes and longer interviews and investigations.',
    suits: 'Listeners who follow Irish crime news closely. Outsiders may need some background on the gangs and feuds it covers.',
    start: 'Start with "Episode 1: The hunt for Kevin Parle", then follow the news items for current cases.',
    order: 'any',
    compare: [
      { slug: 'true-criminals-audio-bleach', title: 'True Criminals', note: 'British cases discussed by veteran crime reporters.' },
      { slug: 'west-cork', title: 'West Cork', note: 'A single Irish case told as a long serial.' },
    ],
  },
}
