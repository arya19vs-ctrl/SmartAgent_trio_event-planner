import {
  PriorityLevel,
  ScriptLanguage,
  ScriptLength,
  ScriptTone,
  WeatherCondition,
} from '../types/planner';

export interface TranslationBundle {
  appTitle: string;
  appBadge: string;
  appSubtitle: string;
  engineDemo: string;
  engineGemini: string;
  reset: string;
  toggleThemeLabel: string;

  heroTitle: string;
  heroBodyPrefix: string;
  heroMastermindRole: string;
  heroMastermindDesc: string;
  heroWorkhorseRole: string;
  heroWorkhorseDesc: string;
  heroAdvocateRole: string;
  heroAdvocateDesc: string;
  galleryHeading: string;
  coverBannerBadge: string;
  liveMoodPreviewLabel: string;
  debateBarTitle: string;
  bubbleMastermind: string;
  bubbleWorkhorseV1: string;
  bubbleAdvocate: string;
  bubbleWorkhorseV2: string;
  bubbleWorkhorseOverride: string;
  sliderHint: string;

  configureBrief: string;
  eventTypeLabel: string;
  eventTypePlaceholder: string;
  eventDateLabel: string;
  startTimeLabel: string;
  endTimeLabel: string;
  errorInvalidTimeRange: string;
  editEventButton: string;
  locationSectionLabel: string;
  indiaOnlyBadge: string;
  pincodeLabel: string;
  pincodePlaceholder: string;
  pincodeChecking: string;
  pincodeInvalid: string;
  townSearchLabel: string;
  townSearchPlaceholder: string;
  searchingPlaces: string;
  noPlacesFound: string;
  verifiedLocationBadge: string;
  selectLocationPrompt: string;
  fetchingLiveWeather: string;
  useMyLocation: string;
  locating: string;
  pinVillagesLabel: string;
  areaVerifiedBadge: string;
  errorPastDate: string;
  errorInvalidArea: string;
  errorUnverifiedLocation: string;
  venueAreaLabel: string;
  unitSqFt: string;
  unitSqM: string;
  seatedCapLabel: string;
  standingCapLabel: string;
  peopleUnit: string;
  overcrowdingShortWarning: (fitStanding: number, enteredGuests: number) => string;
  comfortableFitNote: (fitSeated: number, fitStanding: number) => string;
  budgetLabel: string;
  guestsLabel: string;
  runAgentTrio: string;
  agentsWorking: string;

  warRoomTitle: string;
  warRoomSubtitle: string;
  stageActive: (stage: number) => string;
  userOverridesBadge: (count: number) => string;
  auditPassedBadge: string;
  skipToVerified: string;
  replayLoop: string;
  stepMastermind: string;
  stepWorkhorseV1: string;
  stepAdvocate: string;
  stepWorkhorseV2: string;

  riskOMeterTitle: string;
  riskHigh: string;
  riskElevated: string;
  riskPassed: string;
  riskSubShock: string;
  riskSubScoping: string;
  riskSubV1: string;
  riskSubFlagged: (count: number) => string;
  riskSubIgnored: (count: number) => string;
  riskSubAdapted: (label: string) => string;
  riskSubApplied: string;

  chaosActiveBadge: string;
  restorePreChaos: string;
  advocateAlertHeading: string;
  mastermindDirectiveHeading: string;
  workhorseAdaptHeading: string;

  mastermindName: string;
  architectRole: string;
  mastermindSub: string;
  perGuestUnit: string;
  spanUnit: string;
  riskTierLabels: {
    Low: string;
    Moderate: string;
    'High Complexity': string;
  };
  workhorseV1Name: string;
  executorRole: string;
  workhorseV1Sub: string;
  v1TotalLabel: string;
  slotsUnit: string;
  advocateName: string;
  auditorRole: string;
  advocateSub: string;
  itemsFlaggedBadge: (count: number) => string;
  riskWeightTag: (weight: number) => string;
  applyFix: string;
  ignoreRisk: string;
  workhorseV2Name: string;
  ignoredByUserBadge: (count: number) => string;
  allChecksPassedBadge: string;
  workhorseV2SubIgnored: string;
  workhorseV2SubClean: string;
  fixSuffix: string;
  overrideSuffix: string;
  riskIgnoredPill: string;
  resolvedPill: string;
  bypassedNote: (weight: number) => string;

  weatherCardTitle: string;
  weatherLiveBadge: string;
  weatherSeasonalBadge: string;
  weatherRainChance: (pct: number) => string;
  weatherHumidity: (pct: number) => string;
  weatherConditions: Record<WeatherCondition, string>;
  weatherAdvice: Record<WeatherCondition, string>;

  auditVerifiedPlan: string;
  riskOverrideActive: string;
  adaptedCountPill: (count: number) => string;
  capLabel: string;
  guestsWord: string;
  injectChaos: string;
  chaosMenuHeading: string;
  copySummary: string;
  copied: string;
  exportPrint: string;

  tabSchedule: string;
  tabBudget: string;
  tabChecklist: string;
  tabAnchorScript: string;

  zeroClashesVerified: string;
  clashesDetected: (count: number) => string;
  overBudgetBy: (amt: string) => string;
  exactCapMatch: (amt: string) => string;
  unallocatedSurplus: (amt: string) => string;
  percentReady: (pct: number) => string;

  conflictResolvedBadge: string;
  v1OverlapActiveBadge: string;
  adaptedBadge: string;
  chaosAdaptationPrefix: string;
  auditFixPrefix: string;

  allocationVizTitle: string;
  allocationVizSub: string;
  donutLabel: string;
  barLabel: string;
  itemizedBreakdownTitle: string;
  itemizedBreakdownSubIgnored: string;
  itemizedBreakdownSubNormal: string;
  resetVerifiedSplit: string;
  totalAllocatedVsCap: (cap: string) => string;

  readinessTitle: string;
  readinessProgressSub: (done: number, total: number) => string;
  filterAll: string;
  priorityLabels: Record<PriorityLevel, string>;
  addedByAudit: string;

  anchorTitle: (langName: string) => string;
  anchorSubtitle: (eventType: string, guests: number) => string;
  copyScript: string;
  scriptCopied: string;
  downloadPrintScript: string;
  stageDirectionPrefix: string;
  liveAnnouncementTag: string;
  scriptLengthLabel: string;
  scriptLengthOptions: Record<ScriptLength, string>;
  scriptToneLabel: string;
  scriptToneOptions: Record<ScriptTone, string>;
  regenerateNewOption: string;
  prevDraftLabel: string;
  nextDraftLabel: string;
  draftLabel: (num: number, total: number) => string;
  icebreakerChip: string;
  simplerWordsChip: string;

  settingsTitle: string;
  settingsSubtitle: string;
  demoEngineTitle: string;
  demoEngineDesc: string;
  geminiEngineTitle: string;
  geminiEngineDesc: string;
  apiKeyLabel: string;
  apiKeyNote: string;
  cancel: string;
  saveSettings: string;

  printScheduleHeading: (clashes: number) => string;
  printBudgetHeading: (total: string) => string;
  printChecklistHeading: (done: number, total: number) => string;
  printScriptHeading: (langName: string) => string;
  printColTime: string;
  printColSession: string;
  printColLocation: string;
  printColOwner: string;
  printColCategory: string;
  printColAmount: string;
  printColShare: string;
  printColNotes: string;

  toastSummaryCopied: string;
  toastScriptCopied: (langName: string) => string;
  toastClipboardUnavailable: string;
  toastBudgetReset: string;
  toastRiskIgnored: string;
  toastRiskRestored: string;
  toastChaosAdapted: (emoji: string, label: string) => string;
  toastPreChaosRestored: string;
  toastEngineGemini: string;
  toastEngineDemo: string;
  toastWorkspaceReset: string;
  toastLocationFound: (city: string) => string;
  toastLocationUnavailable: string;
  toastSelectLocationFirst: string;

  categoryLabels: Record<'Budget' | 'Schedule' | 'Logistics' | 'Weather' | 'Capacity', string>;
  languageDisplayNames: Record<ScriptLanguage, string>;
}

export const TRANSLATIONS: Record<ScriptLanguage, TranslationBundle> = {
  en: {
    appTitle: 'The Agent Trio',
    appBadge: 'AI Event Planner',
    appSubtitle: "Architect • Executor • Devil's Advocate",
    engineDemo: 'Demo Engine',
    engineGemini: 'Gemini Live',
    reset: 'Reset',
    toggleThemeLabel: 'Toggle dark or light theme',

    heroTitle: 'Three AI Agents. Zero Budget Overruns. Zero Timing Clashes.',
    heroBodyPrefix: 'Enter your event details, verified location, and venue area below. Watch Mastermind, Workhorse, and Devil’s Advocate plan, check weather & venue capacity, and stress-test with Inject Chaos.',
    heroMastermindRole: '1. Mastermind (Architect)',
    heroMastermindDesc: 'Breaks down budget per guest, reserve targets, weather & space limits.',
    heroWorkhorseRole: '2. Workhorse (Executor)',
    heroWorkhorseDesc: 'Builds the complete schedule, budget split, checklist & anchor script.',
    heroAdvocateRole: "3. Devil's Advocate (Auditor)",
    heroAdvocateDesc: 'Catches overspending, timing clashes, rain/heat risks & overcrowding.',
    galleryHeading: 'Visual Event Styles (Click to select)',
    coverBannerBadge: 'Live Event Preview',
    liveMoodPreviewLabel: 'Auto-Matched Theme',
    debateBarTitle: 'Agent Debate & Fix Feed',
    bubbleMastermind: 'Breaking down budget, weather & space guardrails now!',
    bubbleWorkhorseV1: 'Draft v1 ready—let’s check if anything clashes or overspends!',
    bubbleAdvocate: 'Hold on! I found real risks—fixing them before we launch!',
    bubbleWorkhorseV2: 'All risks resolved! Plan is safe, balanced & clash-free!',
    bubbleWorkhorseOverride: 'Manual override active—Risk-O-Meter reflects your choices!',
    sliderHint: 'Drag sliders or edit amounts to rebalance live',

    configureBrief: 'Configure Your Event Brief',
    eventTypeLabel: 'Event Type',
    eventTypePlaceholder: 'e.g., College Tech Fest, Workshop, Birthday',
    eventDateLabel: 'Event Date',
    startTimeLabel: 'Start Time',
    endTimeLabel: 'End Time',
    errorInvalidTimeRange: 'End time must be after start time.',
    editEventButton: '← Edit Event',
    locationSectionLabel: 'All-India Verified Location',
    indiaOnlyBadge: 'India Only',
    pincodeLabel: '6-Digit Indian PIN Code (Optional)',
    pincodePlaceholder: 'e.g. 416416',
    pincodeChecking: 'Looking up PIN...',
    pincodeInvalid: 'PIN code not found — check digits or use search box.',
    townSearchLabel: 'Search Any Indian Village, Taluka, Town or District',
    townSearchPlaceholder: 'Type e.g. Miraj, Tasgaon, Palus, Sangli, Pune...',
    searchingPlaces: 'Searching India places...',
    noPlacesFound: 'No verified Indian location found. Try another spelling or PIN code.',
    verifiedLocationBadge: 'Verified Location',
    selectLocationPrompt: 'Pick any Indian village/town from search OR enter a 6-digit PIN code',
    fetchingLiveWeather: 'Fetching live weather...',
    useMyLocation: 'Use My Location',
    locating: 'Locating...',
    pinVillagesLabel: 'Select post office village',
    areaVerifiedBadge: 'Area Verified',
    errorPastDate: 'Please select today or a future date. Past dates are not allowed.',
    errorInvalidArea: 'Please enter a valid venue area (minimum 50 sq. ft.).',
    errorUnverifiedLocation: 'Please select a verified Indian location from suggestions or enter a 6-digit PIN code.',
    venueAreaLabel: 'Venue Area',
    unitSqFt: 'sq. ft.',
    unitSqM: 'sq. m.',
    seatedCapLabel: 'Seated fit',
    standingCapLabel: 'Standing fit',
    peopleUnit: 'people',
    overcrowdingShortWarning: (fitStanding, enteredGuests) =>
      `Overcrowding warning: Your venue fits ~${fitStanding} people comfortably, but you entered ${enteredGuests} guests!`,
    comfortableFitNote: (fitSeated, fitStanding) =>
      `Fits ~${fitSeated} seated or ~${fitStanding} standing guests comfortably.`,
    budgetLabel: 'Total Budget',
    guestsLabel: 'Guests',
    runAgentTrio: 'Run Agent Trio',
    agentsWorking: 'Agents Working...',

    warRoomTitle: 'Live Agent War Room',
    warRoomSubtitle:
      "Watch Mastermind assign tasks, Workhorse draft v1, Devil's Advocate audit weather, space & budget, and approve or override fixes.",
    stageActive: (stage) => `Stage ${stage}/4 Active`,
    userOverridesBadge: (count) => `${count} User Override${count > 1 ? 's' : ''}`,
    auditPassedBadge: '4/4 Audit Passed',
    skipToVerified: 'Skip to Verified Plan',
    replayLoop: 'Replay Loop',
    stepMastermind: '1. Mastermind',
    stepWorkhorseV1: '2. Workhorse v1',
    stepAdvocate: "3. Devil's Advocate",
    stepWorkhorseV2: '4. Workhorse v2 Resolved',

    riskOMeterTitle: 'Event Risk-O-Meter',
    riskHigh: 'High Risk',
    riskElevated: 'Elevated Risk',
    riskPassed: 'Audit Passed',
    riskSubShock: 'Chaos shock detected!',
    riskSubScoping: 'Mastermind scoping...',
    riskSubV1: 'Draft v1 flaws unpatched',
    riskSubFlagged: (count) => `${count} risks flagged`,
    riskSubIgnored: (count) => `${count} risk${count > 1 ? 's' : ''} ignored by user`,
    riskSubAdapted: (label) => `Adapted to ${label}`,
    riskSubApplied: 'All audit fixes applied',

    chaosActiveBadge: 'Chaos Stress-Test Active',
    restorePreChaos: 'Restore Pre-Chaos Plan',
    advocateAlertHeading: "Devil's Advocate Alert",
    mastermindDirectiveHeading: 'Mastermind Directive',
    workhorseAdaptHeading: 'Workhorse Adaptation',

    mastermindName: 'Mastermind',
    architectRole: 'Architect',
    mastermindSub: 'Task decomposition & constraint assignment',
    perGuestUnit: 'guest',
    spanUnit: 'h span',
    riskTierLabels: {
      Low: 'Low Risk',
      Moderate: 'Moderate',
      'High Complexity': 'High Complexity',
    },
    workhorseV1Name: 'Workhorse — Draft v1',
    executorRole: 'Executor',
    workhorseV1Sub: 'Initial schedule, budget allocation & readiness checklist',
    v1TotalLabel: 'v1 Total',
    slotsUnit: 'slots',
    advocateName: "Devil's Advocate — Interactive Risk Audit",
    auditorRole: 'Auditor',
    advocateSub:
      "Approve Workhorse's fix or override to keep draft v1 — updates Risk-O-Meter & plan live",
    itemsFlaggedBadge: (count) => `${count} Items Flagged`,
    riskWeightTag: (weight) => `+${weight}% risk`,
    applyFix: 'Apply Fix',
    ignoreRisk: 'Ignore Risk',
    workhorseV2Name: 'Workhorse — Revised & Verified (v2)',
    ignoredByUserBadge: (count) => `${count} Ignored by User`,
    allChecksPassedBadge: 'All Checks Passed',
    workhorseV2SubIgnored:
      'Live plan reflects your manual overrides — click "Apply Fix" above anytime to restore safety.',
    workhorseV2SubClean: "Fixed every Devil's Advocate finding and verified constraints",
    fixSuffix: 'Fix',
    overrideSuffix: 'Override',
    riskIgnoredPill: 'Risk Ignored',
    resolvedPill: 'Resolved',
    bypassedNote: (weight) =>
      `User chose to ignore this warning (+${weight}% risk kept in active plan).`,

    weatherCardTitle: 'Event Weather Forecast',
    weatherLiveBadge: 'Live Open-Meteo',
    weatherSeasonalBadge: 'Seasonal Estimate',
    weatherRainChance: (pct) => `Rain chance: ${pct}%`,
    weatherHumidity: (pct) => `Humidity: ${pct}%`,
    weatherConditions: {
      sunny: 'Clear & Sunny',
      hot: 'Very Hot',
      rainy: 'Rain Expected',
      cloudy: 'Partly Cloudy',
    },
    weatherAdvice: {
      sunny: 'Pleasant weather! Standard shade & drinking water stations are sufficient.',
      hot: 'High heat alert (>34°C): Keep extra cold water, fans/shade canopies, and hydration breaks.',
      rainy: 'Rain alert: Arrange waterproof tents or move outdoor activities indoors with a +15 min buffer.',
      cloudy: 'Mild cloudy weather: Good for both indoor and outdoor sessions; keep a light rain cover handy.',
    },

    auditVerifiedPlan: 'Audit-Verified Plan',
    riskOverrideActive: 'Risk Override Active',
    adaptedCountPill: (count) => `Adapted (${count} items)`,
    capLabel: 'Cap',
    guestsWord: 'guests',
    injectChaos: 'Inject Chaos',
    chaosMenuHeading: 'Stress-Test Live 3-Agent Recovery',
    copySummary: 'Copy Summary',
    copied: 'Copied!',
    exportPrint: 'Export / Print Plan',

    tabSchedule: 'Schedule',
    tabBudget: 'Budget Split',
    tabChecklist: 'Checklist',
    tabAnchorScript: 'Anchor Script',

    zeroClashesVerified: '0 Timing Clashes Verified',
    clashesDetected: (count) => `${count} Timing Clash${count > 1 ? 'es' : ''} Detected`,
    overBudgetBy: (amt) => `Over Budget by ${amt}`,
    exactCapMatch: (amt) => `Exact Cap Match (${amt})`,
    unallocatedSurplus: (amt) => `${amt} Unallocated Surplus`,
    percentReady: (pct) => `${pct}% Ready`,

    conflictResolvedBadge: 'Conflict Resolved',
    v1OverlapActiveBadge: 'v1 Overlap Active',
    adaptedBadge: 'Adapted',
    chaosAdaptationPrefix: 'Chaos adaptation:',
    auditFixPrefix: 'Audit fix:',

    allocationVizTitle: 'Allocation Visualization',
    allocationVizSub: 'Updates live when you edit or stress-test',
    donutLabel: 'Donut',
    barLabel: 'Bar',
    itemizedBreakdownTitle: 'Itemized Breakdown (Interactive)',
    itemizedBreakdownSubIgnored:
      'Showing unpatched v1 overspend (Budget audit ignored above)',
    itemizedBreakdownSubNormal:
      'Tweak any line item to test live chart & percentage recalculation',
    resetVerifiedSplit: 'Reset to Verified Split',
    totalAllocatedVsCap: (cap) => `Total Allocated vs Cap (${cap})`,

    readinessTitle: 'Execution Readiness Progress',
    readinessProgressSub: (done, total) =>
      `${done} of ${total} tasks completed • Saved automatically`,
    filterAll: 'All',
    priorityLabels: {
      High: 'High',
      Medium: 'Medium',
      Low: 'Low',
    },
    addedByAudit: 'Added by Audit',

    anchorTitle: (langName) => `Interactive Anchor Script Studio (${langName})`,
    anchorSubtitle: (eventType, guests) =>
      `Tailored to ${eventType} (${guests} guests) • Customize length, tone, and drafts live`,
    copyScript: 'Copy Script',
    scriptCopied: 'Script Copied!',
    downloadPrintScript: 'Download / Print Script',
    stageDirectionPrefix: 'Stage cue:',
    liveAnnouncementTag: 'Adapted • Live Announcement',
    scriptLengthLabel: 'Length',
    scriptLengthOptions: {
      short: 'Short (2–3 min)',
      medium: 'Medium (5–7 min)',
      long: 'Long (Detailed 10+ min)',
    },
    scriptToneLabel: 'Tone',
    scriptToneOptions: {
      formal: 'Formal',
      energetic: 'Fun & Energetic',
      warm: 'Warm & Friendly',
      professional: 'Professional',
    },
    regenerateNewOption: 'Regenerate New Option',
    prevDraftLabel: 'Previous draft',
    nextDraftLabel: 'Next draft',
    draftLabel: (num, total) => `Draft ${num} of ${total}`,
    icebreakerChip: 'Add Crowd Interaction / Icebreaker',
    simplerWordsChip: 'Simpler Words',

    settingsTitle: 'Dual-Engine Configuration',
    settingsSubtitle:
      'Switch between the instant, zero-failure Demo Engine and live Gemini API generation.',
    demoEngineTitle: 'Bulletproof Demo Engine',
    demoEngineDesc: '100% reliable math, zero rate limits, works offline too.',
    geminiEngineTitle: 'Live Gemini API',
    geminiEngineDesc: 'Calls Gemini 2.5 Flash directly with automatic Demo fallback.',
    apiKeyLabel: 'Gemini API Key (Optional)',
    apiKeyNote:
      'Stored only in your browser localStorage. Never sent anywhere except Google Gemini API.',
    cancel: 'Cancel',
    saveSettings: 'Save Engine Settings',

    printScheduleHeading: (clashes) => `1. Verified Schedule (${clashes} Timing Clashes)`,
    printBudgetHeading: (total) => `2. Budget Allocation (Total: ${total})`,
    printChecklistHeading: (done, total) => `3. Readiness Checklist (${done}/${total} Done)`,
    printScriptHeading: (langName) => `4. Anchor / Hosting Script (${langName})`,
    printColTime: 'Time',
    printColSession: 'Session',
    printColLocation: 'Location',
    printColOwner: 'Owner',
    printColCategory: 'Category',
    printColAmount: 'Amount',
    printColShare: 'Share',
    printColNotes: 'Notes',

    toastSummaryCopied: 'Plan summary copied to clipboard!',
    toastScriptCopied: (langName) => `Anchor script (${langName}) copied to clipboard!`,
    toastClipboardUnavailable: 'Clipboard unavailable — use Export / Print Plan.',
    toastBudgetReset: "Budget reset to Devil's Advocate verified split.",
    toastRiskIgnored: 'Risk ignored — Risk-O-Meter & plan updated live.',
    toastRiskRestored: 'Audit fix applied — plan safety restored.',
    toastChaosAdapted: (emoji, label) => `${emoji} ${label} — Agent Trio adapted your plan!`,
    toastPreChaosRestored: 'Restored pre-chaos verified plan.',
    toastEngineGemini: 'Switched to Live Gemini API mode.',
    toastEngineDemo: 'Switched to Bulletproof Demo Engine.',
    toastWorkspaceReset: 'Workspace reset.',
    toastLocationFound: (city) => `Location set to ${city} with live weather.`,
    toastLocationUnavailable: 'Could not detect GPS location — please select from dropdowns.',
    toastSelectLocationFirst: 'Please enter a valid 6-digit Indian PIN code or select State, District, Taluka, and Town.',

    categoryLabels: {
      Budget: 'Budget',
      Schedule: 'Schedule',
      Logistics: 'Logistics',
      Weather: 'Weather',
      Capacity: 'Capacity',
    },
    languageDisplayNames: {
      en: 'English',
      hi: 'हिंदी',
      mr: 'मराठी',
    },
  },

  hi: {
    appTitle: 'द एजेंट ट्रायो',
    appBadge: 'एआई इवेंट प्लानर',
    appSubtitle: 'योजनाकार • निष्पादक • जोखिम परीक्षक',
    engineDemo: 'डेमो इंजन',
    engineGemini: 'जेमिनी लाइव',
    reset: 'रीसेट',
    toggleThemeLabel: 'डार्क या लाइट थीम बदलें',

    heroTitle: 'तीन एआई एजेंट। शून्य बजट गड़बड़ी। शून्य समय टकराव।',
    heroBodyPrefix:
      'अपना कार्यक्रम विवरण भरें या नीचे एक प्रीसेट चुनें। देखें कि कैसे मास्टरमाइंड, वर्कहॉर्स और डेविल्स एडवोकेट मौसम, जगह की क्षमता और बजट जांचकर सुरक्षित योजना बनाते हैं।',
    heroMastermindRole: '1. मास्टरमाइंड (योजनाकार)',
    heroMastermindDesc: 'प्रति मेहमान बजट, रिज़र्व फंड, मौसम और जगह की सीमा तय करता है।',
    heroWorkhorseRole: '2. वर्कहॉर्स (निष्पादक)',
    heroWorkhorseDesc: 'पूरा समय-पत्रक, बजट विभाजन, कार्य सूची और एंकर स्क्रिप्ट तैयार करता है।',
    heroAdvocateRole: '3. डेविल्स एडवोकेट (परीक्षक)',
    heroAdvocateDesc: 'ज़्यादा खर्च, समय टकराव, बारिश/गर्मी और भीड़ के जोखिम तुरंत पकड़ता है।',
    galleryHeading: 'कार्यक्रम शैली चुनें (क्लिक करें)',
    coverBannerBadge: 'लाइव कार्यक्रम झलक',
    liveMoodPreviewLabel: 'ऑटो-चयनित थीम',
    debateBarTitle: 'एजेंट लाइव चर्चा',
    bubbleMastermind: 'बजट, मौसम और जगह के नियम तय कर रहा हूँ!',
    bubbleWorkhorseV1: 'पहला ड्राफ्ट तैयार है — आइए कमियां जांचते हैं!',
    bubbleAdvocate: 'रुकिए! मुझे कुछ वास्तविक जोखिम मिले हैं — इन्हें ठीक करें!',
    bubbleWorkhorseV2: 'सभी जोखिम सुलझ गए! आपकी योजना सुरक्षित और तैयार है!',
    bubbleWorkhorseOverride: 'मैनुअल अनदेखी सक्रिय — जोखिम मीटर अपडेट हो गया है!',
    sliderHint: 'लाइव बदलाव के लिए स्लाइडर खींचें या राशि बदलें',

    configureBrief: 'कार्यक्रम की जानकारी भरें',
    eventTypeLabel: 'कार्यक्रम का प्रकार',
    eventTypePlaceholder: 'जैसे: कॉलेज टेक फेस्ट, कार्यशाला, शादी',
    eventDateLabel: 'कार्यक्रम की तारीख',
    startTimeLabel: 'शुरू होने का समय',
    endTimeLabel: 'समाप्ति समय',
    errorInvalidTimeRange: 'समाप्ति समय शुरुआती समय के बाद का होना चाहिए।',
    editEventButton: '← कार्यक्रम बदलें',
    locationSectionLabel: 'सत्यापित अखिल भारतीय स्थान',
    indiaOnlyBadge: 'केवल भारत',
    pincodeLabel: '6-अंकीय भारतीय पिन कोड (वैकल्पिक)',
    pincodePlaceholder: 'उदा. 416416',
    pincodeChecking: 'पिन कोड खोज रहे हैं...',
    pincodeInvalid: 'पिन कोड नहीं मिला — सही अंक डालें या खोज बॉक्स उपयोग करें।',
    townSearchLabel: 'भारत का कोई भी गांव, तहसील, शहर या जिला खोजें',
    townSearchPlaceholder: 'जैसे: मिरज, तासगांव, पलूस, सांगली, पुणे लिखें...',
    searchingPlaces: 'भारत के स्थान खोज रहे हैं...',
    noPlacesFound: 'कोई सत्यापित भारतीय स्थान नहीं मिला। सही नाम या पिन कोड लिखें।',
    verifiedLocationBadge: 'सत्यापित स्थान',
    selectLocationPrompt: 'खोज से कोई भारतीय गांव/शहर चुनें या 6-अंकीय पिन कोड डालें',
    fetchingLiveWeather: 'लाइव मौसम लोड हो रहा है...',
    useMyLocation: 'मेरा स्थान चुनें',
    locating: 'खोज रहे हैं...',
    pinVillagesLabel: 'डाकघर गांव चुनें',
    areaVerifiedBadge: 'क्षेत्रफल सत्यापित',
    errorPastDate: 'कृपया आज या भविष्य की तारीख चुनें। बीती हुई तारीख की अनुमति नहीं है।',
    errorInvalidArea: 'कृपया सही स्थल क्षेत्रफल दर्ज करें (न्यूनतम 50 वर्ग फीट)।',
    errorUnverifiedLocation: 'कृपया सुझाव सूची से कोई सत्यापित भारतीय स्थान चुनें या 6-अंकीय पिन कोड डालें।',
    venueAreaLabel: 'स्थल का क्षेत्रफल',
    unitSqFt: 'वर्ग फीट',
    unitSqM: 'वर्ग मीटर',
    seatedCapLabel: 'बैठने की क्षमता',
    standingCapLabel: 'खड़े होने की क्षमता',
    peopleUnit: 'लोग',
    overcrowdingShortWarning: (fitStanding, enteredGuests) =>
      `भीड़ चेतावनी: आपकी जगह में लगभग ${fitStanding} लोग आराम से आ सकते हैं, लेकिन आपने ${enteredGuests} मेहमान दर्ज किए हैं!`,
    comfortableFitNote: (fitSeated, fitStanding) =>
      `आराम से लगभग ${fitSeated} बैठकर या ${fitStanding} खड़े होकर आ सकते हैं।`,
    budgetLabel: 'कुल बजट',
    guestsLabel: 'मेहमान',
    runAgentTrio: 'एजेंट ट्रायो चलाएं',
    agentsWorking: 'एजेंट काम कर रहे हैं...',

    warRoomTitle: 'लाइव एजेंट वॉर रूम',
    warRoomSubtitle:
      'देखें मास्टरमाइंड कैसे नियम बनाता है, वर्कहॉर्स ड्राफ्ट लिखता है, और डेविल्स एडवोकेट मौसम, जगह व बजट की जांच करता है।',
    stageActive: (stage) => `चरण ${stage}/4 सक्रिय`,
    userOverridesBadge: (count) => `${count} मैनुअल अनदेखी`,
    auditPassedBadge: '4/4 जांच सफल',
    skipToVerified: 'सीधे अंतिम योजना देखें',
    replayLoop: 'दोबारा चलाएं',
    stepMastermind: '1. मास्टरमाइंड',
    stepWorkhorseV1: '2. वर्कहॉर्स ड्राफ्ट 1',
    stepAdvocate: '3. डेविल्स एडवोकेट',
    stepWorkhorseV2: '4. अंतिम सुधारित योजना',

    riskOMeterTitle: 'जोखिम मीटर',
    riskHigh: 'उच्च जोखिम',
    riskElevated: 'मध्यम जोखिम',
    riskPassed: 'जांच सुरक्षित',
    riskSubShock: 'आपात स्थिति का पता चला!',
    riskSubScoping: 'मास्टरमाइंड विश्लेषण जारी...',
    riskSubV1: 'ड्राफ्ट 1 में कमियां मौजूद',
    riskSubFlagged: (count) => `${count} जोखिम चिह्नित`,
    riskSubIgnored: (count) => `उपयोगकर्ता ने ${count} जोखिम अनदेखे किए`,
    riskSubAdapted: (label) => `${label} के अनुसार बदला गया`,
    riskSubApplied: 'सभी सुधार लागू किए गए',

    chaosActiveBadge: 'आपातकालीन तनाव-परीक्षण सक्रिय',
    restorePreChaos: 'पुरानी सुरक्षित योजना वापस लाएं',
    advocateAlertHeading: 'डेविल्स एडवोकेट चेतावनी',
    mastermindDirectiveHeading: 'मास्टरमाइंड निर्देश',
    workhorseAdaptHeading: 'वर्कहॉर्स सुधार',

    mastermindName: 'मास्टरमाइंड',
    architectRole: 'योजनाकार',
    mastermindSub: 'कार्य विभाजन और नियम निर्धारण',
    perGuestUnit: 'मेहमान',
    spanUnit: 'घंटे अवधि',
    riskTierLabels: {
      Low: 'कम जटिलता',
      Moderate: 'मध्यम जटिलता',
      'High Complexity': 'उच्च जटिलता',
    },
    workhorseV1Name: 'वर्कहॉर्स — पहला ड्राफ्ट',
    executorRole: 'निष्पादक',
    workhorseV1Sub: 'प्रारंभिक समय-सारणी, बजट विभाजन और कार्य सूची',
    v1TotalLabel: 'ड्राफ्ट 1 कुल',
    slotsUnit: 'सत्र',
    advocateName: 'डेविल्स एडवोकेट — इंटरैक्टिव जोखिम जांच',
    auditorRole: 'परीक्षक',
    advocateSub:
      'सुधार स्वीकार करें या जोखिम को अनदेखा करें — जोखिम मीटर और योजना तुरंत बदलते हैं',
    itemsFlaggedBadge: (count) => `${count} मुद्दे मिले`,
    riskWeightTag: (weight) => `+${weight}% जोखिम`,
    applyFix: 'सुधार लागू करें',
    ignoreRisk: 'जोखिम अनदेखा करें',
    workhorseV2Name: 'वर्कहॉर्स — जांची और सुधारी गई योजना',
    ignoredByUserBadge: (count) => `${count} अनदेखे किए गए`,
    allChecksPassedBadge: 'सभी जांच पास',
    workhorseV2SubIgnored:
      'आपकी पसंद के अनुसार कुछ जोखिम छोड़े गए हैं — सुरक्षा के लिए ऊपर "सुधार लागू करें" दबाएं।',
    workhorseV2SubClean: 'सभी चेतावनियां हल कर दी गई हैं और नियम सत्यापित हैं',
    fixSuffix: 'सुधार',
    overrideSuffix: 'अनदेखा',
    riskIgnoredPill: 'जोखिम अनदेखा',
    resolvedPill: 'हल हो गया',
    bypassedNote: (weight) =>
      `आपने इस चेतावनी को अनदेखा किया (+${weight}% जोखिम सक्रिय योजना में जुड़ा है)।`,

    weatherCardTitle: 'कार्यक्रम मौसम पूर्वानुमान',
    weatherLiveBadge: 'लाइव मौसम',
    weatherSeasonalBadge: 'मौसमी अनुमान',
    weatherRainChance: (pct) => `बारिश की संभावना: ${pct}%`,
    weatherHumidity: (pct) => `नमी: ${pct}%`,
    weatherConditions: {
      sunny: 'साफ और धूप',
      hot: 'तेज़ गर्मी',
      rainy: 'बारिश की संभावना',
      cloudy: 'हल्के बादल',
    },
    weatherAdvice: {
      sunny: 'मौसम सुहावना है! सामान्य छाया और पीने के पानी की व्यवस्था पर्याप्त है।',
      hot: 'तेज़ गर्मी की चेतावनी (>34°C): अतिरिक्त ठंडा पानी, पंखे/शामियाना और पानी पीने के ब्रेक रखें।',
      rainy: 'बारिश की चेतावनी: वाटरप्रूफ टेंट या अंदरूनी हॉल की व्यवस्था करें और 15 मिनट अतिरिक्त समय रखें।',
      cloudy: 'सुहावना बादल छाया मौसम: कार्यक्रम के लिए बढ़िया, बस हल्का रेन कवर पास रखें।',
    },

    auditVerifiedPlan: 'जांच-सत्यापित योजना',
    riskOverrideActive: 'जोखिम अनदेखी सक्रिय',
    adaptedCountPill: (count) => `अनुकूलित (${count} बदलाव)`,
    capLabel: 'सीमा',
    guestsWord: 'मेहमान',
    injectChaos: 'संकट जोड़ें',
    chaosMenuHeading: 'आपात स्थिति में योजना की जांच करें',
    copySummary: 'सारांश कॉपी करें',
    copied: 'कॉपी हो गया!',
    exportPrint: 'प्रिंट / सेव करें',

    tabSchedule: 'समय-सारणी',
    tabBudget: 'बजट विभाजन',
    tabChecklist: 'कार्य सूची',
    tabAnchorScript: 'एंकर स्क्रिप्ट',

    zeroClashesVerified: '0 समय टकराव सत्यापित',
    clashesDetected: (count) => `${count} समय टकराव मिला`,
    overBudgetBy: (amt) => `बजट से ${amt} अधिक`,
    exactCapMatch: (amt) => `सटीक बजट मिलान (${amt})`,
    unallocatedSurplus: (amt) => `${amt} शेष बचा`,
    percentReady: (pct) => `${pct}% तैयार`,

    conflictResolvedBadge: 'टकराव सुलझाया गया',
    v1OverlapActiveBadge: 'पुराना समय टकराव सक्रिय',
    adaptedBadge: 'अनुकूलित',
    chaosAdaptationPrefix: 'आपात बदलाव:',
    auditFixPrefix: 'जांच सुधार:',

    allocationVizTitle: 'बजट ग्राफ़ विश्लेषण',
    allocationVizSub: 'राशि बदलने पर ग्राफ़ तुरंत अपडेट होता है',
    donutLabel: 'डोनट',
    barLabel: 'बार चार्ट',
    itemizedBreakdownTitle: 'मद-वार बजट विवरण (संपादन योग्य)',
    itemizedBreakdownSubIgnored:
      'ड्राफ्ट 1 का अधिक खर्च दिख रहा है (बजट सुधार अनदेखा किया गया है)',
    itemizedBreakdownSubNormal:
      'लाइव ग्राफ़ और प्रतिशत देखने के लिए कोई भी राशि बदलें',
    resetVerifiedSplit: 'सत्यापित बजट वापस लाएं',
    totalAllocatedVsCap: (cap) => `कुल आवंटन बनाम सीमा (${cap})`,

    readinessTitle: 'तैयारी प्रगति',
    readinessProgressSub: (done, total) =>
      `${total} में से ${done} कार्य पूरे • अपने आप सेव होता है`,
    filterAll: 'सभी',
    priorityLabels: {
      High: 'उच्च',
      Medium: 'मध्यम',
      Low: 'सामान्य',
    },
    addedByAudit: 'जांच द्वारा जोड़ा गया',

    anchorTitle: (langName) => `इंटरैक्टिव एंकर स्क्रिप्ट स्टूडियो (${langName})`,
    anchorSubtitle: (eventType, guests) =>
      `${eventType} (${guests} मेहमान) के अनुसार • लंबाई, शैली और ड्राफ्ट लाइव बदलें`,
    copyScript: 'स्क्रिप्ट कॉपी करें',
    scriptCopied: 'स्क्रिप्ट कॉपी हुई!',
    downloadPrintScript: 'डाउनलोड / प्रिंट स्क्रिप्ट',
    stageDirectionPrefix: 'मंच निर्देश:',
    liveAnnouncementTag: 'अनुकूलित • लाइव घोषणा',
    scriptLengthLabel: 'अवधि',
    scriptLengthOptions: {
      short: 'छोटा (2–3 मि)',
      medium: 'मध्यम (5–7 मि)',
      long: 'विस्तृत (10+ मि)',
    },
    scriptToneLabel: 'शैली',
    scriptToneOptions: {
      formal: 'औपचारिक',
      energetic: 'मज़ेदार व ऊर्जावान',
      warm: 'आत्मीय व मिलनसार',
      professional: 'व्यावसायिक',
    },
    regenerateNewOption: 'नया विकल्प बनाएं',
    prevDraftLabel: 'पिछला ड्राफ्ट',
    nextDraftLabel: 'अगला ड्राफ्ट',
    draftLabel: (num, total) => `ड्राफ्ट ${num} / ${total}`,
    icebreakerChip: 'दर्शक संवाद जोड़ें',
    simplerWordsChip: 'सरल शब्द',

    settingsTitle: 'इंजन सेटिंग्स',
    settingsSubtitle:
      'बिना रुकावट वाले डेमो इंजन या लाइव जेमिनी एआई के बीच चुनें।',
    demoEngineTitle: 'भरोसेमंद डेमो इंजन',
    demoEngineDesc: 'सटीक गणित, शून्य एरर और ऑफलाइन भी चलता है।',
    geminiEngineTitle: 'लाइव जेमिनी एपीआई',
    geminiEngineDesc: 'सीधे जेमिनी 2.5 फ्लैश का उपयोग करता है (विफल होने पर डेमो बैकअप)।',
    apiKeyLabel: 'जेमिनी एपीआई कुंजी (वैकल्पिक)',
    apiKeyNote: 'यह केवल आपके ब्राउज़र में सुरक्षित रहती है।',
    cancel: 'रद्द करें',
    saveSettings: 'सेटिंग्स सेव करें',

    printScheduleHeading: (clashes) => `1. सत्यापित समय-सारणी (${clashes} समय टकराव)`,
    printBudgetHeading: (total) => `2. बजट विभाजन (कुल: ${total})`,
    printChecklistHeading: (done, total) => `3. तैयारी कार्य सूची (${done}/${total} पूर्ण)`,
    printScriptHeading: (langName) => `4. एंकर / मंच स्क्रिप्ट (${langName})`,
    printColTime: 'समय',
    printColSession: 'सत्र',
    printColLocation: 'स्थान',
    printColOwner: 'प्रभारी',
    printColCategory: 'श्रेणी',
    printColAmount: 'राशि',
    printColShare: 'हिस्सा',
    printColNotes: 'विवरण',

    toastSummaryCopied: 'योजना का सारांश कॉपी हो गया!',
    toastScriptCopied: (langName) => `एंकर स्क्रिप्ट (${langName}) कॉपी हो गई!`,
    toastClipboardUnavailable: 'क्लिपबोर्ड उपलब्ध नहीं — प्रिंट विकल्प का उपयोग करें।',
    toastBudgetReset: 'बजट को सत्यापित विभाजन पर रीसेट किया गया।',
    toastRiskIgnored: 'जोखिम अनदेखा किया गया — जोखिम मीटर और योजना अपडेट हुई।',
    toastRiskRestored: 'सुधार लागू किया गया — सुरक्षा बहाल हुई।',
    toastChaosAdapted: (emoji, label) => `${emoji} ${label} — एजेंट ट्रायो ने योजना बदल दी!`,
    toastPreChaosRestored: 'संकट से पहले वाली सुरक्षित योजना वापस आ गई।',
    toastEngineGemini: 'लाइव जेमिनी मोड चालू किया गया।',
    toastEngineDemo: 'भरोसेमंद डेमो इंजन चालू किया गया।',
    toastWorkspaceReset: 'कार्यक्षेत्र रीसेट हो गया।',
    toastLocationFound: (city) => `${city} का लाइव मौसम अपडेट हो गया।`,
    toastLocationUnavailable: 'लोकेशन नहीं मिल सकी — कृपया सूची से स्थान चुनें।',
    toastSelectLocationFirst: 'कृपया 6-अंकीय पिन कोड डालें या राज्य, जिला, तहसील और गांव चुनें।',

    categoryLabels: {
      Budget: 'बजट',
      Schedule: 'समय-सारणी',
      Logistics: 'व्यवस्था',
      Weather: 'मौसम',
      Capacity: 'क्षमता',
    },
    languageDisplayNames: {
      en: 'English',
      hi: 'हिंदी',
      mr: 'मराठी',
    },
  },

  mr: {
    appTitle: 'द एजंट ट्रायो',
    appBadge: 'एआय इव्हेंट प्लॅनर',
    appSubtitle: 'नियोजनकार • अंमलबजावणीकार • जोखीम तपासनीस',
    engineDemo: 'डेमो इंजिन',
    engineGemini: 'जेमिनी लाइव्ह',
    reset: 'रीसेट',
    toggleThemeLabel: 'डार्क किंवा लाइट थीम बदला',

    heroTitle: 'तीन एआय एजंट. शून्य बजेट गोंधळ. शून्य वेळेची टक्कर.',
    heroBodyPrefix:
      'तुमच्या कार्यक्रमाची माहिती भरा किंवा खालील तयार पर्याय निवडा. मास्टरमाइंड, वर्कहॉर्स आणि डेविल्स अॅडव्होकेट हवामान, जागेची क्षमता आणि बजेट तपासून अचूक नियोजन कसे करतात ते पहा.',
    heroMastermindRole: '१. मास्टरमाइंड (नियोजनकार)',
    heroMastermindDesc: 'प्रति पाहुणा बजेट, राखीव निधी, हवामान आणि जागेची मर्यादा ठरवतो.',
    heroWorkhorseRole: '२. वर्कहॉर्स (अंमलबजावणीकार)',
    heroWorkhorseDesc: 'संपूर्ण वेळापत्रक, बजेट विभागणी, कामांची यादी आणि अँकर स्क्रिप्ट तयार करतो.',
    heroAdvocateRole: '३. डेविल्स अॅडव्होकेट (तपासनीस)',
    heroAdvocateDesc: 'जास्त खर्च, वेळेची टक्कर, पाऊस/उष्णता आणि गर्दीचा धोका त्वरित पकडतो.',
    galleryHeading: 'कार्यक्रम प्रकार निवडा (क्लिक करा)',
    coverBannerBadge: 'लाइव्ह कार्यक्रम दृश्य',
    liveMoodPreviewLabel: 'ऑटो-निवडलेली थीम',
    debateBarTitle: 'एजंट लाइव्ह चर्चा',
    bubbleMastermind: 'बजेट, हवामान आणि जागेचे नियम ठरवत आहे!',
    bubbleWorkhorseV1: 'पहिला मसुदा तयार आहे — चला त्रुटी तपासूया!',
    bubbleAdvocate: 'थांबा! मला काही खरे धोके दिसले आहेत — ते सुधारूया!',
    bubbleWorkhorseV2: 'सर्व धोके दूर झाले! तुमची योजना सुरक्षित आणि सज्ज आहे!',
    bubbleWorkhorseOverride: 'मॅन्युअल दुर्लक्षित मोड सुरू — जोखीम मीटर अपडेट झाला आहे!',
    sliderHint: 'लाइव्ह बदलासाठी स्लाइडर सरकवा किंवा रक्कम बदला',

    configureBrief: 'कार्यक्रमाची माहिती भरा',
    eventTypeLabel: 'कार्यक्रमाचा प्रकार',
    eventTypePlaceholder: 'उदा. कॉलेज टेक फेस्ट, कार्यशाळा, वाढदिवस',
    eventDateLabel: 'कार्यक्रमाची तारीख',
    startTimeLabel: 'सुरुवातीची वेळ',
    endTimeLabel: 'समाप्तीची वेळ',
    errorInvalidTimeRange: 'समाप्तीची वेळ सुरुवातीच्या वेळेपेक्षा नंतरची असावी.',
    editEventButton: '← कार्यक्रम बदला',
    locationSectionLabel: 'संपूर्ण भारत प्रमाणित ठिकाण',
    indiaOnlyBadge: 'फक्त भारत',
    pincodeLabel: '६-अंकी भारतीय पिन कोड (ऐच्छिक)',
    pincodePlaceholder: 'उदा. 416416',
    pincodeChecking: 'पिन कोड शोधत आहे...',
    pincodeInvalid: 'पिन कोड सापडला नाही — योग्य अंक टाका किंवा शोध बॉक्स वापरा.',
    townSearchLabel: 'भारतातील कोणतेही गाव, तालुका, शहर किंवा जिल्हा शोधा',
    townSearchPlaceholder: 'उदा. मिरज, तासगाव, पलूस, सांगली, पुणे टाइप करा...',
    searchingPlaces: 'भारतातील ठिकाणे शोधत आहे...',
    noPlacesFound: 'कोणतेही प्रमाणित भारतीय ठिकाण सापडले नाही. दुसरे नाव किंवा पिन कोड टाका.',
    verifiedLocationBadge: 'प्रमाणित ठिकाण',
    selectLocationPrompt: 'शोधातून कोणतेही भारतीय गाव/शहर निवडा किंवा ६-अंकी पिन कोड टाका',
    fetchingLiveWeather: 'लाइव्ह हवामान लोड होत आहे...',
    useMyLocation: 'माझे ठिकाण घ्या',
    locating: 'शोधत आहे...',
    pinVillagesLabel: 'पोस्ट ऑफिस गाव निवडा',
    areaVerifiedBadge: 'क्षेत्रफळ प्रमाणित',
    errorPastDate: 'कृपया आजची किंवा पुढील तारीख निवडा. मागील तारीख चालणार नाही.',
    errorInvalidArea: 'कृपया योग्य जागेचे क्षेत्रफळ टाका (किमान ५० चौ. फूट).',
    errorUnverifiedLocation: 'कृपया शोध यादीतून प्रमाणित भारतीय ठिकाण निवडा किंवा ६-अंकी पिन कोड टाका.',
    venueAreaLabel: 'हॉल / जागेचे क्षेत्रफळ',
    unitSqFt: 'चौ. फूट',
    unitSqM: 'चौ. मीटर',
    seatedCapLabel: 'बसण्याची क्षमता',
    standingCapLabel: 'उभे राहण्याची क्षमता',
    peopleUnit: 'लोक',
    overcrowdingShortWarning: (fitStanding, enteredGuests) =>
      `गर्दीचा इशारा: तुमच्या जागेत साधारण ${fitStanding} लोक आरामात बसू शकतात, पण तुम्ही ${enteredGuests} पाहुणे टाकले आहेत!`,
    comfortableFitNote: (fitSeated, fitStanding) =>
      `आरामात साधारण ${fitSeated} बसून किंवा ${fitStanding} उभे राहून मावू शकतात.`,
    budgetLabel: 'एकूण बजेट',
    guestsLabel: 'पाहुणे',
    runAgentTrio: 'एजंट ट्रायो सुरू करा',
    agentsWorking: 'एजंट काम करत आहेत...',

    warRoomTitle: 'लाइव्ह एजंट वॉर रूम',
    warRoomSubtitle:
      'मास्टरमाइंड कसे नियम ठरवतो, वर्कहॉर्स मसुदा बनवतो आणि डेविल्स अॅडव्होकेट हवामान, जागा व बजेट कसे तपासतो ते पहा.',
    stageActive: (stage) => `टप्पा ${stage}/४ सुरू`,
    userOverridesBadge: (count) => `${count} जोखीम दुर्लक्षित`,
    auditPassedBadge: '४/४ तपासणी यशस्वी',
    skipToVerified: 'थेट अंतिम योजना पहा',
    replayLoop: 'पुन्हा पहा',
    stepMastermind: '१. मास्टरमाइंड',
    stepWorkhorseV1: '२. वर्कहॉर्स मसुदा १',
    stepAdvocate: '३. डेविल्स अॅडव्होकेट',
    stepWorkhorseV2: '४. अंतिम सुधारित योजना',

    riskOMeterTitle: 'जोखीम मीटर',
    riskHigh: 'जास्त धोका',
    riskElevated: 'मध्यम धोका',
    riskPassed: 'तपासणी सुरक्षित',
    riskSubShock: 'आकस्मिक संकट आले!',
    riskSubScoping: 'मास्टरमाइंड विश्लेषण सुरू...',
    riskSubV1: 'मसुदा १ मध्ये त्रुटी आहेत',
    riskSubFlagged: (count) => `${count} धोके आढळले`,
    riskSubIgnored: (count) => `वापरकर्त्याने ${count} धोके दुर्लक्षित केले`,
    riskSubAdapted: (label) => `${label} नुसार बदलले`,
    riskSubApplied: 'सर्व सुधारणा लागू केल्या',

    chaosActiveBadge: 'आकस्मिक संकट चाचणी सुरू',
    restorePreChaos: 'आधीची सुरक्षित योजना परत आणा',
    advocateAlertHeading: 'डेविल्स अॅडव्होकेट इशारा',
    mastermindDirectiveHeading: 'मास्टरमाइंड आदेश',
    workhorseAdaptHeading: 'वर्कहॉर्स सुधारणा',

    mastermindName: 'मास्टरमाइंड',
    architectRole: 'नियोजनकार',
    mastermindSub: 'कामांची विभागणी आणि नियम निश्चिती',
    perGuestUnit: 'पाहुणा',
    spanUnit: 'तास कालावधी',
    riskTierLabels: {
      Low: 'कमी गुंतागुंत',
      Moderate: 'मध्यम गुंतागुंत',
      'High Complexity': 'उच्च गुंतागुंत',
    },
    workhorseV1Name: 'वर्कहॉर्स — पहिला मसुदा',
    executorRole: 'अंमलबजावणीकार',
    workhorseV1Sub: 'सुरुवातीचे वेळापत्रक, बजेट विभागणी आणि कामांची यादी',
    v1TotalLabel: 'मसुदा १ एकूण',
    slotsUnit: 'सत्रे',
    advocateName: 'डेविल्स अॅडव्होकेट — संवादात्मक जोखीम तपासणी',
    auditorRole: 'तपासनीस',
    advocateSub:
      'सुधारणा स्वीकारा किंवा धोका दुर्लक्षित करा — जोखीम मीटर आणि योजना लगेच बदलतात',
    itemsFlaggedBadge: (count) => `${count} त्रुटी आढळल्या`,
    riskWeightTag: (weight) => `+${weight}% धोका`,
    applyFix: 'सुधारणा लागू करा',
    ignoreRisk: 'धोका दुर्लक्षित करा',
    workhorseV2Name: 'वर्कहॉर्स — तपासलेली आणि सुधारित योजना',
    ignoredByUserBadge: (count) => `${count} दुर्लक्षित केले`,
    allChecksPassedBadge: 'सर्व तपासण्या यशस्वी',
    workhorseV2SubIgnored:
      'तुमच्या निर्णयानुसार काही धोके तसेच ठेवले आहेत — सुरक्षिततेसाठी वर "सुधारणा लागू करा" दाबा.',
    workhorseV2SubClean: 'सर्व इशाऱ्यांवर उपाय केले आहेत आणि नियम तपासले आहेत',
    fixSuffix: 'सुधारणा',
    overrideSuffix: 'दुर्लक्षित',
    riskIgnoredPill: 'धोका दुर्लक्षित',
    resolvedPill: 'सुटले',
    bypassedNote: (weight) =>
      `तुम्ही हा इशारा दुर्लक्षित केला (+${weight}% धोका सध्याच्या योजनेत कायम आहे).`,

    weatherCardTitle: 'कार्यक्रम हवामान अंदाज',
    weatherLiveBadge: 'लाइव्ह हवामान',
    weatherSeasonalBadge: 'हंगामी अंदाज',
    weatherRainChance: (pct) => `पावसाची शक्यता: ${pct}%`,
    weatherHumidity: (pct) => `आर्द्रता: ${pct}%`,
    weatherConditions: {
      sunny: 'स्वच्छ आणि ऊन',
      hot: 'कडक उन्हाळा',
      rainy: 'पावसाची शक्यता',
      cloudy: 'ढगाळ हवामान',
    },
    weatherAdvice: {
      sunny: 'हवामान छान आहे! नेहमीची सावली आणि पिण्याच्या पाण्याची सोय पुरेशी आहे.',
      hot: 'अतिउष्णतेचा इशारा (>३४°C): जादा थंड पाणी, कुलर/पंखे, मंडप सावली आणि पाणी पिण्याचे ब्रेक ठेवा.',
      rainy: 'पावसाचा इशारा: वॉटरप्रूफ मंडप किंवा बंदिस्त हॉलची सोय करा आणि १५ मिनिटे जादा वेळ ठेवा.',
      cloudy: 'आल्हाददायक ढगाळ हवामान: कार्यक्रमासाठी उत्तम, फक्त पावसाची हलकी तयारी जवळ ठेवा.',
    },

    auditVerifiedPlan: 'तपासणी-प्रमाणित योजना',
    riskOverrideActive: 'धोका दुर्लक्षित मोड सुरू',
    adaptedCountPill: (count) => `सुधारित (${count} बदल)`,
    capLabel: 'मर्यादा',
    guestsWord: 'पाहुणे',
    injectChaos: 'संकट आणा',
    chaosMenuHeading: 'आकस्मिक परिस्थितीत योजना तपासा',
    copySummary: 'सारांश कॉपी करा',
    copied: 'कॉपी झाले!',
    exportPrint: 'प्रिंट / सेव्ह करा',

    tabSchedule: 'वेळापत्रक',
    tabBudget: 'बजेट विभागणी',
    tabChecklist: 'कामांची यादी',
    tabAnchorScript: 'अँकर स्क्रिप्ट',

    zeroClashesVerified: '० वेळेची टक्कर प्रमाणित',
    clashesDetected: (count) => `${count} वेळेची टक्कर आढळली`,
    overBudgetBy: (amt) => `बजेटपेक्षा ${amt} जास्त`,
    exactCapMatch: (amt) => `अचूक बजेट जुळले (${amt})`,
    unallocatedSurplus: (amt) => `${amt} शिल्लक उरले`,
    percentReady: (pct) => `${pct}% तयार`,

    conflictResolvedBadge: 'वेळेची अडचण सुटली',
    v1OverlapActiveBadge: 'जुनी वेळेची टक्कर सुरू',
    adaptedBadge: 'सुधारित',
    chaosAdaptationPrefix: 'संकट बदल:',
    auditFixPrefix: 'तपासणी सुधारणा:',

    allocationVizTitle: 'बजेट आलेख विश्लेषण',
    allocationVizSub: 'रक्कम बदलताच आलेख लगेच बदलतो',
    donutLabel: 'डोनट',
    barLabel: 'बार चार्ट',
    itemizedBreakdownTitle: 'खर्चाची सविस्तर यादी (बदलण्यायोग्य)',
    itemizedBreakdownSubIgnored:
      'मसुदा १ मधील जास्त खर्च दिसत आहे (बजेट सुधारणा दुर्लक्षित केली आहे)',
    itemizedBreakdownSubNormal:
      'लाइव्ह आलेख आणि टक्केवारी तपासण्यासाठी कोणतीही रक्कम बदला',
    resetVerifiedSplit: 'प्रमाणित बजेट परत आणा',
    totalAllocatedVsCap: (cap) => `एकूण वाटप विरुद्ध मर्यादा (${cap})`,

    readinessTitle: 'तयारीची प्रगती',
    readinessProgressSub: (done, total) =>
      `${total} पैकी ${done} कामे पूर्ण • आपोआप सेव्ह होते`,
    filterAll: 'सर्व',
    priorityLabels: {
      High: 'अत्यावश्यक',
      Medium: 'मध्यम',
      Low: 'कमी',
    },
    addedByAudit: 'तपासणीतून जोडले',

    anchorTitle: (langName) => `इंटरअॅक्टिव्ह अँकर स्क्रिप्ट स्टुडिओ (${langName})`,
    anchorSubtitle: (eventType, guests) =>
      `${eventType} (${guests} पाहुणे) साठी तयार • लांबी, शैली आणि मसुदे थेट बदला`,
    copyScript: 'स्क्रिप्ट कॉपी करा',
    scriptCopied: 'स्क्रिप्ट कॉपी झाली!',
    downloadPrintScript: 'डाउनलोड / प्रिंट स्क्रिप्ट',
    stageDirectionPrefix: 'मंच सूचना:',
    liveAnnouncementTag: 'सुधारित • तात्काळ घोषणा',
    scriptLengthLabel: 'लांबी',
    scriptLengthOptions: {
      short: 'लहान (२–३ मि)',
      medium: 'मध्यम (५–७ मि)',
      long: 'सविस्तर (१०+ मि)',
    },
    scriptToneLabel: 'शैली',
    scriptToneOptions: {
      formal: 'औपचारिक',
      energetic: 'मजेशीर व उत्साही',
      warm: 'आपुलकीची व मैत्रीपूर्ण',
      professional: 'व्यावसायिक',
    },
    regenerateNewOption: 'नवीन पर्याय तयार करा',
    prevDraftLabel: 'मागील मसुदा',
    nextDraftLabel: 'पुढील मसुदा',
    draftLabel: (num, total) => `मसुदा ${num} / ${total}`,
    icebreakerChip: 'प्रेक्षक संवाद जोडा',
    simplerWordsChip: 'सोपे शब्द',

    settingsTitle: 'इंजिन सेटिंग्ज',
    settingsSubtitle:
      'विनाअडथळा चालणारे डेमो इंजिन किंवा लाइव्ह जेमिनी एआय निवडा.',
    demoEngineTitle: 'भक्कम डेमो इंजिन',
    demoEngineDesc: 'अचूक गणित, शून्य अडचण आणि ऑफलाइनही चालते.',
    geminiEngineTitle: 'लाइव्ह जेमिनी एपीआय',
    geminiEngineDesc: 'थेट जेमिनी २.५ फ्लॅश वापरते (अडचण आल्यास डेमो बॅकअप).',
    apiKeyLabel: 'जेमिनी एपीआय की (ऐच्छिक)',
    apiKeyNote: 'ही फक्त तुमच्या ब्राउझरमध्ये सुरक्षित राहते.',
    cancel: 'रद्द करा',
    saveSettings: 'सेटिंग्ज सेव्ह करा',

    printScheduleHeading: (clashes) => `१. प्रमाणित वेळापत्रक (${clashes} वेळेची टक्कर)`,
    printBudgetHeading: (total) => `२. बजेट विभागणी (एकूण: ${total})`,
    printChecklistHeading: (done, total) => `३. तयारीची यादी (${done}/${total} पूर्ण)`,
    printScriptHeading: (langName) => `४. अँकर / सूत्रसंचालन स्क्रिप्ट (${langName})`,
    printColTime: 'वेळ',
    printColSession: 'सत्र',
    printColLocation: 'ठिकाण',
    printColOwner: 'प्रमुख',
    printColCategory: 'विभाग',
    printColAmount: 'रक्कम',
    printColShare: 'टक्केवारी',
    printColNotes: 'तपशील',

    toastSummaryCopied: 'योजनेचा सारांश कॉपी झाला!',
    toastScriptCopied: (langName) => `अँकर स्क्रिप्ट (${langName}) कॉपी झाली!`,
    toastClipboardUnavailable: 'क्लिपबोर्ड उपलब्ध नाही — प्रिंट पर्याय वापरा.',
    toastBudgetReset: 'बजेट प्रमाणित विभागणीवर परत आणले.',
    toastRiskIgnored: 'धोका दुर्लक्षित केला — जोखीम मीटर आणि योजना बदलली.',
    toastRiskRestored: 'सुधारणा लागू केली — सुरक्षितता परत आली.',
    toastChaosAdapted: (emoji, label) => `${emoji} ${label} — एजंट ट्रायोने योजना सुधारली!`,
    toastPreChaosRestored: 'संकटापूर्वीची सुरक्षित योजना परत आली.',
    toastEngineGemini: 'लाइव्ह जेमिनी मोड सुरू केला.',
    toastEngineDemo: 'भक्कम डेमो इंजिन सुरू केले.',
    toastWorkspaceReset: 'वर्कस्पेस रीसेट झाले.',
    toastLocationFound: (city) => `${city} चे लाइव्ह हवामान घेतले आहे.`,
    toastLocationUnavailable: 'जीपीएस लोकेशन मिळाले नाही — कृपया यादीतून ठिकाण निवडा.',
    toastSelectLocationFirst: 'कृपया ६-अंकी पिन कोड टाका किंवा राज्य, जिल्हा, तालुका आणि गाव निवडा.',

    categoryLabels: {
      Budget: 'बजेट',
      Schedule: 'वेळापत्रक',
      Logistics: 'व्यवस्थापन',
      Weather: 'हवामान',
      Capacity: 'क्षमता',
    },
    languageDisplayNames: {
      en: 'English',
      hi: 'हिंदी',
      mr: 'मराठी',
    },
  },
};
