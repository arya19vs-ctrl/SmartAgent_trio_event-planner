import { ScriptLanguage } from '../types/planner';

export type EventCategoryId =
  | 'fest'
  | 'workshop'
  | 'birthday'
  | 'wedding'
  | 'conference';

export interface EventMoodTheme {
  id: EventCategoryId;
  image: string;
  ambientGlow: string;
  cardBorder: string;
  activeRing: string;
  badgeClass: string;
  accentGradient: string;
  moodLabels: Record<ScriptLanguage, string>;
}

export interface EventArtworkCard {
  id: EventCategoryId;
  image: string;
  defaultEventType: string;
  labels: Record<ScriptLanguage, string>;
  mood: EventMoodTheme;
}

export const MOOD_THEMES: Record<EventCategoryId, EventMoodTheme> = {
  fest: {
    id: 'fest',
    image: './images/fest.png',
    ambientGlow:
      'from-fuchsia-500/20 via-purple-500/15 to-pink-500/20',
    cardBorder:
      'border-fuchsia-500/35 shadow-[0_8px_30px_rgba(217,70,239,0.12)]',
    activeRing:
      'border-fuchsia-500 ring-2 ring-fuchsia-500/35 shadow-[0_0_24px_rgba(217,70,239,0.28)]',
    badgeClass:
      'border-fuchsia-400/40 bg-fuchsia-500/20 text-fuchsia-200',
    accentGradient: 'from-fuchsia-500 via-purple-500 to-pink-500',
    moodLabels: {
      en: 'Neon Fest Mood',
      hi: 'नियॉन फेस्ट थीम',
      mr: 'निऑन फेस्ट थीम',
    },
  },
  workshop: {
    id: 'workshop',
    image: './images/workshop.png',
    ambientGlow:
      'from-cyan-500/20 via-sky-500/15 to-blue-500/20',
    cardBorder:
      'border-cyan-500/35 shadow-[0_8px_30px_rgba(6,182,212,0.12)]',
    activeRing:
      'border-cyan-500 ring-2 ring-cyan-500/35 shadow-[0_0_24px_rgba(6,182,212,0.28)]',
    badgeClass:
      'border-cyan-400/40 bg-cyan-500/20 text-cyan-200',
    accentGradient: 'from-cyan-500 via-sky-500 to-blue-500',
    moodLabels: {
      en: 'Electric Tech Mood',
      hi: 'इलेक्ट्रिक टेक थीम',
      mr: 'इलेक्ट्रिक टेक थीम',
    },
  },
  birthday: {
    id: 'birthday',
    image: './images/birthday.png',
    ambientGlow:
      'from-amber-500/20 via-orange-500/15 to-yellow-500/20',
    cardBorder:
      'border-amber-500/35 shadow-[0_8px_30px_rgba(245,158,11,0.12)]',
    activeRing:
      'border-amber-500 ring-2 ring-amber-500/35 shadow-[0_0_24px_rgba(245,158,11,0.28)]',
    badgeClass:
      'border-amber-400/40 bg-amber-500/20 text-amber-200',
    accentGradient: 'from-amber-500 via-orange-500 to-yellow-500',
    moodLabels: {
      en: 'Festive Party Mood',
      hi: 'उत्सवी पार्टी थीम',
      mr: 'उत्सवी पार्टी थीम',
    },
  },
  wedding: {
    id: 'wedding',
    image: './images/wedding.png',
    ambientGlow:
      'from-rose-500/20 via-amber-400/15 to-pink-500/20',
    cardBorder:
      'border-rose-500/35 shadow-[0_8px_30px_rgba(244,63,94,0.12)]',
    activeRing:
      'border-rose-500 ring-2 ring-rose-500/35 shadow-[0_0_24px_rgba(244,63,94,0.28)]',
    badgeClass:
      'border-rose-400/40 bg-rose-500/20 text-rose-200',
    accentGradient: 'from-rose-500 via-amber-500 to-pink-500',
    moodLabels: {
      en: 'Warm Gold & Rose Mood',
      hi: 'रॉयल गोल्ड व रोज़ थीम',
      mr: 'रॉयल गोल्ड व गुलाबी थीम',
    },
  },
  conference: {
    id: 'conference',
    image: './images/conference.png',
    ambientGlow:
      'from-indigo-500/20 via-emerald-500/15 to-teal-500/20',
    cardBorder:
      'border-indigo-500/35 shadow-[0_8px_30px_rgba(99,102,241,0.12)]',
    activeRing:
      'border-indigo-500 ring-2 ring-indigo-500/35 shadow-[0_0_24px_rgba(99,102,241,0.28)]',
    badgeClass:
      'border-emerald-400/40 bg-emerald-500/20 text-emerald-200',
    accentGradient: 'from-indigo-500 via-emerald-500 to-teal-500',
    moodLabels: {
      en: 'Executive Summit Mood',
      hi: 'कॉर्पोरेट समिट थीम',
      mr: 'प्रोफेशनल परिषद थीम',
    },
  },
};

export const EVENT_ARTWORK_CARDS: EventArtworkCard[] = [
  {
    id: 'fest',
    image: './images/fest.png',
    defaultEventType: 'College Tech Fest',
    labels: {
      en: 'College Fest',
      hi: 'कॉलेज फेस्ट',
      mr: 'कॉलेज फेस्ट',
    },
    mood: MOOD_THEMES.fest,
  },
  {
    id: 'workshop',
    image: './images/workshop.png',
    defaultEventType: 'Hands-on Workshop',
    labels: {
      en: 'Workshop / Tech',
      hi: 'कार्यशाला / टेक',
      mr: 'कार्यशाळा / टेक',
    },
    mood: MOOD_THEMES.workshop,
  },
  {
    id: 'birthday',
    image: './images/birthday.png',
    defaultEventType: 'Birthday Party',
    labels: {
      en: 'Birthday / Party',
      hi: 'जन्मदिन / पार्टी',
      mr: 'वाढदिवस / पार्टी',
    },
    mood: MOOD_THEMES.birthday,
  },
  {
    id: 'wedding',
    image: './images/wedding.png',
    defaultEventType: 'Wedding & Cultural Event',
    labels: {
      en: 'Wedding / Festival',
      hi: 'शादी / उत्सव',
      mr: 'लग्न / सण',
    },
    mood: MOOD_THEMES.wedding,
  },
  {
    id: 'conference',
    image: './images/conference.png',
    defaultEventType: 'Tech Conference',
    labels: {
      en: 'Conference / Corp',
      hi: 'सम्मेलन / कॉर्पोरेट',
      mr: 'परिषद / कॉर्पोरेट',
    },
    mood: MOOD_THEMES.conference,
  },
];

export const AGENT_AVATARS = {
  mastermind: './images/agent-mastermind.jpg',
  workhorse: './images/agent-workhorse.jpg',
  advocate: './images/agent-advocate.jpg',
} as const;

export function getEventTheme(eventType: string): EventMoodTheme {
  const lower = (eventType || '').trim().toLowerCase();

  if (
    lower.includes('birthday') ||
    lower.includes('bday') ||
    lower.includes('party') ||
    lower.includes('anniversary') ||
    lower.includes('farewell') ||
    lower.includes('reunion') ||
    lower.includes('celebration') ||
    lower.includes('जन्मदिन') ||
    lower.includes('पार्टी') ||
    lower.includes('वाढदिवस')
  ) {
    return MOOD_THEMES.birthday;
  }

  if (
    lower.includes('wedding') ||
    lower.includes('marriage') ||
    lower.includes('engagement') ||
    lower.includes('reception') ||
    lower.includes('sangeet') ||
    lower.includes('haldi') ||
    lower.includes('mehendi') ||
    lower.includes('festival') ||
    lower.includes('diwali') ||
    lower.includes('holi') ||
    lower.includes('ganesh') ||
    lower.includes('navratri') ||
    lower.includes('cultural') ||
    lower.includes('shaadi') ||
    lower.includes('शादी') ||
    lower.includes('विवाह') ||
    lower.includes('लग्न') ||
    lower.includes('सण') ||
    lower.includes('सांस्कृतिक')
  ) {
    return MOOD_THEMES.wedding;
  }

  if (
    lower.includes('workshop') ||
    lower.includes('seminar') ||
    lower.includes('hackathon') ||
    lower.includes('bootcamp') ||
    lower.includes('training') ||
    lower.includes('coding') ||
    lower.includes('webinar') ||
    lower.includes('tech event') ||
    lower.includes('lab') ||
    lower.includes('कार्यशाला') ||
    lower.includes('कार्यशाळा') ||
    lower.includes('सेमिनार')
  ) {
    return MOOD_THEMES.workshop;
  }

  if (
    lower.includes('fest') ||
    lower.includes('concert') ||
    lower.includes('dj') ||
    lower.includes('music night') ||
    lower.includes('carnival') ||
    lower.includes('freshers') ||
    lower.includes('gala') ||
    lower.includes('फेस्ट') ||
    lower.includes('कॉन्सर्ट')
  ) {
    return MOOD_THEMES.fest;
  }

  if (
    lower.includes('conference') ||
    lower.includes('corporate') ||
    lower.includes('summit') ||
    lower.includes('symposium') ||
    lower.includes('meetup') ||
    lower.includes('launch') ||
    lower.includes('business') ||
    lower.includes('expo') ||
    lower.includes('सम्मेलन') ||
    lower.includes('परिषद')
  ) {
    return MOOD_THEMES.conference;
  }

  return MOOD_THEMES.conference;
}

export function getEventCartoonImage(eventType: string): string {
  return getEventTheme(eventType).image;
}
