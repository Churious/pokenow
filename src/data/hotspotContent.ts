/**
 * ============================================================================
 *  PokeNow — Verified hotspot editorial content
 * ============================================================================
 *
 *  One profile per id in `HOTSPOTS`. The prose is intentionally factual:
 *  it describes what is publicly visible at each place, how to reach it,
 *  and what to check before travelling. It never claims Gym or PokéStop
 *  counts, lobby sizes, spawn rates or personal visits, because no public
 *  data supports those claims.
 *
 *  Every `SourceReference` points at an official Pokémon GO channel, an
 *  official transit agency, a municipal/civic site or a venue/park page.
 *  Never add a GPS-spoofing, account-trading or cheat-tool domain here.
 *
 *  `lastVerified` is the date the facts and links were last checked by a
 *  maintainer. Update it only after re-opening the links.
 *
 *  The three `indexable: false` profiles are kept for existing users and
 *  time-zone coverage, but are excluded from search indexing until stronger
 *  public documentation exists. Their `limitationsNote` says so plainly.
 * ============================================================================
 */

import type { HotspotEditorialContent, SourceReference } from '../types';

const VERIFIED = '2026-12-09';

const POKEMON_GO_NEWS: SourceReference = {
  label: 'Pokémon GO official news',
  url: 'https://pokemongo.com/news',
  kind: 'official',
};

export const HOTSPOT_CONTENT: Readonly<Record<string, HotspotEditorialContent>> = {
  'pier-39': {
    hotspotId: 'pier-39',
    overview:
      'Pier 39 is a waterfront pedestrian complex at Fisherman’s Wharf, built around a wooden boardwalk that looks across the bay toward Alcatraz and the East Bay. The public promenade is open every day, and the sea lion docks at the west side remain one of the wharf’s most reliable free attractions.',
    selectionReason:
      'A compact, flat landmark on the bay with a heritage streetcar stop at its edge. It is a practical reference point for visitors already exploring Fisherman’s Wharf, not a destination that requires a special trip.',
    accessNotes: [
      'The promenade and sea lion viewing area are free and open to the public; individual businesses set their own hours.',
      'Midday tour groups and weekend crowds can make the boardwalk slow to cross, especially near the entrance at Beach Street.',
      'Bay wind is cool even on sunny days; a light layer is useful in the morning and evening.',
    ],
    transitNotes: [
      'Muni’s F Market & Wharves heritage streetcar serves The Embarcadero & Stockton St, a short walk from the pier.',
      'Muni buses and the Blue & Gold Fleet ferries also serve the Fisherman’s Wharf area; check current schedules before a late return.',
    ],
    localPlayNotes: [
      'Keep the phone in a front pocket and step away from the main flow before stopping to play.',
      'Fog and wind can make the screen difficult to read; a windbreak near the shops is often more comfortable than the open end of the pier.',
      'The pier is a working tourist area, so give cyclists, delivery carts and performers room.',
    ],
    eventNotes: [
      'Pier 39 sits in the Pacific time zone (America/Los_Angeles), so local-time events such as Raid Hour begin here at the same clock time as in Pasadena, regardless of the season.',
      'Check the official event feed for the current date; holiday crowds can change how much of the promenade is accessible.',
    ],
    communityNotes: [
      'Campfire is the official place to look for nearby raids and meetups; PokeNow’s community directory lists only groups that have asked to be included.',
    ],
    nearbyComparison:
      'Pasadena’s Rose Bowl shares the Pacific clock but is an inland stadium venue with event-day access rules, while Pier 39 is a public waterfront promenade that can be walked without a ticket.',
    limitationsNote:
      'PokeNow does not publish Gym or PokéStop locations or counts; business hours, crowd levels and temporary closures at the pier are not tracked.',
    sources: [
      { label: 'Pier 39 official site', url: 'https://www.pier39.com/', kind: 'official' },
      { label: 'SFMTA F Market & Wharves', url: 'https://www.sfmta.com/routes/f-market-wharves', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'rose-bowl': {
    hotspotId: 'rose-bowl',
    overview:
      'The Rose Bowl is a historic stadium in Pasadena’s Arroyo Seco, surrounded by parkland and the Brookside Golf Course. It has served as the venue for Pokémon GO Tour: Los Angeles, and on ordinary days the loop around the stadium is a public walking route.',
    selectionReason:
      'A globally recognizable venue with official Pokémon GO Tour history and a rail-plus-bus connection from downtown Los Angeles, useful for players planning around a ticketed event.',
    accessNotes: [
      'On ticketed event days, stadium entry, bag rules and perimeter access are controlled by the organizer; follow the event page rather than assuming the usual loop is open.',
      'Outside event days, stay on public roads and paths around the Arroyo Seco; the golf course and stadium interior are not public play space.',
      'Pasadena summer afternoons are hot and exposed; water and shade are limited on the loop.',
    ],
    transitNotes: [
      'LA Metro’s A Line connects downtown Los Angeles to Memorial Park Station in Pasadena.',
      'Pasadena Transit Route 51 and event-day shuttles cover the last stretch to the stadium; confirm the event page for shuttle pick-up points.',
    ],
    localPlayNotes: [
      'The loop is shared with runners, cyclists and golf-course traffic; keep to the edge of the road.',
      'Event days bring long security lines, so arrive earlier than the advertised start.',
      'Inland Pasadena is often noticeably hotter than the coast; use the local forecast rather than a beach forecast.',
    ],
    eventNotes: [
      'Pokémon GO Tour: Los Angeles has been held at the Rose Bowl; ticketed events may replace or restrict ordinary park access.',
      'The venue follows Pacific time, so its local event clock matches San Francisco’s even though the climates differ.',
    ],
    communityNotes: [
      'During major events, Campfire and the official event channels are the reliable places to confirm meetups; avoid unverified lists promising entry or shuttles.',
    ],
    nearbyComparison:
      'Pier 39 is the other Pacific-time spot in PokeNow: both start local 18:00 events together, but the Rose Bowl is inland, ticketed on event days and reached by rail plus bus, while Pier 39 is a free waterfront walk.',
    limitationsNote:
      'No official Gym or PokéStop data is available, and stadium access changes with the event calendar; PokeNow does not track those schedules.',
    sources: [
      { label: 'Rose Bowl Stadium official site', url: 'https://www.rosebowlstadium.com/', kind: 'official' },
      { label: 'LA Metro', url: 'https://www.metro.net/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'new-york-midtown': {
    hotspotId: 'new-york-midtown',
    overview:
      'Bryant Park is a public park in Midtown Manhattan, directly behind the New York Public Library’s main building and a short walk from Times Square and Grand Central. Its central lawn, perimeter walkways and seasonal market make it a recognizable meeting point in a dense office district.',
    selectionReason:
      'One of the best-connected public spaces in Manhattan, with 24-hour subway service at 42 St–Bryant Park and a second line at 5 Av, in a city that has hosted Pokémon GO Fest in 2023 and 2024.',
    accessNotes: [
      'The park opens early and closes in the late evening; exact hours change by season and around special events.',
      'The lawn can be fenced for maintenance, concerts or the winter village, leaving the perimeter paths as the available public space.',
      'Library restrooms and park kiosks are useful, but queues are long at lunchtime.',
    ],
    transitNotes: [
      'NYC Subway B, D, F and M trains stop at 42 St–Bryant Park; the 7 train stops at 5 Av.',
      'The subway runs 24 hours, which makes late returns less dependent on the park’s own closing time.',
    ],
    localPlayNotes: [
      'Midtown sidewalks are crowded at lunch and after office hours; step out of the flow before opening the game.',
      'Winter wind between the towers is sharper than the forecast suggests, and summer shade is limited on the lawn.',
      'Watch for cyclists in the protected lanes on Broadway and 6th Avenue.',
    ],
    eventNotes: [
      'New York City hosted Pokémon GO Fest in 2023 and 2024; those were ticketed events at separate venues, so confirm the location instead of assuming Bryant Park.',
      'The city follows Eastern time, and daylight saving shifts it relative to Europe twice a year.',
    ],
    communityNotes: [
      'Use Campfire to see what is happening near Midtown; PokeNow’s directory is opt-in and does not claim to list every group in the city.',
    ],
    nearbyComparison:
      'New York is PokeNow’s only Eastern-time spot, so it sets the US East Coast reference; its subway grid and vertical streetscape feel very different from the open, car-oriented Rose Bowl loop.',
    limitationsNote:
      'Park hours and lawn access change with the season and private events; PokeNow does not measure in-game activity or publish Gym locations.',
    sources: [
      { label: 'Bryant Park official site', url: 'https://bryantpark.org/', kind: 'official' },
      { label: 'MTA New York City Transit', url: 'https://new.mta.info/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'sao-paulo-consolacao': {
    hotspotId: 'sao-paulo-consolacao',
    overview:
      'Consolação is a central São Paulo district whose main axis, Avenida Paulista, is a broad tree-lined avenue lined with museums, cultural centres, banks and long stretches of sidewalk. Consolação metro station sits where the Green and Yellow lines meet underground.',
    selectionReason:
      'A long, walkable avenue at the heart of South America’s largest city, with a direct two-line metro connection and a regular Sunday open-street programme.',
    accessNotes: [
      'Avenida Paulista is closed to cars on many Sundays and public holidays for Paulista Aberta, when the roadway becomes a pedestrian and cycling space.',
      'Museums along the avenue usually close on Mondays; check individual sites before planning a culture stop.',
      'Side streets drop steeply away from the avenue, so a short map distance can involve stairs or a long block.',
    ],
    transitNotes: [
      'São Paulo Metro Line 2 (Green) stops at Consolação, with an underground connection to Line 4 (Yellow) at Paulista.',
      'SPTrans buses run along and across Avenida Paulista; the metro is usually the simpler option during rush hour.',
    ],
    localPlayNotes: [
      'Keep the phone close and use it with the same awareness you would in any dense central district, especially after dark.',
      'Summer afternoons bring heavy showers; shop entrances and metro concourses are useful shelter.',
      'The avenue is long, so pick a segment near a station rather than trying to walk the whole thing.',
    ],
    eventNotes: [
      'São Paulo uses UTC-3 and has not observed daylight saving since 2019, so its local event clock stays fixed while North American clocks shift.',
      'Check the official schedule for event dates; the Sunday open street is a city programme, not a Pokémon GO event.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow lists community groups only when an admin has submitted a public invite.',
    ],
    nearbyComparison:
      'Chancay, the other South American spot in PokeNow, is a small coastal town two hours behind São Paulo and documented far less; Consolação is a metropolitan corridor with metro access and a much larger public footprint.',
    limitationsNote:
      'No public Gym or PokéStop dataset exists, and personal safety conditions vary block by block; PokeNow does not provide live crime or crowd data.',
    sources: [
      { label: 'São Paulo Metro', url: 'https://www.metro.sp.gov.br/', kind: 'transit' },
      { label: 'São Paulo city government', url: 'https://www.prefeitura.sp.gov.br/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'seville-setas': {
    hotspotId: 'seville-setas',
    overview:
      'Setas de Sevilla, also called Metropol Parasol, is a large timber canopy over Plaza de la Encarnación in the historic centre. The plaza below is public and shaded in places, while the rooftop walkway is ticketed and offers a view across the old town.',
    selectionReason:
      'A central landmark in a compact, pedestrian-heavy historic centre, in a city that hosted Pokémon GO Safari Zone: Seville in 2022.',
    accessNotes: [
      'Plaza de la Encarnación is free and open; the rooftop walkway has separate tickets and opening hours.',
      'The historic lanes around the Setas are uneven and sometimes narrow; watch for steps and delivery vehicles.',
      'July and August afternoons are extremely hot, so the shaded plaza and indoor market are more comfortable than the open street.',
    ],
    transitNotes: [
      'TUSSAM buses serve the historic centre and the nearby Avenida de la Constitución corridor.',
      'The Metrocentro tram runs through the centre, and Seville Santa Justa station connects to the AVE high-speed network.',
    ],
    localPlayNotes: [
      'Shift longer walks to the morning or evening and carry water during the summer.',
      'Phone screens can overheat in direct sun; use shade under the canopy or step into a shop.',
      'The centre is busy with visitors, so keep bags zipped and avoid blocking narrow passages.',
    ],
    eventNotes: [
      'Seville hosted Pokémon GO Safari Zone: Seville in May 2022 at Parque del Alamillo; the Setas themselves are not the Safari Zone venue.',
      'Spain follows CET/CEST, and local-time events run on the same clock as Zaragoza even though the two cities have different summer heat.',
    ],
    communityNotes: [
      'Campfire is the official way to find nearby raids; PokeNow’s directory is a reviewed, opt-in list rather than a complete map of local groups.',
    ],
    nearbyComparison:
      'Zaragoza shares the Spanish clock but is an inland Aragonese city built around a tram spine; Seville’s centre is denser, hotter in summer and more heavily pedestrianized.',
    limitationsNote:
      'Rooftop hours and ticket rules change; PokeNow does not publish in-game Gym or PokéStop locations and cannot verify crowd levels.',
    sources: [
      { label: 'Setas de Sevilla official site', url: 'https://setasdesevilla.com/', kind: 'official' },
      { label: 'TUSSAM Seville buses', url: 'https://www.tussam.es/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  zaragoza: {
    hotspotId: 'zaragoza',
    overview:
      'Zaragoza’s centre spreads from Plaza del Pilar along the Ebro to Plaza España and the Aljafería, with arcaded streets and a large riverside park. The city’s single tram line links the main squares, the university area and Parque Grande José Antonio Labordeta.',
    selectionReason:
      'A compact regional capital with one easy-to-understand tram spine, useful for players who want a walkable Spanish city without Madrid’s scale.',
    accessNotes: [
      'Plaza del Pilar and the riverside paths are public; the basilica and the Aljafería keep separate visitor hours and dress rules.',
      'The centre is flat and walkable, but the tram is useful for reaching Parque Grande at the southern end.',
      'The cierzo wind can be strong and cold in winter and spring, even on clear days.',
    ],
    transitNotes: [
      'Zaragoza Tram Line 1 stops at Plaza España, Plaza Paraíso and Parque Grande, covering the main central stretch.',
      'Zaragoza Delicias station connects to AVE and regional trains; local buses fill the gaps away from the tram.',
    ],
    localPlayNotes: [
      'The tapas streets around El Tubo are busiest in the evening, when the city walks and dines late.',
      'Summer afternoons are hot and dry; the arcades and riverside trees provide the best shade.',
      'The tram is frequent but can be crowded at university hours; allow extra time.',
    ],
    eventNotes: [
      'Zaragoza uses the same CET/CEST clock as Seville, so Spanish local-time events begin together in both cities.',
      'Check the official event feed for special weeks; the tram schedule is independent of Pokémon GO events.',
    ],
    communityNotes: [
      'Campfire is the official raid map; PokeNow’s community list is small and opt-in, so absence of a listing does not mean no local group exists.',
    ],
    nearbyComparison:
      'Seville and Zaragoza share a time zone, but Seville’s historic core is denser and hotter, while Zaragoza is more open, river-facing and organized around a single tram line.',
    limitationsNote:
      'PokeNow does not publish Gym or PokéStop counts, and venue hours around the basilica and Aljafería vary by season.',
    sources: [
      { label: 'Zaragoza Tram', url: 'https://www.tranviasdezaragoza.es/', kind: 'transit' },
      { label: 'Zaragoza city council', url: 'https://www.zaragoza.es/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  budapest: {
    hotspotId: 'budapest',
    overview:
      'Margaret Island is a long Danube park between Margaret Bridge and Árpád Bridge, with car-free paths, lawns, a musical fountain and the ruins of a medieval monastery. It is a green escape in the middle of Budapest rather than a dense urban square.',
    selectionReason:
      'A large, flat, car-free park reachable from both Buda and Pest by tram and bus, which makes it unusually easy to combine with a city visit.',
    accessNotes: [
      'The island’s paths and gardens are public; the Palatinus baths and some pools are ticketed and seasonal.',
      'Private cars are largely excluded, but service vehicles and buses still use the main road.',
      'The musical fountain and some facilities operate seasonally; check before making them the reason for a trip.',
    ],
    transitNotes: [
      'BKK trams 4 and 6 stop at both ends of Margaret Bridge, a short walk from the island.',
      'Bus 26 crosses the island and links it to the Pest and Buda sides.',
    ],
    localPlayNotes: [
      'The island is exposed to river wind; a layer helps in the evening even after a warm day.',
      'Summer mosquitoes are common near the water and trees; plan accordingly.',
      'Paths are shared with runners and cyclists, so step aside before stopping.',
    ],
    eventNotes: [
      'Budapest follows CET/CEST, the same clock as Spain, although it lies further east geographically.',
      'Large city events can close parts of the island or the bridge; check local notices.',
    ],
    communityNotes: [
      'Campfire is the official place to find raids; PokeNow’s directory only shows communities that submitted a public invite.',
    ],
    nearbyComparison:
      'Seville and Zaragoza share Budapest’s clock, but Margaret Island is a river park with car-free loops, while the Spanish spots are plaza-and-street environments.',
    limitationsNote:
      'Seasonal facilities, bridge works and event closures are not tracked; PokeNow does not publish in-game Gym or PokéStop data.',
    sources: [
      { label: 'BKK Budapest transport', url: 'https://bkk.hu/en/', kind: 'transit' },
      { label: 'Budapest city portal', url: 'https://budapest.hu/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'dubai-marina': {
    hotspotId: 'dubai-marina',
    overview:
      'Dubai Marina is a canal-side district of towers, bridges and boat docks, with a public promenade known as Dubai Marina Walk that follows the water. The walk connects inland streets to the beachfront at Jumeirah Beach Residence.',
    selectionReason:
      'A long, lit waterfront promenade served by both the Dubai Tram and the Red Line, practical after dark in a city where daytime heat dominates.',
    accessNotes: [
      'The promenade is free and open, but beach clubs, pools and some terraces are private.',
      'Dress respectfully in public areas and check Ramadan hours for cafes and attractions.',
      'Summer daytime heat is extreme; walking is far more comfortable after sunset or in the cooler months.',
    ],
    transitNotes: [
      'Dubai Tram stops along the marina connect the promenade with the beach and the metro.',
      'The Red Line serves Sobha Realty and DMCC stations, a short walk or tram ride from the water.',
    ],
    localPlayNotes: [
      'Keep water with you; the humidity can make the heat feel worse than the temperature suggests.',
      'The promenade is busy with runners, scooters and strollers after dark; keep to one side.',
      'Indoor malls and metro stations provide reliable air-conditioned breaks.',
    ],
    eventNotes: [
      'Dubai uses UTC+4 all year and does not observe daylight saving, so its local event clock stays fixed while European clocks shift.',
      'Evening events are more practical than afternoon ones for most of the year.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s community directory is opt-in and does not claim to represent every Dubai group.',
    ],
    nearbyComparison:
      'Singapore is the other hot-weather waterfront in PokeNow, but it sits at UTC+8 and is tropical rather than desert; Dubai’s season is inverted, with comfortable winters and punishing summers.',
    limitationsNote:
      'PokeNow does not track beach-club access, construction or in-game activity; no official Gym or PokéStop data is published.',
    sources: [
      { label: 'Dubai Roads and Transport Authority', url: 'https://www.rta.ae/', kind: 'transit' },
      { label: 'Visit Dubai', url: 'https://www.visitdubai.com/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'singapore-marina-bay': {
    hotspotId: 'singapore-marina-bay',
    overview:
      'Marina Bay is a saltwater inlet ringed by a continuous waterfront promenade, the Marina Bay Sands complex, the Merlion and Gardens by the Bay. Bayfront MRT station sits beneath the area and connects the Circle and Downtown lines.',
    selectionReason:
      'A compact waterfront with covered walkways and evening light shows, in a city that hosted Pokémon GO Safari Zone: Singapore at Gardens by the Bay in 2022.',
    accessNotes: [
      'The promenade is public; Gardens by the Bay’s conservatories and some attractions are ticketed.',
      'The evening light shows draw crowds; arrive early or watch from a less central stretch of the bay.',
      'Afternoon thunderstorms are sudden and heavy; covered walkways and mall concourses are useful shelter.',
    ],
    transitNotes: [
      'Bayfront MRT station serves the Circle and Downtown lines and opens directly into the Marina Bay area.',
      'Marina Bay MRT station adds the North-South and Thomson-East Coast lines a short walk away.',
    ],
    localPlayNotes: [
      'Heat and humidity are constant; carry water and take breaks in air-conditioned spaces.',
      'The bay is brightest after sunset, when the skyline and light shows are the main draw.',
      'Keep to the promenade edge and watch for cyclists and e-scooters.',
    ],
    eventNotes: [
      'Singapore uses UTC+8 all year and does not observe daylight saving, so its local event clock is stable.',
      'Safari Zone: Singapore was held at Gardens by the Bay; check official announcements for any future venue changes.',
    ],
    communityNotes: [
      'Campfire is the official way to find nearby raids; PokeNow’s directory lists only reviewed, opt-in communities.',
    ],
    nearbyComparison:
      'Taipei shares UTC+8, but Singapore’s play is a tropical waterfront with covered links, while Taipei’s is an underground rail hub with GPS drift.',
    limitationsNote:
      'Ticketed attractions and light-show schedules change; PokeNow does not publish Gym or PokéStop locations or live crowd data.',
    sources: [
      { label: 'Singapore Land Transport Authority', url: 'https://www.lta.gov.sg/', kind: 'transit' },
      { label: 'Visit Singapore', url: 'https://www.visitsingapore.com/', kind: 'civic' },
      { label: 'Gardens by the Bay', url: 'https://www.gardensbythebay.com.sg/', kind: 'official' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'taipei-main-station': {
    hotspotId: 'taipei-main-station',
    overview:
      'Taipei Main Station is the city’s principal rail hub, where Taipei Metro, Taiwan Railways, high-speed rail and the Taoyuan Airport MRT meet. A network of underground malls and walkways spreads beneath the surrounding blocks.',
    selectionReason:
      'A genuine multi-modal interchange with shelter from heat and rain, useful for players with time between trains rather than a destination park.',
    accessNotes: [
      'The station halls are busy at commute hours; allow extra time to move between platforms and exits.',
      'Underground malls and some exits close earlier than the station itself; check the last train and exit times.',
      'Lockers and waiting areas are available, but they fill up on holidays.',
    ],
    transitNotes: [
      'Taipei Metro Red and Blue lines serve Taipei Main Station.',
      'Taiwan Railways, Taiwan High Speed Rail and the Taoyuan Airport MRT all connect here.',
    ],
    localPlayNotes: [
      'GPS accuracy can drift underground; step outside to an open exit before relying on the map.',
      'Summer heat and typhoon-season rain make the underground network attractive, but surface landmarks are easier to navigate.',
      'The station is a major pedestrian interchange; stop to one side before checking the phone.',
    ],
    eventNotes: [
      'Taipei uses UTC+8 all year and does not observe daylight saving, matching Singapore’s clock.',
      'Check the official feed for event dates; station crowding is driven by commuters more than by Pokémon GO.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s directory is an opt-in list and may not include every local group.',
    ],
    nearbyComparison:
      'Singapore shares the same UTC+8 clock, but it is a tropical waterfront, while Taipei is a subtropical rail hub whose best shelter is underground.',
    limitationsNote:
      'Indoor GPS drift and changing mall hours affect play; PokeNow does not publish Gym or PokéStop data.',
    sources: [
      { label: 'Taipei Metro', url: 'https://english.metro.taipei/', kind: 'transit' },
      { label: 'Taipei Travel', url: 'https://www.travel.taipei/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'seoul-city-hall': {
    hotspotId: 'seoul-city-hall',
    overview:
      'Seoul Plaza is the oval lawn in front of Seoul City Hall, beside Deoksugung Palace and the old city hall building. The surrounding downtown streets connect offices, museums and subway entrances in a compact civic core.',
    selectionReason:
      'Directly served by City Hall Station on Lines 1 and 2, one of Seoul’s busiest interchanges, with a public plaza that is easy to find.',
    accessNotes: [
      'The plaza is public, but the central lawn is sometimes fenced for city events, festivals or the seasonal ice rink.',
      'Deoksugung Palace keeps separate opening hours and charges admission for parts of the grounds.',
      'Winter is cold and windy; summer brings monsoon rain and high humidity.',
    ],
    transitNotes: [
      'Seoul Subway Line 1 and Line 2 both stop at City Hall Station.',
      'The area is walkable to Gwanghwamun and Jongno, with many bus routes on the surrounding avenues.',
    ],
    localPlayNotes: [
      'The plaza is a civic gathering space; check for events before planning a quiet session.',
      'Summer heat and winter cold are both sharper than the mild spring and autumn.',
      'Cross at signalized intersections; the wide roads around City Hall carry fast traffic.',
    ],
    eventNotes: [
      'Seoul uses UTC+9 all year and does not observe daylight saving, so it shares a clock with Tokyo, Osaka and Nagoya.',
      'City events can take over the plaza; the official event feed covers Pokémon GO, not municipal bookings.',
    ],
    communityNotes: [
      'Campfire is the official place to find raids; PokeNow’s community directory is reviewed and opt-in.',
    ],
    nearbyComparison:
      'Tokyo, Osaka and Nagoya share Seoul’s UTC+9 clock; Seoul’s spot is a civic plaza at a subway interchange, while the Japanese spots are parks or rail-and-park districts.',
    limitationsNote:
      'Plaza events and palace hours vary; PokeNow does not measure in-game activity or publish Gym locations.',
    sources: [
      { label: 'Seoul official English site', url: 'https://english.seoul.go.kr/', kind: 'civic' },
      { label: 'Seoul Metro', url: 'https://www.seoulmetro.co.kr/en/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'osaka-tennoji': {
    hotspotId: 'osaka-tennoji',
    overview:
      'Tennoji is a major transport and park district in southern Osaka, anchored by Tennoji Park (Tenshiba), Tennoji Zoo and the Abeno Harukas tower. JR West, Osaka Metro and Kintetsu lines converge on the area.',
    selectionReason:
      'A real interchange where regional and local lines meet, with a public park immediately next to the station.',
    accessNotes: [
      'Tennoji Park is free and open; the zoo, greenhouse and some gardens are ticketed.',
      'The park has open lawns, paths and shaded areas, but event days can close sections.',
      'Abeno Harukas has an observatory and shops, useful for a break from rain or heat.',
    ],
    transitNotes: [
      'JR West’s Osaka Loop, Hanwa and Yamatoji lines serve Tennoji Station.',
      'Osaka Metro’s Midosuji and Tanimachi lines stop here; Kintetsu trains use Osaka Abenobashi, a short walk away.',
    ],
    localPlayNotes: [
      'Summer is hot and humid; the park’s trees help, but water and breaks still matter.',
      'The station is busy at commute hours, so move away from the gates before stopping.',
      'The park and zoo are family areas; keep noise and phone use considerate.',
    ],
    eventNotes: [
      'Osaka hosted Pokémon GO Fest in 2023 and 2025 at Expo ’70 Commemorative Park, not at Tennoji; check the venue before travelling.',
      'Osaka uses UTC+9 all year and shares the clock with Tokyo, Nagoya and Seoul.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s directory is an opt-in list of reviewed groups.',
    ],
    nearbyComparison:
      'Nagoya’s Tsurumai is also a park outside a rail station, but Osaka’s Tennoji combines a larger park, a zoo and three rail operators in one district.',
    limitationsNote:
      'Park and zoo hours change; PokeNow does not publish Gym or PokéStop locations and does not track event-day closures.',
    sources: [
      { label: 'Osaka Metro', url: 'https://www.osakametro.co.jp/en/', kind: 'transit' },
      { label: 'Osaka Info', url: 'https://osaka-info.jp/en/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'nagoya-tsurumai': {
    hotspotId: 'nagoya-tsurumai',
    overview:
      'Tsuruma Park is a public park in central Nagoya, with a circular fountain plaza, cherry trees, a library and broad paths. Tsurumai Station is directly outside, served by the JR Chuo Line and the municipal subway.',
    selectionReason:
      'A public park immediately outside a rail interchange, long known in Japan’s Pokémon GO community because its central circular plaza is often compared to a Poké Ball from above.',
    accessNotes: [
      'The park is free and open, with no ticket for the main paths and lawns.',
      'Cherry-blossom season brings heavy crowds and temporary food stalls; outside that period it is calmer.',
      'The fountain plaza is a natural meeting point, but it is also used for local events.',
    ],
    transitNotes: [
      'JR Chuo Line and Nagoya Municipal Subway Tsurumai Line both stop at Tsurumai Station.',
      'Nagoya’s bus network fills in the surrounding neighbourhoods; the station is the simplest reference.',
    ],
    localPlayNotes: [
      'Summer is hot and humid, and the park’s open plaza has limited shade at midday.',
      'Spring blossom weekends are crowded; visit early or on a weekday for more space.',
      'The park is a public family space; avoid blocking paths with groups.',
    ],
    eventNotes: [
      'Nagoya uses UTC+9 all year and shares the clock with Tokyo, Osaka and Seoul.',
      'Check the official feed for event dates; the park’s own events are separate from Pokémon GO.',
    ],
    communityNotes: [
      'Campfire is the official place to find nearby raids; PokeNow’s directory only lists groups that opted in.',
    ],
    nearbyComparison:
      'Osaka’s Tennoji is a larger park-and-transport district, while Tsuruma is a single compact park with a fountain at its centre and a two-line station at its edge.',
    limitationsNote:
      'Seasonal crowds and park events change access; PokeNow does not publish in-game Gym or PokéStop data.',
    sources: [
      { label: 'Nagoya City Transportation Bureau (Japanese)', url: 'https://www.kotsu.city.nagoya.jp/', kind: 'transit' },
      { label: 'Nagoya Info', url: 'https://www.nagoya-info.jp/en/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'tokyo-harajuku': {
    hotspotId: 'tokyo-harajuku',
    overview:
      'Harajuku is the area around JR Harajuku Station, where Yoyogi Park, the Meiji Jingu shrine grounds and the Omotesando avenue meet. Meiji-jingumae Station adds Chiyoda and Fukutoshin line access a short walk away.',
    selectionReason:
      'A cluster of public park paths and broad avenues next to one of Tokyo’s busiest rail lines, with enough space to walk without entering ticketed attractions.',
    accessNotes: [
      'Yoyogi Park is free and open; the Meiji Jingu shrine grounds have seasonal opening hours and their own etiquette.',
      'Takeshita Street is narrow and extremely crowded on weekends; use the parallel streets or Omotesando for movement.',
      'Shrine grounds are a place of worship, not a play area; keep voices low and follow signage.',
    ],
    transitNotes: [
      'JR Yamanote Line stops at Harajuku Station.',
      'Tokyo Metro Chiyoda and Fukutoshin lines stop at Meiji-jingumae Station.',
    ],
    localPlayNotes: [
      'Weekends are much busier than weekdays, especially around Takeshita Street and the park entrances.',
      'Summer heat and humidity are significant; the park’s trees help but do not replace water and breaks.',
      'The shrine and park are separate spaces with different rules; do not carry bulky play gear into shrine buildings.',
    ],
    eventNotes: [
      'Tokyo uses UTC+9 all year and shares the clock with Seoul, Osaka and Nagoya.',
      'Check the official feed for event dates; shrine ceremonies and park events can change access.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s directory is reviewed and opt-in, not a complete city list.',
    ],
    nearbyComparison:
      'Osaka’s Tennoji and Nagoya’s Tsurumai are park-and-station spots; Harajuku adds a major shrine and a fashion district, so the mix of quiet and crowded space is different.',
    limitationsNote:
      'Shrine hours, park rules and crowd levels change; PokeNow does not publish Gym or PokéStop locations.',
    sources: [
      { label: 'JR East', url: 'https://www.jreast.co.jp/e/', kind: 'transit' },
      { label: 'Tokyo Metropolitan Parks', url: 'https://www.tokyo-park.or.jp/', kind: 'civic' },
      { label: 'Meiji Jingu', url: 'https://www.meijijingu.or.jp/en/', kind: 'official' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'sydney-circular-quay': {
    hotspotId: 'sydney-circular-quay',
    overview:
      'Circular Quay is the ferry and rail hub on Sydney Harbour, set between the Rocks, the Opera House forecourt and the Royal Botanic Garden. City Circle trains, ferries and light rail all meet at the quay.',
    selectionReason:
      'A harbourfront interchange with open walkways and gardens, reachable by several transport modes and usable in any season.',
    accessNotes: [
      'The quay and Opera House forecourt are public; the Botanic Garden has opening hours and closes overnight.',
      'New Year’s Eve and major harbour events bring fencing, crowd limits and transport changes.',
      'Summer sun is strong; the harbour has little shade at midday.',
    ],
    transitNotes: [
      'Sydney Trains’ City Circle serves Circular Quay station.',
      'Sydney Ferries and L2/L3 light rail also stop at the quay, making it a genuine multi-modal hub.',
    ],
    localPlayNotes: [
      'Harbour wind and sun can be deceptive; a hat and water are useful even on mild days.',
      'The walk from the quay to the Opera House and gardens is flat, but crowds are heavy around ferry arrivals.',
      'Keep clear of ferry barriers and cyclist paths when stopping to play.',
    ],
    eventNotes: [
      'Sydney observes Australian Eastern Standard Time (UTC+10) and daylight saving (UTC+11), opposite the Northern Hemisphere’s DST calendar.',
      'In December, Sydney’s local clock runs well ahead of Europe and the Americas, so local-time events here finish before those regions start.',
    ],
    communityNotes: [
      'Campfire is the official place to find nearby raids; PokeNow’s directory is an opt-in list of reviewed groups.',
    ],
    nearbyComparison:
      'Auckland is two hours ahead of Sydney in the southern summer and is PokeNow’s earliest time zone; Sydney is the next major harbour city to see a local-time event begin.',
    limitationsNote:
      'Event-day crowding and garden hours vary; PokeNow does not publish in-game Gym or PokéStop data.',
    sources: [
      { label: 'Transport for NSW', url: 'https://transportnsw.info/', kind: 'transit' },
      { label: 'Royal Botanic Garden Sydney', url: 'https://www.botanicgardens.org.au/', kind: 'official' },
      { label: 'Sydney Opera House', url: 'https://www.sydneyoperahouse.com/', kind: 'official' },
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'auckland-aotea-square': {
    hotspotId: 'auckland-aotea-square',
    overview:
      'Aotea Square is the paved civic square off Queen Street in central Auckland, beside the Auckland Town Hall and the Aotea Centre. It is used for concerts, markets and public gatherings rather than as a green park.',
    selectionReason:
      'A flat, central public space connected to Auckland’s bus network and a short walk from the Britomart rail terminus.',
    accessNotes: [
      'The square is public, but scheduled events can close or fence parts of it.',
      'The surrounding Queen Street area is busy with buses and pedestrians; cross at marked crossings.',
      'Auckland weather changes quickly; a rain layer is useful even on a promising morning.',
    ],
    transitNotes: [
      'Auckland Transport buses run along Queen Street and nearby roads.',
      'Britomart/Waitematā station is a short walk away, connecting the rail network.',
    ],
    localPlayNotes: [
      'The square is a meeting point and event venue, so check what is booked before relying on it as open space.',
      'Summer sun is strong and shade is limited on the paving.',
      'The area is central and well lit, but normal city awareness applies after dark.',
    ],
    eventNotes: [
      'Auckland observes NZST (UTC+12) and NZDT (UTC+13), making it the earliest major time zone in PokeNow’s list.',
      'Local-time events here begin before those in Sydney, Asia, Europe and the Americas.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s directory lists only communities that submitted a public invite.',
    ],
    nearbyComparison:
      'Auckland is the first major city in PokeNow to reach a local event time; Sydney follows two hours later in the southern summer, and Asia follows several hours after that.',
    limitationsNote:
      'Event bookings and square closures vary; PokeNow does not publish Gym or PokéStop locations.',
    sources: [
      { label: 'Auckland Transport', url: 'https://at.govt.nz/', kind: 'transit' },
      { label: 'Auckland Live', url: 'https://www.aucklandlive.co.nz/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  chancay: {
    hotspotId: 'chancay',
    overview:
      'Chancay is a coastal district north of Lima, built around an octagonal Plaza de Armas with a church, palms and low surrounding buildings. The town’s economy has long been tied to fishing and the port.',
    selectionReason:
      'Included for time-zone coverage and for existing PokeNow users on the central Peruvian coast; it is not presented as a major Pokémon GO destination.',
    accessNotes: [
      'The Plaza de Armas is public; the port and industrial areas are restricted.',
      'The coastal road and town centre are walkable, but pavements are uneven in places.',
      'Coastal fog and drizzle are common in winter; sun protection matters in summer.',
    ],
    transitNotes: [
      'Intercity buses and combis connect Chancay with Lima; the journey is road-only.',
      'There is no metro or rail service in the town, so allow for traffic on the Panamericana.',
    ],
    localPlayNotes: [
      'Peru uses UTC-5 all year and does not observe daylight saving.',
      'Keep valuables out of sight in busy transport areas and use normal city awareness.',
      'The coastal climate is mild but humid; phone overheating is less of an issue than in the desert.',
    ],
    eventNotes: [
      'Local-time events follow Peru’s fixed UTC-5 clock, which differs from New York’s daylight-saving schedule for part of the year.',
      'Check the official feed for dates; PokeNow cannot confirm local event organisation here.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s community directory has no verified Chancay listing at this time.',
    ],
    nearbyComparison:
      'São Paulo is two hours ahead of Chancay and has a metro-backed central corridor; Chancay is a small coastal town with road access and far less public documentation.',
    limitationsNote:
      'Verifiable public English-language Pokémon GO documentation for Chancay is limited. PokeNow keeps the spot accessible for existing users and time-zone coverage (UTC-5, no DST) but excludes it from search indexing until stronger local documentation is verified.',
    sources: [
      { label: 'Peru Ministry of Foreign Trade and Tourism', url: 'https://www.gob.pe/mincetur', kind: 'civic' },
      { label: 'Peru Travel', url: 'https://www.peru.travel/', kind: 'civic' },
    ],
    lastVerified: VERIFIED,
    indexable: false,
  },

  larissa: {
    hotspotId: 'larissa',
    overview:
      'Larissa is the capital of Thessaly in central Greece, centred on Central Square (Kentriki Plateia, also called Mayor Sapkas Square). Pedestrian shopping streets radiate from the square, and the railway station lies west of the centre.',
    selectionReason:
      'Included for time-zone coverage and for existing PokeNow users in central Greece; it is not presented as a major Pokémon GO destination.',
    accessNotes: [
      'Central Square and the surrounding pedestrian streets are public and flat.',
      'The railway station is west of the centre, a walkable distance but across busy roads.',
      'Summer afternoons are hot; cafes and shaded arcades are the practical break points.',
    ],
    transitNotes: [
      'Astiko KTEL city buses serve the centre and surrounding neighbourhoods.',
      'Larissa railway station connects to regional and intercity trains; the walk to the square is straightforward but exposed.',
    ],
    localPlayNotes: [
      'Greece observes Eastern European Time (UTC+2) and daylight saving (UTC+3).',
      'The city walks and dines late; evenings are livelier than midday in summer.',
      'Use normal city awareness around the station and the market streets.',
    ],
    eventNotes: [
      'Larissa shares Spain’s daylight-saving calendar but runs one hour ahead of it in both winter and summer.',
      'Check the official feed for dates; PokeNow cannot confirm local event organisation here.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s community directory has no verified Larissa listing at this time.',
    ],
    nearbyComparison:
      'İzmir is PokeNow’s other eastern Mediterranean spot; it keeps UTC+3 all year, so it matches Larissa in summer but runs one hour ahead in winter.',
    limitationsNote:
      'Verifiable public English-language Pokémon GO documentation for Larissa is limited. PokeNow keeps the spot accessible for existing users and time-zone coverage (Europe/Athens) but excludes it from search indexing until stronger local documentation is verified.',
    sources: [
      { label: 'Larissa municipality', url: 'https://www.larissa-dimos.gr/', kind: 'civic' },
      { label: 'Visit Greece', url: 'https://www.visitgreece.gr/', kind: 'civic' },
    ],
    lastVerified: VERIFIED,
    indexable: false,
  },

  'izmir-bornova': {
    hotspotId: 'izmir-bornova',
    overview:
      'Bornova is a northeastern district of İzmir, home to Ege University and a busy commercial centre around Bornova Metro station. Student streets, cafes and residential blocks mix with the metro interchange.',
    selectionReason:
      'Included for time-zone coverage and for existing PokeNow users in the İzmir area; it is not presented as a major Pokémon GO destination.',
    accessNotes: [
      'The metro station and surrounding streets are public; the university campus has its own access rules.',
      'The district is hilly in places, so a short map distance can involve a slope.',
      'Summer heat is significant; evenings are more comfortable for walking.',
    ],
    transitNotes: [
      'İzmir Metro Line M1 stops at Bornova, linking the district to the city centre.',
      'ESHOT buses serve the surrounding neighbourhoods and the university area.',
    ],
    localPlayNotes: [
      'Turkey uses UTC+3 all year and does not observe daylight saving.',
      'The district is busy with students during term time and quieter in summer.',
      'Use normal city awareness around the metro exits and market streets.',
    ],
    eventNotes: [
      'Bornova’s fixed UTC+3 clock matches Larissa in summer but runs one hour ahead of Greece in winter.',
      'Check the official feed for dates; PokeNow cannot confirm local event organisation here.',
    ],
    communityNotes: [
      'Campfire is the official raid-finding tool; PokeNow’s community directory has no verified Bornova listing at this time.',
    ],
    nearbyComparison:
      'Larissa is the nearest PokeNow spot in the same broad region; both are regional cities with limited documentation, but their winter clocks differ by one hour.',
    limitationsNote:
      'Verifiable public English-language Pokémon GO documentation for Bornova is limited. PokeNow keeps the spot accessible for existing users and time-zone coverage (UTC+3, no DST) but excludes it from search indexing until stronger local documentation is verified.',
    sources: [
      { label: 'İzmir Metro', url: 'https://www.izmirmetro.com.tr/', kind: 'transit' },
      { label: 'İzmir Metropolitan Municipality', url: 'https://www.izmir.bel.tr/', kind: 'civic' },
      { label: 'ESHOT buses', url: 'https://www.eshot.gov.tr/', kind: 'transit' },
    ],
    lastVerified: VERIFIED,
    indexable: false,
  },
};

/** Editorial profile for a hotspot id, or undefined when none exists. */
export function getHotspotContent(hotspotId: string): HotspotEditorialContent | undefined {
  return HOTSPOT_CONTENT[hotspotId];
}
