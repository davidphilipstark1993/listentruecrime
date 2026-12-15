// Hand-written editorial assessments for podcast profiles.
//
// Rules (see ADSENSE_COMPLIANCE.md):
//  - basis is 'research' unless the named editor really listened. Never write as if we did.
//  - say what the show is, what is good about it, what is not, and who should pick something else.
//  - every factual statement must be supported by an entry in `sources`.
//  - compare only with shows that have a published profile here.
//  - never paste or paraphrase the show's own blurb.

export interface PodcastAssessment {
  /** ISO date the research was done. */
  assessedOn: string
  basis: 'research' | 'listened'
  summary: string[]
  strengths: string[]
  limits: string[]
  startWith: string
  compare: { slug: string; title: string; note: string }[]
  sources: { label: string; url: string }[]
}

const D = '2026-12-14'
const feed = (label: string, url: string) => ({ label: `${label}: the show's own podcast feed and episode notes`, url })

export const PODCAST_ASSESSMENTS: Record<string, PodcastAssessment> = {
  'miami-mystery-the-disappearance-of-olavi-hendrickson': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'On 16 October 1962 a former Miami city attorney, Olavi Hendrickson, left home in his best black suit and was not seen by his family again. Miami Mystery is made by his granddaughter, the journalist Dana Dean, with her sister Erica. The seven episodes of its first season, which ended on 23 November 2026, follow what the pair could find after about five years of looking.',
      'What sets it apart is the paperwork. The season leans on city commission testimony, newspaper archives, a letter posted from Jacksonville two days after he left, and a Social Security record suggesting he died in May 1979, for which no death certificate has turned up. The Florida Bar News reported the same outline separately, including the commission minutes and a possible sighting in St Thomas.',
      'The story turns on a single night. In February 1961 Hendrickson spent eight hours in the Clover Club, a Biscayne Boulevard nightclub the city was trying to close, and the scandal that followed hung over his career. Later episodes bring in organised crime and a lead towards Jack Ruby’s Dallas nightclub. Those are lines of inquiry, not findings.',
    ],
    strengths: [
      'The host has access no outsider would get: relatives, family letters and a suitcase of clippings kept by Hendrickson’s wife.',
      'Episodes are short, mostly 14 to 25 minutes, so the whole season takes a little over two hours.',
      'It shows its gaps. The missing death certificate is treated as a problem to be solved, not brushed aside.',
    ],
    limits: [
      'There is no answer. The makers call episode seven a season finale and say it isn’t the end.',
      'Dean is investigating her own family, which gives the series its pull but means it is not a neutral account.',
      'The links to organised crime are suggestive. No source we found shows they explain the disappearance.',
    ],
    startWith: 'Begin with “He Walked Out”, episode one. This is one continuous story, and the Clover Club episodes (two and three) make little sense without it.',
    compare: [
      { slug: 'your-own-backyard', title: 'Your Own Backyard', note: 'Also one person working one disappearance, but with suspects, an arrest and a trial. Choose it if you need a resolution.' },
      { slug: 'missing-in-alaska', title: 'Missing in Alaska', note: 'Another vanished public figure, from 1972, with more theories and a wider cast.' },
    ],
    sources: [
      feed('Miami Mystery', 'https://rss.buzzsprout.com/2641055.rss'),
      { label: 'The Florida Bar News: A Miami lawyer vanished in 1962', url: 'https://www.floridabar.org/the-florida-bar-news/a-miami-lawyer-vanished-in-1962-his-granddaughter-is-still-looking-for-answers/' },
    ],
  },
  'in-the-dark': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'In the Dark is less interested in who did it than in how the authorities handled it. Madeleine Baran’s team began in 2016 with the abduction of Jacob Wetterling in Minnesota, asking why sheriffs face so little scrutiny when they fail to solve a case. The second season took on the prosecution of Curtis Flowers, tried six times in Mississippi for the same four murders.',
      'The Flowers season is the reason most people arrive. The US Supreme Court overturned his conviction in 2019 and the state dropped the charges in 2020. He died in October 2026, aged 56, and the show released a short update. The programme began at APM Reports and is now published by The New Yorker.',
    ],
    strengths: [
      'Each season examines an institution as well as a crime, so it stays useful once you know how the case ended.',
      'The team has kept returning to its stories with updates instead of leaving them where the season finished.',
    ],
    limits: [
      'It is demanding. Court procedure and jury selection carry much of the second season.',
      'The public feed held 22 episodes when we checked, so older material may need to be found elsewhere.',
    ],
    startWith: 'Start with season two, on Curtis Flowers, in order. Season one stands alone and can come afterwards.',
    compare: [
      { slug: 'bone-valley', title: 'Bone Valley', note: 'One disputed Florida conviction, told more intimately and with less about the system around it.' },
      { slug: 'serial', title: 'Serial', note: 'More of a puzzle, and more about the reporter’s own doubts.' },
    ],
    sources: [
      { label: 'Mississippi Today: Curtis Flowers dies at 56', url: 'https://mississippitoday.org/2026/10/07/curtis-flowers-wrongly-imprisoned-enduring-six-trials-dead-at-56/' },
      { label: 'Our case guide: Curtis Flowers', url: 'https://www.listentruecrime.com/cases/curtis-flowers' },
    ],
  },
  'the-teachers-pet': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'Lynette Dawson disappeared from Sydney’s northern beaches in 1982, leaving two small daughters. In 2018 Hedley Thomas of The Australian laid out, at length, the case that her husband Chris, a former rugby league player and teacher, had killed her. It is the series most often raised when people argue about what podcasts can do to a criminal case.',
      'The case has since been decided. Dawson was found guilty of murder in 2022 and sentenced to 24 years, and his appeal failed in June 2024. Lynette’s body has not been found. Anyone starting now is listening to the story of a solved murder told by people who did not yet know it would be solved.',
    ],
    strengths: [
      'It gives Lynette’s family and friends a great deal of room, so she is more than the missing wife.',
      'The feed continues past the original run, so you can follow events up to the court cases.',
    ],
    limits: [
      'It is long: episodes are typically over an hour, and many run to 90 minutes.',
      'It argues a case. That is worth remembering, because it was made before any trial.',
      'It deals with a teacher’s sexual relationship with a pupil.',
    ],
    startWith: 'Episode one, then in order. Recent items in the feed promote Thomas’s other series, so scroll back to May 2018.',
    compare: [
      { slug: 'the-lady-vanishes', title: 'The Lady Vanishes', note: 'Another Australian mother who went missing, with an investigation that ran for years in public.' },
      { slug: 'sick-to-death', title: 'Sick to Death', note: 'Hedley Thomas again, this time on a surgeon and a hospital.' },
    ],
    sources: [
      { label: 'The New Daily: Chris Dawson’s appeal fails', url: 'https://www.thenewdaily.com.au/news/crime-news/2024/06/13/chris-dawson-appeal-fail' },
      { label: 'Our case guide: Lynette Dawson', url: 'https://www.listentruecrime.com/cases/lynette-dawson' },
    ],
  },
  's-town': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'S-Town opens as a murder tip and becomes something else. John B. McLemore, who loathed his Alabama town, asked the reporter Brian Reed to look into a wealthy man’s son said to be boasting about a killing. Then somebody else dies, and the series turns into a portrait of McLemore himself.',
      'All seven chapters were released on one day in March 2017, and each runs to about 50 minutes. That makes it closer to an audio book than a weekly show. It is often recommended as true crime, but if you come for an investigation you may feel you have been handed a biography.',
    ],
    strengths: [
      'It is complete, so there is no waiting and no filler between chapters.',
      'It spends its time on one person’s life, which few shows in this field do.',
    ],
    limits: [
      'Suicide is central to the story and is discussed in detail.',
      'Its subject could not agree to everything that was made public about him. Whether it should have been is a fair question to keep in mind.',
      'It is not a whodunnit.',
    ],
    startWith: 'Chapter I. The chapters are numbered and depend on each other.',
    compare: [
      { slug: 'serial', title: 'Serial', note: 'From the same stable, and a real investigation from start to finish.' },
      { slug: 'west-cork', title: 'West Cork', note: 'Also about a place and one difficult man, but with a murder at its centre throughout.' },
    ],
    sources: [{ label: 'S-Town: official site', url: 'https://stownpodcast.org' }],
  },
  'west-cork': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'Sophie Toscan du Plantier, a French television producer, was found dead near her holiday home in the south-west of Ireland in December 1996. Jennifer Forde and Sam Bungey’s series is about the murder, and just as much about living for years beside the man most people suspected.',
      'That man was Ian Bailey, a journalist who always denied it. He was arrested twice in Ireland and never charged; a Paris court convicted him in his absence in 2019. He has since died. The series was made before his death, so it does not tell you how the story ended.',
    ],
    strengths: [
      'The reporters spent long enough with Bailey and his neighbours to show the case from inside the community.',
      'At around 40 minutes an episode it moves faster than most series of its kind.',
    ],
    limits: [
      'There is no legal resolution in Ireland, where nobody was ever charged.',
      'Bailey is given a lot of airtime. Some listeners find that uncomfortable, given the French verdict.',
    ],
    startWith: 'Episode one. It is one story over fourteen items in the feed.',
    compare: [
      { slug: 'the-teachers-pet', title: 'The Teacher’s Pet', note: 'Similar suspicion around one man, but there the courts reached a verdict.' },
      { slug: 'bear-brook', title: 'Bear Brook', note: 'A cold case where science supplies the answer.' },
    ],
    sources: [
      { label: 'Irish Times: French court finds Ian Bailey guilty', url: 'https://www.irishtimes.com/news/crime-and-law/french-court-finds-ian-bailey-guilty-of-murdering-sophie-toscan-du-plantier-1.3910608' },
      { label: 'WRAL/CNN: Ian Bailey dead at 66', url: 'https://wral.com/ian-bailey-suspect-in-notorious-irish-murder-case-dead-at-66/21247320/' },
    ],
  },
  'bear-brook': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'New Hampshire Public Radio’s Bear Brook is three separate stories sharing a name and a host, Jason Moon. The first is the best known: four bodies found in two barrels, and the DNA work that helped identify them. If you want to understand how genetic genealogy changed cold cases, begin here.',
      'The second season is about a different kind of evidence. Jason Carroll is serving life for a murder he says he did not commit, and the case against him rests on his taped confession. A third, A Private Matter, was running in the feed in November 2026.',
    ],
    strengths: [
      'Season one explains the science slowly enough for a newcomer.',
      'The seasons are independent, so you can pick by subject.',
    ],
    limits: [
      'Children are among the victims in season one.',
      'Season two concerns a disputed conviction, so check for developments after you finish.',
    ],
    startWith: 'Season one, episode one, for the forensic story; season two if false confessions interest you more.',
    compare: [
      { slug: 'in-the-dark', title: 'In the Dark', note: 'Similar public radio roots, with more anger at the institutions involved.' },
      { slug: 'your-own-backyard', title: 'Your Own Backyard', note: 'One case from start to verdict, made by one person.' },
    ],
    sources: [{ label: 'Bear Brook: official site', url: 'https://www.bearbrookpodcast.com' }],
  },
  'your-own-backyard': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'Kristin Smart was a student at Cal Poly when she disappeared in May 1996. Chris Lambert, a musician who grew up nearby and had no background in reporting, began a podcast about her in 2019. It is careful, local and unhurried.',
      'Unlike most cold case podcasts, this one carries on to the end. Paul Flores was convicted of Smart’s murder in October 2022 and sentenced to 25 years to life in March 2023. His father was found not guilty of being an accessory. The later episodes follow the trial, and the feed closes with a conversation with the Smart family.',
    ],
    strengths: [
      'You can hear the whole arc, from a stalled case to a verdict, in 27 episodes.',
      'The Smart family is present at the end, which is a good sign of how the series treated them.',
    ],
    limits: [
      'Episodes are long: typically just under an hour, with some over 90 minutes.',
      'Kristin Smart’s remains have not been recovered, so it does not answer everything.',
      'It involves sexual violence.',
    ],
    startWith: 'Episode one, in order. Don’t skip to the trial episodes, called People vs. Flores, until you know the background.',
    compare: [
      { slug: 'up-and-vanished', title: 'Up and Vanished', note: 'Also a newcomer reopening a disappearance, with more drama in the telling.' },
      { slug: 'cold', title: 'Cold', note: 'An even more thorough account of a missing woman, with no trial to close it.' },
    ],
    sources: [
      { label: 'NPR: Paul Flores sentenced for Kristin Smart’s murder', url: 'https://www.npr.org/2023/03/10/1162789637/kristin-smart-murder-paul-flores-sentencing' },
      { label: 'Wikipedia: Murder of Kristin Smart', url: 'https://en.wikipedia.org/wiki/Murder_of_Kristin_Smart' },
    ],
  },
  'crime-junkie': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'Crime Junkie is the show to try if you want one complete case in one sitting. Ashley Flowers tells the story, her friend Brit Prawat asks the questions, and a new episode has arrived on Mondays for most of the time since December 2017. More than 500 were in the feed in December 2026.',
      'Titles say what you are getting, MURDERED or MISSING followed by a name, which makes a huge back catalogue easy to use. It is a retelling show and not an investigation, so it depends on other people’s reporting. In 2019 it was accused of using some of that reporting without credit and removed several episodes.',
    ],
    strengths: [
      'Very easy to dip into: pick a name, and the episode stands alone.',
      'Many episodes cover people whose cases had little national attention.',
    ],
    limits: [
      'Little original reporting, and cases are simplified to fit.',
      'Lengths have crept up. Most now fall between 30 and 64 minutes.',
      'The chatty asides are not for everyone.',
    ],
    startWith: 'Choose a case you already know a little about; it is the quickest way to find out whether the style suits you.',
    compare: [
      { slug: 'casefile-true-crime', title: 'Casefile', note: 'Scripted, one voice and no chat. Better if the banter puts you off.' },
      { slug: 'the-trail-went-cold', title: 'The Trail Went Cold', note: 'More time weighing up theories in unsolved cases.' },
    ],
    sources: [{ label: 'Crime Junkie: official site', url: 'https://crimejunkiepodcast.com' }],
  },
  'dr-death': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'Dr. Death takes one dangerous or dishonest medical professional per season and asks who let them carry on. The first season, on the Texas surgeon Christopher Duntsch, is the one that was made into a television drama. The fifth, The Cowboy, released in 2026, is about a surgeon working in Wyoming and Montana.',
      'The appeal is also the difficulty. Hospitals, regulators and colleagues often knew something was wrong, and the show spends as much time on that as on the doctor.',
    ],
    strengths: [
      'Seasons are self-contained and short, at roughly 30 to 40 minutes an episode.',
      'It explains the medicine clearly enough to follow without any background.',
    ],
    limits: [
      'Surgical injuries are described in detail. Think twice before an operation of your own.',
      'Past seasons are partly behind a subscription: the public feed does not hold every episode.',
    ],
    startWith: 'Season one, on Christopher Duntsch, if you can get all of it. Otherwise take the newest season in the free feed.',
    compare: [
      { slug: 'the-dropout', title: 'The Dropout', note: 'Medical deception in a boardroom, without the operating table.' },
      { slug: 'believed', title: 'Believed', note: 'How a doctor’s abuse went unchecked. Harder to hear, and more about the victims.' },
    ],
    sources: [{ label: 'Our case guide: Christopher Duntsch', url: 'https://www.listentruecrime.com/cases/christopher-duntsch' }],
  },
  'the-knife-a-true-crime-podcast': {
    assessedOn: D,
    basis: 'research',
    summary: [
      'Despite the name, this has nothing to do with knife crime. Hannah Smith and Patia Eaton, both journalists and producers, interview people whose lives were knocked sideways by a crime, then let them tell it. The idea is to get past the headline to what happened next.',
      'It began in March 2025 and comes out weekly on Exactly Right, the network behind My Favorite Murder, although it is far quieter than that show. There are two kinds of episode: full interviews, some in two parts, and shorter “Off Record” conversations with specialists.',
    ],
    strengths: [
      'You hear from the people involved, not from hosts summarising them.',
      'The specialist episodes are a good way to learn one thing, such as how an insanity defence works.',
    ],
    limits: [
      'One person’s account is the centre of each story, so other sides may be missing.',
      'It isn’t trying to solve cases. If you like theories, look elsewhere.',
    ],
    startWith: 'Any full interview; they stand alone. Check whether the one you pick is part one of two.',
    compare: [
      { slug: 'something-was-wrong', title: 'Something Was Wrong', note: 'Also survivor-led, with one story stretched over a season.' },
      { slug: 'my-favorite-murder', title: 'My Favorite Murder', note: 'Same network, opposite mood: two friends and a lot of jokes.' },
    ],
    sources: [{ label: 'Exactly Right: official site', url: 'https://www.exactlyrightmedia.com' }],
  },
}

export function getAssessment(slug: string): PodcastAssessment | undefined {
  return PODCAST_ASSESSMENTS[slug]
}
