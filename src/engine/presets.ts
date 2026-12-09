import { CurrencyCode, EventInput, ScriptLanguage } from '../types/planner';

export function getTodayLocalDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultEventDate(offsetDays = 2): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const INITIAL_EVENT_INPUT: EventInput = {
  eventType: 'College Tech Fest',
  date: getDefaultEventDate(2),
  startTime: '10:00',
  endTime: '16:00',
  pincode: '',
  state: '',
  district: '',
  taluka: '',
  village: '',
  location: '',
  locationVerified: false,
  venueArea: 3600,
  areaUnit: 'sqft',
  currency: 'INR',
  budget: 150000,
  guests: 300,
};

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const rounded = Math.round(amount);
  if (currency === 'INR') {
    return `₹${rounded.toLocaleString('en-IN')}`;
  }
  return `$${rounded.toLocaleString('en-US')}`;
}

export function formatShortDate(
  dateStr: string,
  lang: ScriptLanguage = 'en'
): string {
  if (!dateStr) return lang === 'en' ? 'TBD' : lang === 'hi' ? 'जल्द तय' : 'लवकरच ठरेल';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const locale = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-US';
  return parsed.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function localizeEventType(
  eventType: string,
  lang: ScriptLanguage
): string {
  if (lang === 'en') return eventType;
  const lower = eventType.trim().toLowerCase();
  if (lower === 'college tech fest') {
    return lang === 'hi' ? 'कॉलेज टेक फेस्ट' : 'कॉलेज टेक फेस्ट';
  }
  if (lower === 'hands-on workshop') {
    return lang === 'hi' ? 'हैंड्स-ऑन कार्यशाला' : 'हँड्स-ऑन कार्यशाळा';
  }
  if (lower === 'birthday party') {
    return lang === 'hi' ? 'जन्मदिन पार्टी' : 'वाढदिवस पार्टी';
  }
  return eventType;
}
