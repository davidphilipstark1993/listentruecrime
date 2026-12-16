import type { PodcastGuide } from './types'

const D = '2026-12-15'

export const GUIDES_03: Record<string, PodcastGuide> = {
  'amanda-knox-hosts-doubt-lucy-letby': {
    checkedOn: D,
    about: [
      'DOUBT: The Case of Lucy Letby is a 2026 iHeartPodcasts series presented by Amanda Knox, who was herself wrongly convicted of murder in Italy and later acquitted. It asks whether the convictions of Lucy Letby, the neonatal nurse found guilty of murdering seven babies and attempting to murder seven others at the Countess of Chester Hospital, are safe.',
      'The fifteen episodes, released weekly from February to June 2026, move from the verdict through the hospital, the nurses and the medical experts to the people campaigning for a review. One episode looks at Lucia de Berk, a Dutch nurse whose convictions for murder were overturned.',
    ],
    format: 'A narrated, argued series with interviews, about 35 to 40 minutes an episode. It is built as a case for doubt, not a neutral survey: Knox says where she stands.',
    suits: 'Listeners following the debate over the Letby convictions who want the sceptics’ case set out in full. Anyone wanting the prosecution’s case should also read the trial reporting and the Thirlwall Inquiry material; Letby’s convictions stand unless the courts decide otherwise.',
    start: 'Start with "The Verdict" and listen in order.',
    order: 'in-order',
    warnings: ['Discusses the deaths of newborn babies', 'Argues one side of a live legal dispute'],
    compare: [
      { slug: 'undisclosed', title: 'Undisclosed', note: 'Another series built around questioning a conviction, with lawyers presenting.' },
      { slug: 'in-the-dark', title: 'In the Dark', note: 'Investigative journalism about a prosecution, at greater length.' },
    ],
    sources: [{ label: 'Our explainer: Lucy Letby’s case and the medical evidence', url: 'https://www.listentruecrime.com/blog/lucy-letby-methods-explained' }],
  },

  'the-dropout': {
    checkedOn: D,
    about: [
      'The Dropout is ABC News’s series about Elizabeth Holmes and Theranos, the blood-testing company that collapsed after its technology was shown not to work. Rebecca Jarvis presents. The first season, six episodes, was released in early 2019, before Holmes went on trial.',
      'The feed was then extended with a second season covering the trial and its aftermath, and bonus episodes, including one from November 2026 in which the Theranos whistleblower Erika Cheung responds to “You Can See Everything”. Holmes was convicted of fraud in 2022 and sentenced to more than 11 years in prison.',
    ],
    format: 'Reported documentary with interviews with former employees, investors and patients. Episodes run about 40 minutes.',
    suits: 'Listeners interested in fraud and Silicon Valley, and anyone who watched the TV drama of the same name. It is a story about deception and money rather than violence.',
    start: 'Start with "1. Myth-Making" and listen to the first season in order.',
    order: 'series-in-order',
    compare: [
      { slug: 'swindled', title: 'Swindled', note: 'A new corporate fraud story every episode.' },
      { slug: 'the-missing-cryptoqueen', title: 'The Missing Cryptoqueen', note: 'Another founder-led fraud, followed by the BBC.' },
    ],
  },

  murderish: {
    checkedOn: D,
    about: [
      'MURDERISH is hosted by Jami Rice and released by Cloud10. Since November 2017 it has told cases from the crime through the investigation and trial to the aftermath, with numbered main episodes that passed number 220 in December 2026.',
      'The feed also carries "Serial Streamers TV Club" episodes, which discuss true crime documentaries and series, and "Best of" repeats, so not every release is a new case.',
    ],
    format: 'A single host telling each case in order, in a plain style without banter. Main episodes typically run 30 to 60 minutes.',
    suits: 'Listeners who want a clear, chronological account of each case with little commentary. It draws on existing reporting rather than original investigation.',
    start: 'Try a recent main episode such as "Morgan Harrington & Hannah Graham: “Fighting For the Next Girl”", or go back to the first, "Arvizu Murder, from a Juror’s Perspective".',
    order: 'any',
    warnings: ['Explicit language (the feed is marked explicit)', 'Murder and sexual violence described in detail'],
    compare: [
      { slug: 'a-million-other-choices', title: 'A Million Other Choices', note: 'Also one narrator and one victim per episode, more briefly.' },
      { slug: 'criminology', title: 'Criminology', note: 'Two hosts and longer runs on each case.' },
    ],
  },

  'bang-to-rights': {
    checkedOn: D,
    about: [
      'Bang to Rights is hosted by Emma Kenny, a British psychologist. It started in April 2022 with an episode on the wrestler Chris Benoit and has since put out more than 460 episodes, mixing British and international cases.',
      'Kenny’s focus is the psychology of offenders. The titles are often sensational and many cases involve the abuse of children; the more recent ones frequently come from current British news.',
    ],
    format: 'One presenter analysing a case, often over an hour. Episode titles describe the crime directly, sometimes in capital letters.',
    suits: 'Listeners who want a psychologist’s commentary on shocking cases. If you prefer restrained, victim-centred coverage, a narrated documentary will suit you better.',
    start: 'The first episodes, "1: The case of Chris Benoit" and "2: Ted Bundy", show the approach before the later, more sensational titles.',
    order: 'any',
    warnings: ['Frequent cases of child sexual abuse and grooming', 'Torture and sexual violence described', 'Sensational episode titles'],
    compare: [
      { slug: 'killer-psyche', title: 'Killer Psyche', note: 'A former FBI profiler on motive, in a more measured tone.' },
      { slug: 'uk-true-crime-podcast', title: 'The UK True Crime Podcast', note: 'British cases, shorter episodes, less commentary.' },
    ],
  },

  'murder-mile-uk-true-crime': {
    checkedOn: D,
    about: [
      'Murder Mile began in 2017 as a podcast version of a London murder walking tour: each episode visits the scene of a real killing, with the street and postcode in the title, such as "Double Murder at the Bus Stop Club (Soho, London, W1)". Over time it has extended to cases from across the UK.',
      'There are more than 370 numbered episodes, many about forgotten or little-reported murders rather than famous ones, which makes it different from most British true crime shows.',
    ],
    format: 'A single narrator, scripted, with the atmosphere of a guided walk. Episodes used to run about 25 minutes; recent ones are closer to an hour.',
    suits: 'Listeners who know London, or want obscure British cases told with care for place and period. It is less suitable if you want current cases or investigation.',
    start: 'Start at "#2 - Double Murder at the Bus Stop Club (Soho, London, W1)" for the original walking-tour format, or pick a recent case such as "#377 - Heavy Goods (Daniella White, Blisworth, 1995)".',
    order: 'any',
    warnings: ['Explicit language (the feed is marked explicit)', 'Some early episodes concern the deaths of children'],
    compare: [
      { slug: 'they-walk-among-us', title: 'They Walk Among Us', note: 'Also lesser-known British cases, without the walking-tour framing.' },
      { slug: 'uk-true-crime-podcast', title: 'The UK True Crime Podcast', note: 'From the same network, with shorter episodes several times a week.' },
    ],
  },

  'uk-true-crime-podcast': {
    checkedOn: D,
    about: [
      'The UK True Crime Podcast is Adam Lloyd’s long-running show about crimes in England, Scotland, Wales and Northern Ireland. It started in November 2016 and has passed 570 numbered episodes, releasing several a week.',
      'Cases range from murders to frauds and gang feuds, often lesser-known ones from regional news. Some multi-part stories are grouped under a heading, such as "Until Death Do Us Part".',
    ],
    format: 'Single narrator, scripted, in short episodes of about 20 to 30 minutes.',
    suits: 'Listeners who want a steady supply of short British cases. The short format means less depth than series that spend hours on one case.',
    start: 'Start with "The Babysitter Killing: Episode 01" or any recent case, such as "The Hitman, the Getaway Driver and the Dad Murdered in His Bed : Episode 570".',
    order: 'any',
    compare: [
      { slug: 'murder-mile-uk-true-crime', title: 'Murder Mile', note: 'From the same network, longer and focused on London.' },
      { slug: 'true-criminals-audio-bleach', title: 'True Criminals', note: 'British cases discussed by a veteran crime reporter.' },
    ],
  },

  'crimes-of-the-centuries': {
    checkedOn: D,
    about: [
      'Crimes of the Centuries is presented by the journalist Amber Hunt and released with Audioboom. Each episode takes a case that was huge in its day but is less remembered now, from the murder of Mary Phagan and Leopold and Loeb to the Love Canal poisoning and the Yogurt Shop murders.',
      'It has run in yearly seasons of about 40 to 50 episodes since October 2020, reaching its sixth season in 2026.',
    ],
    format: 'A narrated history of one case per episode, about 40 to 60 minutes, often explaining why the case mattered at the time.',
    suits: 'Listeners who enjoy historical true crime and want context as well as story. It is not the place for current cases.',
    start: 'Start with "S1 Ep1: The Murder of Mary Phagan", or any case you have heard of, such as "S6 Ep37: The Yogurt Shop Murders".',
    order: 'any',
    compare: [
      { slug: 'buried-bones', title: 'Buried Bones', note: 'Historical cases re-examined with a forensic expert.' },
      { slug: 'today-in-true-crime', title: 'Today in True Crime', note: 'Historical cases in short daily episodes.' },
    ],
  },
}
