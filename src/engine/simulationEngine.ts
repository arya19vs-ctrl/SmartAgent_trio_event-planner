import {
  AuditIssue,
  BudgetCategory,
  ChecklistTask,
  EventInput,
  EventPlan,
  ScheduleSlot,
  ScriptLanguage,
  VenueCapacityInfo,
  WeatherReport,
} from '../types/planner';
import { calculateVenueCapacity } from './capacityCalculator';
import { formatMoney, formatShortDate, localizeEventType } from './presets';
import {
  computeRawFactorRisks,
  getAuditDeltaForIssue,
  isScheduleTooTight,
} from './riskCalculator';
import { estimateSeasonalWeather } from './weatherService';

type EventArchetype = 'tech-fest' | 'workshop' | 'party' | 'conference' | 'custom';

interface LocalizedBudgetItem {
  category: Record<ScriptLanguage, string>;
  weight: number;
  v1OverspendFactor: number;
  notes: (g: number, type: string, lang: ScriptLanguage) => string;
  color: string;
}

const CHART_COLORS = [
  '#6366f1', // Indigo
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Violet
];

function detectArchetype(eventType: string): EventArchetype {
  const lower = eventType.toLowerCase();
  if (
    lower.includes('fest') ||
    lower.includes('hackathon') ||
    lower.includes('symposium') ||
    lower.includes('expo') ||
    lower.includes('फेस्ट')
  ) {
    return 'tech-fest';
  }
  if (
    lower.includes('workshop') ||
    lower.includes('bootcamp') ||
    lower.includes('training') ||
    lower.includes('seminar') ||
    lower.includes('कार्यशाला') ||
    lower.includes('कार्यशाळा')
  ) {
    return 'workshop';
  }
  if (
    lower.includes('birthday') ||
    lower.includes('party') ||
    lower.includes('anniversary') ||
    lower.includes('celebration') ||
    lower.includes('जन्मदिन') ||
    lower.includes('वाढदिवस')
  ) {
    return 'party';
  }
  if (
    lower.includes('conference') ||
    lower.includes('summit') ||
    lower.includes('meetup') ||
    lower.includes('launch')
  ) {
    return 'conference';
  }
  return 'custom';
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTimeStr(totalMins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function fitSlotsToWindow(
  rawSlots: ScheduleSlot[],
  startTimeStr: string,
  endTimeStr: string,
  lang: ScriptLanguage = 'en'
): ScheduleSlot[] {
  if (rawSlots.length === 0) return rawSlots;
  const startM = timeToMinutes(startTimeStr || '10:00');
  const rawEndM = timeToMinutes(endTimeStr || '16:00');
  const totalWindow = Math.max(rawSlots.length * 5, rawEndM - startM);

  const rawDurs = rawSlots.map((s) =>
    Math.max(10, timeToMinutes(s.endTime) - timeToMinutes(s.startTime))
  );
  const rawTotal = rawDurs.reduce((a, b) => a + b, 0);

  const step = totalWindow % 5 === 0 && totalWindow >= rawSlots.length * 10 ? 5 : 1;
  const totalUnits = Math.round(totalWindow / step);
  const exactUnits = rawDurs.map((d) => (d / rawTotal) * totalUnits);
  const units = exactUnits.map((u) => Math.max(1, Math.floor(u)));

  let assigned = units.reduce((a, b) => a + b, 0);
  while (assigned < totalUnits) {
    let bestIdx = 0;
    let bestFrac = -Infinity;
    for (let i = 0; i < exactUnits.length; i++) {
      const frac = exactUnits[i] - units[i];
      if (frac > bestFrac) {
        bestFrac = frac;
        bestIdx = i;
      }
    }
    units[bestIdx] += 1;
    assigned += 1;
  }
  while (assigned > totalUnits) {
    let bestIdx = 0;
    let bestExcess = -Infinity;
    for (let i = 0; i < units.length; i++) {
      if (units[i] > 1 && units[i] - exactUnits[i] > bestExcess) {
        bestExcess = units[i] - exactUnits[i];
        bestIdx = i;
      }
    }
    units[bestIdx] -= 1;
    assigned -= 1;
  }

  let cursor = startM;
  return rawSlots.map((slot, idx) => {
    const durMins = units[idx] * step;
    const slotStart = cursor;
    const slotEnd = idx === rawSlots.length - 1 ? startM + totalWindow : cursor + durMins;
    cursor = slotEnd;

    const prevDur = idx > 0 ? units[idx - 1] * step : durMins;
    let v1StartTime: string | undefined;
    let v1EndTime: string | undefined;
    let revisionNote = slot.revisionNote;

    if (slot.v1StartTime) {
      const overlap = Math.max(5, Math.min(20, Math.floor(prevDur / 3)));
      const v1Start = Math.max(startM, slotStart - overlap);
      v1StartTime = minutesToTimeStr(v1Start);
      v1EndTime = minutesToTimeStr(slotEnd);
      const fromLabel = formatMinutes12h(v1Start, lang);
      const toLabel = formatMinutes12h(slotStart, lang);
      revisionNote =
        lang === 'hi'
          ? `${fromLabel} से बदलकर ${toLabel} किया (${overlap} मि टकराव खत्म)।`
          : lang === 'mr'
          ? `${fromLabel} ऐवजी ${toLabel} ला घेतले (${overlap} मि टक्कर सुटली).`
          : `Shifted from ${fromLabel} to ${toLabel} (resolved ${overlap}m overlap).`;
    }

    return {
      ...slot,
      startTime: minutesToTimeStr(slotStart),
      endTime: minutesToTimeStr(slotEnd),
      ...(v1StartTime ? { v1StartTime, v1EndTime } : {}),
      ...(revisionNote ? { revisionNote } : {}),
    };
  });
}

export function formatMinutes12h(
  totalMins: number,
  lang: ScriptLanguage = 'en'
): string {
  const h24 = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(m).padStart(2, '0');

  if (lang === 'hi') {
    const tag = h24 < 12 ? 'सुबह' : h24 < 17 ? 'दोपहर' : 'शाम';
    return `${h12}:${mm} ${tag}`;
  }
  if (lang === 'mr') {
    const tag = h24 < 12 ? 'सकाळी' : h24 < 17 ? 'दुपारी' : 'संध्याकाळी';
    return `${tag} ${h12}:${mm}`;
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  return `${h12}:${mm} ${period}`;
}

export function computeDurationLabel(
  startTime: string,
  endTime: string,
  lang: ScriptLanguage = 'en'
): string {
  const diff = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (diff <= 0) return lang === 'en' ? '0m' : lang === 'hi' ? '0 मि' : '० मि';
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  if (lang === 'hi') {
    if (hrs > 0 && mins > 0) return `${hrs} घं ${mins} मि`;
    if (hrs > 0) return `${hrs} घंटे`;
    return `${mins} मिनट`;
  }
  if (lang === 'mr') {
    if (hrs > 0 && mins > 0) return `${hrs} ता ${mins} मि`;
    if (hrs > 0) return `${hrs} तास`;
    return `${mins} मिनिटे`;
  }
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

export function countScheduleClashes(schedule: ScheduleSlot[]): number {
  const sorted = [...schedule].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  );
  let clashes = 0;
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = timeToMinutes(sorted[i - 1].endTime);
    const currStart = timeToMinutes(sorted[i].startTime);
    if (currStart < prevEnd) {
      clashes++;
    }
  }
  return clashes;
}

function getBudgetBlueprint(
  archetype: EventArchetype,
  weather: WeatherReport
): LocalizedBudgetItem[] {
  const isRainy = weather.condition === 'rainy';
  const isHot = weather.condition === 'hot';

  const weatherExtraNote = (lang: ScriptLanguage): string => {
    if (isRainy) {
      return lang === 'hi'
        ? ' + वाटरप्रूफ टेंट और रेन कवर सुरक्षा'
        : lang === 'mr'
        ? ' + वॉटरप्रूफ मंडप आणि पावसाळी सुरक्षा'
        : ' + waterproof tent & rain-cover gear';
    }
    if (isHot) {
      return lang === 'hi'
        ? ' + कूलर, पंखे और अतिरिक्त ठंडा पानी'
        : lang === 'mr'
        ? ' + कुलर, पंखे आणि जादा थंड पाणी'
        : ' + extra cold water, fans & shade';
    }
    return '';
  };

  if (archetype === 'tech-fest') {
    return [
      {
        category: {
          en: 'Venue, Stage & AV Production',
          hi: 'हॉल, मंच और साउंड सिस्टम',
          mr: 'हॉल, स्टेज आणि साउंड व्यवस्था',
        },
        weight: isRainy ? 30 : 28,
        v1OverspendFactor: 1.18,
        notes: (g, _t, lang) =>
          (lang === 'hi'
            ? `${g} लोगों के लिए मुख्य हॉल, माइक, स्क्रीन और बिजली बैकअप`
            : lang === 'mr'
            ? `${g} पाहुण्यांसाठी मुख्य हॉल, माइक, स्क्रीन आणि वीज बॅकअप`
            : `Main auditorium PA, display & backup power for ${g} attendees`) +
          (isRainy ? weatherExtraNote(lang) : ''),
        color: CHART_COLORS[0],
      },
      {
        category: {
          en: 'Catering & Hydration Stations',
          hi: 'भोजन, नाश्ता और पानी व्यवस्था',
          mr: 'जेवण, अल्पोपहार आणि पाणी व्यवस्था',
        },
        weight: isHot ? 29 : 26,
        v1OverspendFactor: 1.15,
        notes: (g, _t, lang) =>
          (lang === 'hi'
            ? `${g} मेहमानों के लिए लंच, शाम की चाय-नाश्ता और पानी स्टेशन`
            : lang === 'mr'
            ? `${g} पाहुण्यांसाठी दुपारचे जेवण, चहा-नाश्ता आणि पाण्याचे स्टॉल`
            : `Lunch, tea/snacks & hydration stations for ${g} guests`) +
          (isHot ? weatherExtraNote(lang) : ''),
        color: CHART_COLORS[1],
      },
      {
        category: {
          en: 'Prizes, Swag & Speaker Gifts',
          hi: 'पुरस्कार, किट और अतिथि सम्मान',
          mr: 'बक्षिसे, किट आणि पाहुण्यांचा सन्मान',
        },
        weight: 20,
        v1OverspendFactor: 1.2,
        notes: (g, _t, lang) =>
          lang === 'hi'
            ? `विजेता पुरस्कार, प्रमाणपत्र और ${g} प्रतिभागी किट`
            : lang === 'mr'
            ? `विजेत्यांची बक्षिसे, प्रमाणपत्रे आणि ${g} जणांसाठी किट`
            : `Competition prizes, certificates & ${g} participant kits`,
        color: CHART_COLORS[2],
      },
      {
        category: {
          en: 'High-Speed Wi-Fi & Power Ops',
          hi: 'वाई-फाई, बिजली और तकनीकी टीम',
          mr: 'वाय-फाय, वीज आणि तांत्रिक मदत',
        },
        weight: 10,
        v1OverspendFactor: 1.05,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'अतिरिक्त वाई-फाई राउटर, एक्सटेंशन बोर्ड और स्वयंसेवक उपकरण'
            : lang === 'mr'
            ? 'जादा वाय-फाय राउटर, एक्सटेंशन बोर्ड आणि स्वयंसेवक साधने'
            : 'Bandwidth boosters, power extension reels & coordinator gear',
        color: CHART_COLORS[3],
      },
      {
        category: {
          en: 'Signage, Badges & Print',
          hi: 'बैनर, दिशा बोर्ड और पहचान पत्र',
          mr: 'बॅनर, दिशा फलक आणि ओळखपत्रे',
        },
        weight: 7,
        v1OverspendFactor: 1.1,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'प्रवेश बैनर, दिशा बोर्ड और पहचान बैज'
            : lang === 'mr'
            ? 'प्रवेश बॅनर, दिशा फलक आणि ओळखपत्रे'
            : 'Standees, wayfinding signage, badges & schedule print',
        color: CHART_COLORS[4],
      },
      {
        category: {
          en: 'Emergency & Weather Reserve',
          hi: 'आपातकालीन और मौसम रिज़र्व फंड',
          mr: 'आकस्मिक आणि हवामान राखीव निधी',
        },
        weight: isRainy || isHot ? 9 : 8,
        v1OverspendFactor: 0,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'अचानक ज़रूरतों और मौसम बदलाव के लिए सुरक्षित फंड'
            : lang === 'mr'
            ? 'अचानक येणाऱ्या गरजांसाठी आणि हवामान बदलासाठी राखीव निधी'
            : 'Safety & weather buffer locked after audit',
        color: CHART_COLORS[5],
      },
    ];
  }

  if (archetype === 'workshop') {
    return [
      {
        category: {
          en: 'Room & Projector / Audio Setup',
          hi: 'हॉल, प्रोजेक्टर और साउंड व्यवस्था',
          mr: 'हॉल, प्रोजेक्टर आणि साउंड व्यवस्था',
        },
        weight: isRainy ? 28 : 26,
        v1OverspendFactor: 1.18,
        notes: (g, _t, lang) =>
          (lang === 'hi'
            ? `${g} लोगों के लिए लैब हॉल, प्रोजेक्टर और माइक व्यवस्था`
            : lang === 'mr'
            ? `${g} जणांसाठी लॅब हॉल, प्रोजेक्टर आणि माइकची सोय`
            : `Training room, projector & mic setup for ${g} learners`) +
          (isRainy ? weatherExtraNote(lang) : ''),
        color: CHART_COLORS[0],
      },
      {
        category: {
          en: 'Refreshments & Water Breaks',
          hi: 'चाय-नाश्ता और पेय व्यवस्था',
          mr: 'चहा-नाश्ता आणि पिण्याचे पाणी',
        },
        weight: isHot ? 28 : 25,
        v1OverspendFactor: 1.16,
        notes: (g, _t, lang) =>
          (lang === 'hi'
            ? `${g} प्रतिभागियों के लिए दो बार चाय-कॉफी और नाश्ता`
            : lang === 'mr'
            ? `${g} जणांसाठी दोन वेळा चहा-कॉफी आणि खाऊ`
            : `Two coffee breaks & snack boxes for ${g} attendees`) +
          (isHot ? weatherExtraNote(lang) : ''),
        color: CHART_COLORS[1],
      },
      {
        category: {
          en: 'Workbooks & Starter Kits',
          hi: 'अभ्यास पुस्तिका और किट',
          mr: 'अभ्यास पुस्तिका आणि किट',
        },
        weight: 21,
        v1OverspendFactor: 1.22,
        notes: (g, _t, lang) =>
          lang === 'hi'
            ? `${g} लोगों के लिए नोटपैड, पेन, बैज और अभ्यास सामग्री`
            : lang === 'mr'
            ? `${g} जणांसाठी वही, पेन, बॅज आणि अभ्यास साहित्य`
            : `Notepads, badges, pens & starter handouts (${g} sets)`,
        color: CHART_COLORS[2],
      },
      {
        category: {
          en: 'Instructor & Mentor Support',
          hi: 'प्रशिक्षक और सहायक टीम खर्च',
          mr: 'प्रशिक्षक आणि मदतगार खर्च',
        },
        weight: 11,
        v1OverspendFactor: 1.08,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'प्रशिक्षक यात्रा भत्ता और मेंटर सहयोग राशि'
            : lang === 'mr'
            ? 'प्रशिक्षक प्रवास खर्च आणि सहाय्यक मानधन'
            : 'Facilitator travel & teaching assistant stipends',
        color: CHART_COLORS[3],
      },
      {
        category: {
          en: 'Power Strips & Internet Backup',
          hi: 'बिजली बोर्ड और इंटरनेट बैकअप',
          mr: 'वीज बोर्ड आणि इंटरनेट बॅकअप',
        },
        weight: 7,
        v1OverspendFactor: 1.0,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'एक्सटेंशन बोर्ड, 5G हॉटस्पॉट और अतिरिक्त केबल'
            : lang === 'mr'
            ? 'एक्सटेंशन बोर्ड, ५जी हॉटस्पॉट आणि जादा केबल्स'
            : 'Surge strips, 5G hotspot backup & spare cables',
        color: CHART_COLORS[4],
      },
      {
        category: {
          en: 'Emergency Reserve',
          hi: 'आपातकालीन रिज़र्व फंड',
          mr: 'आकस्मिक राखीव निधी',
        },
        weight: 8,
        v1OverspendFactor: 0,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'अचानक खर्च और सुरक्षा के लिए आरक्षित राशि'
            : lang === 'mr'
            ? 'अचानक येणाऱ्या खर्चासाठी राखीव निधी'
            : 'Safety reserve added after audit',
        color: CHART_COLORS[5],
      },
    ];
  }

  if (archetype === 'party') {
    return [
      {
        category: {
          en: 'Food, Cake & Cold Drinks',
          hi: 'भोजन, केक और ठंडे पेय',
          mr: 'जेवण, केक आणि थंड पेये',
        },
        weight: isHot ? 40 : 38,
        v1OverspendFactor: 1.2,
        notes: (g, _t, lang) =>
          (lang === 'hi'
            ? `${g} मेहमानों के लिए स्पेशल केक, स्नैक्स और डिनर`
            : lang === 'mr'
            ? `${g} पाहुण्यांसाठी खास केक, स्नॅक्स आणि जेवण`
            : `Custom cake, snacks & dinner spread for ${g} guests`) +
          (isHot ? weatherExtraNote(lang) : ''),
        color: CHART_COLORS[0],
      },
      {
        category: {
          en: 'Venue & Seating Setup',
          hi: 'जगह और बैठने की व्यवस्था',
          mr: 'जागा आणि बसण्याची सोय',
        },
        weight: isRainy ? 25 : 22,
        v1OverspendFactor: 1.14,
        notes: (g, _t, lang) =>
          (lang === 'hi'
            ? `${g} लोगों के लिए हॉल/लॉन बुकिंग और अतिरिक्त कुर्सियाँ`
            : lang === 'mr'
            ? `${g} पाहुण्यांसाठी हॉल/लॉन आणि जादा खुर्च्या`
            : `Lounge/hall booking with extra seating for ${g} guests`) +
          (isRainy ? weatherExtraNote(lang) : ''),
        color: CHART_COLORS[1],
      },
      {
        category: {
          en: 'Decor, Lights & Photo Corner',
          hi: 'सजावट, लाइट्स और फोटो कॉर्नर',
          mr: 'सजावट, लाइट्स आणि फोटो कॉर्नर',
        },
        weight: 16,
        v1OverspendFactor: 1.25,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'गुब्बारे, फेयरी लाइट्स, टेबल सजावट और स्वागत बोर्ड'
            : lang === 'mr'
            ? 'फुगे, फेअरी लाइट्स, टेबल सजावट आणि स्वागत फलक'
            : 'Balloon arch, fairy lights & photo backdrop setup',
        color: CHART_COLORS[2],
      },
      {
        category: {
          en: 'Music, Games & Return Gifts',
          hi: 'संगीत, खेल और रिटर्न गिफ्ट',
          mr: 'संगीत, खेळ आणि रिटर्न गिफ्ट',
        },
        weight: 13,
        v1OverspendFactor: 1.1,
        notes: (g, _t, lang) =>
          lang === 'hi'
            ? `स्पीकर, पार्टी गेम्स और ${g} छोटे उपहार पैक`
            : lang === 'mr'
            ? `स्पीकर, मजेशीर खेळ आणि ${g} रिटर्न गिफ्ट पॅक`
            : `Speaker system, games & ${g} guest favor bags`,
        color: CHART_COLORS[3],
      },
      {
        category: {
          en: 'Safety & Extra Supplies Buffer',
          hi: 'अतिरिक्त सामान और रिज़र्व फंड',
          mr: 'जादा साहित्य आणि राखीव निधी',
        },
        weight: 9,
        v1OverspendFactor: 0,
        notes: (_g, _t, lang) =>
          lang === 'hi'
            ? 'बर्फ, डिस्पोज़ेबल और अंतिम समय की ज़रूरतों के लिए'
            : lang === 'mr'
            ? 'बर्फ, डिस्पोजेबल साहित्य आणि ऐनवेळच्या गरजांसाठी'
            : 'Buffer for last-minute guests, ice & supplies',
        color: CHART_COLORS[5],
      },
    ];
  }

  // Generic / Custom Event
  return [
    {
      category: {
        en: 'Venue & Audio-Visual Setup',
        hi: 'स्थान और साउंड-स्क्रीन व्यवस्था',
        mr: 'जागा आणि साउंड-स्क्रीन व्यवस्था',
      },
      weight: isRainy ? 32 : 30,
      v1OverspendFactor: 1.18,
      notes: (g, type, lang) =>
        (lang === 'hi'
          ? `${g} मेहमानों (${type}) के लिए हॉल, माइक और डिस्प्ले`
          : lang === 'mr'
          ? `${g} पाहुण्यांसाठी (${type}) हॉल, माइक आणि स्क्रीन`
          : `Hall booking, audio & display for ${g} guests (${type})`) +
        (isRainy ? weatherExtraNote(lang) : ''),
      color: CHART_COLORS[0],
    },
    {
      category: {
        en: 'Food & Guest Hospitality',
        hi: 'भोजन और अतिथि सत्कार',
        mr: 'जेवण आणि पाहुणचार',
      },
      weight: isHot ? 30 : 28,
      v1OverspendFactor: 1.16,
      notes: (g, _t, lang) =>
        (lang === 'hi'
          ? `${g} लोगों के लिए भोजन, स्वागत पेय और सर्विस स्टाफ`
          : lang === 'mr'
          ? `${g} लोकांसाठी जेवण, स्वागत पेय आणि सेवा कर्मचारी`
          : `Meals, welcome drinks & service staff for ${g} guests`) +
        (isHot ? weatherExtraNote(lang) : ''),
      color: CHART_COLORS[1],
    },
    {
      category: {
        en: 'Event Kits & Signage',
        hi: 'कार्यक्रम सामग्री और बैनर',
        mr: 'कार्यक्रम साहित्य आणि फलक',
      },
      weight: 18,
      v1OverspendFactor: 1.2,
      notes: (g, _t, lang) =>
        lang === 'hi'
          ? `बैज, स्वागत किट और दिशा बोर्ड (${g} सेट)`
          : lang === 'mr'
          ? `ओळखपत्रे, स्वागत किट आणि फलक (${g} संच)`
          : `Badges, welcome kits & event signage (${g} sets)`,
      color: CHART_COLORS[2],
    },
    {
      category: {
        en: 'Staffing & Operations',
        hi: 'स्वयंसेवक और संचालन व्यवस्था',
        mr: 'स्वयंसेवक आणि व्यवस्थापन',
      },
      weight: 13,
      v1OverspendFactor: 1.08,
      notes: (_g, _t, lang) =>
        lang === 'hi'
          ? 'पंजीकरण डेस्क, सुरक्षा और फ़ोटोग्राफ़ी व्यवस्था'
          : lang === 'mr'
          ? 'नोंदणी डेस्क, सुरक्षा आणि फोटोग्राफी व्यवस्था'
          : 'Registration desk, floor marshals & photo coverage',
      color: CHART_COLORS[3],
    },
    {
      category: {
        en: 'Contingency Reserve',
        hi: 'आपातकालीन रिज़र्व फंड',
        mr: 'आकस्मिक राखीव निधी',
      },
      weight: 9,
      v1OverspendFactor: 0,
      notes: (_g, _t, lang) =>
        lang === 'hi'
          ? 'अंतिम समय के बदलावों के लिए सुरक्षित रिज़र्व'
          : lang === 'mr'
          ? 'ऐनवेळच्या बदलांसाठी राखीव निधी'
          : '9% risk reserve added after audit',
      color: CHART_COLORS[5],
    },
  ];
}

function allocateExactBudget(
  totalBudget: number,
  blueprint: LocalizedBudgetItem[],
  guests: number,
  eventType: string,
  lang: ScriptLanguage
): BudgetCategory[] {
  const weightSum = blueprint.reduce((sum, item) => sum + item.weight, 0);
  const exactShares = blueprint.map((item) => (totalBudget * item.weight) / weightSum);
  const floored = exactShares.map((val) => Math.floor(val));
  let remainder = totalBudget - floored.reduce((a, b) => a + b, 0);

  const rankedIndices = exactShares
    .map((val, idx) => ({ idx, frac: val - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < rankedIndices.length && remainder > 0; i++) {
    floored[rankedIndices[i].idx] += 1;
    remainder -= 1;
  }

  return blueprint.map((item, idx) => {
    const amount = floored[idx];
    const isContingency = idx === blueprint.length - 1;
    const v1Amount = isContingency
      ? 0
      : Math.round((amount * item.v1OverspendFactor) / 10) * 10 ||
        Math.round(amount * item.v1OverspendFactor);

    return {
      id: `budget-${idx + 1}`,
      category: item.category[lang],
      amount,
      v1Amount,
      notes: item.notes(guests, eventType, lang),
      color: item.color,
      wasRevised: item.v1OverspendFactor !== 1 || isContingency,
    };
  });
}

function buildSchedule(
  archetype: EventArchetype,
  input: EventInput,
  weather: WeatherReport,
  capacity: VenueCapacityInfo,
  lang: ScriptLanguage
): ScheduleSlot[] {
  const rawSlots = buildRawSchedule(archetype, input, weather, capacity, lang);
  return fitSlotsToWindow(rawSlots, input.startTime, input.endTime, lang);
}

function buildRawSchedule(
  archetype: EventArchetype,
  input: EventInput,
  weather: WeatherReport,
  capacity: VenueCapacityInfo,
  lang: ScriptLanguage
): ScheduleSlot[] {
  const { guests } = input;
  const localizedType = localizeEventType(input.eventType, lang);
  const isRainy = weather.condition === 'rainy';
  const isHot = weather.condition === 'hot';
  const splitWaves = capacity.isOverStanding;

  const tText = (en: string, hi: string, mr: string) =>
    lang === 'hi' ? hi : lang === 'mr' ? mr : en;

  if (archetype === 'tech-fest') {
    return [
      {
        id: 'sch-1',
        startTime: '08:30',
        endTime: '09:30',
        title: tText(
          isRainy
            ? 'Power, Waterproofing & Stage Soundcheck'
            : 'Venue Power Audit & Stage Soundcheck',
          isRainy
            ? 'बिजली, वाटरप्रूफिंग और स्टेज साउंड जांच'
            : 'हॉल बिजली जांच और साउंड रिहर्सल',
          isRainy
            ? 'वीज, वॉटरप्रूफिंग आणि स्टेज साउंड तपासणी'
            : 'हॉल वीज तपासणी आणि साउंड रिहर्सल'
        ),
        description: tText(
          'Verify PA audio, Wi-Fi load, and check-in scanners before gates open.',
          'दरवाजे खुलने से पहले माइक, वाई-फाई और प्रवेश स्कैनर जांचें।',
          'दरवाजे उघडण्यापूर्वी माइक, वाय-फाय आणि नोंदणी स्कॅनर तपासा.'
        ),
        owner: tText('Tech Lead', 'तकनीकी प्रमुख', 'तांत्रिक प्रमुख'),
        location: tText('Main Auditorium', 'मुख्य सभागार', 'मुख्य सभागृह'),
        track: tText('Setup', 'तैयारी', 'तयारी'),
      },
      {
        id: 'sch-2',
        startTime: '09:30',
        endTime: '10:15',
        title: tText(
          splitWaves
            ? `2-Wave Guest Check-in & Kits (${guests} Guests)`
            : `Registration & Swag Handout (${guests} Guests)`,
          splitWaves
            ? `2-बैच प्रवेश पंजीकरण और किट (${guests} मेहमान)`
            : `पंजीकरण और स्वागत किट वितरण (${guests} मेहमान)`,
          splitWaves
            ? `२ टप्प्यांत नोंदणी आणि किट वाटप (${guests} पाहुणे)`
            : `नोंदणी आणि स्वागत किट वाटप (${guests} पाहुणे)`
        ),
        description: tText(
          splitWaves
            ? 'Staggered two-wave arrival lanes to prevent lobby overcrowding.'
            : 'Fast QR check-in lanes with separate speaker & guest counters.',
          splitWaves
            ? 'भीड़ कम रखने के लिए दो बैच में त्वरित QR प्रवेश व्यवस्था।'
            : 'तेज़ QR प्रवेश लेन और अतिथियों के लिए अलग स्वागत डेस्क।',
          splitWaves
            ? 'गर्दी टाळण्यासाठी दोन टप्प्यांत जलद QR नोंदणी काउंटर.'
            : 'जलद QR नोंदणी मार्ग आणि पाहुण्यांसाठी स्वतंत्र डेस्क.'
        ),
        owner: tText('Registration Team', 'पंजीकरण टीम', 'नोंदणी टीम'),
        location: tText('Indoor Atrium Lobby', 'इनडोर लॉबी', 'आतील लॉबी'),
        track: tText('Welcome', 'स्वागत', 'स्वागत'),
      },
      {
        id: 'sch-3',
        startTime: '10:15',
        endTime: '11:15',
        title: tText(
          'Opening Keynote & Challenge Reveal',
          'उद्घाटन भाषण और प्रतियोगिता घोषणा',
          'उद्घाटन भाषण आणि स्पर्धा घोषणा'
        ),
        description: tText(
          'Welcome address, sponsor spotlight, and rules briefing.',
          'स्वागत संबोधन, मुख्य अतिथि उद्बोधन और नियमों की जानकारी।',
          'स्वागत भाषण, मान्यवरांचे मार्गदर्शन आणि नियमांची माहिती.'
        ),
        owner: tText('Event Chair', 'कार्यक्रम अध्यक्ष', 'कार्यक्रम प्रमुख'),
        location: tText('Main Auditorium', 'मुख्य सभागार', 'मुख्य सभागृह'),
        track: tText('Main Stage', 'मुख्य मंच', 'मुख्य मंच'),
        wasRevised: true,
        revisionNote: tText(
          'Trimmed 15m Q&A spillover to keep Track 1 on time.',
          'अगले सत्र से टकराव बचाने के लिए 15 मिनट प्रश्नोत्तर समय समेटा।',
          'पुढील सत्राशी टक्कर टाळण्यासाठी १५ मिनिटे प्रश्नोत्तर वेळ कमी केली.'
        ),
      },
      {
        id: 'sch-4',
        startTime: '11:15',
        endTime: '13:00',
        v1StartTime: '11:00',
        v1EndTime: '13:00',
        title: tText(
          isHot
            ? 'Build Sprint Round 1 (with Hydration Break)'
            : 'Build Sprint / Tech Challenges (Round 1)',
          isHot
            ? 'प्रोजेक्ट निर्माण दौर 1 (पानी ब्रेक सहित)'
            : 'टेक चैलेंज और बिल्ड स्प्रिंट (दौर 1)',
          isHot
            ? 'बिल्ड स्प्रिंट फेरी १ (पाणी पिण्याच्या ब्रेकसह)'
            : 'टेक चॅलेंज आणि बिल्ड स्प्रिंट (फेरी १)'
        ),
        description: tText(
          isHot
            ? 'Coding sprint across cooled labs with mid-session cold water service.'
            : 'Coding sprint, hardware demo, and design challenge across labs.',
          isHot
            ? 'लैब में कोडिंग सत्र और बीच में ठंडे पानी व छाया की व्यवस्था।'
            : 'अलग-अलग लैब में कोडिंग, रोबोटिक्स और डिज़ाइन प्रतियोगिता।',
          isHot
            ? 'लॅबमध्ये कोडिंग स्पर्धा आणि मध्यंतरात थंड पाण्याची सोय.'
            : 'विविध लॅबमध्ये कोडिंग, रोबोटिक्स आणि डिझाइन स्पर्धा.'
        ),
        owner: tText('Track Leads', 'ट्रैक समन्वयक', 'ट्रॅक प्रमुख'),
        location: tText('Labs A, B & C', 'लैब A, B और C', 'लॅब A, B आणि C'),
        track: tText('Sessions', 'सत्र', 'सत्रे'),
        wasRevised: true,
        revisionNote: tText(
          'Moved start from 11:00 to 11:15 (resolved 15m overlap).',
          'शुरुआत 11:00 से 11:15 पर की (15 मिनट का टकराव खत्म)।',
          'सुरुवात ११:०० ऐवजी ११:१५ ला केली (१५ मिनिटांची टक्कर सुटली).'
        ),
      },
      {
        id: 'sch-5',
        startTime: '13:00',
        endTime: '14:00',
        title: tText(
          isRainy
            ? 'Covered Indoor Lunch & Networking'
            : 'Staggered Lunch & Booth Networking',
          isRainy
            ? 'इनडोर हॉल में दोपहर का भोजन और संवाद'
            : 'दोपहर का भोजन और नेटवर्किंग',
          isRainy
            ? 'बंदिस्त हॉलमध्ये दुपारचे जेवण आणि संवाद'
            : 'दुपारचे जेवण आणि नेटवर्किंग'
        ),
        description: tText(
          'Batch-wise dining flow to keep queue wait under 8 minutes.',
          'बिना लंबी कतार के दो बैच में सुगम भोजन व्यवस्था।',
          'लांब रांग टाळण्यासाठी दोन टप्प्यांत जेवणाची सोय.'
        ),
        owner: tText('Catering Lead', 'भोजन प्रभारी', 'भोजन प्रमुख'),
        location: tText(
          isRainy ? 'Indoor Dining Hall' : 'Dining Courtyard',
          isRainy ? 'इनडोर डाइनिंग हॉल' : 'डाइनिंग प्रांगण',
          isRainy ? 'आतील जेवण हॉल' : 'जेवण प्रांगण'
        ),
        track: tText('Hospitality', 'आतिथ्य', 'पाहुणचार'),
      },
      {
        id: 'sch-6',
        startTime: '14:00',
        endTime: '15:45',
        title: tText(
          'Final Project Demos & Jury Review',
          'अंतिम प्रोजेक्ट प्रदर्शन और ज्यूरी मूल्यांकन',
          'अंतिम प्रकल्प सादरीकरण आणि परीक्षक तपासणी'
        ),
        description: tText(
          'Top finalist teams present 4-minute live demos + Q&A.',
          'शीर्ष टीमें 4 मिनट का लाइव प्रदर्शन और प्रश्नोत्तर करेंगी।',
          'निवडक संघ ४ मिनिटांचे लाइव्ह सादरीकरण आणि प्रश्नोत्तरे करतील.'
        ),
        owner: tText('Jury Panel', 'निर्णायक मंडल', 'परीक्षक मंडळ'),
        location: tText('Main Auditorium', 'मुख्य सभागार', 'मुख्य सभागृह'),
        track: tText('Main Stage', 'मुख्य मंच', 'मुख्य मंच'),
      },
      {
        id: 'sch-7',
        startTime: '15:45',
        endTime: '16:30',
        title: tText(
          'Evening Tea Break & Result Tally',
          'शाम की चाय और परिणाम गणना',
          'संध्याकाळचा चहा आणि निकाल मोजणी'
        ),
        description: tText(
          'Refreshments while judges finalize scores and certificates.',
          'रिफ्रेशमेंट के साथ ज्यूरी द्वारा अंकों का अंतिम मिलान।',
          'चहापानादरम्यान परीक्षकांकडून अंतिम गुण मोजणी.'
        ),
        owner: tText('Hospitality Team', 'आतिथ्य टीम', 'पाहुणचार टीम'),
        location: tText('Foyer Lounge', 'लाउंज क्षेत्र', 'लाउंज विभाग'),
        track: tText('Break', 'विश्राम', 'विश्रांती'),
      },
      {
        id: 'sch-8',
        startTime: '16:30',
        endTime: '17:30',
        title: tText(
          'Awards Ceremony & Closing',
          'पुरस्कार वितरण और समापन समारोह',
          'बक्षीस समारंभ आणि समारोप'
        ),
        description: tText(
          'Prize distribution, vote of thanks, and gear pack-up.',
          'विजेता सम्मान, धन्यवाद ज्ञापन और सुरक्षित समापन।',
          'बक्षीस वितरण, आभार प्रदर्शन आणि कार्यक्रमाचा समारोप.'
        ),
        owner: tText('Event Chair', 'कार्यक्रम अध्यक्ष', 'कार्यक्रम प्रमुख'),
        location: tText('Main Auditorium', 'मुख्य सभागार', 'मुख्य सभागृह'),
        track: tText('Closing', 'समापन', 'समारोप'),
      },
    ];
  }

  if (archetype === 'workshop') {
    return [
      {
        id: 'sch-1',
        startTime: '09:00',
        endTime: '09:30',
        title: tText(
          'Room, Power & Network Check',
          'हॉल, बिजली और इंटरनेट जांच',
          'हॉल, वीज आणि इंटरनेट तपासणी'
        ),
        description: tText(
          'Verify projector, surge strips, and backup Wi-Fi hotspot.',
          'प्रोजेक्टर, एक्सटेंशन बोर्ड और बैकअप वाई-फाई जांचें।',
          'प्रोजेक्टर, वीज बोर्ड आणि बॅकअप वाय-फाय तपासा.'
        ),
        owner: tText('Tech Facilitator', 'तकनीकी सहायक', 'तांत्रिक मदतनीस'),
        location: tText('Workshop Room 101', 'कक्ष 101', 'कार्यशाळा कक्ष १०१'),
        track: tText('Setup', 'तैयारी', 'तयारी'),
      },
      {
        id: 'sch-2',
        startTime: '09:30',
        endTime: '10:00',
        title: tText(
          `Check-in & Kit Distribution (${guests} pax)`,
          `चेक-इन और किट वितरण (${guests} मेहमान)`,
          `नोंदणी आणि किट वाटप (${guests} पाहुणे)`
        ),
        description: tText(
          'Welcome learners, share setup link, and check seating comfort.',
          'प्रतिभागियों का स्वागत करें और लैपटॉप सेटअप लिंक दें।',
          'सहभागींचे स्वागत करा आणि अभ्यासाची लिंक द्या.'
        ),
        owner: tText('Coordinator', 'समन्वयक', 'समन्वयक'),
        location: tText('Room Entrance', 'प्रवेश द्वार', 'प्रवेशद्वार'),
        track: tText('Welcome', 'स्वागत', 'स्वागत'),
      },
      {
        id: 'sch-3',
        startTime: '10:00',
        endTime: '11:00',
        title: tText(
          'Module 1: Core Concepts & Live Demo',
          'सत्र 1: मुख्य विषय और लाइव डेमो',
          'सत्र १: मुख्य संकल्पना आणि लाइव्ह डेमो'
        ),
        description: tText(
          'Interactive walkthrough with Q&A and practical examples.',
          'व्यावहारिक उदाहरणों और सवाल-जवाब के साथ मुख्य पाठ।',
          'प्रत्यक्ष उदाहरणांसह प्रश्नोत्तरे आणि मार्गदर्शन.'
        ),
        owner: tText('Lead Instructor', 'मुख्य प्रशिक्षक', 'मुख्य प्रशिक्षक'),
        location: tText('Workshop Room 101', 'कक्ष 101', 'कार्यशाळा कक्ष १०१'),
        track: tText('Learning', 'शिक्षण', 'प्रशिक्षण'),
        wasRevised: true,
        revisionNote: tText(
          'Added 15m break before hands-on build.',
          'प्रैक्टिकल से पहले 15 मिनट का ब्रेक जोड़ा गया।',
          'प्रात्यक्षिकापूर्वी १५ मिनिटांचा ब्रेक जोडला.'
        ),
      },
      {
        id: 'sch-4',
        startTime: '11:00',
        endTime: '11:15',
        title: tText(
          isHot ? 'Cold Water & Coffee Break' : 'Morning Coffee & Stretch Break',
          isHot ? 'ठंडा पानी और चाय ब्रेक' : 'सुबह की चाय और विश्राम',
          isHot ? 'थंड पाणी आणि चहाचा ब्रेक' : 'सकाळचा चहा आणि विश्रांती'
        ),
        description: tText(
          'Refreshments and quick help for laptop setup.',
          'चाय-नाश्ता और लैपटॉप से जुड़ी छोटी समस्याओं का हल।',
          'चहा-नाश्ता आणि लॅपटॉपच्या अडचणी सोडवण्यासाठी वेळ.'
        ),
        owner: tText('Hospitality Lead', 'आतिथ्य प्रभारी', 'पाहुणचार प्रमुख'),
        location: tText('Hallway Lounge', 'बाहरी लाउंज', 'बाहेरील लाउंज'),
        track: tText('Break', 'विश्राम', 'विश्रांती'),
      },
      {
        id: 'sch-5',
        startTime: '11:15',
        endTime: '13:00',
        v1StartTime: '10:45',
        v1EndTime: '13:00',
        title: tText(
          'Module 2: Guided Hands-on Practice',
          'सत्र 2: व्यावहारिक अभ्यास और निर्माण',
          'सत्र २: प्रत्यक्ष सराव आणि प्रकल्प'
        ),
        description: tText(
          'Participants build step-by-step with mentor support.',
          'मेंटर की मदद से सभी प्रतिभागी खुद प्रोजेक्ट बनाएंगे।',
          'मार्गदर्शकांच्या मदतीने सर्वजण स्वतः प्रकल्प तयार करतील.'
        ),
        owner: tText('Instructor Team', 'प्रशिक्षक टीम', 'प्रशिक्षक चमू'),
        location: tText('Workshop Room 101', 'कक्ष 101', 'कार्यशाळा कक्ष १०१'),
        track: tText('Practice', 'अभ्यास', 'सराव'),
        wasRevised: true,
        revisionNote: tText(
          'Moved from 10:45 to 11:15 (resolved 30m overlap).',
          '10:45 से हटाकर 11:15 पर किया (30 मिनट का टकराव खत्म)।',
          '१०:४५ ऐवजी ११:१५ ला घेतले (३० मिनिटांची टक्कर सुटली).'
        ),
      },
      {
        id: 'sch-6',
        startTime: '13:00',
        endTime: '13:45',
        title: tText(
          'Show-and-Tell & Certificates',
          'प्रदर्शन, प्रमाणपत्र और समापन',
          'सादरीकरण, प्रमाणपत्रे आणि समारोप'
        ),
        description: tText(
          'Participant demos, feedback scan, and certificates.',
          'प्रतिभागियों के काम का प्रदर्शन और प्रमाणपत्र वितरण।',
          'सहभागींचे सादरीकरण आणि प्रमाणपत्र वाटप.'
        ),
        owner: tText('Lead Instructor', 'मुख्य प्रशिक्षक', 'मुख्य प्रशिक्षक'),
        location: tText('Workshop Room 101', 'कक्ष 101', 'कार्यशाळा कक्ष १०१'),
        track: tText('Closing', 'समापन', 'समारोप'),
      },
    ];
  }

  if (archetype === 'party') {
    return [
      {
        id: 'sch-1',
        startTime: '17:00',
        endTime: '17:45',
        title: tText(
          isRainy
            ? 'Indoor Decor, Music & Cake Setup'
            : 'Decor, Music Test & Cake Prep',
          isRainy
            ? 'इनडोर सजावट, संगीत और केक तैयारी'
            : 'सजावट, संगीत जांच और केक तैयारी',
          isRainy
            ? 'आतील सजावट, संगीत आणि केक तयारी'
            : 'सजावट, संगीत तपासणी आणि केक तयारी'
        ),
        description: tText(
          'Arrange lights, seating, chilled drinks, and photo corner.',
          'लाइट्स, बैठने की जगह, ठंडे पेय और फोटो कॉर्नर सजाएं।',
          'लाइट्स, बसण्याची सोय, थंड पेये आणि फोटो कॉर्नर सजवा.'
        ),
        owner: tText('Host & Decor Team', 'मेज़बान टीम', 'यजमान चमू'),
        location: tText(
          isRainy ? 'Indoor Party Hall' : 'Party Lounge',
          isRainy ? 'इनडोर पार्टी हॉल' : 'पार्टी लाउंज',
          isRainy ? 'आतील पार्टी हॉल' : 'पार्टी लाउंज'
        ),
        track: tText('Setup', 'तैयारी', 'तयारी'),
      },
      {
        id: 'sch-2',
        startTime: '17:45',
        endTime: '18:30',
        title: tText(
          `Guest Welcome & Refreshments (${guests} pax)`,
          `मेहमान स्वागत और पेय (${guests} लोग)`,
          `पाहुण्यांचे स्वागत आणि सरबत (${guests} लोक)`
        ),
        description: tText(
          'Welcome drinks, upbeat music, and photo wall moments.',
          'स्वागत पेय, हल्का संगीत और फोटो कॉर्नर पर मस्ती।',
          'स्वागत पेय, हलके संगीत आणि फोटो कॉर्नरवर आनंद.'
        ),
        owner: tText('Host', 'मेज़बान', 'यजमान'),
        location: tText('Entrance Lounge', 'स्वागत क्षेत्र', 'स्वागत विभाग'),
        track: tText('Welcome', 'स्वागत', 'स्वागत'),
      },
      {
        id: 'sch-3',
        startTime: '18:30',
        endTime: '19:15',
        title: tText(
          'Fun Group Games & Icebreakers',
          'मज़ेदार ग्रुप गेम्स और मनोरंजन',
          'मजेशीर खेळ आणि मनोरंजन'
        ),
        description: tText(
          'Quick trivia and team games for every age group.',
          'सभी उम्र के मेहमानों के लिए हल्के-फुल्के खेल।',
          'सर्व वयोगटातील पाहुण्यांसाठी मजेशीर खेळ.'
        ),
        owner: tText('Host / Emcee', 'एंकर', 'सूत्रसंचालक'),
        location: tText('Main Floor', 'मुख्य हॉल', 'मुख्य हॉल'),
        track: tText('Games', 'खेल', 'खेळ'),
        wasRevised: true,
        revisionNote: tText(
          'Finished games cleanly before cake ceremony.',
          'केक काटने से पहले खेल समय पर पूरे किए।',
          'केक कापण्यापूर्वी खेळ वेळेत पूर्ण केले.'
        ),
      },
      {
        id: 'sch-4',
        startTime: '19:15',
        endTime: '19:45',
        v1StartTime: '18:55',
        v1EndTime: '19:45',
        title: tText(
          'Cake Cutting & Group Photos',
          'केक कटिंग और ग्रुप फ़ोटो',
          'केक कापणे आणि ग्रुप फोटो'
        ),
        description: tText(
          'Candle lighting, birthday song, and family/friends photos.',
          'मोमबत्ती, जन्मदिन गीत और सभी के साथ यादगार तस्वीरें।',
          'मेणबत्त्या, वाढदिवसाचे गाणे आणि सर्वांसोबत फोटो.'
        ),
        owner: tText('Host & Camera', 'मेज़बान और फ़ोटोग्राफ़र', 'यजमान आणि फोटोग्राफर'),
        location: tText('Photo Stage', 'मुख्य मंच', 'फोटो स्टेज'),
        track: tText('Highlight', 'मुख्य पल', 'मुख्य क्षण'),
        wasRevised: true,
        revisionNote: tText(
          'Separated from games (resolved 20m overlap).',
          'खेल के समय से अलग किया (20 मिनट का टकराव खत्म)।',
          'खेळांच्या वेळेपासून वेगळे केले (२० मिनिटांची टक्कर सुटली).'
        ),
      },
      {
        id: 'sch-5',
        startTime: '19:45',
        endTime: '20:45',
        title: tText(
          'Dinner Buffet & Music',
          'रात्रिभोज और संगीत',
          'रात्रीचे जेवण आणि संगीत'
        ),
        description: tText(
          'Clearly labeled dishes with comfortable seating flow.',
          'स्पष्ट नाम-पट्टियों के साथ आरामदायक डिनर व्यवस्था।',
          'स्पष्ट नावांसह आणि आरामात बसून जेवणाची व्यवस्था.'
        ),
        owner: tText('Catering Lead', 'भोजन प्रभारी', 'भोजन प्रमुख'),
        location: tText('Dining Area', 'भोजन क्षेत्र', 'जेवण विभाग'),
        track: tText('Dining', 'भोजन', 'जेवण'),
      },
      {
        id: 'sch-6',
        startTime: '20:45',
        endTime: '21:15',
        title: tText(
          'Return Favors & Warm Send-off',
          'रिटर्न गिफ्ट और विदाई',
          'रिटर्न गिफ्ट आणि निरोप'
        ),
        description: tText(
          'Thank guests and hand out gift bags at the exit.',
          'सभी का धन्यवाद करें और जाते समय उपहार दें।',
          'पाहुण्यांचे आभार माना आणि जाताना भेटवस्तू द्या.'
        ),
        owner: tText('Host', 'मेज़बान', 'यजमान'),
        location: tText('Exit Gate', 'निकास द्वार', 'बाहेर पडण्याचा मार्ग'),
        track: tText('Closing', 'समापन', 'समारोप'),
      },
    ];
  }

  // Generic / Custom Event
  const checkInMins = guests >= 200 ? 60 : guests >= 80 ? 45 : 30;
  const regEndMin = 9 * 60 + 30 + checkInMins;
  const regEndStr = `${String(Math.floor(regEndMin / 60)).padStart(2, '0')}:${String(
    regEndMin % 60
  ).padStart(2, '0')}`;
  const mainEndMin = regEndMin + 60;
  const mainEndStr = `${String(Math.floor(mainEndMin / 60)).padStart(2, '0')}:${String(
    mainEndMin % 60
  ).padStart(2, '0')}`;

  return [
    {
      id: 'sch-1',
      startTime: '08:45',
      endTime: '09:30',
      title: tText(
        'Venue Inspection & AV Soundcheck',
        'हॉल निरीक्षण और साउंड जांच',
        'हॉल तपासणी आणि साउंड चेक'
      ),
      description: tText(
        `Check audio, display, and safety readiness for ${localizedType}.`,
        `${localizedType} के लिए माइक, स्क्रीन और सुरक्षा जांचें।`,
        `${localizedType} साठी माइक, स्क्रीन आणि सुरक्षा तपासा.`
      ),
      owner: tText('Operations Lead', 'संचालन प्रमुख', 'व्यवस्थापन प्रमुख'),
      location: tText('Main Hall', 'मुख्य हॉल', 'मुख्य हॉल'),
      track: tText('Setup', 'तैयारी', 'तयारी'),
    },
    {
      id: 'sch-2',
      startTime: '09:30',
      endTime: regEndStr,
      title: tText(
        `Guest Check-in & Welcome Tea (${guests} pax)`,
        `मेहमान स्वागत और चाय (${guests} लोग)`,
        `पाहुण्यांचे स्वागत आणि चहा (${guests} लोक)`
      ),
      description: tText(
        'Badge distribution, seating guidance, and refreshments.',
        'बैज वितरण, बैठने की व्यवस्था और स्वागत पेय।',
        'ओळखपत्र वाटप, बसण्याची सोय आणि चहापाणी.'
      ),
      owner: tText('Welcome Desk', 'स्वागत डेस्क', 'स्वागत कक्ष'),
      location: tText('Lobby', 'लॉबी', 'लॉबी'),
      track: tText('Welcome', 'स्वागत', 'स्वागत'),
    },
    {
      id: 'sch-3',
      startTime: regEndStr,
      endTime: mainEndStr,
      title: tText(
        `${localizedType} — Opening Session`,
        `${localizedType} — उद्घाटन सत्र`,
        `${localizedType} — उद्घाटन सत्र`
      ),
      description: tText(
        'Welcome remarks and main presentation.',
        'स्वागत संबोधन और मुख्य सत्र की शुरुआत।',
        'स्वागत भाषण आणि मुख्य सत्राची सुरुवात.'
      ),
      owner: tText('Program Chair', 'कार्यक्रम प्रमुख', 'कार्यक्रम प्रमुख'),
      location: tText('Main Hall', 'मुख्य हॉल', 'मुख्य हॉल'),
      track: tText('Program', 'कार्यक्रम', 'कार्यक्रम'),
      wasRevised: true,
      revisionNote: tText(
        'Adjusted start buffer for smooth check-in.',
        'सुगम प्रवेश के लिए शुरुआती समय संतुलित किया।',
        'नोंदणी पूर्ण होण्यासाठी वेळ योग्य केली.'
      ),
    },
    {
      id: 'sch-4',
      startTime: '11:30',
      endTime: '13:00',
      v1StartTime: '11:10',
      v1EndTime: '13:00',
      title: tText(
        'Core Interactive Session',
        'मुख्य संवादात्मक सत्र',
        'मुख्य संवादात्मक सत्र'
      ),
      description: tText(
        'Group activities, discussion, and showcase.',
        'समूह गतिविधि, चर्चा और मुख्य प्रस्तुतियाँ।',
        'गट उपक्रम, चर्चा आणि सादरीकरण.'
      ),
      owner: tText('Facilitators', 'समन्वयक', 'समन्वयक'),
      location: tText('Main & Side Rooms', 'मुख्य एवं सहायक कक्ष', 'मुख्य व उपकक्ष'),
      track: tText('Program', 'कार्यक्रम', 'कार्यक्रम'),
      wasRevised: true,
      revisionNote: tText(
        'Resolved 20m timing overlap with Opening Session.',
        'उद्घाटन सत्र से 20 मिनट का समय टकराव दूर किया।',
        'उद्घाटन सत्राशी असलेली २० मिनिटांची टक्कर सुटली.'
      ),
    },
    {
      id: 'sch-5',
      startTime: '13:00',
      endTime: '14:00',
      title: tText(
        'Networking Lunch & Break',
        'दोपहर का भोजन और संवाद',
        'दुपारचे जेवण आणि संवाद'
      ),
      description: tText(
        'Organized buffet counters to prevent crowding.',
        'भीड़ से बचने के लिए व्यवस्थित भोजन काउंटर।',
        'गर्दी टाळण्यासाठी व्यवस्थित जेवण काउंटर.'
      ),
      owner: tText('Catering Team', 'भोजन टीम', 'भोजन टीम'),
      location: tText('Dining Area', 'भोजन क्षेत्र', 'जेवण विभाग'),
      track: tText('Hospitality', 'आतिथ्य', 'पाहुणचार'),
    },
    {
      id: 'sch-6',
      startTime: '14:00',
      endTime: '15:30',
      title: tText(
        'Afternoon Showcase & Closing',
        'अंतिम प्रस्तुति और समापन',
        'दुपारचे सादरीकरण आणि समारोप'
      ),
      description: tText(
        'Key takeaways, group photo, and closing remarks.',
        'मुख्य निष्कर्ष, समूह फ़ोटो और धन्यवाद ज्ञापन।',
        'मुख्य मुद्दे, ग्रुप फोटो आणि आभार प्रदर्शन.'
      ),
      owner: tText('Event Director', 'कार्यक्रम निदेशक', 'कार्यक्रम संचालक'),
      location: tText('Main Hall', 'मुख्य हॉल', 'मुख्य हॉल'),
      track: tText('Closing', 'समापन', 'समारोप'),
    },
  ];
}

function buildChecklist(
  archetype: EventArchetype,
  input: EventInput,
  weather: WeatherReport,
  capacity: VenueCapacityInfo,
  lang: ScriptLanguage
): ChecklistTask[] {
  const { guests } = input;
  const localizedType = localizeEventType(input.eventType, lang);
  const tText = (en: string, hi: string, mr: string) =>
    lang === 'hi' ? hi : lang === 'mr' ? mr : en;

  const due = (days: number) =>
    lang === 'hi'
      ? `${days} दिन पहले`
      : lang === 'mr'
      ? `${days} दिवस आधी`
      : `T-${days} days`;

  const catVenue = tText('Venue & Permissions', 'हॉल और अनुमति', 'हॉल आणि परवानगी');
  const catFood = tText('Food & Drinks', 'भोजन और पेय', 'जेवण आणि पेये');
  const catOps = tText('Operations & Safety', 'संचालन और सुरक्षा', 'व्यवस्था आणि सुरक्षा');
  const catWeather = tText('Weather Readiness', 'मौसम सुरक्षा', 'हवामान तयारी');
  const catSpace = tText('Space & Crowd Control', 'जगह और भीड़ नियंत्रण', 'जागा आणि गर्दी नियंत्रण');
  const catProgram = tText('Program & Setup', 'कार्यक्रम तैयारी', 'कार्यक्रम तयारी');

  const tasks: ChecklistTask[] = [];

  if (archetype === 'tech-fest') {
    tasks.push(
      {
        id: 'chk-1',
        title: tText(
          `Confirm auditorium & lab permissions for ${guests} attendees`,
          `${guests} प्रतिभागियों के लिए सभागार और लैब की अनुमति पक्की करें`,
          `${guests} पाहुण्यांसाठी सभागृह आणि लॅबची परवानगी पक्की करा`
        ),
        category: catVenue,
        priority: 'High',
        dueLabel: due(14),
        completed: false,
      },
      {
        id: 'chk-2',
        title: tText(
          `Finalize catering count (${guests} meals + 10% buffer) & veg options`,
          `भोजन की संख्या (${guests} थाली + 10% अतिरिक्त) पक्की करें`,
          `जेवणाची संख्या (${guests} ताटे + १०% जादा) पक्की करा`
        ),
        category: catFood,
        priority: 'High',
        dueLabel: due(5),
        completed: false,
      },
      {
        id: 'chk-3',
        title: tText(
          'Load-test Wi-Fi & place power strips across activity rooms',
          'सभी कक्षों में वाई-फाई और बिजली एक्सटेंशन बोर्ड की जांच करें',
          'सर्व खोल्यांमध्ये वाय-फाय आणि वीज बोर्ड तपासा'
        ),
        category: catOps,
        priority: 'High',
        dueLabel: due(1),
        completed: false,
        addedByAudit: true,
      },
      {
        id: 'chk-4',
        title: tText(
          'Assign floor volunteers & stock First-Aid kit at reception',
          'भीड़ मार्गदर्शन के लिए स्वयंसेवक और प्राथमिक उपचार किट रखें',
          'गर्दी व्यवस्थापनासाठी स्वयंसेवक आणि प्रथमोपचार पेटी ठेवा'
        ),
        category: catOps,
        priority: 'High',
        dueLabel: due(2),
        completed: false,
        addedByAudit: true,
      },
      {
        id: 'chk-5',
        title: tText(
          'Prepare judge scorecards, prizes & certificates',
          'निर्णायकों के स्कोरकार्ड, पुरस्कार और प्रमाणपत्र तैयार रखें',
          'परीक्षकांचे गुणपत्रक, बक्षिसे आणि प्रमाणपत्रे तयार ठेवा'
        ),
        category: catProgram,
        priority: 'Medium',
        dueLabel: due(3),
        completed: false,
      },
      {
        id: 'chk-6',
        title: tText(
          'Send venue map & arrival reminder to guests',
          'सभी मेहमानों को स्थान का नक्शा और समय अनुस्मारक भेजें',
          'सर्व पाहुण्यांना ठिकाणाचा नकाशा आणि वेळेची आठवण पाठवा'
        ),
        category: catProgram,
        priority: 'Low',
        dueLabel: due(1),
        completed: false,
      }
    );
  } else if (archetype === 'workshop') {
    tasks.push(
      {
        id: 'chk-1',
        title: tText(
          `Confirm seating & power sockets for ${guests} participants`,
          `${guests} प्रतिभागियों के लिए बैठने और चार्जिंग सॉकेट की व्यवस्था करें`,
          `${guests} सहभागींसाठी बसण्याची आणि चार्जिंगची सोय तपासा`
        ),
        category: catVenue,
        priority: 'High',
        dueLabel: due(7),
        completed: false,
      },
      {
        id: 'chk-2',
        title: tText(
          `Share pre-workshop setup guide with all ${guests} attendees`,
          `सभी ${guests} प्रतिभागियों को पहले से तैयारी गाइड भेजें`,
          `सर्व ${guests} सहभागींना पूर्वतयारीची माहिती पाठवा`
        ),
        category: catProgram,
        priority: 'High',
        dueLabel: due(3),
        completed: false,
        addedByAudit: true,
      },
      {
        id: 'chk-3',
        title: tText(
          'Pack spare HDMI adapters, extension cords & 5G hotspot backup',
          'अतिरिक्त केबल, बिजली बोर्ड और बैकअप इंटरनेट हॉटस्पॉट रखें',
          'जादा केबल्स, वीज बोर्ड आणि बॅकअप इंटरनेट हॉटस्पॉट ठेवा'
        ),
        category: catOps,
        priority: 'High',
        dueLabel: due(1),
        completed: false,
        addedByAudit: true,
      },
      {
        id: 'chk-4',
        title: tText(
          `Order coffee & snack boxes for ${guests} + 5 buffer packs`,
          `${guests} लोगों + 5 अतिरिक्त पैक के लिए चाय-नाश्ता ऑर्डर करें`,
          `${guests} जण + ५ जादा पॅकसाठी चहा-नाश्ता ऑर्डर करा`
        ),
        category: catFood,
        priority: 'Medium',
        dueLabel: due(2),
        completed: false,
      },
      {
        id: 'chk-5',
        title: tText(
          'Print name badges & prepare digital feedback QR',
          'नाम बैज प्रिंट करें और फीडबैक QR कोड तैयार रखें',
          'नाव बॅज प्रिंट करा आणि अभिप्राय QR कोड तयार ठेवा'
        ),
        category: catProgram,
        priority: 'Low',
        dueLabel: due(1),
        completed: false,
      }
    );
  } else {
    tasks.push(
      {
        id: 'chk-1',
        title: tText(
          `Confirm hall booking & seating capacity for ${guests} guests (${localizedType})`,
          `${guests} मेहमानों (${localizedType}) के लिए हॉल और बैठने की व्यवस्था पक्की करें`,
          `${guests} पाहुण्यांसाठी (${localizedType}) हॉल आणि बसण्याची सोय पक्की करा`
        ),
        category: catVenue,
        priority: 'High',
        dueLabel: due(7),
        completed: false,
      },
      {
        id: 'chk-2',
        title: tText(
          `Finalize food menu (+10% buffer) & dietary labels for ${guests} guests`,
          `${guests} मेहमानों के लिए भोजन मेनू (+10% अतिरिक्त) और लेबल पक्के करें`,
          `${guests} पाहुण्यांसाठी जेवणाचा मेनू (+१०% जादा) आणि नावे पक्की करा`
        ),
        category: catFood,
        priority: 'High',
        dueLabel: due(3),
        completed: false,
        addedByAudit: true,
      },
      {
        id: 'chk-3',
        title: tText(
          'Check sound system, microphones & First-Aid kit readiness',
          'साउंड सिस्टम, माइक और प्राथमिक उपचार किट की जांच करें',
          'साउंड सिस्टम, माइक आणि प्रथमोपचार पेटी तपासा'
        ),
        category: catOps,
        priority: 'High',
        dueLabel: due(1),
        completed: false,
        addedByAudit: true,
      },
      {
        id: 'chk-4',
        title: tText(
          `Prepare ${guests} return favors / guest badges`,
          `${guests} मेहमानों के लिए उपहार / स्वागत बैज तैयार रखें`,
          `${guests} पाहुण्यांसाठी भेटवस्तू / स्वागत बॅज तयार ठेवा`
        ),
        category: catProgram,
        priority: 'Medium',
        dueLabel: due(2),
        completed: false,
      },
      {
        id: 'chk-5',
        title: tText(
          'Keep extra ice, tissues, water bottles & cleaning bags ready',
          'अतिरिक्त बर्फ, पानी की बोतलें, नैपकिन और सफाई बैग तैयार रखें',
          'जादा बर्फ, पाण्याच्या बाटल्या, टिश्यू आणि कचरा पिशव्या तयार ठेवा'
        ),
        category: catOps,
        priority: 'Low',
        dueLabel: due(1),
        completed: false,
      }
    );
  }

  // Weather-driven automatic checklist injection
  if (weather.condition === 'rainy') {
    tasks.unshift({
      id: 'chk-weather-rain',
      title: tText(
        `Arrange waterproof tent/indoor backup hall & covered walkway (${weather.rainProbability}% rain chance)`,
        `वाटरप्रूफ टेंट या इनडोर हॉल और ढके रास्ते की व्यवस्था करें (${weather.rainProbability}% बारिश संभावना)`,
        `वॉटरप्रूफ मंडप किंवा बंदिस्त हॉलची सोय करा (${weather.rainProbability}% पावसाची शक्यता)`
      ),
      category: catWeather,
      priority: 'High',
      dueLabel: due(1),
      completed: false,
      addedByAudit: true,
    });
  } else if (weather.condition === 'hot') {
    tasks.unshift({
      id: 'chk-weather-heat',
      title: tText(
        `Stock extra chilled drinking water, coolers/fans & shade canopies (${weather.temperatureC}°C heat alert)`,
        `अतिरिक्त ठंडा पानी, पंखे/कूलर और छाया की व्यवस्था करें (${weather.temperatureC}°C गर्मी चेतावनी)`,
        `जादा थंड पाणी, कुलर/पंखे आणि सावलीचा मंडप लावा (${weather.temperatureC}°C उष्णता इशारा)`
      ),
      category: catWeather,
      priority: 'High',
      dueLabel: due(1),
      completed: false,
      addedByAudit: true,
    });
  }

  // Venue capacity overcrowding task injection
  if (capacity.isOverStanding || capacity.isOverSeated) {
    tasks.unshift({
      id: 'chk-capacity-fix',
      title: tText(
        capacity.isOverStanding
          ? `Split ${guests} guests into 2 staggered slots or book an overflow hall (area fits ~${capacity.standingCapacity} standing)`
          : `Use open standing layout to fit ${guests} guests comfortably (seated limit ~${capacity.seatedCapacity})`,
        capacity.isOverStanding
          ? `${guests} मेहमानों को 2 बैच में बाँटें या अतिरिक्त हॉल लें (वर्तमान जगह ~${capacity.standingCapacity} के लिए)`
          : `${guests} मेहमानों के लिए खुली खड़े होने वाली व्यवस्था रखें (बैठने की सीमा ~${capacity.seatedCapacity})`,
        capacity.isOverStanding
          ? `${guests} पाहुण्यांना २ सत्रांत विभागा किंवा जादा हॉल घ्या (सध्याची जागा ~${capacity.standingCapacity} जणांपुरती)`
          : `${guests} पाहुण्यांसाठी उभे राहण्याची मोकळी मांडणी करा (बसण्याची मर्यादा ~${capacity.seatedCapacity})`
      ),
      category: catSpace,
      priority: 'High',
      dueLabel: due(2),
      completed: false,
      addedByAudit: true,
    });
  }

  return tasks;
}

export function generateSimulatedPlan(
  input: EventInput,
  weatherInput?: WeatherReport,
  lang: ScriptLanguage = 'en'
): EventPlan {
  const safeBudget = Math.max(1000, Math.round(input.budget));
  const safeGuests = Math.max(5, Math.round(input.guests));
  const cleanLocation = input.location?.trim() || 'Pune';
  const normalizedInput: EventInput = {
    ...input,
    eventType: input.eventType.trim() || 'Custom Event',
    startTime: input.startTime || '10:00',
    endTime: input.endTime || '16:00',
    location: cleanLocation,
    venueArea: Math.max(50, Math.round(input.venueArea || 1200)),
    areaUnit: input.areaUnit === 'sqm' ? 'sqm' : 'sqft',
    budget: safeBudget,
    guests: safeGuests,
  };

  const weather =
    weatherInput ?? estimateSeasonalWeather(cleanLocation, normalizedInput.date);
  const capacity = calculateVenueCapacity(
    normalizedInput.venueArea,
    normalizedInput.areaUnit,
    safeGuests
  );

  const archetype = detectArchetype(normalizedInput.eventType);
  const blueprint = getBudgetBlueprint(archetype, weather);
  const budgetCategories = allocateExactBudget(
    safeBudget,
    blueprint,
    safeGuests,
    normalizedInput.eventType,
    lang
  );

  const v1Total = budgetCategories.reduce((sum, b) => sum + b.v1Amount, 0);
  const overspend = Math.max(Math.round(safeBudget * 0.08), v1Total - safeBudget);
  const perGuest = Math.round(safeBudget / safeGuests);
  const contingencyItem = budgetCategories[budgetCategories.length - 1];
  const contingencyPct = Math.round((contingencyItem.amount / safeBudget) * 100);

  const schedule = buildSchedule(archetype, normalizedInput, weather, capacity, lang);
  const firstSlot = schedule[0];
  const lastSlot = schedule[schedule.length - 1];
  const durationHours = Number(
    ((timeToMinutes(lastSlot.endTime) - timeToMinutes(firstSlot.startTime)) / 60).toFixed(1)
  );

  const checklist = buildChecklist(archetype, normalizedInput, weather, capacity, lang);
  const riskTier: 'Low' | 'Moderate' | 'High Complexity' =
    safeGuests >= 200 || perGuest < 400 || capacity.isOverStanding
      ? 'High Complexity'
      : safeGuests >= 60 || weather.condition === 'rainy' || weather.condition === 'hot'
      ? 'Moderate'
      : 'Low';

  const clashSlotA = schedule[2];
  const clashSlotB = schedule[3];
  const localizedType = localizeEventType(normalizedInput.eventType, lang);
  const formattedDate = formatShortDate(normalizedInput.date, lang);
  const addedCount = checklist.filter((c) => c.addedByAudit).length;

  const tText = (en: string, hi: string, mr: string) =>
    lang === 'hi' ? hi : lang === 'mr' ? mr : en;

  const factorRisks = computeRawFactorRisks(normalizedInput, weather, capacity);
  const tightSchedule = isScheduleTooTight(normalizedInput);

  const auditIssues: AuditIssue[] = [
    {
      id: 'audit-budget',
      category: 'Budget',
      severity: 'critical',
      title: tText(
        `Budget Overspend (+${formatMoney(overspend, normalizedInput.currency)}) & 0% Reserve`,
        `बजट से अधिक खर्च (+${formatMoney(overspend, normalizedInput.currency)}) और 0% रिज़र्व`,
        `बजेटपेक्षा जास्त खर्च (+${formatMoney(overspend, normalizedInput.currency)}) आणि ०% राखीव निधी`
      ),
      finding: tText(
        `Draft v1 spent ${formatMoney(v1Total, normalizedInput.currency)} against your ${formatMoney(safeBudget, normalizedInput.currency)} cap with zero emergency buffer.`,
        `ड्राफ्ट 1 में ${formatMoney(safeBudget, normalizedInput.currency)} सीमा के मुकाबले ${formatMoney(v1Total, normalizedInput.currency)} खर्च हुआ और कोई रिज़र्व नहीं था।`,
        `मसुदा १ मध्ये ${formatMoney(safeBudget, normalizedInput.currency)} मर्यादेपेक्षा जास्त ${formatMoney(v1Total, normalizedInput.currency)} खर्च झाला आणि राखीव निधी नव्हता.`
      ),
      impactMetric: tText(
        `${Math.round((v1Total / safeBudget) * 100)}% of cap`,
        `सीमा का ${Math.round((v1Total / safeBudget) * 100)}%`,
        `मर्यादेच्या ${Math.round((v1Total / safeBudget) * 100)}%`
      ),
      targetAgent: 'Workhorse',
      resolutionSummary: tText(
        `Balanced all items and locked a ${contingencyPct}% (${formatMoney(contingencyItem.amount, normalizedInput.currency)}) reserve inside ${formatMoney(safeBudget, normalizedInput.currency)}.`,
        `सभी खर्च संतुलित कर ${formatMoney(safeBudget, normalizedInput.currency)} में ${contingencyPct}% (${formatMoney(contingencyItem.amount, normalizedInput.currency)}) रिज़र्व सुरक्षित किया।`,
        `सर्व खर्च संतुलित करून ${formatMoney(safeBudget, normalizedInput.currency)} मध्ये ${contingencyPct}% (${formatMoney(contingencyItem.amount, normalizedInput.currency)}) राखीव निधी ठेवला.`
      ),
      beforeValue: formatMoney(v1Total, normalizedInput.currency),
      afterValue: `${formatMoney(safeBudget, normalizedInput.currency)} (${contingencyPct}%)`,
      riskWeight: getAuditDeltaForIssue('audit-budget', factorRisks).ignoreDelta,
      decision: 'apply',
    },
    {
      id: 'audit-schedule',
      category: 'Schedule',
      severity: 'critical',
      title: tightSchedule
        ? tText(
            `Tight Schedule Window (${durationHours}h for ${safeGuests} Guests) & Session Clash`,
            `कम समय सीमा (${safeGuests} मेहमानों के लिए ${durationHours} घं) और सत्र टकराव`,
            `कमी वेळ (${safeGuests} पाहुण्यांसाठी ${durationHours} तास) आणि सत्रांची टक्कर`
          )
        : tText(
            '15–30 min Timing Clash Between Main Sessions',
            'दो मुख्य सत्रों के बीच 15–30 मिनट का समय टकराव',
            'दोन मुख्य सत्रांमध्ये १५–३० मिनिटांची वेळेची टक्कर'
          ),
      finding: tightSchedule
        ? tText(
            `"${clashSlotA.title}" and "${clashSlotB.title}" overlapped in Draft v1, and ${durationHours}h is tight for ${safeGuests} guests—transitions need strict pacing.`,
            `ड्राफ्ट 1 में "${clashSlotA.title}" और "${clashSlotB.title}" टकरा रहे थे और ${safeGuests} मेहमानों के लिए ${durationHours} घंटे कम हैं।`,
            `मसुदा १ मध्ये "${clashSlotA.title}" आणि "${clashSlotB.title}" एकत्र आले होते आणि ${safeGuests} पाहुण्यांसाठी ${durationHours} तास कमी आहेत.`
          )
        : tText(
            `"${clashSlotA.title}" and "${clashSlotB.title}" overlapped in Draft v1, leaving no transition time.`,
            `ड्राफ्ट 1 में "${clashSlotA.title}" और "${clashSlotB.title}" का समय आपस में टकरा रहा था।`,
            `मसुदा १ मध्ये "${clashSlotA.title}" आणि "${clashSlotB.title}" या सत्रांची वेळ एकमेकांवर येत होती.`
          ),
      impactMetric: tightSchedule
        ? tText(`Tight ${durationHours}h`, `कम समय ${durationHours}h`, `कमी ${durationHours} ता`)
        : tText('1 Clash', '1 टकराव', '१ टक्कर'),
      targetAgent: 'Workhorse',
      resolutionSummary: tightSchedule
        ? tText(
            `Re-balanced all ${schedule.length} slots cleanly inside ${formatMinutes12h(timeToMinutes(normalizedInput.startTime), lang)}–${formatMinutes12h(timeToMinutes(normalizedInput.endTime), lang)} with parallel transition prep.`,
            `${formatMinutes12h(timeToMinutes(normalizedInput.startTime), lang)}–${formatMinutes12h(timeToMinutes(normalizedInput.endTime), lang)} के बीच सभी ${schedule.length} सत्र तेज़ बदलावों के साथ फिट किए।`,
            `${formatMinutes12h(timeToMinutes(normalizedInput.startTime), lang)} ते ${formatMinutes12h(timeToMinutes(normalizedInput.endTime), lang)} दरम्यान सर्व ${schedule.length} सत्रे अचूक बसवली.`
          )
        : tText(
            `Shifted "${clashSlotB.title}" cleanly to ${formatMinutes12h(timeToMinutes(clashSlotB.startTime), lang)} with 0 overlaps.`,
            `"${clashSlotB.title}" को ${formatMinutes12h(timeToMinutes(clashSlotB.startTime), lang)} पर करके समय टकराव शून्य किया।`,
            `"${clashSlotB.title}" हे सत्र ${formatMinutes12h(timeToMinutes(clashSlotB.startTime), lang)} ला घेऊन वेळ टक्कर शून्य केली.`
          ),
      beforeValue: tightSchedule
        ? tText(`Tight + Clash`, `कम समय + टकराव`, `कमी वेळ + टक्कर`)
        : tText('Overlapping slots', 'समय टकराव', 'वेळेची टक्कर'),
      afterValue: tText('0 Clashes', '0 टकराव', '० टक्कर'),
      riskWeight: getAuditDeltaForIssue('audit-schedule', factorRisks).ignoreDelta,
      decision: 'apply',
    },
    {
      id: 'audit-logistics',
      category: 'Logistics',
      severity: 'warning',
      title: tText(
        `Missing Safety & Readiness Steps (${safeGuests} guests)`,
        `सुरक्षा और तैयारी के ज़रूरी कदम कम थे (${safeGuests} मेहमान)`,
        `सुरक्षा आणि तयारीची महत्त्वाची कामे बाकी होती (${safeGuests} पाहुणे)`
      ),
      finding: tText(
        `Draft v1 missed ${addedCount} key readiness tasks like Wi-Fi/power load checks, allergy labels, and First-Aid kit.`,
        `ड्राफ्ट 1 में वाई-फाई/बिजली जांच, भोजन लेबल और प्राथमिक उपचार जैसी ${addedCount} ज़रूरी बातें छूट गई थीं।`,
        `मसुदा १ मध्ये वाय-फाय/वीज तपासणी, अन्नाची नावे आणि प्रथमोपचार अशी ${addedCount} कामे राहून गेली होती.`
      ),
      impactMetric: tText(`${addedCount} Missing`, `${addedCount} कम`, `${addedCount} बाकी`),
      targetAgent: 'Workhorse',
      resolutionSummary: tText(
        `Added ${addedCount} high-priority safety and readiness tasks to the checklist.`,
        `कार्य सूची में ${addedCount} ज़रूरी सुरक्षा और तैयारी कार्य जोड़ दिए गए।`,
        `कामांच्या यादीत ${addedCount} अत्यावश्यक सुरक्षा कामे जोडली आहेत.`
      ),
      beforeValue: tText(`${checklist.length - addedCount} tasks`, `${checklist.length - addedCount} कार्य`, `${checklist.length - addedCount} कामे`),
      afterValue: tText(`${checklist.length} tasks`, `${checklist.length} कार्य`, `${checklist.length} कामे`),
      riskWeight: getAuditDeltaForIssue('audit-logistics', factorRisks).ignoreDelta,
      decision: 'apply',
    },
  ];

  // Dynamic Weather Audit Card when Rainy or Hot (>34°C)
  if (weather.condition === 'rainy') {
    auditIssues.push({
      id: 'audit-weather',
      category: 'Weather',
      severity: 'critical',
      title: tText(
        `Outdoor Rain Risk in ${weather.city} (${weather.rainProbability}% chance)`,
        `${weather.city} में बारिश का खतरा (${weather.rainProbability}% संभावना)`,
        `${weather.city} मध्ये पावसाचा धोका (${weather.rainProbability}% शक्यता)`
      ),
      finding: tText(
        `Live weather shows ${weather.rainProbability}% rain probability (${weather.temperatureC}°C). Outdoor setups and open cables are at risk.`,
        `मौसम रिपोर्ट के अनुसार ${weather.rainProbability}% बारिश की संभावना (${weather.temperatureC}°C) है, जिससे खुली जगह में दिक्कत हो सकती है।`,
        `हवामानानुसार ${weather.rainProbability}% पावसाची शक्यता (${weather.temperatureC}°C) आहे, त्यामुळे मोकळ्या जागेत अडचण येऊ शकते.`
      ),
      impactMetric: tText(
        `${weather.rainProbability}% Rain`,
        `${weather.rainProbability}% बारिश`,
        `${weather.rainProbability}% पाऊस`
      ),
      targetAgent: 'Workhorse',
      resolutionSummary: tText(
        'Added waterproof tent/indoor hall fallback in budget, dining indoor shift, and weatherproofing checklist task.',
        'बजट में वाटरप्रूफ टेंट जोड़ा, भोजन व्यवस्था अंदर की और मौसम सुरक्षा कार्य सूची में जोड़ा।',
        'बजेटमध्ये वॉटरप्रूफ मंडप जोडला, जेवण हॉलमध्ये घेतले आणि पावसाळी सुरक्षेचे काम जोडले.'
      ),
      beforeValue: tText('Open outdoor risk', 'खुला बारिश जोखिम', 'पावसाचा धोका'),
      afterValue: tText('Covered & waterproof', 'ढकी सुरक्षित व्यवस्था', 'बंदिस्त सुरक्षित सोय'),
      riskWeight: getAuditDeltaForIssue('audit-weather', factorRisks).ignoreDelta,
      decision: 'apply',
    });
  } else if (weather.condition === 'hot' || weather.temperatureC > 34) {
    auditIssues.push({
      id: 'audit-weather',
      category: 'Weather',
      severity: 'warning',
      title: tText(
        `High Heat Risk in ${weather.city} (${weather.temperatureC}°C)`,
        `${weather.city} में तेज़ गर्मी का जोखिम (${weather.temperatureC}°C)`,
        `${weather.city} मध्ये कडक उन्हाचा धोका (${weather.temperatureC}°C)`
      ),
      finding: tText(
        `Temperature is ${weather.temperatureC}°C (>34°C). Guests need extra cold drinking water, shade, and cooling fans.`,
        `तापमान ${weather.temperatureC}°C (>34°C) है। मेहमानों के लिए अतिरिक्त ठंडे पानी, पंखे और छाया की आवश्यकता है।`,
        `तापमान ${weather.temperatureC}°C (>३४°C) आहे. पाहुण्यांसाठी जादा थंड पाणी, कुलर आणि सावलीची गरज आहे.`
      ),
      impactMetric: `${weather.temperatureC}°C`,
      targetAgent: 'Workhorse',
      resolutionSummary: tText(
        'Boosted hydration budget, added cooling/shade tasks, and built water breaks into the schedule.',
        'पानी और कूलिंग बजट बढ़ाया, शेड कार्य जोड़े और कार्यक्रम में पानी ब्रेक शामिल किया।',
        'पाणी व थंडाव्याचे बजेट वाढवले, सावलीची कामे जोडली आणि वेळापत्रकात पाणी ब्रेक ठेवला.'
      ),
      beforeValue: tText('No heat buffer', 'गर्मी बचाव नहीं', 'उन्हापासून बचाव नाही'),
      afterValue: tText('Hydration & shade', 'ठंडा पानी व छाया', 'थंड पाणी व सावली'),
      riskWeight: getAuditDeltaForIssue('audit-weather', factorRisks).ignoreDelta,
      decision: 'apply',
    });
  }

  // Dynamic Venue Capacity Overcrowding Audit Card
  if (capacity.isOverStanding || capacity.isOverSeated) {
    const fitCap = capacity.isOverStanding
      ? capacity.standingCapacity
      : capacity.seatedCapacity;
    auditIssues.push({
      id: 'audit-capacity',
      category: 'Capacity',
      severity: capacity.isOverStanding ? 'critical' : 'warning',
      title: tText(
        `Overcrowding Risk: ${safeGuests} Guests vs ~${fitCap} Venue Fit`,
        `भीड़ का जोखिम: ${safeGuests} मेहमान बनाम ~${fitCap} जगह क्षमता`,
        `गर्दीचा धोका: ${safeGuests} पाहुणे विरुद्ध ~${fitCap} जागा क्षमता`
      ),
      finding: tText(
        `Your ${capacity.areaSqFt.toLocaleString()} sq. ft. space fits ~${capacity.seatedCapacity} seated or ~${capacity.standingCapacity} standing guests, but ${safeGuests} guests were entered.`,
        `आपकी ${capacity.areaSqFt.toLocaleString('en-IN')} वर्ग फीट जगह में ~${capacity.seatedCapacity} बैठकर या ~${capacity.standingCapacity} खड़े होकर आ सकते हैं, पर ${safeGuests} मेहमान दर्ज हैं।`,
        `तुमच्या ${capacity.areaSqFt.toLocaleString('en-IN')} चौ. फूट जागेत ~${capacity.seatedCapacity} बसून किंवा ~${capacity.standingCapacity} उभे राहून मावतात, पण ${safeGuests} पाहुणे टाकले आहेत.`
      ),
      impactMetric: capacity.isOverStanding
        ? tText(
            `+${capacity.excessOverStanding} over`,
            `+${capacity.excessOverStanding} अधिक`,
            `+${capacity.excessOverStanding} जादा`
          )
        : tText('Tight seating', 'कम बैठने की जगह', 'बसण्यास अपुरी'),
      targetAgent: 'Workhorse',
      resolutionSummary: tText(
        capacity.isOverStanding
          ? 'Switched arrival to 2 staggered guest waves and added overflow hall/slot-split action to checklist.'
          : 'Recommended open standing layout to fit all guests comfortably with zero crowding.',
        capacity.isOverStanding
          ? 'मेहमानों को 2 समय बैच में बाँटा और अतिरिक्त हॉल का कार्य सूची में जोड़ा।'
          : 'सभी मेहमानों के आराम के लिए खुली खड़े होने वाली बैठक व्यवस्था अपनाई।',
        capacity.isOverStanding
          ? 'पाहुण्यांना २ वेळांत विभागले आणि जादा हॉलचे काम यादीत जोडले.'
          : 'सर्व पाहुणे आरामात मावण्यासाठी मोकळी उभी बैठक व्यवस्था सुचवली.'
      ),
      beforeValue: tText(`${safeGuests} in ${fitCap}-cap`, `${fitCap} जगह में ${safeGuests}`, `${fitCap} जागेत ${safeGuests}`),
      afterValue: capacity.isOverStanding
        ? tText('2-Wave / Extra Hall', '2 बैच / अतिरिक्त हॉल', '२ टप्पे / जादा हॉल')
        : tText('Standing Layout', 'खुली व्यवस्था', 'मोकळी मांडणी'),
      riskWeight: getAuditDeltaForIssue('audit-capacity', factorRisks).ignoreDelta,
      decision: 'apply',
    });
  }

  return {
    id: `plan-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    engineUsed: 'simulation',
    input: normalizedInput,
    weather,
    capacity,
    warRoom: {
      mastermindSummary: tText(
        `Planned "${localizedType}" in ${weather.city} on ${formattedDate} for ${safeGuests} guests (${formatMoney(perGuest, normalizedInput.currency)}/guest) across ${capacity.areaSqFt.toLocaleString()} sq. ft.`,
        `${weather.city} में ${formattedDate} को "${localizedType}" (${safeGuests} मेहमान, ${formatMoney(perGuest, normalizedInput.currency)}/मेहमान) की योजना ${capacity.areaSqFt.toLocaleString('en-IN')} वर्ग फीट जगह के अनुसार बनाई।`,
        `${weather.city} येथे ${formattedDate} रोजी "${localizedType}" (${safeGuests} पाहुणे, ${formatMoney(perGuest, normalizedInput.currency)}/पाहुणा) चे नियोजन ${capacity.areaSqFt.toLocaleString('en-IN')} चौ. फूट जागेनुसार केले.`
      ),
      mastermindMetrics: {
        perGuestBudget: perGuest,
        targetReservePct: contingencyPct,
        plannedDurationHours: durationHours,
        riskTier,
      },
      mastermindSteps: [
        {
          id: 'mm-1',
          pillar: tText('Budget Guardrails', 'बजट नियम', 'बजेट मर्यादा'),
          directive: tText(
            `Cap total spend at ${formatMoney(safeBudget, normalizedInput.currency)} and keep ${contingencyPct}% reserve.`,
            `कुल खर्च ${formatMoney(safeBudget, normalizedInput.currency)} में रखें और ${contingencyPct}% रिज़र्व बचाएं।`,
            `एकूण खर्च ${formatMoney(safeBudget, normalizedInput.currency)} मध्ये ठेवा आणि ${contingencyPct}% राखीव ठेवा.`
          ),
          assignedTo: tText('Workhorse', 'वर्कहॉर्स', 'वर्कहॉर्स'),
          constraint: `<= ${formatMoney(safeBudget, normalizedInput.currency)}`,
        },
        {
          id: 'mm-2',
          pillar: tText('Zero-Clash Schedule', 'बिना टकराव समय-सारणी', 'विना-टक्कर वेळापत्रक'),
          directive: tText(
            `Sequence ${schedule.length} blocks across ${durationHours}h with weather & space buffers.`,
            `${durationHours} घंटे के ${schedule.length} सत्र मौसम और भीड़ के हिसाब से तय करें।`,
            `${durationHours} तासांची ${schedule.length} सत्रे हवामान व गर्दीनुसार ठरवा.`
          ),
          assignedTo: tText('Workhorse', 'वर्कहॉर्स', 'वर्कहॉर्स'),
          constraint: tText('0 overlaps', '0 टकराव', '० टक्कर'),
        },
        {
          id: 'mm-3',
          pillar: tText('Weather & Capacity Check', 'मौसम और जगह जांच', 'हवामान व जागा तपासणी'),
          directive: tText(
            `Check ${weather.temperatureC}°C (${weather.rainProbability}% rain) & ${capacity.standingCapacity}-guest space limit.`,
            `${weather.temperatureC}°C मौसम (${weather.rainProbability}% बारिश) और ${capacity.standingCapacity} क्षमता जांचें।`,
            `${weather.temperatureC}°C हवामान (${weather.rainProbability}% पाऊस) आणि ${capacity.standingCapacity} क्षमता तपासा.`
          ),
          assignedTo: tText("Workhorse & Auditor", 'वर्कहॉर्स व परीक्षक', 'वर्कहॉर्स व तपासनीस'),
          constraint: tText(
            riskTier,
            riskTier === 'Low' ? 'कम जटिलता' : riskTier === 'Moderate' ? 'मध्यम जटिलता' : 'उच्च जटिलता',
            riskTier === 'Low' ? 'कमी गुंतागुंत' : riskTier === 'Moderate' ? 'मध्यम गुंतागुंत' : 'उच्च गुंतागुंत'
          ),
        },
      ],
      workhorseV1Summary: tText(
        `Drafted ${schedule.length} time slots, ${budgetCategories.length - 1} cost categories totaling ${formatMoney(v1Total, normalizedInput.currency)}, and initial readiness tasks.`,
        `शुरुआती ${schedule.length} सत्र, ${formatMoney(v1Total, normalizedInput.currency)} का बजट ड्राफ्ट और प्रारंभिक कार्य सूची बनाई।`,
        `सुरुवातीची ${schedule.length} सत्रे, ${formatMoney(v1Total, normalizedInput.currency)} चे बजेट आणि कामांची यादी तयार केली.`
      ),
      workhorseV1Stats: {
        draftTotalBudget: v1Total,
        overspendAmount: overspend,
        clashCount: 1,
        missingEssentialsCount: addedCount,
      },
      advocateSummary: tText(
        `Flagged ${auditIssues.length} real risks in Draft v1 (overspend, schedule clash, missing safety${weather.condition === 'rainy' || weather.condition === 'hot' ? ', weather' : ''}${capacity.isOverStanding || capacity.isOverSeated ? ', overcrowding' : ''}). Sent back to Workhorse.`,
        `ड्राफ्ट 1 में ${auditIssues.length} वास्तविक जोखिम पकड़े गए (अधिक खर्च, समय टकराव, सुरक्षा${weather.condition === 'rainy' || weather.condition === 'hot' ? ', मौसम' : ''}${capacity.isOverStanding || capacity.isOverSeated ? ', भीड़' : ''})। सुधार के लिए वर्कहॉर्स को भेजा।`,
        `मसुदा १ मध्ये ${auditIssues.length} खरे धोके आढळले (जास्त खर्च, वेळेची टक्कर, सुरक्षा${weather.condition === 'rainy' || weather.condition === 'hot' ? ', हवामान' : ''}${capacity.isOverStanding || capacity.isOverSeated ? ', गर्दी' : ''}). सुधारणेसाठी वर्कहॉर्सकडे पाठवले.`
      ),
      auditIssues,
      workhorseV2Summary: tText(
        `All ${auditIssues.length} risks fixed: exact ${formatMoney(safeBudget, normalizedInput.currency)} budget (${contingencyPct}% reserve), 0 timing clashes, and ${checklist.length} verified tasks.`,
        `सभी ${auditIssues.length} जोखिम हल: सटीक ${formatMoney(safeBudget, normalizedInput.currency)} बजट (${contingencyPct}% रिज़र्व), 0 समय टकराव, और ${checklist.length} कार्य तैयार।`,
        `सर्व ${auditIssues.length} धोके दूर: अचूक ${formatMoney(safeBudget, normalizedInput.currency)} बजेट (${contingencyPct}% राखीव), ० वेळेची टक्कर, आणि ${checklist.length} कामे सज्ज.`
      ),
    },
    schedule,
    budget: budgetCategories,
    checklist,
  };
}
