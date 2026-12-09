# PokeNow Content Sources

Verification date for every profile and guide on this page: **2026-12-09**.

This register documents the editorial content in `src/data/hotspotContent.ts` and
`src/data/guides.ts`. It exists so a reviewer can re-check every factual claim and
every external link without reading the TypeScript.

## Editorial standards

1. **Only public, checkable facts.** A profile may describe a park, station, street,
   venue policy, transit route or time zone. It must not claim Gym counts, PokéStop
   counts, spawn rates, lobby sizes or “usual” player numbers; no public dataset
   supports those claims.
2. **No invented visits.** Write in neutral third person. Do not write “I visited”,
   “we played here” or invented local anecdotes.
3. **No spoofing or cheat endorsement.** Never link a GPS-spoofing, modified-client,
   account-trading or bot site. The cooldown material is an unofficial planning
   estimate, not travel advice and not permission to break the game’s rules.
4. **Official sources first.** Prefer the game operator, the transit agency, the
   municipality, or the park/venue itself. Community calendars (Leek Duck,
   ScrapedDuck) are labelled unofficial and used only for schedule context.
5. **Time zones are IANA names.** Do not hard-code UTC offsets in prose or data;
   daylight saving is resolved by the browser’s time-zone database.
6. **Indexing is earned.** A spot is `indexable: true` only when its public
   documentation supports a useful English profile. The three `indexable: false`
   spots stay reachable for existing users and time-zone coverage but are omitted
   from search indexing and `sitemap.xml`.
7. **No copyrighted assets.** Profiles reference places and names only; they never
   embed the event feed’s artwork or franchise logos.
8. **Re-verify before changing the date.** `lastVerified` moves forward only after
   every URL in that row has been opened and the prose still matches.

## Hotspot register

All rows use `lastVerified: '2026-12-09'`. “Indexable” is the value of
`indexable` in `hotspotContent.ts`.

| # | Hotspot id | Place | Time zone | Indexable | Sources |
|---:|---|---|---|---|---|
| 1 | `pier-39` | San Francisco, Pier 39 | `America/Los_Angeles` | yes | https://www.pier39.com/ · https://www.sfmta.com/routes/f-market-wharves · https://pokemongo.com/news |
| 2 | `rose-bowl` | Pasadena, Rose Bowl Stadium | `America/Los_Angeles` | yes | https://www.rosebowlstadium.com/ · https://www.metro.net/ · https://pokemongo.com/news |
| 3 | `new-york-midtown` | New York, Bryant Park | `America/New_York` | yes | https://bryantpark.org/ · https://new.mta.info/ · https://pokemongo.com/news |
| 4 | `sao-paulo-consolacao` | São Paulo, Consolação / Avenida Paulista | `America/Sao_Paulo` | yes | https://www.metro.sp.gov.br/ · https://www.prefeitura.sp.gov.br/ · https://pokemongo.com/news |
| 5 | `seville-setas` | Seville, Setas de Sevilla | `Europe/Madrid` | yes | https://setasdesevilla.com/ · https://www.tussam.es/ · https://pokemongo.com/news |
| 6 | `zaragoza` | Zaragoza, city centre | `Europe/Madrid` | yes | https://www.tranviasdezaragoza.es/ · https://www.zaragoza.es/ · https://pokemongo.com/news |
| 7 | `budapest` | Budapest, Margaret Island | `Europe/Budapest` | yes | https://bkk.hu/en/ · https://budapest.hu/ · https://pokemongo.com/news |
| 8 | `dubai-marina` | Dubai, Dubai Marina | `Asia/Dubai` | yes | https://www.rta.ae/ · https://www.visitdubai.com/ · https://pokemongo.com/news |
| 9 | `singapore-marina-bay` | Singapore, Marina Bay | `Asia/Singapore` | yes | https://www.lta.gov.sg/ · https://www.visitsingapore.com/ · https://www.gardensbythebay.com.sg/ · https://pokemongo.com/news |
| 10 | `taipei-main-station` | Taipei, Taipei Main Station | `Asia/Taipei` | yes | https://english.metro.taipei/ · https://www.travel.taipei/ · https://pokemongo.com/news |
| 11 | `seoul-city-hall` | Seoul, City Hall / Seoul Plaza | `Asia/Seoul` | yes | https://english.seoul.go.kr/ · https://www.seoulmetro.co.kr/en/ · https://pokemongo.com/news |
| 12 | `osaka-tennoji` | Osaka, Tennoji | `Asia/Tokyo` | yes | https://www.osakametro.co.jp/en/ · https://osaka-info.jp/en/ · https://pokemongo.com/news |
| 13 | `nagoya-tsurumai` | Nagoya, Tsuruma Park | `Asia/Tokyo` | yes | https://www.kotsu.city.nagoya.jp/ · https://www.nagoya-info.jp/en/ · https://pokemongo.com/news |
| 14 | `tokyo-harajuku` | Tokyo, Harajuku / Yoyogi Park | `Asia/Tokyo` | yes | https://www.jreast.co.jp/e/ · https://www.tokyo-park.or.jp/ · https://www.meijijingu.or.jp/en/ · https://pokemongo.com/news |
| 15 | `sydney-circular-quay` | Sydney, Circular Quay | `Australia/Sydney` | yes | https://transportnsw.info/ · https://www.botanicgardens.org.au/ · https://www.sydneyoperahouse.com/ |
| 16 | `auckland-aotea-square` | Auckland, Aotea Square | `Pacific/Auckland` | yes | https://at.govt.nz/ · https://www.aucklandlive.co.nz/ · https://pokemongo.com/news |
| 17 | `chancay` | Chancay, Plaza de Armas | `America/Lima` | **no** | https://www.gob.pe/mincetur · https://www.peru.travel/ |
| 18 | `larissa` | Larissa, Central Square | `Europe/Athens` | **no** | https://www.larissa-dimos.gr/ · https://www.visitgreece.gr/ |
| 19 | `izmir-bornova` | İzmir, Bornova | `Europe/Istanbul` | **no** | https://www.izmirmetro.com.tr/ · https://www.izmir.bel.tr/ · https://www.eshot.gov.tr/ |

### Why the three rows are non-indexable

`chancay`, `larissa` and `izmir-bornova` are retained because they already have
users and because they widen time-zone coverage (UTC-5, UTC+2/+3 and UTC+3). Their
public English-language Pokémon GO documentation is too thin for a confident
standalone search result. The profiles therefore describe only the public place
and transit facts, state the limitation in `limitationsNote`, and carry
`indexable: false`. Promote a row only after a maintainer finds and records
stronger local documentation.

## Guide register

All guides use `lastVerified: '2026-12-09'`.

| Slug | Title | Sources |
|---|---|---|
| `find-next-raid-hour` | How to find the next Raid Hour anywhere in the world | https://pokemongo.com/news · https://pokemongolive.com/ · https://campfire.scopely.com/en/ · https://leekduck.com/events/ · https://github.com/bigfoott/ScrapedDuck |
| `global-event-time-zones` | Global event time zones and daylight saving, without the guesswork | https://pokemongo.com/news · https://www.iana.org/time-zones · https://www.timeanddate.com/time/dst/ · https://www.timeanddate.com/worldclock/ |
| `how-pokenow-recommends` | How PokeNow chooses a hotspot | https://pokemongo.com/news · https://leekduck.com/events/ · https://github.com/bigfoott/ScrapedDuck · https://campfire.scopely.com/en/ · https://github.com/Churious/pokenow |
| `local-pokemon-go-communities` | Finding a local Pokémon GO community safely | https://campfire.scopely.com/en/ · https://pokemongolive.com/ · https://pokemongo.com/news · https://www.pokemon.com/us/terms-of-use/ |
| `planning-pokemon-go-events` | Planning Raid Days, Spotlight Hours and Community Days | https://pokemongo.com/news · https://campfire.scopely.com/en/ · https://pokemongolive.com/ · https://github.com/Churious/pokenow |

## Claims that need extra care on review

These are the statements most likely to age. Re-check them first.

| Claim | Where | What to verify |
|---|---|---|
| Rose Bowl hosted Pokémon GO Tour: Los Angeles | `rose-bowl` | Official Pokémon GO news archive; venue event calendar. |
| New York City hosted Pokémon GO Fest in 2023 and 2024 | `new-york-midtown` | Official Pokémon GO news archive; note the events were at separate ticketed venues, not Bryant Park. |
| Seville hosted Safari Zone in May 2022 at Parque del Alamillo | `seville-setas` | Official Pokémon GO news archive; do not imply the Setas were the venue. |
| Singapore hosted Safari Zone at Gardens by the Bay in 2022 | `singapore-marina-bay` | Official Pokémon GO news archive; venue may differ for future events. |
| Osaka hosted GO Fest in 2023 and 2025 at Expo ’70 Commemorative Park | `osaka-tennoji` | Official Pokémon GO news archive; do not imply Tennoji was the venue. |
| Spotlight Hour moved from Tuesday to Thursday in June 2026 | `find-next-raid-hour`, `how-pokenow-recommends` | Official announcement; update both guides and `lib/scoring.ts` if the convention changes again. |
| Transit routes and station names | All transit rows | The operator’s current route page. Route numbers and stop names change. |
| Park, shrine and venue hours | Access notes | The venue’s current visitor page. Seasonal hours are common. |

## Review rules

A content review is not complete until all of these are true:

1. Every URL in the changed row opens, returns the expected page and uses `https://`.
2. No URL belongs to a spoofing, modified-client, account-trading or cheat-tool domain.
   The automated test blocks `itoolab`, `imyfone`, `mobikin`, `tuneskit`, `unictool`
   and `coolmuster`; reject any new equivalent by hand.
3. The profile contains no numeric Gym/PokéStop/player/lobby claim and no first-person
   visit anecdote. The tests in `hotspotContent.test.ts` and `guides.test.ts` enforce
   the common patterns, but a human still reads the prose.
4. Event claims are attributed to the official news archive, not to a memory or a
   community post.
5. Time-zone prose still matches the IANA zone and both DST states.
6. A new hotspot in `HOTSPOTS` has a matching profile, and a removed hotspot has no
   orphan profile. The coverage test fails otherwise.
7. Only then move `lastVerified` to the date of the review and update this table.

## References used for the page structure itself

These are not claimed as factual sources for any hotspot; they document the
methodology and the app’s own behaviour.

- PokeNow source repository: https://github.com/Churious/pokenow
- IANA time-zone database: https://www.iana.org/time-zones
- Pokémon Terms of Use: https://www.pokemon.com/us/terms-of-use/
