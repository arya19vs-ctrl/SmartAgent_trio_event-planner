import {
  BudgetCategory,
  ChaosScenarioId,
  ChaosScenarioMeta,
  ChecklistTask,
  EventPlan,
  ScheduleSlot,
  ScriptLanguage,
} from '../types/planner';
import { calculateVenueCapacity } from './capacityCalculator';
import { formatMoney } from './presets';
import { fitSlotsToWindow, timeToMinutes } from './simulationEngine';

export function getLocalizedChaosScenarios(
  lang: ScriptLanguage
): ChaosScenarioMeta[] {
  if (lang === 'hi') {
    return [
      {
        id: 'rainstorm',
        emoji: '🌧️',
        label: 'अचानक तेज बारिश',
        shortDesc: 'अंदरूनी हॉल बैकअप और अतिरिक्त समय',
        severityLabel: 'मौसम संकट',
      },
      {
        id: 'budget-cut',
        emoji: '💸',
        label: '20% बजट कटौती',
        shortDesc: 'ज़रूरी भोजन बचाकर खर्च कम करना',
        severityLabel: 'बजट झटका',
      },
      {
        id: 'surprise-guests',
        emoji: '👥',
        label: '+30% अचानक मेहमान',
        shortDesc: 'भोजन, बैठने और प्रवेश लेन बढ़ाना',
        severityLabel: 'भीड़ वृद्धि',
      },
      {
        id: 'vendor-cancelled',
        emoji: '🚫',
        label: 'मुख्य वेंडर रद्द हुआ',
        shortDesc: 'बैकअप टीम और सेटअप समय समायोजन',
        severityLabel: 'संचालन संकट',
      },
    ];
  }

  if (lang === 'mr') {
    return [
      {
        id: 'rainstorm',
        emoji: '🌧️',
        label: 'अचानक जोरदार पाऊस',
        shortDesc: 'बंदिस्त हॉल बॅकअप आणि जादा वेळ',
        severityLabel: 'हवामान संकट',
      },
      {
        id: 'budget-cut',
        emoji: '💸',
        label: '२०% बजेट कपात',
        shortDesc: 'मुख्य जेवण वाचवून खर्च कमी करणे',
        severityLabel: 'बजेट धक्का',
      },
      {
        id: 'surprise-guests',
        emoji: '👥',
        label: '+३०% अचानक पाहुणे',
        shortDesc: 'जेवण, बसण्याची व नोंदणीची सोय वाढवणे',
        severityLabel: 'गर्दी वाढ',
      },
      {
        id: 'vendor-cancelled',
        emoji: '🚫',
        label: 'मुख्य व्हेंडर रद्द झाला',
        shortDesc: 'बॅकअप टीम आणि वेळेचे नियोजन',
        severityLabel: 'व्यवस्थापन संकट',
      },
    ];
  }

  return [
    {
      id: 'rainstorm',
      emoji: '🌧️',
      label: 'Sudden Rainstorm',
      shortDesc: 'Forces indoor backup & weather buffer',
      severityLabel: 'Weather Alert',
    },
    {
      id: 'budget-cut',
      emoji: '💸',
      label: '20% Budget Cut',
      shortDesc: 'Trims non-essentials, protects core',
      severityLabel: 'Finance Shock',
    },
    {
      id: 'surprise-guests',
      emoji: '👥',
      label: '+30% Surprise Guests',
      shortDesc: 'Scales catering, seating & lanes',
      severityLabel: 'Capacity Surge',
    },
    {
      id: 'vendor-cancelled',
      emoji: '🚫',
      label: 'Key Vendor Cancelled',
      shortDesc: 'Activates backup vendor & shifts flow',
      severityLabel: 'Ops Failure',
    },
  ];
}

function addMinutesToTimeStr(hhmm: string, deltaMinutes: number): string {
  const total = Math.max(0, timeToMinutes(hhmm) + deltaMinutes);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function rebalanceToCap(items: BudgetCategory[], targetCap: number): BudgetCategory[] {
  const currentTotal = items.reduce((s, item) => s + Math.max(0, item.amount), 0);
  if (currentTotal <= 0) return items;

  const exact = items.map((item) => (item.amount / currentTotal) * targetCap);
  const floored = exact.map((v) => Math.floor(v));
  let remainder = targetCap - floored.reduce((a, b) => a + b, 0);

  const ranked = exact
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < ranked.length && remainder > 0; i++) {
    floored[ranked[i].idx] += 1;
    remainder -= 1;
  }

  return items.map((item, idx) => ({
    ...item,
    amount: floored[idx],
  }));
}

function clearChaosFlags(plan: EventPlan): EventPlan {
  return {
    ...plan,
    schedule: plan.schedule.map((s) => ({
      ...s,
      adaptedByChaos: false,
      adaptationNote: undefined,
    })),
    budget: plan.budget.map((b) => ({
      ...b,
      adaptedByChaos: false,
      adaptationNote: undefined,
    })),
    checklist: plan.checklist.map((c) => ({
      ...c,
      adaptedByChaos: false,
      adaptationNote: undefined,
    })),
  };
}

export function applyChaosScenario(
  basePlan: EventPlan,
  scenarioId: ChaosScenarioId,
  lang: ScriptLanguage = 'en'
): EventPlan {
  const plan = clearChaosFlags(basePlan);
  const { currency } = plan.input;
  const tText = (en: string, hi: string, mr: string) =>
    lang === 'hi' ? hi : lang === 'mr' ? mr : en;

  const locale = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-US';
  const timestamp = new Date().toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const resetAuditIssues = plan.warRoom.auditIssues.map((issue) => ({
    ...issue,
    decision: 'apply' as const,
  }));

  const scenarios = getLocalizedChaosScenarios(lang);
  const scenarioMeta = scenarios.find((s) => s.id === scenarioId)!;

  if (scenarioId === 'rainstorm') {
    const reserveShift = Math.round(plan.input.budget * 0.06);
    const updatedBudget = plan.budget.map((item, idx) => {
      if (idx === plan.budget.length - 1) {
        return {
          ...item,
          amount: Math.max(0, item.amount - Math.round(reserveShift * 0.5)),
          adaptedByChaos: true,
          adaptationNote: tText(
            'Tapped reserve for covered walkways & waterproofing',
            'ढके रास्तों और वाटरप्रूफिंग के लिए रिज़र्व से राशि ली',
            'बंदिस्त मार्ग आणि वॉटरप्रूफिंगसाठी राखीव निधी वापरला'
          ),
        };
      }
      if (idx === 0) {
        return {
          ...item,
          amount: item.amount + Math.round(reserveShift * 0.5),
          notes: `${item.notes}${tText(
            ' + indoor hall fallback & cable waterproofing',
            ' + इनडोर हॉल बैकअप और केबल सुरक्षा',
            ' + आतील हॉल बॅकअप आणि केबल सुरक्षा'
          )}`,
          adaptedByChaos: true,
          adaptationNote: tText(
            'Added indoor tenting & AV rain-shield allocation',
            'इनडोर टेंट और माइक-साउंड वर्षा सुरक्षा जोड़ी',
            'आतील मंडप आणि साउंड पाऊस सुरक्षा जोडली'
          ),
        };
      }
      return item;
    });

    const balancedBudget = rebalanceToCap(updatedBudget, plan.input.budget);

    const updatedSchedule: ScheduleSlot[] = fitSlotsToWindow(
      plan.schedule.map((slot, idx) => {
        if (idx === 0) {
          return {
            ...slot,
            title: `${slot.title}${tText(' + Weatherproofing Check', ' + वर्षा सुरक्षा जांच', ' + पाऊस सुरक्षा तपासणी')}`,
            description: `${slot.description} ${tText(
              'Covered walkway mats & indoor backup power verified.',
              'ढके रास्ते और इनडोर बिजली बैकअप की जांच पूरी।',
              'बंदिस्त मार्ग आणि आतील वीज बॅकअप तपासले.'
            )}`,
            adaptedByChaos: true,
            adaptationNote: tText(
              'Indoor fallback & dry-zone check added',
              'इनडोर सुरक्षा जांच जोड़ी गई',
              'आतील सुरक्षितता तपासणी जोडली'
            ),
          };
        }
        if (idx === 1) {
          return {
            ...slot,
            location: tText(
              `${slot.location} (Covered Indoor Zone)`,
              `${slot.location} (ढका हुआ इनडोर क्षेत्र)`,
              `${slot.location} (बंदिस्त आतील विभाग)`
            ),
            endTime: addMinutesToTimeStr(slot.endTime, 15),
            adaptedByChaos: true,
            adaptationNote: tText(
              '+15m arrival buffer for rain commute delays',
              'बारिश में आने में देरी के लिए +15 मिनट बफर',
              'पावसामुळे येण्यास उशीर झाल्यास +१५ मिनिटे जादा वेळ'
            ),
          };
        }
        return {
          ...slot,
          startTime: addMinutesToTimeStr(slot.startTime, 15),
          endTime: addMinutesToTimeStr(slot.endTime, 15),
          location:
            idx === 4
              ? tText('Indoor Atrium Hall (Weather Backup)', 'इनडोर एट्रियम हॉल (बारिश बैकअप)', 'आतील एट्रियम हॉल (पाऊस बॅकअप)')
              : slot.location,
          adaptedByChaos: idx === 4,
          adaptationNote:
            idx === 4
              ? tText(
                  'Relocated dining indoors & shifted +15m cleanly',
                  'भोजन व्यवस्था अंदर शिफ्ट की और +15 मिनट समायोजित',
                  'जेवण आतील हॉलमध्ये घेतले आणि +१५ मिनिटे पुढे सरकवले'
                )
              : undefined,
        };
      }),
      plan.input.startTime,
      plan.input.endTime,
      lang
    );

    const catWeather = tText('Weather Contingency', 'मौसम आपात व्यवस्था', 'हवामान आपत्कालीन तयारी');
    const dueNow = tText('Immediate', 'तुरंत', 'तातडीने');
    const due3h = tText('T-3 hours', '3 घंटे पहले', '३ तास आधी');

    const rainTasks: ChecklistTask[] = [
      {
        id: `chaos-rain-1-${Date.now()}`,
        title: tText(
          'Switch outdoor zones to covered indoor backup halls & waterproof stage tarps',
          'बाहरी क्षेत्रों को ढके इनडोर हॉल में शिफ्ट करें और मंच पर तिरपाल लगाएं',
          'बाहेरील विभाग बंदिस्त हॉलमध्ये घ्या आणि स्टेजवर वॉटरप्रूफ ताडपत्री लावा'
        ),
        category: catWeather,
        priority: 'High',
        dueLabel: dueNow,
        completed: false,
        adaptedByChaos: true,
        adaptationNote: scenarioMeta.label,
      },
      {
        id: `chaos-rain-2-${Date.now()}`,
        title: tText(
          'Place anti-slip entrance mats, umbrella stands & sealed power covers',
          'प्रवेश द्वार पर फिसलन-रोधी मैट, छाता स्टैंड और बिजली कवर लगाएं',
          'प्रवेशद्वारावर मॅट्स, छत्री स्टँड आणि वीज बोर्ड कव्हर लावा'
        ),
        category: catWeather,
        priority: 'High',
        dueLabel: due3h,
        completed: false,
        adaptedByChaos: true,
        adaptationNote: scenarioMeta.label,
      },
    ];

    return {
      ...plan,
      schedule: updatedSchedule,
      budget: balancedBudget,
      checklist: [...rainTasks, ...plan.checklist],
      warRoom: {
        ...plan.warRoom,
        auditIssues: resetAuditIssues,
        chaosEvent: {
          scenarioId,
          emoji: '🌧️',
          label: scenarioMeta.label,
          triggeredAt: timestamp,
          advocateAlert: tText(
            `CRITICAL WEATHER IMPACT: Outdoor zones and check-in queues for ${plan.input.guests} guests face severe bottlenecking and wet electrical risks.`,
            `गंभीर मौसम चेतावनी: बारिश के कारण ${plan.input.guests} मेहमानों की कतार और खुले बिजली उपकरणों को भारी खतरा है।`,
            `गंभीर हवामान इशारा: पावसामुळे ${plan.input.guests} पाहुण्यांची रांग आणि मोकळ्या जागेतील वीज उपकरणांना धोका आहे.`
          ),
          mastermindDirective: tText(
            'Move outdoor dining/activities indoors, add a +15 min arrival buffer, and deploy reserve funds for waterproofing.',
            'बाहरी भोजन व सत्र अंदर शिफ्ट करें, +15 मिनट बफर जोड़ें और वाटरप्रूफिंग के लिए रिज़र्व फंड लगाएं।',
            'बाहेरील जेवण व सत्रे आत घ्या, +१५ मिनिटे बफर वेळ जोडा आणि वॉटरप्रूफिंगसाठी राखीव निधी वापरा.'
          ),
          workhorseRecovery: tText(
            `Shifted schedule +15m with 0 clashes, moved dining indoors, allocated ${formatMoney(Math.round(reserveShift * 0.5), currency)} for waterproofing, and added 2 weather tasks.`,
            `बिना किसी टकराव के समय +15 मिनट बढ़ाया, भोजन अंदर किया, ${formatMoney(Math.round(reserveShift * 0.5), currency)} वाटरप्रूफिंग में जोड़े और 2 कार्य शामिल किए।`,
            `विना-टक्कर वेळापत्रक +१५ मिनिटे पुढे घेतले, जेवण आत हलवले, ${formatMoney(Math.round(reserveShift * 0.5), currency)} वॉटरप्रूफिंगसाठी दिले आणि २ कामे जोडली.`
          ),
          impactMetrics: [
            tText('+15m Rain Buffer', '+15 मि बफर', '+१५ मि बफर'),
            tText('0 Timing Clashes', '0 समय टकराव', '० वेळेची टक्कर'),
            tText('Indoor Fallback Active', 'इनडोर बैकअप चालू', 'आतील हॉल सुरू'),
          ],
        },
      },
    };
  }

  if (scenarioId === 'budget-cut') {
    const newBudgetCap = Math.max(1000, Math.round(plan.input.budget * 0.8));
    const cutAmount = plan.input.budget - newBudgetCap;
    const perGuest = Math.round(newBudgetCap / plan.input.guests);

    const weighted = plan.budget.map((item, idx) => {
      const isCore = idx === 1; // Catering / Food
      const isDecorOrMarketing = idx === 2 || idx === 4;
      const factor = isCore ? 0.92 : isDecorOrMarketing ? 0.68 : 0.78;
      return {
        ...item,
        amount: Math.max(100, Math.round(item.amount * factor)),
        adaptedByChaos: true,
        adaptationNote: isCore
          ? tText(
              'Core guest food protected (minimal 8% trim)',
              'मेहमानों का मुख्य भोजन सुरक्षित रखा (सिर्फ 8% कटौती)',
              'पाहुण्यांचे मुख्य जेवण सुरक्षित ठेवले (फक्त ८% कपात)'
            )
          : isDecorOrMarketing
          ? tText(
              'Trimmed ~32% non-essential print/extras to absorb cut',
              'बजट बचाने के लिए सजावट/प्रिंट में ~32% कटौती',
              'खर्च वाचवण्यासाठी सजावट व छपाईत ~३२% कपात'
            )
          : tText(
              'Scaled proportionally to meet 20% budget cut',
              '20% बजट कटौती के अनुसार समायोजित',
              '२०% बजेट कपातीनुसार प्रमाणबद्ध बदल'
            ),
      };
    });

    const balancedBudget = rebalanceToCap(weighted, newBudgetCap);
    const catCost = tText('Cost Optimization', 'खर्च बचत', 'खर्च बचत');
    const dueNow = tText('Immediate', 'तुरंत', 'तातडीने');
    const due2d = tText('T-2 days', '2 दिन पहले', '२ दिवस आधी');

    const cutTasks: ChecklistTask[] = [
      {
        id: `chaos-cut-1-${Date.now()}`,
        title: tText(
          'Switch printed standees/kits to QR digital screens (saves ~30% print cost)',
          'छपे हुए बैनर व किट की जगह डिजिटल QR स्क्रीन लगाएं (~30% बचत)',
          'छापील फलक व किटऐवजी डिजिटल QR स्क्रीन वापरा (~३०% बचत)'
        ),
        category: catCost,
        priority: 'High',
        dueLabel: dueNow,
        completed: false,
        adaptedByChaos: true,
        adaptationNote: scenarioMeta.label,
      },
      {
        id: `chaos-cut-2-${Date.now()}`,
        title: tText(
          `Lock revised vendor quotes under ${formatMoney(newBudgetCap, currency)} cap`,
          `नए ${formatMoney(newBudgetCap, currency)} बजट के भीतर वेंडर दरें पक्की करें`,
          `नवीन ${formatMoney(newBudgetCap, currency)} मर्यादेत व्हेंडर दर पक्के करा`
        ),
        category: catCost,
        priority: 'High',
        dueLabel: due2d,
        completed: false,
        adaptedByChaos: true,
        adaptationNote: scenarioMeta.label,
      },
    ];

    return {
      ...plan,
      input: {
        ...plan.input,
        budget: newBudgetCap,
      },
      budget: balancedBudget,
      checklist: [...cutTasks, ...plan.checklist],
      warRoom: {
        ...plan.warRoom,
        mastermindMetrics: {
          ...plan.warRoom.mastermindMetrics,
          perGuestBudget: perGuest,
        },
        auditIssues: resetAuditIssues,
        chaosEvent: {
          scenarioId,
          emoji: '💸',
          label: scenarioMeta.label,
          triggeredAt: timestamp,
          advocateAlert: tText(
            `OVERSPEND ALERT: Existing ${formatMoney(plan.input.budget, currency)} plan is now ${formatMoney(cutAmount, currency)} above the new ${formatMoney(newBudgetCap, currency)} cap!`,
            `अधिक खर्च चेतावनी: पुराना ${formatMoney(plan.input.budget, currency)} प्लान अब नई ${formatMoney(newBudgetCap, currency)} सीमा से ${formatMoney(cutAmount, currency)} ज़्यादा है!`,
            `जास्त खर्च इशारा: जुनी ${formatMoney(plan.input.budget, currency)} योजना आता नवीन ${formatMoney(newBudgetCap, currency)} मर्यादेपेक्षा ${formatMoney(cutAmount, currency)} जास्त आहे!`
          ),
          mastermindDirective: tText(
            `Protect core food and safety for ${plan.input.guests} guests; cut print/decor extras to stay within ${formatMoney(newBudgetCap, currency)}.`,
            `${plan.input.guests} मेहमानों का मुख्य भोजन व सुरक्षा बचाएं; छपाई व सजावट घटाकर ${formatMoney(newBudgetCap, currency)} के अंदर रहें।`,
            `${plan.input.guests} पाहुण्यांचे मुख्य जेवण व सुरक्षा जपा; छपाई व सजावट कमी करून ${formatMoney(newBudgetCap, currency)} मर्यादेत रहा.`
          ),
          workhorseRecovery: tText(
            `Rebalanced all ${balancedBudget.length} categories to exact ${formatMoney(newBudgetCap, currency)} (${formatMoney(perGuest, currency)}/guest) and added 2 cost-saving tasks.`,
            `सभी ${balancedBudget.length} श्रेणियों को सटीक ${formatMoney(newBudgetCap, currency)} (${formatMoney(perGuest, currency)}/मेहमान) पर संतुलित किया और 2 बचत कार्य जोड़े।`,
            `सर्व ${balancedBudget.length} विभाग अचूक ${formatMoney(newBudgetCap, currency)} (${formatMoney(perGuest, currency)}/पाहुणा) मध्ये बसवले आणि २ बचतीची कामे जोडली.`
          ),
          impactMetrics: [
            `-${formatMoney(cutAmount, currency)}`,
            `${formatMoney(newBudgetCap, currency)}`,
            tText('Core F&B Protected', 'मुख्य भोजन सुरक्षित', 'मुख्य जेवण सुरक्षित'),
          ],
        },
      },
    };
  }

  if (scenarioId === 'surprise-guests') {
    const newGuests = Math.round(plan.input.guests * 1.3);
    const addedGuests = newGuests - plan.input.guests;
    const newPerGuest = Math.round(plan.input.budget / newGuests);
    const updatedCapacity = calculateVenueCapacity(
      plan.input.venueArea,
      plan.input.areaUnit,
      newGuests
    );

    const shiftedBudget = plan.budget.map((item, idx) => {
      if (idx === 1) {
        return {
          ...item,
          amount: Math.round(item.amount * 1.24),
          notes: `${item.notes} — ${tText(
            `scaled up for ${newGuests} guests (+${addedGuests})`,
            `${newGuests} मेहमानों (+${addedGuests}) के अनुसार बढ़ाया गया`,
            `${newGuests} पाहुण्यांसाठी (+${addedGuests}) वाढवले`
          )}`,
          adaptedByChaos: true,
          adaptationNote: tText(
            `+24% food boost funded from extras for +${addedGuests} guests`,
            `+${addedGuests} मेहमानों के लिए भोजन बजट +24% बढ़ाया`,
            `+${addedGuests} पाहुण्यांसाठी जेवणाचे बजेट +२४% वाढवले`
          ),
        };
      }
      if (idx === plan.budget.length - 1 || idx === 2 || idx === 4) {
        return {
          ...item,
          amount: Math.max(200, Math.round(item.amount * 0.72)),
          adaptedByChaos: true,
          adaptationNote: tText(
            'Shifted funds to support extra guest catering',
            'अतिरिक्त मेहमानों के भोजन के लिए राशि स्थानांतरित की',
            'जादा पाहुण्यांच्या जेवणासाठी निधी वळवला'
          ),
        };
      }
      return item;
    });

    const balancedBudget = rebalanceToCap(shiftedBudget, plan.input.budget);

    const updatedSchedule = plan.schedule.map((slot, idx) => {
      if (idx === 1) {
        return {
          ...slot,
          title: tText(
            `2-Wave Guest Check-in (${newGuests} Guests)`,
            `2-बैच प्रवेश पंजीकरण (${newGuests} मेहमान)`,
            `२ टप्प्यांत पाहुण्यांची नोंदणी (${newGuests} पाहुणे)`
          ),
          description: tText(
            `Opened extra express lane for +${addedGuests} surprise guests.`,
            `+${addedGuests} अतिरिक्त मेहमानों के लिए नई प्रवेश लेन खोली गई।`,
            `+${addedGuests} जादा पाहुण्यांसाठी अतिरिक्त नोंदणी मार्ग सुरू केला.`
          ),
          adaptedByChaos: true,
          adaptationNote: tText(
            `Expanded for ${newGuests} guests`,
            `${newGuests} मेहमानों के लिए विस्तारित`,
            `${newGuests} पाहुण्यांसाठी वाढवले`
          ),
        };
      }
      if (idx === 4) {
        return {
          ...slot,
          description: `${slot.description} ${tText(
            `Switched to 2-wave buffet counters for ${newGuests} guests.`,
            `${newGuests} मेहमानों के लिए 2-वेव भोजन काउंटर लगाए गए।`,
            `${newGuests} पाहुण्यांसाठी २ टप्प्यांचे जेवण काउंटर लावले.`
          )}`,
          adaptedByChaos: true,
          adaptationNote: tText(
            `2-wave dining flow for +${addedGuests} guests`,
            `+${addedGuests} मेहमानों के लिए दोहरी भोजन कतार`,
            `+${addedGuests} पाहुण्यांसाठी दोन टप्प्यांची जेवण व्यवस्था`
          ),
        };
      }
      return slot;
    });

    const catSurge = tText('Capacity Surge', 'क्षमता विस्तार', 'गर्दी व्यवस्थापन');
    const dueNow = tText('Immediate', 'तुरंत', 'तातडीने');
    const due4h = tText('T-4 hours', '4 घंटे पहले', '४ तास आधी');

    const guestTasks: ChecklistTask[] = [
      {
        id: `chaos-guest-1-${Date.now()}`,
        title: tText(
          `Confirm +${addedGuests} extra chairs, plates & welcome kits (total ${newGuests} guests)`,
          `+${addedGuests} अतिरिक्त कुर्सियाँ, थालियाँ और किट पक्के करें (कुल ${newGuests} लोग)`,
          `+${addedGuests} जादा खुर्च्या, ताटे आणि किट पक्के करा (एकूण ${newGuests} लोक)`
        ),
        category: catSurge,
        priority: 'High',
        dueLabel: dueNow,
        completed: false,
        adaptedByChaos: true,
        adaptationNote: scenarioMeta.label,
      },
      {
        id: `chaos-guest-2-${Date.now()}`,
        title: tText(
          'Open an extra check-in counter & assign 2 more crowd volunteers',
          'एक अतिरिक्त प्रवेश काउंटर खोलें और 2 और स्वयंसेवक लगाएं',
          'अतिरिक्त नोंदणी काउंटर उघडा आणि २ जादा स्वयंसेवक नेमा'
        ),
        category: catSurge,
        priority: 'High',
        dueLabel: due4h,
        completed: false,
        adaptedByChaos: true,
        adaptationNote: scenarioMeta.label,
      },
    ];

    return {
      ...plan,
      input: {
        ...plan.input,
        guests: newGuests,
      },
      capacity: updatedCapacity,
      schedule: updatedSchedule,
      budget: balancedBudget,
      checklist: [...guestTasks, ...plan.checklist],
      warRoom: {
        ...plan.warRoom,
        mastermindMetrics: {
          ...plan.warRoom.mastermindMetrics,
          perGuestBudget: newPerGuest,
          riskTier: newGuests >= 150 ? 'High Complexity' : 'Moderate',
        },
        auditIssues: resetAuditIssues,
        chaosEvent: {
          scenarioId,
          emoji: '👥',
          label: scenarioMeta.label,
          triggeredAt: timestamp,
          advocateAlert: tText(
            `CAPACITY BREACH: +${addedGuests} unbudgeted guests (${newGuests} total) will exhaust food portions and jam check-in!`,
            `क्षमता चेतावनी: +${addedGuests} अतिरिक्त मेहमानों (कुल ${newGuests}) से भोजन कम पड़ सकता है और प्रवेश गेट जाम हो सकता है!`,
            `क्षमता इशारा: +${addedGuests} वाढीव पाहुण्यांमुळे (एकूण ${newGuests}) जेवण अपुरे पडू शकते आणि गर्दी होऊ शकते!`
          ),
          mastermindDirective: tText(
            `Shift non-critical decor/reserve funds into food, split arrival & dining into 2 waves, and stay inside ${formatMoney(plan.input.budget, currency)}.`,
            `सजावट व रिज़र्व से पैसा भोजन में लगाएं, प्रवेश और भोजन को 2 बैच में बाँटें और ${formatMoney(plan.input.budget, currency)} सीमा में रहें।`,
            `सजावट व राखीव निधी जेवणाकडे वळवा, नोंदणी व जेवण २ टप्प्यांत करा आणि ${formatMoney(plan.input.budget, currency)} मर्यादेत रहा.`
          ),
          workhorseRecovery: tText(
            `Boosted food allocation +24% inside ${formatMoney(plan.input.budget, currency)} (${formatMoney(newPerGuest, currency)}/guest), enabled 2-wave check-in/dining, and added 2 surge tasks.`,
            `बजट सीमा में रहकर भोजन राशि +24% बढ़ाई (${formatMoney(newPerGuest, currency)}/मेहमान), दोहरी प्रवेश-भोजन लाइन शुरू की और 2 कार्य जोड़े।`,
            `मर्यादेत राहून जेवणाचा निधी +२४% वाढवला (${formatMoney(newPerGuest, currency)}/पाहुणा), दोन टप्प्यांत प्रवेश व जेवण केले आणि २ कामे जोडली.`
          ),
          impactMetrics: [
            `${newGuests} ${tText('Guests', 'मेहमान', 'पाहुणे')}`,
            tText('Food +24%', 'भोजन +24%', 'जेवण +२४%'),
            tText('2-Wave Flow', '2-बैच व्यवस्था', '२-टप्पे व्यवस्था'),
          ],
        },
      },
    };
  }

  // 'vendor-cancelled'
  const vendorBudget = plan.budget.map((item, idx) => {
    if (idx === 0) {
      return {
        ...item,
        notes: `${item.notes} — ${tText(
          'switched to standby backup vendor',
          'स्टैंडबाय बैकअप वेंडर सक्रिय किया गया',
          'बॅकअप व्हेंडर तात्काळ कार्यान्वित केला'
        )}`,
        adaptedByChaos: true,
        adaptationNote: tText(
          'Allocated fast-track backup vendor mobilization',
          'बैकअप वेंडर की त्वरित व्यवस्था जोड़ी गई',
          'बॅकअप व्हेंडरची तात्काळ तरतूद केली'
        ),
      };
    }
    if (idx === plan.budget.length - 1) {
      return {
        ...item,
        amount: Math.max(0, Math.round(item.amount * 0.65)),
        adaptedByChaos: true,
        adaptationNote: tText(
          'Tapped emergency reserve for rush backup vendor fee',
          'बैकअप वेंडर शुल्क के लिए आपातकालीन रिज़र्व का उपयोग',
          'बॅकअप व्हेंडरसाठी आकस्मिक राखीव निधी वापरला'
        ),
      };
    }
    return item;
  });

  const balancedVendorBudget = rebalanceToCap(vendorBudget, plan.input.budget);

  const vendorSchedule = fitSlotsToWindow(
    plan.schedule.map((slot, idx) => {
      if (idx === 0) {
        return {
          ...slot,
          title: `${slot.title}${tText(' + Standby Vendor Handover', ' + बैकअप टीम सेटअप', ' + बॅकअप टीम सेटअप')}`,
          description: tText(
            'Rush setup & live equipment check with backup partner.',
            'बैकअप टीम के साथ त्वरित सेटअप और उपकरण जांच।',
            'बॅकअप टीमसोबत जलद सेटअप आणि उपकरण तपासणी.'
          ),
          endTime: addMinutesToTimeStr(slot.endTime, 15),
          adaptedByChaos: true,
          adaptationNote: tText(
            '+15m rush setup slot for backup vendor',
            'बैकअप वेंडर सेटअप के लिए +15 मिनट बफर',
            'बॅकअप व्हेंडर सेटअपसाठी +१५ मिनिटे वेळ'
          ),
        };
      }
      return {
        ...slot,
        startTime: addMinutesToTimeStr(slot.startTime, 15),
        endTime: addMinutesToTimeStr(slot.endTime, 15),
      };
    }),
    plan.input.startTime,
    plan.input.endTime,
    lang
  );

  const catVendor = tText('Vendor Recovery', 'वेंडर बैकअप', 'व्हेंडर बॅकअप');
  const dueNow = tText('Immediate', 'तुरंत', 'तातडीने');
  const due6h = tText('T-6 hours', '6 घंटे पहले', '६ तास आधी');

  const vendorTasks: ChecklistTask[] = [
    {
      id: `chaos-vendor-1-${Date.now()}`,
      title: tText(
        'Call standby backup vendor #2 & confirm rush deposit from reserve',
        'स्टैंडबाय बैकअप वेंडर #2 को कन्फर्म करें और रिज़र्व से बुकिंग राशि दें',
        'स्टँडबाय बॅकअप व्हेंडर #२ ला पक्के करा आणि राखीव निधीतून आगाऊ रक्कम द्या'
      ),
      category: catVendor,
      priority: 'High',
      dueLabel: dueNow,
      completed: false,
      adaptedByChaos: true,
      adaptationNote: scenarioMeta.label,
    },
    {
      id: `chaos-vendor-2-${Date.now()}`,
      title: tText(
        'Send updated +15m load-in pass & technical checklist to backup crew',
        'बैकअप टीम को +15 मिनट अपडेटेड समय और तकनीकी सूची भेजें',
        'बॅकअप टीमला +१५ मिनिटे सुधारित वेळ आणि तांत्रिक यादी पाठवा'
      ),
      category: catVendor,
      priority: 'High',
      dueLabel: due6h,
      completed: false,
      adaptedByChaos: true,
      adaptationNote: scenarioMeta.label,
    },
  ];

  return {
    ...plan,
    schedule: vendorSchedule,
    budget: balancedVendorBudget,
    checklist: [...vendorTasks, ...plan.checklist],
    warRoom: {
      ...plan.warRoom,
      auditIssues: resetAuditIssues,
      chaosEvent: {
        scenarioId,
        emoji: '🚫',
        label: scenarioMeta.label,
        triggeredAt: timestamp,
        advocateAlert: tText(
          'CRITICAL SUPPLY FAILURE: Primary vendor dropped out! Opening soundcheck and stage setup face immediate stall risk.',
          'आपूर्ति संकट: मुख्य वेंडर ने मना कर दिया है! शुरुआती सेटअप और साउंड जांच रुकने का खतरा है।',
          'पुरवठा संकट: मुख्य व्हेंडरने ऐनवेळी नकार दिला आहे! स्टेज सेटअप आणि साउंड तपासणी थांबण्याचा धोका आहे.'
        ),
        mastermindDirective: tText(
          'Tap emergency reserve to engage backup vendor #2, add +15 min rush setup buffer, and keep 0 timing clashes.',
          'आपातकालीन रिज़र्व से बैकअप वेंडर #2 बुलाएं, +15 मिनट सेटअप बफर जोड़ें और समय टकराव शून्य रखें।',
          'राखीव निधीतून बॅकअप व्हेंडर #२ बोलवा, +१५ मिनिटे सेटअप वेळ जोडा आणि वेळेची टक्कर शून्य ठेवा.'
        ),
        workhorseRecovery: tText(
          'Activated backup vendor budget from reserve, shifted timeline +15m with 0 clashes, and added 2 urgent handover tasks.',
          'रिज़र्व से बैकअप वेंडर बजट तय किया, समय-सारणी +15 मिनट आगे कर टकराव शून्य रखा और 2 कार्य जोड़े।',
          'राखीव निधीतून बॅकअप व्हेंडर ठरवला, वेळापत्रक +१५ मिनिटे पुढे घेतले आणि २ तातडीची कामे जोडली.'
        ),
        impactMetrics: [
          tText('Backup Vendor Active', 'बैकअप वेंडर चालू', 'बॅकअप व्हेंडर सुरू'),
          tText('+15m Setup Buffer', '+15 मि सेटअप समय', '+१५ मि सेटअप वेळ'),
          tText('0 Timing Clashes', '0 समय टकराव', '० वेळेची टक्कर'),
        ],
      },
    },
  };
}
