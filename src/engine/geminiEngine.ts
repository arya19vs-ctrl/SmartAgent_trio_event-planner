import {
  EventInput,
  EventPlan,
  ScriptLanguage,
  WeatherReport,
} from '../types/planner';
import {
  countScheduleClashes,
  fitSlotsToWindow,
  generateSimulatedPlan,
} from './simulationEngine';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const CHART_COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

export async function generatePlanWithGemini(
  input: EventInput,
  apiKey: string,
  weather?: WeatherReport,
  lang: ScriptLanguage = 'en'
): Promise<EventPlan> {
  const baseline = generateSimulatedPlan(input, weather, lang);
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return baseline;
  }

  const currencySymbol = input.currency === 'INR' ? '₹' : '$';
  const langName = lang === 'hi' ? 'Hindi' : lang === 'mr' ? 'Marathi' : 'English';
  const prompt = `You are "The Agent Trio" (Mastermind, Workhorse, Devil's Advocate) planning an event.
Respond in simple everyday ${langName}.
Event details:
- Event Type: ${input.eventType}
- Date: ${input.date}
- Timing: ${input.startTime} to ${input.endTime} (all schedule slots MUST fit strictly inside this window)
- City: ${baseline.weather.city} (Forecast: ${baseline.weather.temperatureC}°C, ${baseline.weather.rainProbability}% rain)
- Venue Area: ${baseline.capacity.areaSqFt} sq. ft. (Seated ~${baseline.capacity.seatedCapacity}, Standing ~${baseline.capacity.standingCapacity})
- Total Budget Cap: ${currencySymbol}${input.budget} (${input.currency})
- Number of Guests: ${input.guests}

Return ONLY valid JSON matching this exact shape (no markdown fences):
{
  "mastermindSummary": "string (1-2 concise sentences)",
  "workhorseV1Summary": "string",
  "advocateSummary": "string",
  "workhorseV2Summary": "string",
  "auditIssues": [
    {
      "category": "Budget" | "Schedule" | "Logistics" | "Weather" | "Capacity",
      "severity": "critical" | "warning",
      "title": "string",
      "finding": "string",
      "impactMetric": "string",
      "resolutionSummary": "string",
      "beforeValue": "string",
      "afterValue": "string"
    }
  ],
  "schedule": [
    {
      "startTime": "HH:MM (24h, strictly non-overlapping and sorted)",
      "endTime": "HH:MM (24h)",
      "title": "string",
      "description": "string",
      "owner": "string",
      "location": "string",
      "track": "string",
      "wasRevised": boolean,
      "revisionNote": "string (optional)"
    }
  ],
  "budget": [
    {
      "category": "string",
      "amount": number (integers summing EXACTLY to ${input.budget}, include a Contingency Reserve),
      "v1Amount": number (slightly higher v1 draft before audit),
      "notes": "string"
    }
  ],
  "checklist": [
    {
      "title": "string",
      "category": "string",
      "priority": "High" | "Medium" | "Low",
      "dueLabel": "string",
      "addedByAudit": boolean
    }
  ]
}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);

    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(trimmedKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Gemini API returned ${response.status}`);
    }

    const data = await response.json();
    const rawText: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty response from Gemini API');
    }

    const parsed = JSON.parse(rawText);
    if (
      !Array.isArray(parsed.schedule) ||
      parsed.schedule.length < 3 ||
      !Array.isArray(parsed.budget) ||
      parsed.budget.length < 3 ||
      !Array.isArray(parsed.checklist) ||
      parsed.checklist.length < 3
    ) {
      throw new Error('Incomplete plan arrays from Gemini');
    }

    const rawTotal = parsed.budget.reduce(
      (s: number, item: { amount?: number }) => s + Math.max(0, Number(item.amount) || 0),
      0
    );
    const scale = rawTotal > 0 ? input.budget / rawTotal : 1;
    const normalizedBudget = parsed.budget.map(
      (
        item: { category?: string; amount?: number; v1Amount?: number; notes?: string },
        idx: number
      ) => {
        const amt = Math.max(0, Math.round((Number(item.amount) || 0) * scale));
        return {
          id: `gem-budget-${idx + 1}`,
          category: item.category || `Category ${idx + 1}`,
          amount: amt,
          v1Amount: Math.max(amt, Math.round(Number(item.v1Amount) || amt * 1.1)),
          notes: item.notes || '',
          color: CHART_COLORS[idx % CHART_COLORS.length],
          wasRevised: true,
        };
      }
    );

    const sumSoFar = normalizedBudget.reduce((s: number, b: { amount: number }) => s + b.amount, 0);
    if (normalizedBudget.length > 0 && sumSoFar !== input.budget) {
      normalizedBudget[normalizedBudget.length - 1].amount += input.budget - sumSoFar;
    }

    const normalizedSchedule = parsed.schedule.map(
      (
        slot: {
          startTime?: string;
          endTime?: string;
          title?: string;
          description?: string;
          owner?: string;
          location?: string;
          track?: string;
          wasRevised?: boolean;
          revisionNote?: string;
        },
        idx: number
      ) => ({
        id: `gem-sch-${idx + 1}`,
        startTime: /^\d{2}:\d{2}$/.test(slot.startTime || '')
          ? slot.startTime!
          : baseline.schedule[idx % baseline.schedule.length].startTime,
        endTime: /^\d{2}:\d{2}$/.test(slot.endTime || '')
          ? slot.endTime!
          : baseline.schedule[idx % baseline.schedule.length].endTime,
        title: slot.title || baseline.schedule[idx % baseline.schedule.length].title,
        description: slot.description || '',
        owner: slot.owner || '',
        location: slot.location || '',
        track: slot.track || '',
        wasRevised: Boolean(slot.wasRevised),
        revisionNote: slot.revisionNote,
      })
    );

    const safeSchedule =
      countScheduleClashes(normalizedSchedule) === 0
        ? fitSlotsToWindow(normalizedSchedule, input.startTime, input.endTime, lang)
        : baseline.schedule;

    const normalizedChecklist = parsed.checklist.map(
      (
        task: {
          title?: string;
          category?: string;
          priority?: string;
          dueLabel?: string;
          addedByAudit?: boolean;
        },
        idx: number
      ) => ({
        id: `gem-chk-${idx + 1}`,
        title: task.title || '',
        category: task.category || '',
        priority: (task.priority === 'High' || task.priority === 'Medium' || task.priority === 'Low'
          ? task.priority
          : 'Medium') as 'High' | 'Medium' | 'Low',
        dueLabel: task.dueLabel || '',
        completed: false,
        addedByAudit: Boolean(task.addedByAudit),
      })
    );

    const normalizedAudit =
      Array.isArray(parsed.auditIssues) && parsed.auditIssues.length > 0
        ? parsed.auditIssues.slice(0, 4).map(
            (
              issue: {
                category?: string;
                severity?: string;
                title?: string;
                finding?: string;
                impactMetric?: string;
                resolutionSummary?: string;
                beforeValue?: string;
                afterValue?: string;
              },
              idx: number
            ) => ({
              id: `gem-audit-${idx + 1}`,
              category: (issue.category === 'Budget' ||
              issue.category === 'Schedule' ||
              issue.category === 'Logistics' ||
              issue.category === 'Weather' ||
              issue.category === 'Capacity'
                ? issue.category
                : 'Logistics') as 'Budget' | 'Schedule' | 'Logistics' | 'Weather' | 'Capacity',
              severity: (issue.severity === 'critical' ? 'critical' : 'warning') as
                | 'critical'
                | 'warning',
              title: issue.title || '',
              finding: issue.finding || '',
              impactMetric: issue.impactMetric || '',
              targetAgent: 'Workhorse' as const,
              resolutionSummary: issue.resolutionSummary || '',
              beforeValue: issue.beforeValue || '',
              afterValue: issue.afterValue || '',
              riskWeight: idx === 0 ? 28 : idx === 1 ? 20 : 14,
              decision: 'apply' as const,
            })
          )
        : baseline.warRoom.auditIssues;

    return {
      ...baseline,
      engineUsed: 'gemini',
      warRoom: {
        ...baseline.warRoom,
        mastermindSummary: parsed.mastermindSummary || baseline.warRoom.mastermindSummary,
        workhorseV1Summary: parsed.workhorseV1Summary || baseline.warRoom.workhorseV1Summary,
        advocateSummary: parsed.advocateSummary || baseline.warRoom.advocateSummary,
        workhorseV2Summary: parsed.workhorseV2Summary || baseline.warRoom.workhorseV2Summary,
        auditIssues: normalizedAudit,
      },
      schedule: safeSchedule,
      budget: normalizedBudget,
      checklist: normalizedChecklist,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini request failed';
    return {
      ...baseline,
      engineUsed: 'simulation',
      fallbackNotice: `Gemini API (${message}) — Demo Engine active.`,
    };
  }
}
