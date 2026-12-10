/**
 * Translation contract. Every locale file must satisfy `Messages`, so a
 * missing key is a type error. Interpolated strings are functions, which keeps
 * word order free for each language.
 *
 * Rich text: `{golden}` / `{peak}` markers inside `how.p2` are replaced by
 * coloured spans at render time (see `rich()` in ./index.tsx).
 */
export interface Messages {
  /** Native language name shown in the picker. */
  languageName: string;

  units: {
    /** Compact duration: days, hours, minutes, seconds. */
    d: string;
    h: string;
    m: string;
    s: string;
    /** Put a space between number and unit ("3 h" vs "3h"). */
    spaced: boolean;
    /** Separator between parts ("3h 07m" vs "3時間07分"). */
    sep: string;
    km: string;
    min: string;
  };

  nav: {
    home: string;
    language: string;
    utc: string;
    /** Primary header/footer navigation, one label per top-level page. */
    hotspots: string;
    events: string;
    timeline: string;
    communities: string;
    guides: string;
    methodology: string;
    about: string;
    contact: string;
  };

  status: {
    goldenHour: string;
    raidHour: string;
    spotlightHour: string;
    peak: string;
    quiet: string;
  };

  best: {
    now: string;
    from: (origin: string) => string;
    kmAway: (km: string) => string;
    readyGolden: (wait: string, event: string) => string;
    readyPeak: (wait: string) => string;
    readyUpcoming: (wait: string, opens: string) => string;
    endsIn: (event: string, d: string) => string;
    peakThenGolden: (d: string) => string;
    peakEndsIn: (d: string) => string;
    allQuiet: (d: string) => string;
    dialLabel: string;
    /** Heading of the recommendation-rationale block. */
    whyLabel: string;
    /** Honesty cue: PokeNow has no player-count or lobby-size data. */
    liveActivityLabel: string;
    notAvailable: string;
  };

  list: {
    title: string;
    all: string;
    regions: { 'Asia-Pacific': string; 'Europe & Middle East': string; Americas: string };
    regionFilter: string;
    wait: (d: string) => string;
    endsIn: (d: string) => string;
    goldenIn: (d: string) => string;
    opensIn: (d: string) => string;
    details: (city: string) => string;
    /** Link to the GitHub issue form for suggesting a hotspot. */
    suggest: string;
  };

  route: {
    title: string;
    intro: string;
    empty: string;
    arrive: (time: string) => string;
    /** How long the stop is played: local leave time and duration. */
    until: (time: string, length: string) => string;
    /** "From Busan → 325 km, wait 1h 04m" */
    leg: (from: string, distance: string, wait: string) => string;
    noWait: string;
    summary: (stops: number, total: string, distance: string) => string;
    note: string;
  };

  travel: {
    title: string;
    intro: string;
    statusLabel: string;
    ready: string;
    cooldown: string;
    softban: string;
    lastActionAt: string;
    otherPlace: string;
    howLongAgo: string;
    justNow: string;
    minutes: (n: number) => string;
    coordsLabel: string;
    set: string;
    coordsError: string;
    yourLastSpot: string;
    summary: (ago: string, place: string, freeIn: string) => string;
    minAgo: (n: number) => string;
    allReady: string;
    softbanTitle: string;
    softban1: string;
    softban2: string;
    softban3: string;
  };

  copy: {
    button: string;
    copied: string;
    toast: (city: string, coords: string) => string;
    failed: string;
    aria: (place: string, coords: string) => string;
  };

  favorites: {
    /** Action label / aria-label when the spot is not pinned. */
    pin: string;
    unpin: string;
    /** Button label when the spot is already pinned. */
    pinned: string;
    hint: string;
  };

  share: {
    button: string;
    copied: string;
    failed: string;
    /** Plain-text payload: place, coordinates, current local time and URL. */
    text: (place: string, coords: string, localTime: string, url: string) => string;
  };

  how: {
    title: string;
    p1: string;
    /** Contains {golden} and {peak} markers. */
    p2: string;
    p3: string;
  };

  cooldown: {
    title: string;
    intro: string;
    distance: string;
    wait: string;
    upTo: (km: string) => string;
    range: (a: string, b: string) => string;
    over: (km: string) => string;
  };

  footer: {
    disclaimer: string;
    extra: string;
    source: string;
    privacy: string;
    sponsor: string;
    translation: string;
  };

  ads: {
    label: string;
    short: string;
    close: string;
  };

  city: {
    back: string;
    localTime: string;
    nextGolden: string;
    nextRaidHour: string;
    nextSpotlight: string;
    liveNow: string;
    inDuration: (d: string) => string;
    openGoogle: string;
    openOsm: string;
    /** Link to the official Campfire app (raids & gyms map). */
    openCampfire: string;
    mapTitle: string;
    mapNote: string;
    otherSpots: string;
    seoIntro: (city: string, spot: string) => string;
  };

  community: {
    title: string;
    intro: string;
    empty: string;
    add: string;
    rules: string;
    join: string;
    global: string;
    other: string;
    kakao: string;
  };

  map: {
    title: string;
    intro: string;
    loading: string;
    viewSpot: string;
  };

  schedule: {
    title: string;
    intro: string;
    bossesTitle: string;
    /** "until Dec 1" */
    bossesUntil: (date: string) => string;
    kinds: { communityDay: string; raidDay: string; event: string };
    /** "14:00–17:00 local time" */
    localTime: (range: string) => string;
    /** Global events: "21:00–23:00 your time" */
    yourTime: (range: string) => string;
    today: string;
    inDays: (n: number) => string;
    startsIn: (d: string) => string;
    liveHere: (d: string) => string;
    elsewhere: string;
    details: string;
    sourceNote: string;
    officialNews: string;
    weekly: string;
    loading: string;
    error: string;
    empty: string;
  };

  tabs: {
    label: string;
    spots: string;
    route: string;
    events: string;
    communities: string;
    guide: string;
  };

  report: {
    translationTitle: string;
    hotspotTitle: string;
    /** Public-issue and privacy notice shown next to the send button. */
    publicNote: string;
    language: string;
    current: string;
    suggestion: string;
    notes: string;
    city: string;
    spot: string;
    coords: string;
    source: string;
    sourceHint: string;
    note: string;
    /** Reveals the optional note field. */
    addNote: string;
    communityTitle: string;
    communityName: string;
    platform: string;
    inviteUrl: string;
    inviteHint: string;
    communityHotspots: string;
    communityHotspotsHint: string;
    languages: string;
    languagesHint: string;
    description: string;
    ruleNoCheat: string;
    ruleAdmin: string;
    send: string;
    sending: string;
    sentTitle: string;
    sentBody: string;
    close: string;
    githubAlt: string;
    errors: { captcha: string; missing: string; coords: string; tooLong: string; network: string; generic: string; url: string };
  };
  /** Polite request shown to visitors with an ad blocker (components/SupportNote.tsx). */
  support: {
    title: string;
    /** Shown once on the first visit without a blocker after one was seen. */
    thanksTitle: string;
    thanksBody: string;
    close: string;
    body: string;
    how: string;
    later: string;
    steps: { ublock: string; adguard: string; other: string };
  };

  /** Offer to install the app (components/InstallNote.tsx). */
  install: {
    title: string;
    /** Chromium: one tap opens the browser's install dialog. */
    body: string;
    /** iOS Safari has no install API, so name the Share-sheet step. */
    iosBody: string;
    install: string;
    later: string;
    close: string;
  };

  /** Live crowd/weather tags, mobile copy cooldown hint, and today's special event badge. */
  livePulse: {
    busy: string;
    weather: string;
    tagRecorded: string;
    tagCooldown: string;
    copyReadyHint: string;
    copyWaitHint: (duration: string) => string;
    todayBadge: (kind: string) => string;
    liveNowBadge: (kind: string) => string;
  };

  /** Recommendation rationale, tie-breaker explanations, and cooldown honesty copy. */
  why: {
    reasonLabel: string;
    dataBasisLabel: string;
    tieBreakerLabel: string;
    howRankingWorks: string;
    fallback: string;
    goldenEstimate: string;
    goldenEstimateLeft: (d: string) => string;
    peakEstimate: string;
    peakEstimateLeft: (d: string) => string;
    upcomingEstimate: (d: string) => string;
    eventNow: (name: string) => string;
    eventLeft: (name: string, d: string) => string;
    eventStarts: (name: string, d: string) => string;
    scheduledEventFallback: string;
    basisEventSchedule: string;
    basisSchedulePlusEstimate: string;
    basisLocalEstimateOnly: string;
    tieAhead: (reason: string) => string;
    tieReasons: {
      scheduledEvent: string;
      tier: string;
      soonestWindow: string;
      shorterWait: string;
      closerDistance: string;
      alphabeticalId: string;
    };
    cooldownIntegrityNote: string;
    howHonesty: string;
    howMethodologyLink: string;
    howGuideLink: string;
    footerExplore: string;
    footerTrustLegal: string;
    loading: string;
  };

  /** 24-hour local time-window visualization on each hotspot page. */
  windowBar: {
    title: string;
    sectionTitle: string;
    localSuffix: string;
    peakEstimate: string;
    eveningEstimate: string;
    scheduledEvent: string;
    now: string;
    localToYours: (localRange: string, visitorRange: string) => string;
    nextEvent: string;
    isLiveNow: string;
    liveTag: string;
    modelNote: string;
    noScheduledEvent: string;
  };

  /** Global raid & event timeline view (/timeline). */
  timeline: {
    title: string;
    subtitle: string;
    yourTime: string;
    next: string;
    now: string;
    noUpcoming14d: string;
    cachedNotice: string;
    filterAria: string;
    feedErrorTitle: string;
    feedEmptyTitle: string;
    weeklyFallbackNote: string;
    wavesHeading: string;
    waveLive: string;
    waveNext: string;
    waveEnded: string;
    waveLater: string;
    globalInstant: string;
    overElsewhere: string;
    liveInYourZone: (d: string) => string;
    startsInYourZone: (d: string) => string;
    footerNote: string;
    summaryLine: (count: number, time: string) => string;
  };

  /** Reusable data transparency / methodology cards. */
  transparency: {
    title: string;
    source: string;
    lastFetched: string;
    lastVerified: string;
    method: string;
    limitations: string;
    status: {
      live: string;
      cached: string;
      stale: string;
      fallback: string;
      unavailable: string;
    };
    staleBanner: string;
    staleFailedSuffix: string;
    staleRefreshingSuffix: string;
    staleEndNote: string;
    feedErrorDetail: string;
    feedEmptyDetail: string;
    cards: {
      ranking: {
        sourceFeed: string;
        sourceFallback: string;
        methodology: string;
        limitations: string;
        feedEmptyPrefix: string;
        feedFallbackPrefix: string;
      };
      events: {
        source: string;
        methodology: string;
        limitations: string;
        refreshFailed: string;
        loadedCount: (count: number) => string;
        staleFailed: string;
        stalePending: string;
      };
      cooldown: {
        source: string;
        methodology: string;
        limitations: string;
      };
      communityReports: {
        sourceWorker: string;
        sourceGithub: string;
        methodologyWorker: string;
        methodologyGithub: string;
        limitations: string;
      };
    };
  };

  /** Anonymous community activity check-ins (unverified). */
  checkins: {
    unverified: string;
    fresh: string;
    expired: string;
    olderAgo: (minutes: number) => string;
    reportCount: (count: number) => string;
    heading: (minutes: number) => string;
    intro: string;
    empty: string;
    lowSample: (count: number, min: number) => string;
    footer: (minutes: number) => string;
  };

  /** Spot page editorial chrome & error reporting labels. */
  spotGuide: {
    title: string;
    whySpot: string;
    gettingThere: string;
    access: string;
    playingHere: string;
    events: string;
    community: string;
    nearbyComparison: string;
    verifiedSources: string;
    lastVerified: (date: string) => string;
    notDated: string;
    noGymData: string;
    checkinsTitle: string;
    checkinsDesc: string;
    outOfDate: string;
    reportSpotProblem: string;
    orOpen: string;
    githubIssue: string;
    howCheckinsWork: string;
    englishContentNote: string;
  };

  /** Spot error reporting dialog labels. */
  spotError: {
    title: string;
    spotLabel: string;
    categoryLabel: string;
    detailsLabel: string;
    detailsPlaceholder: string;
    sourceLabel: string;
    sourcePlaceholder: string;
    categories: {
      coordinates: string;
      access: string;
      hours: string;
      schedule: string;
      other: string;
    };
  };

  /** Standalone pages & cross-page links (Hotspots, Guides, Methodology, About, Contact, Communities, 404). */
  pages: {
    homeLink: string;
    browseHotspots: string;
    globalTimeline: string;
    practicalGuides: string;
    methodologyLimits: string;
    timelineBanner: string;
    openTimeline: string;
    fullEventSchedule: string;
    howScheduleCalculated: string;
    communitiesStandalone: string;
    communitiesPageIntro: string;
    findingLocalTitle: string;
    findingLocalBody: string;
    readCommunitiesGuide: string;
    readAllGuides: string;
    fullMethodology: string;
    contactReports: string;
    hotspotsTitle: string;
    hotspotsIntro: string;
    searchPlaceholder: string;
    noSpotsMatch: string;
    limitedDocsBadge: string;
    guidesTitle: string;
    guidesIntro: string;
    guideNotFound: string;
    backToGuides: string;
    minRead: (m: number) => string;
    sourcesTitle: string;
    relatedGuides: string;
    methodologyTitle: string;
    methodologyIntro: string;
    dataMethodCardsTitle: string;
    aboutTitle: string;
    aboutIntro: string;
    contactTitle: string;
    contactIntro: string;
    contactWhatTitle: string;
    contactWhereTitle: string;
    contactPlaceError: string;
    contactPlaceErrorDesc: string;
    contactReportPlace: string;
    contactTranslation: string;
    contactTranslationDesc: string;
    contactReportTranslation: string;
    contactCommunity: string;
    contactCommunityDesc: string;
    contactSuggestCommunity: string;
    contactOther: string;
    contactOtherDesc: string;
    contactBullets: readonly [string, string, string, string, string];
    contactPublicNotice: string;
    methodologyBody: {
      tiersHeading: string;
      tiersP1: string;
      tiersP2: string;
      feedHeading: string;
      feedP1: string;
      feedP2: string;
      tiesHeading: string;
      tiesIntro: string;
      limitsHeading: string;
      limitsP1: string;
      limitsP2: string;
      cooldownHeading: string;
      cooldownP1: string;
      correctionsHeading: string;
      correctionsP1: string;
      contactPageLink: string;
      githubIssuesLink: string;
    };
    aboutBody: {
      independentHeading: string;
      independentP1: string;
      licenseHeading: string;
      licenseP1: string;
      licenseFileLink: string;
      dataHeading: string;
      dataP1: string;
      dataP2: string;
      privacyPolicyLink: string;
      feedbackHeading: string;
      feedbackP1: string;
    };
    notFoundTitle: string;
    notFoundBody: (path: string) => string;
  };
}
