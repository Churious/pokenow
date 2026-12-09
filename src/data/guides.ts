/**
 * ============================================================================
 *  PokeNow — Original practical guides
 * ============================================================================
 *
 *  Five standalone articles behind /guides. They complement the app rather
 *  than repeat its UI copy: each one explains a task a player actually has
 *  to do (find an event, read a time zone, judge a recommendation, find a
 *  community, prepare for an event day).
 *
 *  Editorial rules match `hotspotContent.ts`: no invented Gym or PokéStop
 *  counts, no fake visit anecdotes, no spoofing or account-trading advice,
 *  and only real https:// sources from official, transit, civic, community
 *  or reference sites.
 * ============================================================================
 */

import type { GuideArticle, SourceReference } from '../types';

const VERIFIED = '2026-12-09';

const POKEMON_GO_NEWS: SourceReference = {
  label: 'Pokémon GO official news',
  url: 'https://pokemongo.com/news',
  kind: 'official',
};

const POKEMON_GO: SourceReference = {
  label: 'Pokémon GO official site',
  url: 'https://pokemongolive.com/',
  kind: 'official',
};

const CAMPFIRE: SourceReference = {
  label: 'Pokémon GO Campfire',
  url: 'https://campfire.scopely.com/en/',
  kind: 'official',
};

const LEEK_DUCK: SourceReference = {
  label: 'Leek Duck event calendar (unofficial)',
  url: 'https://leekduck.com/events/',
  kind: 'community',
};

const SCRAPED_DUCK: SourceReference = {
  label: 'ScrapedDuck open event mirror',
  url: 'https://github.com/bigfoott/ScrapedDuck',
  kind: 'reference',
};

const POKENOW_REPO: SourceReference = {
  label: 'PokeNow source repository',
  url: 'https://github.com/Churious/pokenow',
  kind: 'reference',
};

export const GUIDES: readonly GuideArticle[] = [
  {
    slug: 'find-next-raid-hour',
    title: 'How to find the next Raid Hour anywhere in the world',
    summary:
      'Raid Hour follows each city’s local clock rather than one global start time. This guide shows how to confirm the next one, read the worldwide wave, and avoid planning around a week that was skipped.',
    readingMinutes: 6,
    lastVerified: VERIFIED,
    sections: [
      {
        heading: 'The weekly convention, and what it does not promise',
        paragraphs: [
          'Raid Hour is the recurring one-hour window when the game concentrates raid activity. The long-standing convention is Wednesday from 18:00 to 19:00 local time, with Spotlight Hour following on Thursday at the same hour. In June 2026 the weekly Spotlight Hour moved from Tuesday to Thursday, which is a useful reminder that the convention is a habit, not a rule built into the game.',
          'Treat the weekly pattern as a starting point. The operator can skip a week, move an hour to another day, extend a Community Day, or replace the regular hour with a special raid event. A skipped week is especially easy to miss because the usual time still looks plausible in a calendar. Confirm the date before you travel, and do not assume that a quiet week means your clock or your app is wrong.',
        ],
      },
      {
        heading: 'Reading the wave from east to west',
        paragraphs: [
          'Because the event follows local time, it sweeps around the world in a predictable direction. Auckland reaches 18:00 first, then Sydney, then Japan and Korea, then Singapore and Taipei, then Dubai, Europe, Africa and the Americas. The exact gap depends on the season, but the order does not.',
          'That order is the basis of the “chase” plan: a player can finish an hour in one region and still have hours left before the same local time arrives further west. The reverse is not true. Once the Americas have passed 19:00, the global Raid Hour wave is effectively over until the next scheduled date, apart from special events that use a fixed UTC start instead of local wall-clock time.',
        ],
        bullets: [
          'Auckland: UTC+12 in the southern winter, UTC+13 in the southern summer.',
          'Sydney: UTC+10 or UTC+11, two hours behind Auckland in the southern summer.',
          'Tokyo, Seoul, Osaka and Nagoya: UTC+9 all year.',
          'Singapore and Taipei: UTC+8 all year.',
          'Dubai: UTC+4 all year.',
          'Most of Europe: UTC+1 or UTC+2; the Americas: several zones from UTC-3 to UTC-8.',
        ],
      },
      {
        heading: 'Where to confirm the date',
        paragraphs: [
          'The in-game news feed and the official Pokémon GO news site are the primary sources. They list the event name, the date and whether the hour is local or tied to a fixed UTC instant. Campfire is the official companion app for finding nearby raids and meetups, and it is the right place to check what is actually happening around you rather than what a global chart predicts.',
          'Community calendars are useful for planning further ahead, but they are secondary. Leek Duck’s event calendar is widely used and ScrapedDuck publishes an open JSON mirror of it; both can be early, incomplete or occasionally wrong. When a community calendar and an official announcement disagree, the official announcement wins. When neither is clear, fall back to the weekly convention and say plainly that it is an estimate.',
        ],
        bullets: [
          'Check for a skipped week before booking travel.',
          'Check whether the event uses local time or a fixed UTC start.',
          'Check whether the regular hour has been replaced by a Raid Day or a longer event.',
          'Check the local holiday or stadium calendar if the spot is a venue rather than a public street.',
        ],
      },
      {
        heading: 'When the schedule is silent',
        paragraphs: [
          'PokeNow falls back to the Wednesday Raid Hour and Thursday Spotlight Hour convention when the event feed has not loaded. That fallback is deliberately conservative: it assumes the usual week rather than inventing a special event. The interface separates a scheduled event from a local-time estimate so you can see which one you are looking at.',
          'If you are travelling somewhere unfamiliar, the safest plan is to arrive before 18:00, confirm the local clock, and ask in Campfire whether anything is running. A spot that is quiet at 18:05 is not necessarily broken; it may simply be a week without a scheduled hour, or a city where the local community meets elsewhere.',
        ],
      },
      {
        heading: 'A five-minute routine',
        paragraphs: [
          'Run this routine before any Raid Hour trip. It takes less time than a missed bus and prevents most wasted journeys.',
        ],
        bullets: [
          'Open the official news or in-game announcements and find the current week.',
          'Note whether the start is local time or UTC, then check the spot’s IANA time zone.',
          'Open Campfire to see whether nearby raids or meetups are already visible.',
          'Check transit delays, weather and the venue’s opening hours.',
          'Arrive 15–20 minutes early, and keep a plan B within walking distance.',
        ],
      },
    ],
    sources: [POKEMON_GO_NEWS, POKEMON_GO, CAMPFIRE, LEEK_DUCK, SCRAPED_DUCK],
  },

  {
    slug: 'global-event-time-zones',
    title: 'Global event time zones and daylight saving, without the guesswork',
    summary:
      'A local-time event and a UTC event behave differently, and daylight saving moves the gap twice a year. Here is how to read both without memorising offsets.',
    readingMinutes: 7,
    lastVerified: VERIFIED,
    sections: [
      {
        heading: 'Two different kinds of event time',
        paragraphs: [
          'Pokémon GO uses two patterns. Many recurring events—Raid Hour, Spotlight Hour, Community Day and most Safari Zone sessions—are announced as local wall-clock times. “18:00 local” means 18:00 in Auckland, 18:00 in São Paulo and 18:00 in Los Angeles, even though those places are many hours apart. Other events, especially global or multi-region announcements, are tied to a single UTC instant so that everyone starts together.',
          'The difference matters when you read a feed. A timestamp without a trailing “Z” is usually a local wall-clock time that applies in every zone. A timestamp with “Z” is one global instant that you must convert to your own clock. PokeNow’s schedule parser keeps those two cases separate for exactly this reason; a feed that mixes them without labels will produce wrong countdowns somewhere in the world.',
        ],
      },
      {
        heading: 'Why a saved UTC offset breaks',
        paragraphs: [
          'It is tempting to store “Tokyo is UTC+9” or “Los Angeles is UTC-8” and do arithmetic. That works until the clocks change. Los Angeles is UTC-8 in winter and UTC-7 in summer; Sydney is UTC+10 in winter and UTC+11 in summer; Auckland is UTC+12 or UTC+13. A fixed offset that was correct in January can be an hour wrong in July.',
          'The practical fix is to store an IANA time-zone name such as America/Los_Angeles, Europe/Madrid or Pacific/Auckland, and let the browser or operating system resolve the offset for a specific date. That is what PokeNow does. It means the app does not need a date library or a yearly update when a government changes its DST rules—it needs the device’s time-zone database to be current, which is normally maintained by the operating system.',
        ],
      },
      {
        heading: 'The two daylight-saving hemispheres',
        paragraphs: [
          'The Northern Hemisphere typically starts daylight saving in March and ends it in October or November. The Southern Hemisphere typically starts in late September or early October and ends in April. For a few weeks each spring and autumn, the gap between a northern city and a southern city changes by two hours instead of one.',
          'A concrete example: New York and Sydney are 14 to 16 hours apart depending on the month, and the gap changes during the transition weeks because the two hemispheres switch at different dates. Auckland and Los Angeles range from 19 to 21 hours apart across the year. These are not exotic edge cases; they are the normal condition for a global event schedule, and they are why “just add nine hours” fails.',
        ],
        bullets: [
          'Europe: CET (UTC+1) to CEST (UTC+2), usually late March to late October.',
          'North America: EST/EDT, CST/CDT, MST/MDT and PST/PDT switch on different dates in March and November.',
          'Australia: AEST (UTC+10) to AEDT (UTC+11), usually October to April.',
          'New Zealand: NZST (UTC+12) to NZDT (UTC+13), usually late September to early April.',
          'No DST in PokeNow’s list: Singapore, Taipei, Seoul, Tokyo, Dubai, Lima and Istanbul.',
        ],
      },
      {
        heading: 'Checking a spot’s clock without doing arithmetic',
        paragraphs: [
          'PokeNow shows the local time of every hotspot directly. That is more reliable than converting in your head, because it uses the same IANA database that handles the transition dates. The 24-hour dial and the spot page both read the local clock, so a change at 02:00 local is reflected without a manual offset.',
          'When you need an independent check, a world-clock site or the time-zone database itself is a better reference than a search-result snippet. Search snippets often cache an offset from the wrong season. The IANA time-zone database is the authoritative rule set behind most operating systems and browsers.',
        ],
      },
      {
        heading: 'Practical rules',
        paragraphs: [
          'Use these rules for any event that matters enough to travel for.',
        ],
        bullets: [
          'Read the announcement twice: local wall-clock time or UTC instant?',
          'Store a zone name, never a numeric offset.',
          'Check the date, not just the month; DST transitions are date-specific.',
          'For a spot in another hemisphere, expect the gap to change in spring and autumn.',
          'If two sources disagree, prefer the official one and re-check after the transition.',
        ],
      },
    ],
    sources: [
      POKEMON_GO_NEWS,
      { label: 'IANA time zone database', url: 'https://www.iana.org/time-zones', kind: 'reference' },
      { label: 'Time and Date: daylight saving', url: 'https://www.timeanddate.com/time/dst/', kind: 'reference' },
      { label: 'Time and Date: world clock', url: 'https://www.timeanddate.com/worldclock/', kind: 'reference' },
    ],
  },

  {
    slug: 'how-pokenow-recommends',
    title: 'How PokeNow chooses a hotspot',
    summary:
      'A transparent walkthrough of the ranking: two local-time windows, event data first, cooldown-aware arrival tiers, and deterministic tie-breakers. No popularity score, because there is no live player telemetry to base one on.',
    readingMinutes: 7,
    lastVerified: VERIFIED,
    sections: [
      {
        heading: 'What the recommendation is—and is not',
        paragraphs: [
          'PokeNow ranks a fixed, public list of hotspots. It does not see the game’s servers, count players in a lobby, measure spawns or know how many Gyms are active at a location. The “best spot” is therefore a planning suggestion based on local time, scheduled events and your own cooldown state, not a claim about how busy a place is right now.',
          'That limitation is deliberate. A fake “popularity” number would look precise and be wrong. Instead, every recommendation can be explained from inputs you can check: the hotspot’s IANA time zone, the current instant, the event feed and, if you set it, the distance from your last action.',
        ],
      },
      {
        heading: 'The two windows and the tier order',
        paragraphs: [
          'Each hotspot is classified by its local time into one of three tiers. Golden is 18:00–19:00, the hour that hosts the weekly Raid Hour and Spotlight Hour. Peak is 11:00–20:00 outside the golden hour, the broad daytime band when most players are awake and active. Upcoming is everything else, from 20:00 through 10:59.',
          'Golden beats peak, and peak beats upcoming. Within upcoming, the spot that reaches its next window soonest wins. This is why a city at 17:50 can outrank a city already in its peak window: the first is about to enter the hour most associated with organised raids. The tier is recomputed on every tick, so it follows the local clock rather than a cached label.',
        ],
      },
      {
        heading: 'Schedule first, estimate second',
        paragraphs: [
          'When the event feed knows about a Raid Hour, Spotlight Hour, Raid Day or Community Day, that scheduled window takes priority over the generic weekly pattern. A scheduled event is a fact from the feed; the weekly rule is a fallback estimate. The interface labels which one applies so you can tell the difference between “the feed says this is happening” and “this is usually the week”.',
          'If the feed has loaded and confirms there is no 18:00 event on a date, PokeNow does not silently invent one. If the feed has failed, it falls back to the Wednesday Raid Hour and Thursday Spotlight Hour convention. That distinction matters on a skipped week or a holiday weekend, when the usual pattern would otherwise produce a confident but wrong recommendation.',
        ],
      },
      {
        heading: 'Cooldown changes the question',
        paragraphs: [
          'If you tell PokeNow where and when you last caught, spun or raided, the ranking stops asking “which spot is best now?” and starts asking “which spot will be usable when I can safely act?”. For each spot it computes the great-circle distance, looks up a conservative community cooldown estimate, and subtracts the time already elapsed.',
          'The spot is then judged by the tier it will be in at arrival, not the tier it is in now. A window with less than 15 minutes left on arrival is not treated as usable, because arriving just as a lobby empties is not a plan. Waits are bucketed into 10-minute steps so that near-equal waits do not produce jittery ordering. The cooldown table itself is unofficial; the two-hour maximum is the part community sources agree on, and PokeNow rounds to the safer side.',
        ],
      },
      {
        heading: 'Tie-breakers, and why there is no popularity score',
        paragraphs: [
          'After the tier and wait are compared, ties are broken in a fixed order: scheduled event first, then tier, then the soonest window, then the shorter wait, then the closer distance when both spots have a known distance, and finally the alphabetical hotspot id. The last rule looks arbitrary, and it is—but it guarantees stable output for tests and for two spots that are otherwise identical.',
          'There is no live-player weight because PokeNow has no honest way to measure live players. Adding one would make the ranking look smarter while making it less trustworthy. If a spot is quiet when you arrive, the useful response is to check Campfire and the official feed, not to assume the ranking had secret telemetry.',
        ],
      },
    ],
    sources: [POKEMON_GO_NEWS, LEEK_DUCK, SCRAPED_DUCK, CAMPFIRE, POKENOW_REPO],
  },

  {
    slug: 'local-pokemon-go-communities',
    title: 'Finding a local Pokémon GO community safely',
    summary:
      'Official tools, public groups and a few simple checks are enough to find people to raid with without sharing an account or joining a cheating group.',
    readingMinutes: 6,
    lastVerified: VERIFIED,
    sections: [
      {
        heading: 'Start with the official channels',
        paragraphs: [
          'Campfire is the official companion app for finding nearby raids, meetups and community groups. It is the lowest-risk starting point because it is operated alongside the game and does not require you to hand over account details to a stranger. The in-game news feed and the official Pokémon GO site also announce community events and ambassador programmes.',
          'PokeNow’s community directory is a second, smaller layer. It lists groups only after an admin submits a public invite and confirms that the group does not allow spoofing, account trading, bots or cheat tools. It is not a complete map of every city, and an empty listing does not mean no community exists.',
        ],
      },
      {
        heading: 'Verify a group before you join',
        paragraphs: [
          'A public invite link is a claim, not proof. Before joining, check that the group has recent conversation, named admins, a clear local focus and rules that match the game’s Terms of Service. A group that has been quiet for months may still be a useful archive, but it is not a reliable raid plan.',
          'Look for the group’s own description of where and when it meets. A healthy group usually names a city or neighbourhood, states its main language and explains how it handles meetups. Be cautious with groups that promise “guaranteed” catches, sell access, or ask for a login, a verification code or a screenshot of your account.',
        ],
        bullets: [
          'Recent messages from more than one admin.',
          'A public invite that does not expire immediately.',
          'Clear local coverage and meeting points.',
          'Rules against spoofing, account sales and harassment.',
          'No request for your password, login code or account access.',
        ],
      },
      {
        heading: 'What a healthy community looks like',
        paragraphs: [
          'The best groups are boring in the right ways: they post a meetup time, name a public place, respect local park rules and leave when the event ends. They do not pressure members to travel long distances at night or to play in restricted areas. They also tend to have a clear policy on remote raids, because remote passes and local passes have different limits and costs.',
          'Meet in public, tell someone where you are going, and keep your phone and bag secure in crowds. A raid group is still a group of strangers, even when everyone shares an interest. If a meetup feels off, leave. No in-game reward is worth ignoring that instinct.',
        ],
      },
      {
        heading: 'Red flags',
        paragraphs: [
          'The clearest red flag is any request for account credentials or a “quick login” to help you catch something. Official services never need your password. Modified clients, GPS-spoofing tools, account marketplaces and “guaranteed” shiny services violate the game’s terms and put your account at risk.',
          'Other warnings: a group that only exists to sell accounts, a link that redirects to an unrelated download, an admin who pressures members to join with a personal account, or a “community” that coordinates play in places the public cannot legally enter. These are not communities; they are a liability.',
        ],
      },
      {
        heading: 'If there is no group nearby',
        paragraphs: [
          'Start small. A public park or a transit-adjacent plaza at a regular time is enough to meet one or two other players. Use Campfire to see whether a meetup already exists, and check the official news for ambassador-led events. If you create a group, keep the invite public, state the rules plainly and list it in PokeNow’s directory once it is active.',
          'Do not invent a local group to fill a page. A small, honest listing is more useful than a fake one, and PokeNow removes listings that cannot be verified.',
        ],
      },
    ],
    sources: [
      CAMPFIRE,
      POKEMON_GO,
      POKEMON_GO_NEWS,
      { label: 'Pokémon Terms of Use', url: 'https://www.pokemon.com/us/terms-of-use/', kind: 'reference' },
    ],
  },

  {
    slug: 'planning-pokemon-go-events',
    title: 'Planning Raid Days, Spotlight Hours and Community Days',
    summary:
      'A practical checklist for event days: confirm the real hours, understand local and remote pass limits, prepare for weather and transit, and treat distance cooldown as an estimate rather than permission.',
    readingMinutes: 7,
    lastVerified: VERIFIED,
    sections: [
      {
        heading: 'Confirm the hours before you plan',
        paragraphs: [
          'The weekly pattern is not the event schedule. Raid Hour is usually Wednesday 18:00–19:00 local, Spotlight Hour usually Thursday at the same hour, and Community Day usually runs for a multi-hour block on a weekend. But the operator can move, extend or skip any of these, and a special Raid Day may use a different window entirely.',
          'Check the official announcement for the date, the start and end times, and whether the times are local or UTC. Then check the spot’s time zone. A Community Day that runs 14:00–17:00 local is a different instant in Auckland, Singapore and Los Angeles, and a local-time event will reach the Americas hours after it has finished in New Zealand.',
        ],
      },
      {
        heading: 'Local and remote passes are different tools',
        paragraphs: [
          'Remote Raid Passes let you join a raid you can see on the map from elsewhere, but the game sets limits on how many remote raids you can do in a period, and those limits have changed over time. Check the in-game shop and the official news for the current rules instead of relying on an old guide. Local passes are used at the raid location itself and are not a substitute for being there.',
          'Remote raiding is useful for a friend who cannot travel, but it does not create a local community and it does not remove the need to check the raid’s timer. If you are organising a group, state clearly whether the plan is in-person or remote, and give people the gym location and the local start time rather than a vague “later”.',
        ],
      },
      {
        heading: 'Weather, transit and battery',
        paragraphs: [
          'Event days are longer than the event itself. Check the local forecast, not the forecast for a nearby city with a different climate. Coastal spots are cooler and windier; inland spots are hotter; tropical spots can switch from sun to heavy rain in minutes. A light rain layer, water and sun protection cover most cases.',
          'Plan the return journey before you leave. Check the last train or ferry, road closures around stadiums and parades, and whether the park closes at dusk. A power bank is more useful than a second app, and offline maps save battery when signal is weak. If you are travelling with others, agree on a meeting point that does not depend on mobile data.',
        ],
        bullets: [
          'Charge the phone and the power bank the night before.',
          'Download the map area and screenshot the meeting point.',
          'Carry water, a rain layer and sun protection.',
          'Check the last public transport service, not just the first.',
          'Keep a printed or offline copy of the plan.',
        ],
      },
      {
        heading: 'A realistic event plan',
        paragraphs: [
          'Arrive before the start, scout the meeting point, and decide where you will take a break. A three-hour Community Day is a long walk; a park with benches, shade and toilets is easier to manage than a bare plaza. If the event is at a ticketed venue, check bag rules and entry queues in advance.',
          'Build in a margin for the return trip and for the event running long. Do not plan a tight connection after a Raid Hour, and do not rely on a single train or ferry. If you are meeting a group, share the plan in the group chat before you leave, and tell someone outside the group where you are going.',
        ],
      },
      {
        heading: 'Distance cooldown is an estimate, not permission',
        paragraphs: [
          'The distance cooldown table that circulates in the community is unofficial. The game operator has never published it, and sources disagree by several minutes in the middle of the range. The two-hour maximum is the part most sources agree on. PokeNow uses the table as a conservative planning hint and rounds to the safer side.',
          'It is not travel advice and it is not a licence to use location-changing tools. PokeNow does not provide or endorse spoofing, modified clients or account trading. The cooldown feature exists to help an honest player avoid wasting a trip; it is not a way to bypass the game’s rules. If you are unsure, wait longer, play locally, and check the official Terms of Service.',
        ],
      },
    ],
    sources: [POKEMON_GO_NEWS, CAMPFIRE, POKEMON_GO, POKENOW_REPO],
  },
];

/** Guide by slug, or undefined when the slug is unknown. */
export function getGuide(slug: string): GuideArticle | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}
