import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_09: Record<string, PodcastGuide> = {
  'the-true-crime-enthusiast-podcast': {
    checkedOn: D,
    about: [
      'The True Crime Enthusiast Podcast has told mostly British cases since September 2017, starting with "The Ossett \'Exorcist\' Murder" and "The Beast Of Jersey". It runs in yearly seasons of about 25 to 35 episodes.',
      'Many episodes cover northern English crime history, such as the "Monsters Of West Yorkshire" strand, alongside better-known cases from elsewhere.',
    ],
    format: 'A single narrator telling one case per episode. Recent episodes run more than an hour.',
    suits: 'Listeners who want British, often lesser-known, cases told at length.',
    start: 'Start with "The Ossett “Exorcist” Murder", or a recent episode such as "Monsters Of West Yorkshire: Horror In No 92".',
    order: 'any',
    compare: [
      { slug: 'murder-mile-uk-true-crime', title: 'Murder Mile', note: 'Narrated British cases, focused on London.' },
      { slug: 'uk-true-crime-podcast', title: 'UK True Crime Podcast', note: 'Another long-running British case show.' },
    ],
  },

  obscura: {
    checkedOn: D,
    about: [
      'Obscura is Justin Drown’s weekly show about cases few people have heard of: killings written off as accidents, disappearances dismissed as runaways, and forgotten court files. It has been running since November 2018.',
      'Early episode titles start with the case type and place, such as "MURDERED: Brandon Teena | Humboldt, NE 1993". The show describes its approach as having no comedy and including graphic forensic detail.',
    ],
    format: 'A narrated case of about 30 to 60 minutes, using archive audio and court records.',
    suits: 'Listeners who want obscure cases and do not mind graphic detail. Sensitive listeners should look elsewhere.',
    start: 'Start with a recent episode such as "Howard Unruh - The Walk of Death", or an early one such as "MURDERED: Brandon Teena | Humboldt, NE 1993".',
    order: 'any',
    warnings: ['Graphic forensic and autopsy detail'],
    compare: [
      { slug: 'the-trail-went-cold', title: 'The Trail Went Cold', note: 'Lesser-known unsolved cases, less graphic.' },
      { slug: 'casefile-true-crime', title: 'Casefile', note: 'Detailed narrated cases without commentary.' },
    ],
  },

  'true-crime-reporter': {
    checkedOn: D,
    about: [
      'True Crime Reporter is presented by the investigative journalist Robert Riggs, who draws on his own reporting. Its first season, in 2020, was "Freed to Kill", about the release of the Texas serial killer Kenneth McDuff from death row.',
      'Since then it has become a broader mix of short episodes on crime, forensic DNA and genetic genealogy, and more recently stories on espionage and technology that sit outside true crime.',
    ],
    format: 'Narrated reporting and interviews, mostly 15 to 35 minutes.',
    suits: 'Listeners who like an old-school crime reporter’s storytelling. Recent episodes are less about crime, so start with the first season.',
    start: 'Start with the first "Freed to Kill" episode and listen to that season in order.',
    order: 'series-in-order',
    compare: [
      { slug: 'crime-beat', title: 'Crime Beat', note: 'A reporter revisiting cases she covered.' },
      { slug: 'true-criminals-audio-bleach', title: 'True Criminals', note: 'A veteran British crime reporter.' },
    ],
  },

  'the-coldest-case-in-laramie': {
    checkedOn: D,
    about: [
      'The Coldest Case in Laramie is a 2023 series from Serial Productions and The New York Times. Kim Barker, a Pulitzer Prize-winning Times reporter, returns to an unsolved murder in Laramie, Wyoming, from when she was at high school there nearly 40 years earlier.',
      'The trigger is the arrest of a former Laramie police officer accused of the killing, and the series looks at the conflicting stories people in town have told themselves since.',
    ],
    format: 'Eight episodes of about 25 to 35 minutes, all released on the same day. Listen in order.',
    suits: 'Listeners who like Serial-style reporting and stories about a town’s memory, as much as the crime.',
    start: 'Start with "Episode 1" and listen in order.',
    order: 'in-order',
    compare: [
      { slug: 'serial', title: 'Serial', note: 'The same production company.' },
      { slug: 'bone-valley', title: 'Bone Valley', note: 'Another journalist re-examining an old case in a small community.' },
    ],
  },

  'missing-maura-murray': {
    checkedOn: D,
    about: [
      'Missing Maura Murray follows the 2004 disappearance of Maura Murray, a 21-year-old student who drove from Amherst, Massachusetts, to the White Mountains of New Hampshire, had a minor crash on Route 112 and was never seen again. It was started in 2015 by two filmmakers investigating the case.',
      'Over about 150 numbered episodes it moved from the case itself to interviews, theories and related cases. New episodes are now rare.',
    ],
    format: 'Two hosts in conversation, often with guests, in episodes of about 35 to 70 minutes.',
    suits: 'Listeners who want to go deep into one disappearance and enjoy the detail of an amateur investigation. It is long and contains much speculation.',
    start: 'Start with "1 - Introduction" and listen to the early episodes in order.',
    order: 'in-order',
    compare: [
      { slug: 'up-and-vanished', title: 'Up and Vanished', note: 'Another disappearance investigated by a filmmaker.' },
      { slug: 'the-vanished', title: 'The Vanished', note: 'Single missing-person cases with families’ help.' },
    ],
  },

  disgraceland: {
    checkedOn: D,
    about: [
      'Disgraceland is a music and true crime show by Jake Brennan, now from Exactly Right and iHeartPodcasts, about musicians and crime: killings, scandals and bad behaviour. It started in February 2018 with Jerry Lee Lewis and Sid Vicious.',
      'Subjects range from Sam Cooke and Talking Heads to Pantera’s Dimebag Darrell. The feed also has many bonus and "Rewind" re-release episodes.',
    ],
    format: 'Dramatised narration over music, about 30 to 50 minutes. Brennan writes in a deliberately punchy, provocative style.',
    suits: 'Music fans who enjoy a lurid story. It is entertainment more than reporting, and some episodes cover allegations rather than proven crimes.',
    start: 'Start with an artist you know, or the first episode, "Jerry Lee Lewis: The Killer and Getting Away with Murder".',
    order: 'any',
    compare: [
      { slug: 'youre-wrong-about', title: 'You’re Wrong About', note: 'Pop-culture scandals, reconsidered.' },
      { slug: 'american-scandal', title: 'American Scandal', note: 'Dramatised stories of scandal.' },
    ],
  },

  'casefile-presents-crime-interrupted': {
    checkedOn: D,
    about: [
      'Crime Interrupted, from Casefile Presents, covers major operations by the Australian Federal Police: human trafficking, counter-terrorism, international kidnappings, drug importation and cybercrime. Each episode is named after its operation, such as "Operation Kitrino".',
      'It includes the officers who ran the cases and partners at home and abroad. The first season was released in 2022, and more episodes followed in November 2026.',
    ],
    format: 'Narrated case files with interviews, about 50 to 70 minutes. Each episode stands alone.',
    suits: 'Listeners who like procedural detail and how complex investigations are run, more than the victims’ stories.',
    start: 'Start with "Operation Kitrino" or any operation that interests you.',
    order: 'any',
    compare: [
      { slug: 'casefile-true-crime', title: 'Casefile', note: 'The main show from the same makers.' },
      { slug: 'australian-true-crime', title: 'Australian True Crime', note: 'Australian cases through interviews.' },
    ],
  },

  'we-call-her-emma': {
    checkedOn: D,
    about: [
      'We Call Her Emma is a 2026 series from The Observer about Asma al-Assad, born and raised in west London, who married Bashar al-Assad in 2000 and became first lady of Syria. It follows her from a banking career in London to her role in a regime later accused of war crimes.',
      'It is political history more than true crime, and at the time of checking only the first two episodes were in the feed.',
    ],
    format: 'A narrative documentary in episodes of about 40 to 45 minutes.',
    suits: 'Listeners interested in power, complicity and modern Middle Eastern history.',
    start: 'Start with "The girl from Acton | We call her Emma Ep1".',
    order: 'in-order',
    compare: [
      { slug: 'american-scandal', title: 'American Scandal', note: 'Stories of power and wrongdoing.' },
      { slug: 'the-missing-cryptoqueen', title: 'The Missing Cryptoqueen', note: 'Another British-made documentary about one powerful woman.' },
    ],
  },
}
