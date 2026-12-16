import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_06: Record<string, PodcastGuide> = {
  'broken-badge': {
    checkedOn: D,
    about: [
      'Broken Badge is a nine-part investigative series, released in full on 30 October 2026, about domestic violence committed by police officers. It is built around the story of Deputy Abigail "Abby" Bieber and asks what warning signs were missed and how police agencies respond when the abuser is one of their own.',
      'Later episodes widen out from the single case to other survivors, a parent’s campaign, and what training and policy changes might help.',
    ],
    format: 'A reported documentary series with survivors, law enforcement voices and experts, in episodes of 20 to 45 minutes. All nine were released at once.',
    suits: 'Listeners interested in domestic abuse and police accountability. It is advocacy-minded journalism with a clear purpose, not a neutral case retelling.',
    start: 'Start with "Episode 1: True Blue Family" and listen in order.',
    order: 'in-order',
    warnings: ['Domestic violence involving police officers'],
    compare: [
      { slug: 'crime-analyst-laura-richards', title: 'Crime Analyst', note: 'Coercive control and domestic abuse analysed by a specialist.' },
      { slug: 'believed', title: 'Believed', note: 'How institutions failed people reporting abuse.' },
    ],
  },

  'true-crime-recaps': {
    checkedOn: D,
    about: [
      'True Crime Recaps is the audio version of a video channel of the same name, hosted by Chris Nathan and Amy Townsend. Its slogan is "All the crime in half the time": each episode condenses a case, often one in the news or the subject of a new documentary.',
      'It started in early 2021 and has passed 420 episodes. Recent subjects include Sandra Birchmore and Abby Choi in Hong Kong.',
    ],
    format: 'Short, scripted summaries, most around 15 to 25 minutes.',
    suits: 'Listeners who want to catch up on a case quickly. The short format leaves little room for nuance or context.',
    start: 'Start with any case you have heard about, for example "Sandra Birchmore: The Death That Led to a Federal Investigation", or the first full episode, "Mark and Jennair Gerardot: The Killer Affair".',
    order: 'any',
    compare: [
      { slug: 'today-in-true-crime', title: 'Today in True Crime', note: 'Also short and scripted, organised by date.' },
      { slug: 'court-junkie', title: 'Court Junkie', note: 'The same recent cases, with much more courtroom detail.' },
    ],
  },

  'all-killa-no-filla': {
    checkedOn: D,
    about: [
      'All Killa No Filla is a comedy podcast about serial killers by the British comedians Kiri Pritchard-McLean and Rachel Fairburn. It began in October 2014 with Jack the Ripper, making it one of the older British true crime podcasts still going.',
      'Its numbered episodes passed 130 in 2026; many cases run in two parts, and there are regular Halloween specials, the most recent on the executioner Albert Pierrepoint.',
    ],
    format: 'Two comedians telling a case to each other, with plenty of tangents, in episodes of about an hour.',
    suits: 'Listeners who like British stand-up humour and know they want to laugh. The tone is irreverent throughout.',
    start: 'Start with "All Killa No Filla - Episode 1- Jack the Ripper", or a recent episode such as "All Killa No Filla - Episode 135 - Jack the Stripper".',
    order: 'any',
    compare: [
      { slug: 'i-could-murder-a-podcast', title: 'I Could Murder a Podcast', note: 'Another British conversation show with long episodes.' },
      { slug: 'last-podcast-on-the-left', title: 'Last Podcast on the Left', note: 'The American take on comedy and murder.' },
    ],
  },

  'someone-knows-something': {
    checkedOn: D,
    about: [
      'Someone Knows Something is a CBC series made by the documentary maker David Ridgen. Each season investigates a single unsolved case in Canada or the US, often working closely with the victim’s family, starting in 2016 with the disappearance of five-year-old Adrien McNaughton.',
      'The feed lists ten seasons. Later seasons have looked at Sheryl Sheppard, the murders of Henry Dee and Charles Moore in Mississippi, Kerrie Brown and the Angel Carlick case, among others.',
    ],
    format: 'A first-person investigative documentary: Ridgen records his own interviews and searches as they happen. Episodes run 25 to 50 minutes.',
    suits: 'Listeners who want slow, patient investigations that keep the family at the centre. Several seasons end without an answer.',
    start: 'Start with "S1 Episode 1: The family" and listen to that season in order.',
    order: 'series-in-order',
    compare: [
      { slug: 'uncover-cbc', title: 'Uncover', note: 'CBC’s other long-form investigative series.' },
      { slug: 'your-own-backyard', title: 'Your Own Backyard', note: 'One person working one disappearance over years.' },
    ],
  },

  pretend: {
    checkedOn: D,
    about: [
      'PRETEND is a show about people who lie for a living: con artists, fake healers, stalkers and frauds. The journalist Javier Leiva has made it since June 2017, beginning with a two-part story on the Word of Faith Fellowship.',
      'Some stories have grown into very long serials: "Who’s Afraid of LaDonna Humphrey?" reached part 21 in December 2026, and "The Stalker" ran to more than 17 parts.',
    ],
    format: 'Reported, narrated episodes with interviews, about 25 to 70 minutes. Older stories are being re-released as "(Revisited)" editions.',
    suits: 'Listeners who like deception stories and are willing to follow a long serial. It is mostly about manipulation and fraud rather than violent crime.',
    start: 'Start with "S101: The Prophet Part 1 - Word of Faith Fellowship", or pick up a serial at its first part.',
    order: 'series-in-order',
    compare: [
      { slug: 'swindled', title: 'Swindled', note: 'Fraud and corporate crime in single episodes.' },
      { slug: 'scamfluencers', title: 'Scamfluencers', note: 'Deception by influencers and celebrities.' },
    ],
  },

  'canadian-true-crime': {
    checkedOn: D,
    about: [
      'Canadian True Crime is hosted by Kristi Lee, who describes herself as Australian-Canadian. Since January 2017 it has covered Canadian cases, beginning with Paul Bernardo and Karla Homolka over two episodes.',
      'It sets each crime in its wider context and returns to cases in "Major Case Updates" episodes.',
    ],
    format: 'A single narrator, scripted and carefully sourced, in long episodes of about an hour or more.',
    suits: 'Listeners who want Canadian cases covered thoroughly and with care for victims and families.',
    start: 'Start with "Paul Bernardo and Karla Homolka [1]", or a recent episode such as "The Murder of George Campbell".',
    order: 'any',
    warnings: ['Sexual violence and murder, including of young women and girls'],
    compare: [
      { slug: 'someone-knows-something', title: 'Someone Knows Something', note: 'One unsolved Canadian case per season.' },
      { slug: 'casefile-true-crime', title: 'Casefile', note: 'A similarly careful, narrated approach to international cases.' },
    ],
  },

  'valley-of-shadows': {
    checkedOn: D,
    about: [
      'Valley of Shadows is an eight-episode Pushkin Industries series from early 2026 about Jon Aujay, a Los Angeles County sheriff’s deputy who went for a run in Devil’s Punchbowl park in June 1998 and did not come home. The search for him led into the Mojave Desert’s methamphetamine trade, outlaw bikers and allegations of police corruption.',
      'All episodes were released between January and February 2026; the feed has since been used for promotions of other shows.',
    ],
    format: 'A narrative investigation in episodes of about 40 to 55 minutes.',
    suits: 'Listeners who like a single, twisting investigation with a strong sense of place. It is one story, so listen in order.',
    start: 'Start with "Episode 1: The Devil’s Punchbowl".',
    order: 'in-order',
    compare: [
      { slug: 'bone-valley', title: 'Bone Valley', note: 'Another long-form investigation into a local justice system.' },
      { slug: 'in-the-red-clay', title: 'In the Red Clay', note: 'A single investigation built on old police records.' },
    ],
  },

  'murdaugh-murders-podcast': {
    checkedOn: D,
    about: [
      'Murdaugh Murders Podcast was started in June 2021 by the South Carolina journalists Mandy Matney and Liz Farrell, who reported on the Murdaugh family before Alex Murdaugh was charged with murdering his wife Maggie and son Paul. The feed holds the original 93 episodes, which followed the case from the 2019 boat crash through the 2023 trial.',
      'The hosts now continue the story on a different show, True Sunlight, whose episodes are occasionally dropped into this feed, including one in May 2026 on Murdaugh being granted a new trial.',
    ],
    format: 'A journalist-led serial, about 25 to 60 minutes an episode, numbered "MMP #1" onwards.',
    suits: 'Listeners who want the Murdaugh story from the reporters who followed it from the start. Because it was made as events unfolded, early episodes do not know how things turned out.',
    start: 'Start with "South Carolina’s Chappaquiddick - MMP #1" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'true-crime-garage', title: 'True Crime Garage', note: 'A shorter multi-part run on the same case.' },
      { slug: 'the-thing-about-pam', title: 'The Thing About Pam', note: 'Another twisting case told as a serial.' },
    ],
  },

  'murder-with-my-husband': {
    checkedOn: D,
    about: [
      'Murder With My Husband is a married-couple show from OH NO MEDIA: a wife who loves true crime tells cases to a husband who, by the show’s own description, hates it. It began in April 2020 and has passed 350 numbered episodes.',
      'Cases are mostly well-known American ones, such as Skylar Neese and Natalee Holloway, with some from abroad.',
    ],
    format: 'A light, comic conversation, about 40 to 55 minutes, one case per episode.',
    suits: 'Listeners who like couple banter alongside the facts. If you find humour near real victims uncomfortable, choose something narrated.',
    start: 'Start with "4. Skylar Neese - The Real Life Mean Girls", or a recent episode such as "350. The Disappearance of Jonelle Matthews".',
    order: 'any',
    compare: [
      { slug: 'my-favorite-murder', title: 'My Favorite Murder', note: 'The best-known friends-and-comedy format.' },
      { slug: 'morbid', title: 'Morbid', note: 'Two hosts, more forensic detail.' },
    ],
  },
}
