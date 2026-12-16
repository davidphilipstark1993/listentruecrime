import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_02: Record<string, PodcastGuide> = {
  'true-criminals-audio-bleach': {
    checkedOn: D,
    about: [
      'True Criminals is a British show hosted by Martin Brunt, Sky News’s long-serving crime correspondent, and the journalist and broadcaster Helen Fospero. It began in November 2024 with a two-part series on Fred and Rose West and has since covered British cases such as Muriel McKay, Suzy Lamplugh and the murder of Stephen Lawrence.',
      'What makes it different is Brunt’s decades of crime reporting, which shape how cases are discussed. Alongside the long episodes there are short "True Criminals Briefing" episodes on cases in the news, such as the Huntingdon train stabbings.',
    ],
    format: 'Two presenters in conversation, often with guests such as former detectives or profilers. Main episodes run 40 to 60 minutes and big cases come in parts; the briefings are 15 minutes or so.',
    suits: 'UK listeners, and anyone who wants British cases discussed by people who reported on them. If you want a single narrated documentary, this is more of a talk show.',
    start: 'Start with "Fred and Rose West: Inside the House of Horrors - Part 1", the first release, or "Muriel McKay: Mistaken Identity, Kidnap, Ransom and Murder" for a single episode.',
    order: 'any',
    warnings: ['Several episodes concern the abuse and murder of children'],
    compare: [
      { slug: 'they-walk-among-us', title: 'They Walk Among Us', note: 'Narrated British cases, often lesser-known, without the newsroom angle.' },
      { slug: 'uk-true-crime-podcast', title: 'The UK True Crime Podcast', note: 'A long-running British catalogue with shorter episodes.' },
    ],
  },

  'i-could-murder-a-podcast': {
    checkedOn: D,
    about: [
      'I Could Murder a Podcast is a British true crime show that has run in seasons since August 2020; the feed lists 14. Cases range from British ones such as the Soham murders and Suzy Lamplugh to American serial killers and wider history, such as the warlord Joseph Kony.',
      'Its early seasons were short, around six to twelve episodes each, and the show has since moved to a near-weekly release.',
    ],
    format: 'Hosts talking through one subject per episode. Episodes are long, typically 60 to 90 minutes.',
    suits: 'Listeners who want long, conversational episodes that mix British cases with international ones. If you prefer short or narrated episodes, look elsewhere.',
    start: 'The first episode, "The Las Vegas Shooting: Stephen Paddock", shows the format; "The Soham Murders: Ian Huntley" is an early British case.',
    order: 'any',
    warnings: ['Explicit language (the feed is marked explicit)'],
    compare: [
      { slug: 'murder-mile-uk-true-crime', title: 'Murder Mile', note: 'British cases told straight, mostly from London.' },
      { slug: 'last-podcast-on-the-left', title: 'Last Podcast on the Left', note: 'Similarly long episodes, with much more comedy.' },
    ],
  },

  'a-million-other-choices': {
    checkedOn: D,
    about: [
      'A Million Other Choices is made by Kim Toller, who started it after her niece was murdered in 2018. It focuses on victims, telling one case per episode without personal chat; Toller tells her own family’s story in two episodes of the first season.',
      'Since August 2021 the feed has passed 340 episodes. Cases come from the US and Canada and further afield, including British ones such as the disappearance of Genette Tate.',
    ],
    format: 'A single narrator, straight to the case, in episodes of about half an hour. Early titles name the type of crime alongside the victim, for example "Jessica Newman - DOMESTIC VIOLENCE"; later ones use the victim’s name alone.',
    suits: 'Listeners who want victim-centred storytelling with no banter, in short episodes. Because it summarises published sources, it rarely adds new information.',
    start: 'Start with the first episode, "Kimmie Thompson - SEXUAL PREDATOR", or any victim’s name you recognise, such as "Genette Tate".',
    order: 'any',
    warnings: ['Domestic violence, sexual offences and the murder of children'],
    compare: [
      { slug: 'crime-at-bedtime', title: 'Crime at Bedtime', note: 'Also short, single-voice episodes, with a calmer bedtime style.' },
      { slug: 'they-walk-among-us', title: 'They Walk Among Us', note: 'A similar no-chat approach, with British cases.' },
    ],
  },

  'true-crime-all-the-time': {
    checkedOn: D,
    about: [
      'True Crime All the Time is an Emash Digital show, hosted by Mike Ferguson and Mike Gibson, that has been running since November 2016 and holds more than 560 episodes. It mixes well-known killers, which the hosts call the "Big Timers", with lesser-known cases.',
      'The catalogue leans towards murderers and what drove them: the feed’s early episodes cover Alton Coleman and Debra Brown and Richard Kuklinski, and later ones include Marc Dutroux and Ivan Milat in parts.',
    ],
    format: 'Two hosts walking through a case in about an hour, with some humour but a focus on the facts. Larger cases run over two or more parts.',
    suits: 'Listeners who want long, detailed episodes about killers. If you want victim-focused or investigative journalism, other shows suit you better.',
    start: 'Pick a case from the feed, such as "Richard "The Iceman" Kuklinski", one of the first full episodes. For multi-part cases, start at Part 1.',
    order: 'any',
    warnings: ['Graphic descriptions of murder and sexual violence'],
    compare: [
      { slug: 'criminology', title: 'Criminology', note: 'From the same network, with longer runs on each case.' },
      { slug: 'killer-stories-with-harvey-guillen', title: 'Killer Stories', note: 'One killer per episode, scripted and narrated rather than discussed.' },
    ],
  },

  'killer-stories-with-harvey-guillen': {
    checkedOn: D,
    about: [
      'This feed began in July 2017 as Parcast’s Serial Killers, profiling one murderer at a time, starting with Albert Fish. It is now Killer Stories, a Spotify Studios show hosted by the actor Harvey Guillén, and covers a wider range of crimes, including heists, cons and cult killings.',
      'With more than 630 episodes, the archive is mostly the older Serial Killers profiles; the newer episodes include cases such as the Knutby murders in Sweden.',
    ],
    format: 'Scripted narration, typically 35 to 45 minutes. Older cases are often split into two parts, with "Pt. 2" in the title. New episodes are released on Mondays.',
    suits: 'Listeners who like a produced, scripted show with one case per episode. It retells existing material rather than reporting anything new.',
    start: 'For the original format, start with "“The Werewolf of Wysteria” - Albert Fish". For the current show, try "The Knutby Murders: God Told Me To".',
    order: 'any',
    warnings: ['Detailed accounts of serial murder, including of children'],
    compare: [
      { slug: 'today-in-true-crime', title: 'Today in True Crime', note: 'Also Parcast, with short daily episodes.' },
      { slug: 'true-crime-all-the-time', title: 'True Crime All the Time', note: 'Also about killers, but a two-host conversation.' },
    ],
  },

  swindled: {
    checkedOn: D,
    about: [
      'Swindled is about white-collar crime: fraud, con artists and corporate wrongdoing. Each episode takes one case and is titled after the person or company involved, from a lottery-rigging insider ("The Lucky Winner") to a cryptocurrency fraudster ("The Crypto King").',
      'It has been running in seasons of about 15 episodes since January 2018 and reached its tenth season in 2026. The narrator is not named in the feed.',
    ],
    format: 'Narrative storytelling with archival audio and sound design, written as a script rather than discussed. Recent episodes have grown to over an hour; older ones are closer to 30 minutes.',
    suits: 'Listeners who want crime without violence at the centre, and like a well-produced single story. People who prefer conversation should look elsewhere.',
    start: 'Start with "S1 Ep1: The Lucky Winner (Eddie Tipton)", or any title whose subject you already know.',
    order: 'any',
    warnings: ['Explicit language (the feed is marked explicit)'],
    compare: [
      { slug: 'the-dropout', title: 'The Dropout', note: 'One fraud story (Theranos) told at length by ABC News.' },
      { slug: 'the-missing-cryptoqueen', title: 'The Missing Cryptoqueen', note: 'The BBC’s investigation into one huge cryptocurrency fraud.' },
    ],
  },

  'this-feels-criminal-a-true-crime-podcast-formerly-killer-queens': {
    checkedOn: D,
    about: [
      'This Feels Criminal, previously called Killer Queens, is a conversational show that covers a case at a time, often in two or more parts. Its feed goes back to late 2018 and holds about 480 episodes, from famous cases such as the Watts family murders to recent ones such as the trials of Karen Read.',
      'Some episodes compare a case with a recent documentary, as in "The Trials of Karen Read: Netflix vs. the Facts". The feed also has free weekly episodes alongside a paid tier.',
    ],
    format: 'Hosts discussing a case, with episodes of about an hour, sometimes longer. Multi-part cases are labelled in the title.',
    suits: 'Listeners who want two-host chat about well-known American cases, and like documentaries to be fact-checked. Not for anyone after a neutral narrated show.',
    start: 'Start at Part 1 of a case you know, for example "46: Watts Family Murder- Part 1", or "The Trials of Karen Read: Netflix vs. the Facts- Part 1".',
    order: 'any',
    warnings: ['Explicit language (the feed is marked explicit)'],
    compare: [
      { slug: 'true-crime-obsessed', title: 'True Crime Obsessed', note: 'More focused on documentaries themselves, with more comedy.' },
      { slug: 'morbid', title: 'Morbid', note: 'A similar two-host conversation with a larger archive.' },
    ],
  },

  'the-missing-cryptoqueen': {
    checkedOn: D,
    about: [
      'The Missing Cryptoqueen is a BBC investigation, presented by Jamie Bartlett, into Ruja Ignatova, who sold a cryptocurrency called OneCoin to investors around the world and disappeared in 2017. The series first ran in 2019.',
      'The feed shows the series has been extended since: episodes "13. The South Africa Connection" to "15. Pac-Man" were added in January 2026.',
    ],
    format: 'A reported, narrated documentary with interviews, in episodes of about 25 to 35 minutes. It is one story, numbered in order.',
    suits: 'Listeners who like fraud stories and investigative journalism with travel and stake-outs. If you want a different case every week, this is a single serial.',
    start: 'Start with "1. Dr Ruja" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'swindled', title: 'Swindled', note: 'A new fraud case each episode.' },
      { slug: 'the-dropout', title: 'The Dropout', note: 'Another single fraud story told at length.' },
    ],
  },

  'crime-house-24-7': {
    checkedOn: D,
    about: [
      'Crime House 24/7 is a high-volume feed from Crime House, launched in September 2025. It puts out several episodes a day: more than 170 in the last three months. Instead of one theme, it runs a schedule of strands, each named at the start of the episode title.',
      'Strands include "Killer of the Week", "Justice Served", "Cults & Cons", "Throwback Thursday", "Unsolved" and "Conspiracies & the Unknown", along with news round-ups such as "First Watch" and "True Crime This Week".',
    ],
    format: 'Narrated episodes of roughly 25 to 50 minutes, with bigger cases in two parts. The labelled strands make it easy to pick the kind of story you want.',
    suits: 'Listeners who want something new every day and like to choose by theme. Its volume means the coverage is broad rather than deeply reported.',
    start: 'Choose a strand: "Justice Served: Amanda Knox & the Murder of Meredith Kercher Pt. 1" is a well-known case, and "Cults & Cons: The I AM Movement" shows the cults strand.',
    order: 'any',
    compare: [
      { slug: 'today-in-true-crime', title: 'Today in True Crime', note: 'Also daily, but finished, with shorter episodes.' },
      { slug: 'crime-at-bedtime', title: 'Crime at Bedtime', note: 'A frequent release schedule, with calmer narration.' },
    ],
  },

  'killer-psyche': {
    checkedOn: D,
    about: [
      'Killer Psyche is hosted by Candice DeLong, a retired FBI agent and profiler, who looks at why people committed notorious crimes. It began in 2021 with the Tylenol murders and Aileen Wuornos, is now an Audible Original made with Treefort Media, and reached its sixth season in 2026.',
      'Some cases are ones DeLong was close to in her career. Recent episodes include Peter Kürten and Sheila LaBarre, and topical ones such as discussions of Luigi Mangione’s case.',
    ],
    format: 'DeLong narrates and analyses, explaining profiling methods along the way, in episodes of roughly 35 to 55 minutes.',
    suits: 'Listeners who want the "why" behind a crime from someone who did the job. As an Audible Original, the public feed may not hold every episode.',
    start: 'Start with "The Tylenol Murders", the first full episode, or a case you know, such as "Aileen Wuornos".',
    order: 'any',
    warnings: ['Explicit language (the feed is marked explicit)', 'Detailed discussion of violent offenders’ motives'],
    compare: [
      { slug: 'real-crime-profile', title: 'Real Crime Profile', note: 'Profilers discussing cases as a panel rather than one narrator.' },
      { slug: 'criminology', title: 'Criminology', note: 'The full story of a case, rather than the psychology.' },
    ],
  },
}
