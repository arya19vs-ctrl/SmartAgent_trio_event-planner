import {
  AnchorScriptOptions,
  AnchorScriptSection,
  ChaosScenarioId,
  EventPlan,
  ScheduleSlot,
  ScriptLanguage,
  ScriptTone,
} from '../types/planner';
import { formatShortDate, localizeEventType } from './presets';
import { formatMinutes12h, timeToMinutes } from './simulationEngine';

export const DEFAULT_SCRIPT_OPTIONS: AnchorScriptOptions = {
  length: 'medium',
  tone: 'warm',
  draftIndex: 0,
  includeIcebreaker: true,
  simplerWords: false,
};

function formatSlotRange(slot: ScheduleSlot, lang: ScriptLanguage): string {
  return `${formatMinutes12h(timeToMinutes(slot.startTime), lang)} – ${formatMinutes12h(
    timeToMinutes(slot.endTime),
    lang
  )}`;
}

function getEmergencyScript(
  scenarioId: ChaosScenarioId,
  plan: EventPlan,
  lang: ScriptLanguage,
  simpler: boolean
): AnchorScriptSection {
  const { guests } = plan.input;
  const eventType = localizeEventType(plan.input.eventType, lang);

  if (scenarioId === 'rainstorm') {
    if (lang === 'hi') {
      return {
        id: 'anchor-emergency',
        kind: 'emergency',
        isEmergency: true,
        title: 'आपातकालीन घोषणा — बारिश के कारण बदलाव',
        timingCue: 'तुरंत मंच से घोषणा करें',
        stageDirection: 'शांत और मुस्कुराते हुए बोलें',
        spokenText: simpler
          ? `कृपया ध्यान दें! बाहर बारिश हो रही है। इसलिए सभी ${guests} मेहमानों के लिए सत्र और भोजन अब अंदर वाले हॉल में होंगे। कार्यक्रम 15 मिनट बाद शुरू होगा। कृपया चाय-नाश्ता लें। धन्यवाद!`
          : `कृपया ध्यान दीजिए! बाहर अचानक हुई बारिश को देखते हुए, आप सभी ${guests} मेहमानों की सुविधा और सुरक्षा के लिए हमने सभी मुख्य सत्र और भोजन की व्यवस्था को तुरंत कवर किए गए इनडोर हॉल में शिफ्ट कर दिया है। मौसम के कारण कार्यक्रम 15 मिनट आगे बढ़ाया गया है। कृपया आराम से चाय-नाश्ते का आनंद लें — हमारा स्टाफ आपको अंदर गाइड करेगा। धन्यवाद!`,
      };
    }
    if (lang === 'mr') {
      return {
        id: 'anchor-emergency',
        kind: 'emergency',
        isEmergency: true,
        title: 'तात्काळ सूचना — पावसामुळे नियोजनात बदल',
        timingCue: 'तात्काळ स्टेजवरून घोषणा करा',
        stageDirection: 'शांत आणि हसतमुख स्वरात बोला',
        spokenText: simpler
          ? `कृपया लक्ष द्या! बाहेर पाऊस आला आहे. म्हणून सर्व ${guests} पाहुण्यांसाठी कार्यक्रम आणि जेवण आता आतील हॉलमध्ये होईल. कार्यक्रम १५ मिनिटे उशिरा सुरू होईल. कृपया चहा-नाश्ता घ्या. धन्यवाद!`
          : `कृपया सर्वांनी लक्ष द्यावे! बाहेर अचानक आलेल्या पावसामुळे, आपल्या सर्व ${guests} पाहुण्यांच्या सोयीसाठी आणि सुरक्षिततेसाठी आम्ही सर्व प्रमुख सत्रे आणि जेवणाची व्यवस्था तात्काळ आतल्या कव्हर्ड हॉलमध्ये स्थलांतरित केली आहे. पावसामुळे कार्यक्रमाची वेळ १५ मिनिटे पुढे ढकलली आहे. कृपया निवांत चहा-नाश्त्याचा आस्वाद घ्या!`,
      };
    }
    return {
      id: 'anchor-emergency',
      kind: 'emergency',
      isEmergency: true,
      title: 'Emergency Announcement — Rainstorm Protocol',
      timingCue: 'Immediate Stage Announcement',
      stageDirection: 'Calm, reassuring, warm tone with a smile',
      spokenText: simpler
        ? `Attention please! Because of the rain outside, all sessions and food for our ${guests} guests have moved inside to the covered hall. We will start 15 minutes later so everyone arrives safely. Please enjoy tea and snacks indoors!`
        : `May I have your attention please! Due to the sudden rain outside, our team has smoothly shifted all outdoor sessions and dining into our covered Indoor Atrium Hall so every one of our ${guests} guests stays comfortable and dry. We have also added a relaxed 15-minute arrival buffer. Please enjoy a warm refreshment while our marshals guide you indoors!`,
    };
  }

  if (scenarioId === 'budget-cut') {
    if (lang === 'hi') {
      return {
        id: 'anchor-emergency',
        kind: 'emergency',
        isEmergency: true,
        title: 'आपातकालीन घोषणा — डिजिटल-फर्स्ट अपडेट',
        timingCue: 'स्वागत से पहले',
        stageDirection: 'सकारात्मक अंदाज़ में बोलें',
        spokenText: `दोस्तों, ${eventType} में कागज़ बचाने के लिए आज का पूरा शेड्यूल और गाइड स्क्रीन पर लगे QR कोड में उपलब्ध है। कृपया इसे स्कैन करें — बाकी सभी मुख्य सत्र, पुरस्कार और भोजन समय पर चलेंगे!`,
      };
    }
    if (lang === 'mr') {
      return {
        id: 'anchor-emergency',
        kind: 'emergency',
        isEmergency: true,
        title: 'तात्काळ सूचना — डिजिटल-फर्स्ट अपडेट',
        timingCue: 'स्वागताच्या आधी',
        stageDirection: 'सकारात्मक स्वरात सांगा',
        spokenText: `मित्रांनो, ${eventType} मध्ये कागद वाचवण्यासाठी आजचे वेळापत्रक आणि माहिती स्क्रीनवरील QR कोडवर दिली आहे. कृपया स्कॅन करा — बाकी सर्व सत्रे, बक्षिसे आणि जेवण ठरलेल्या वेळीच होतील!`,
      };
    }
    return {
      id: 'anchor-emergency',
      kind: 'emergency',
      isEmergency: true,
      title: 'Emergency Announcement — Digital-First Update',
      timingCue: 'Before Opening Session',
      stageDirection: 'Upbeat, confident delivery',
      spokenText: `Quick smart update for ${eventType}! To stay eco-friendly today, we moved all printed handouts onto the QR hub on screen. Scan once on your phone—all main sessions, prizes, and hospitality remain 100% on track!`,
    };
  }

  if (scenarioId === 'surprise-guests') {
    if (lang === 'hi') {
      return {
        id: 'anchor-emergency',
        kind: 'emergency',
        isEmergency: true,
        title: 'आपातकालीन घोषणा — अतिरिक्त मेहमानों का स्वागत',
        timingCue: 'प्रवेश और लंच से पहले',
        stageDirection: 'उत्साह से स्वागत करें',
        spokenText: `शानदार खबर! आज हमारे बीच 30% अधिक मेहमान — पूरे ${guests} लोग पधारे हैं! सभी के आराम के लिए हमने एक अतिरिक्त प्रवेश लेन खोली है और भोजन को दो बैच में बाँटा है। कृपया वॉलंटियर्स की मदद लें!`,
      };
    }
    if (lang === 'mr') {
      return {
        id: 'anchor-emergency',
        kind: 'emergency',
        isEmergency: true,
        title: 'तात्काळ सूचना — वाढीव पाहुण्यांचे स्वागत',
        timingCue: 'नोंदणी आणि जेवणापूर्वी',
        stageDirection: 'उत्साहाने बोला',
        spokenText: `आनंदाची बातमी! आज आपल्या ${eventType} ला ३०% अधिक — तब्बल ${guests} पाहुणे आले आहेत! सर्वांच्या सोयीसाठी आम्ही जादा नोंदणी काउंटर सुरू केले आहे आणि जेवण दोन टप्प्यांत ठेवले आहे. कृपया स्वयंसेवकांना सहकार्य करा!`,
      };
    }
    return {
      id: 'anchor-emergency',
      kind: 'emergency',
      isEmergency: true,
      title: 'Emergency Announcement — Capacity Surge',
      timingCue: 'Before Check-in & Meals',
      stageDirection: 'Enthusiastic and appreciative',
      spokenText: `What a turnout—we have 30% more guests today, making us ${guests} strong! We have opened an extra check-in lane and two smooth meal waves so everyone gets served quickly. Please follow our volunteers!`,
    };
  }

  // vendor-cancelled
  if (lang === 'hi') {
    return {
      id: 'anchor-emergency',
      kind: 'emergency',
      isEmergency: true,
      title: 'आपातकालीन घोषणा — बैकअप टीम अपडेट',
      timingCue: 'कार्यक्रम से पहले',
      stageDirection: 'शांत और भरोसेमंद स्वर',
      spokenText: `नमस्कार! हमारी बैकअप टेक्निकल टीम ने सेटअप संभाल लिया है। साउंड और स्क्रीन की पूरी जांच के लिए कार्यक्रम 15 मिनट आगे बढ़ाया गया है। तब तक कृपया चाय-कॉफी का आनंद लें!`,
    };
  }
  if (lang === 'mr') {
    return {
      id: 'anchor-emergency',
      kind: 'emergency',
      isEmergency: true,
      title: 'तात्काळ सूचना — बॅकअप टीम अपडेट',
      timingCue: 'कार्यक्रमापूर्वी',
      stageDirection: 'शांत आवाजात बोला',
      spokenText: `नमस्कार! आमच्या बॅकअप टीमने सेटअपची जबाबदारी घेतली आहे. साउंड आणि स्क्रीन तपासणीसाठी कार्यक्रम फक्त १५ मिनिटे पुढे घेतला आहे. तोपर्यंत चहा-कॉफीचा आस्वाद घ्या!`,
    };
  }
  return {
    id: 'anchor-emergency',
    kind: 'emergency',
    isEmergency: true,
    title: 'Emergency Announcement — Standby Vendor',
    timingCue: 'Prior to Opening',
    stageDirection: 'Composed, positive tone',
    spokenText: `Good morning! Our standby backup crew stepped in seamlessly this morning. To verify sound and visuals 100%, we shifted today’s start by 15 minutes. Grab a coffee and we will kick off shortly!`,
  };
}

function getToneGreeting(
  tone: ScriptTone,
  lang: ScriptLanguage,
  startMinutes: number
): string {
  const isEvening = startMinutes >= 16 * 60;
  const isAfternoon = startMinutes >= 12 * 60 && !isEvening;

  if (lang === 'hi') {
    const timeGreeting = isEvening ? 'शुभ संध्या' : isAfternoon ? 'नमस्कार' : 'सुप्रभात';
    switch (tone) {
      case 'formal':
        return `${timeGreeting}! माननीय मुख्य अतिथि, सम्माननीय प्राध्यापकगण और उपस्थित सज्जनों, सादर प्रणाम।`;
      case 'energetic':
        return 'हे दोस्तों! ज़ोरदार शोर के साथ बताइए — क्या आप आज का दिन यादगार बनाने के लिए तैयार हैं?!';
      case 'professional':
        return `${timeGreeting} और आप सभी प्रतिभागियों व अतिथियों का हार्दिक स्वागत है।`;
      case 'warm':
      default:
        return `${timeGreeting}, प्यारे दोस्तों और आदरणीय मेहमानों, दिल की गहराइयों से आप सभी को नमस्कार!`;
    }
  }
  if (lang === 'mr') {
    const timeGreeting = isEvening ? 'शुभ संध्याकाळ' : isAfternoon ? 'नमस्कार' : 'सुप्रभात';
    switch (tone) {
      case 'formal':
        return `${timeGreeting}! सन्माननीय प्रमुख पाहुणे, आदरणीय मान्यवर आणि उपस्थित सर्व सुज्ञ श्रोते, मनःपूर्वक नमस्कार.`;
      case 'energetic':
        return 'हॅलो मित्रांनो! एका कडक टाळ्यांच्या गजरात सांगा — आज धमाल करायला तयार आहात का?!';
      case 'professional':
        return `${timeGreeting} आणि आजच्या सुसज्ज कार्यक्रमात तुम्हा सर्वांचे हार्दिक स्वागत.`;
      case 'warm':
      default:
        return `${timeGreeting}, माझ्या प्रिय मित्रांनो आणि लाडक्या पाहुण्यांनो, आपुलकीचा नमस्कार!`;
    }
  }
  const timeGreeting = isEvening
    ? 'Good evening'
    : isAfternoon
    ? 'Good afternoon'
    : 'Good morning';
  switch (tone) {
    case 'formal':
      return `Respected Chief Guest, distinguished dignitaries, faculty, and esteemed guests, a very pleasant ${timeGreeting.toLowerCase()} to you all.`;
    case 'energetic':
      return 'What’s up everyone!! Let’s hear a massive cheer if you are ready to make today completely unforgettable!';
    case 'professional':
      return `${timeGreeting} everyone, and welcome to today’s curated program.`;
    case 'warm':
    default:
      return `${timeGreeting} dear friends, family, and wonderful guests—it feels so good to see every single smiling face here!`;
  }
}

function getDraftHook(
  draftIndex: 0 | 1 | 2,
  eventType: string,
  dateLabel: string,
  guests: number,
  tone: ScriptTone,
  lang: ScriptLanguage,
  simpler: boolean
): string {
  if (lang === 'hi') {
    if (simpler) {
      return draftIndex === 0
        ? `आज ${dateLabel} को "${eventType}" में आप सभी ${guests} मेहमानों का स्वागत है। आइए मिलकर अच्छा समय बिताएं।`
        : draftIndex === 1
        ? `जब ${guests} लोग एक साथ आते हैं तो कुछ खास बनता है! आज ${dateLabel} को "${eventType}" में आपका स्वागत है।`
        : `आइए आज ${dateLabel} को "${eventType}" में नई बातें सीखें और खुशियाँ बाँटें। आप सभी ${guests} मेहमानों का स्वागत है!`;
    }
    if (draftIndex === 1) {
      return `कहते हैं जब सही लोग एक छत के नीचे मिलते हैं, तो इतिहास बनता है। आज ${dateLabel} को ${guests} ऊर्जावान साथियों के साथ "${eventType}" उसी जादू की शुरुआत है!`;
    }
    if (draftIndex === 2) {
      return `कल्पना कीजिए — आज शाम जब आप घर लौटेंगे, तो आपके पास नए विचार, नए दोस्त और शानदार यादें होंगी। "${eventType}" (${dateLabel}) में आप सभी ${guests} मेहमानों का स्वागत है!`;
    }
    return tone === 'formal'
      ? `आज ${dateLabel} के शुभ अवसर पर "${eventType}" में पधारे सभी ${guests} अतिथियों का हम औपचारिक एवं हार्दिक अभिनंदन करते हैं।`
      : `आज ${dateLabel} के शानदार दिन पर, "${eventType}" में आप सभी ${guests} मेहमानों का दिल से स्वागत है!`;
  }

  if (lang === 'mr') {
    if (simpler) {
      return draftIndex === 0
        ? `आज ${dateLabel} रोजी "${eventType}" मध्ये सर्व ${guests} पाहुण्यांचे स्वागत आहे. चला कार्यक्रमाची सुरुवात करूया.`
        : draftIndex === 1
        ? `जेव्हा ${guests} लोक एकत्र येतात, तेव्हा दिवस खास बनतो! आज "${eventType}" मध्ये तुमचे स्वागत आहे.`
        : `आज ${dateLabel} ला "${eventType}" मध्ये नवीन गोष्टी शिकूया आणि आनंद घेऊया. सर्व ${guests} पाहुण्यांचे स्वागत!`;
    }
    if (draftIndex === 1) {
      return `असं म्हणतात की जेव्हा उत्तम माणसे एकत्र येतात, तेव्हा काहीतरी भन्नाट घडते! आज ${dateLabel} रोजी ${guests} उत्साही पाहुण्यांसोबत "${eventType}" ची हीच सुरुवात आहे.`;
    }
    if (draftIndex === 2) {
      return `विचार करा — आज संध्याकाळी घरी जाताना तुमच्याकडे नवे मित्र, नवी प्रेरणा आणि सुंदर आठवणी असतील! "${eventType}" (${dateLabel}) मध्ये सर्व ${guests} जणांचे स्वागत!`;
    }
    return tone === 'formal'
      ? `आज ${dateLabel} या दिवशी आयोजित "${eventType}" मध्ये उपस्थित सर्व ${guests} मान्यवर आणि पाहुण्यांचे मी औपचारिक स्वागत करतो.`
      : `आज ${dateLabel} या सुंदर दिवशी, "${eventType}" मध्ये सर्व ${guests} पाहुण्यांचे मनापासून स्वागत!`;
  }

  if (simpler) {
    return draftIndex === 0
      ? `Welcome to "${eventType}" today, ${dateLabel}. We are happy to have all ${guests} of you here with us.`
      : draftIndex === 1
      ? `Great things happen when ${guests} people meet in one room! Welcome to "${eventType}" on ${dateLabel}.`
      : `Today, ${dateLabel}, is all about learning, sharing, and smiling together. Welcome all ${guests} guests to "${eventType}"!`;
  }
  if (draftIndex === 1) {
    return `They say when the right ${guests} people walk into one room, real magic happens. Today, ${dateLabel}, "${eventType}" is where ideas turn into action!`;
  }
  if (draftIndex === 2) {
    return `Picture how you’ll feel leaving tonight—with fresh ideas, new friendships, and unforgettable stories. Welcome all ${guests} of you to "${eventType}" on ${dateLabel}!`;
  }
  return tone === 'formal'
    ? `It is a distinct honor to welcome all ${guests} attendees on ${dateLabel} to the official inauguration of "${eventType}".`
    : `On this exciting day, ${dateLabel}, we are thrilled to host all ${guests} of you right here at "${eventType}"!`;
}

export function buildAnchorScript(
  plan: EventPlan,
  lang: ScriptLanguage,
  options: AnchorScriptOptions = DEFAULT_SCRIPT_OPTIONS
): AnchorScriptSection[] {
  const { date, guests } = plan.input;
  const { length, tone, draftIndex, includeIcebreaker, simplerWords } = options;
  const eventType = localizeEventType(plan.input.eventType, lang);
  const formattedDate = formatShortDate(date, lang);
  const schedule = plan.schedule;

  const firstMainSlot = schedule[2] ?? schedule[1] ?? schedule[0];
  const breakSlot = schedule[4] ?? schedule[3] ?? schedule[schedule.length - 1];
  const closingSlot = schedule[schedule.length - 1];

  const allMiddleSlots = schedule.slice(1, Math.max(2, schedule.length - 1));
  const transitionSlots =
    length === 'short' ? allMiddleSlots.slice(0, 3) : allMiddleSlots;

  const sections: AnchorScriptSection[] = [];

  if (plan.warRoom.chaosEvent) {
    sections.push(
      getEmergencyScript(plan.warRoom.chaosEvent.scenarioId, plan, lang, simplerWords)
    );
  }

  const startMinutes = schedule[0] ? timeToMinutes(schedule[0].startTime) : 9 * 60;
  const greeting = getToneGreeting(tone, lang, startMinutes);
  const hook = getDraftHook(
    draftIndex,
    eventType,
    formattedDate,
    guests,
    tone,
    lang,
    simplerWords
  );

  // Icebreaker add-on
  const icebreakerLine = includeIcebreaker
    ? lang === 'hi'
      ? simplerWords
        ? ' जरा हाथ उठाकर बताइए — कौन-कौन आज पहली बार यहाँ आया है? बहुत बढ़िया!'
        : ' आगे बढ़ने से पहले, ज़रा हाथ उठाकर बताइए — आप में से कितने लोग आज कम से कम दो नए लोगों से मिलने का इरादा रखते हैं? ज़ोरदार तालियाँ!'
      : lang === 'mr'
      ? simplerWords
        ? ' जरा हात वर करून सांगा — आज कोण पहिल्यांदा आले आहे? खूप छान!'
        : ' पुढे जाण्यापूर्वी एक छोटा प्रश्न — तुमच्यापैकी किती जण आज किमान दोन नवीन मित्र बनवणार आहेत? हात वर करा आणि टाळ्या वाजवा!'
      : simplerWords
      ? ' Quick show of hands—who is excited for today? Give a big clap!'
      : ' Before we begin—by a quick show of hands, who here is ready to meet at least two new people today? Give yourselves a huge round of applause!'
    : '';

  // 1. WELCOME SECTION
  const welcomeLongExtra =
    length === 'long'
      ? lang === 'hi'
        ? ` हमारी आयोजन टीम ने हर छोटे विवरण — समय-सारणी, अतिथि सत्कार और सुविधा — को ध्यान में रखकर आज की रूपरेखा तैयार की है। कृपया अपने फ़ोन साइलेंट रखें और हर सत्र का पूरा लाभ उठाएँ।`
        : lang === 'mr'
        ? ` आमच्या टीमने प्रत्येक लहान गोष्टीचा — वेळापत्रक, पाहुणचार आणि सुविधेचा — विचार करून आजचा संपूर्ण आराखडा बनवला आहे. कृपया तुमचे फोन सायलेंट ठेवा आणि प्रत्येक सत्राचा आनंद घ्या.`
        : ` Our organizing team has crafted every block today—from smooth transitions to comfortable hospitality—so you can focus purely on the experience. Please keep phones on silent and jump into every session!`
      : '';

  sections.push({
    id: 'anchor-welcome',
    kind: 'welcome',
    title:
      lang === 'hi'
        ? length === 'short'
          ? '1. त्वरित स्वागत भाषण'
          : '1. स्वागत एवं प्रारंभिक भाषण'
        : lang === 'mr'
        ? length === 'short'
          ? '१. झटपट स्वागत भाषण'
          : '१. स्वागत आणि प्रास्ताविक भाषण'
        : length === 'short'
        ? '1. Quick Welcome Speech'
        : '1. Welcome & Opening Speech',
    timingCue: firstMainSlot
      ? formatSlotRange(firstMainSlot, lang)
      : lang === 'hi'
      ? 'शुरुआत'
      : lang === 'mr'
      ? 'सुरुवात'
      : 'Kickoff',
    stageDirection:
      tone === 'energetic'
        ? lang === 'hi'
          ? 'ऊँची ऊर्जा और मुस्कान के साथ दर्शकों से जुड़ें'
          : lang === 'mr'
          ? 'उत्साहाने आणि हसतमुख चेहऱ्याने बोला'
          : 'High energy, smile wide, invite applause'
        : tone === 'formal'
        ? lang === 'hi'
          ? 'शालीन, स्पष्ट और संतुलित स्वर में पढ़ें'
          : lang === 'mr'
          ? 'सभ्य, स्पष्ट आणि संयमी स्वरात वाचा'
          : 'Poised posture, steady dignified pace'
        : lang === 'hi'
        ? 'आँखों से संपर्क बनाएं और सहज मुस्कान रखें'
        : lang === 'mr'
        ? 'प्रेक्षकांशी नजर मिळवत आपुलकीने बोला'
        : 'Warm eye contact, natural conversational pace',
    spokenText: `${greeting} ${hook}${welcomeLongExtra}${icebreakerLine}`,
  });

  // LONG-ONLY: Chief Guest / VIP Introduction
  if (length === 'long') {
    sections.push({
      id: 'anchor-guest-intro',
      kind: 'guestIntro',
      title:
        lang === 'hi'
          ? '2. मुख्य अतिथि एवं विशिष्ट परिचय'
          : lang === 'mr'
          ? '२. प्रमुख पाहुणे आणि मान्यवर परिचय'
          : '2. Chief Guest & VIP Introduction',
      timingCue: firstMainSlot
        ? formatMinutes12h(timeToMinutes(firstMainSlot.startTime) + 10, lang)
        : '09:45',
      stageDirection:
        lang === 'hi'
          ? 'मंच की ओर हाथ से इशारा करते हुए सम्मानपूर्वक आमंत्रित करें'
          : lang === 'mr'
          ? 'मंचाकडे हात करून आदराने स्वागत करा'
          : 'Gesture toward stage dais; lead welcome applause',
      spokenText:
        lang === 'hi'
          ? simplerWords
            ? `अब मैं हमारे मुख्य अतिथियों को मंच पर आने के लिए बुलाता हूँ। कृपया ज़ोरदार तालियों से उनका स्वागत करें!`
            : `अब वह सम्मानजनक क्षण आ गया है जब हम अपने मुख्य अतिथियों और विशिष्ट वक्ताओं का मंच पर स्वागत करें। उनके अनुभव और मार्गदर्शन ने हमेशा हमें प्रेरित किया है। कृपया ज़ोरदार तालियों के साथ हमारे मुख्य अतिथि का स्वागत कीजिए!`
          : lang === 'mr'
          ? simplerWords
            ? `आता मी आपल्या प्रमुख पाहुण्यांना मंचावर येण्याची विनंती करतो. कृपया जोरदार टाळ्यांनी त्यांचे स्वागत करा!`
            : `आता तो सन्मानाचा क्षण आला आहे, जेव्हा आपण आपल्या प्रमुख पाहुण्यांचे आणि मार्गदर्शकांचे मंचावर स्वागत करूया. त्यांचे अनुभव आणि मार्गदर्शन आपल्या सर्वांसाठी नेहमीच प्रेरणादायी राहिले आहे. कृपया जोरदार टाळ्यांनी त्यांचे स्वागत करा!`
          : simplerWords
          ? `Now let us welcome our Chief Guest and special speakers onto the stage. Please give them a big clap!`
          : `It is now my privilege to invite our esteemed Chief Guest and keynote speakers onto the stage. Their insight and leadership have inspired countless journeys, and we are honored to learn from them today. Please join me in welcoming them with a warm round of applause!`,
    });
  }

  // TRANSITIONS SECTION
  const stepNumTrans = length === 'long' ? '3' : '2';
  const stepNumTransMr = length === 'long' ? '३' : '२';

  const makeTransitionLine = (slot: ScheduleSlot): string => {
    if (lang === 'hi') {
      if (simplerWords) {
        return `"अगला सत्र '${slot.title}' अब ${slot.location} में शुरू होगा। कृपया वहां बैठ जाएं।"`;
      }
      if (tone === 'energetic') {
        return `"तैयार हो जाइए! अब बारी है '${slot.title}' की — ${slot.location} में ${slot.owner} के साथ! फटाफट अपनी सीट पकड़ लीजिए!"`;
      }
      if (tone === 'formal') {
        return `"माननीय श्रोताओं, अब हम अगले सत्र '${slot.title}' की ओर बढ़ रहे हैं, जो ${slot.location} में ${slot.owner} के मार्गदर्शन में प्रारंभ होगा।"`;
      }
      if (tone === 'professional') {
        return `"कार्यक्रम के अगले चरण में '${slot.title}' ${slot.location} में ${slot.owner} द्वारा संचालित किया जाएगा। कृपया समय पर जुड़ें।"`;
      }
      return `"अब समय है हमारे अगले पड़ाव '${slot.title}' का, जो ${slot.location} में ${slot.owner} के साथ शुरू होने जा रहा है। कृपया अपना स्थान लें!"`;
    }

    if (lang === 'mr') {
      if (simplerWords) {
        return `"पुढचे सत्र '${slot.title}' आता ${slot.location} येथे सुरू होईल. कृपया तिथे बसा."`;
      }
      if (tone === 'energetic') {
        return `"चला मंडळी, सज्ज व्हा! आता येत आहे '${slot.title}' — ${slot.location} येथे ${slot.owner} यांच्यासोबत! पटकन आपली जागा घ्या!"`;
      }
      if (tone === 'formal') {
        return `"सन्माननीय उपस्थितांनो, आता आपण पुढील सत्राकडे वळत आहोत — '${slot.title}', जे ${slot.location} येथे ${slot.owner} यांच्या नेतृत्वाखाली सुरू होईल."`;
      }
      if (tone === 'professional') {
        return `"पुढील नियोजित टप्पा '${slot.title}' हा ${slot.location} येथे ${slot.owner} यांच्याद्वारे सुरू होत आहे. कृपया वेळेत सहभागी व्हा."`;
      }
      return `"आता वेळ झाली आहे आपल्या पुढच्या सत्राची — '${slot.title}', जे ${slot.location} येथे ${slot.owner} यांच्यासोबत सुरू होत आहे. कृपया जागा घ्यावी!"`;
    }

    if (simplerWords) {
      return `"Next up is '${slot.title}' at ${slot.location}. Please take your seats now."`;
    }
    if (tone === 'energetic') {
      return `"Get ready everyone! Up next is '${slot.title}' over at ${slot.location} with ${slot.owner}—let’s head in and keep the momentum rolling!"`;
    }
    if (tone === 'formal') {
      return `"Ladies and gentlemen, we now proceed to '${slot.title}' at ${slot.location}, led by ${slot.owner}. Kindly take your seats."`;
    }
    if (tone === 'professional') {
      return `"Moving into our next scheduled block: '${slot.title}' at ${slot.location}, facilitated by ${slot.owner}. Let’s transition promptly."`;
    }
    return `"Up next on our schedule: '${slot.title}', starting smoothly at ${slot.location} with ${slot.owner}. Please head over and get comfortable!"`;
  };

  sections.push({
    id: 'anchor-transitions',
    kind: 'transitions',
    title:
      lang === 'hi'
        ? `${stepNumTrans}. मुख्य सत्र एवं शेड्यूल घोषणाएँ`
        : lang === 'mr'
        ? `${stepNumTransMr}. मुख्य वेळापत्रक व सत्रांच्या घोषणा`
        : `${stepNumTrans}. Schedule Announcements & Transitions`,
    timingCue:
      lang === 'hi'
        ? 'प्रत्येक सत्र से 2 मिनट पहले'
        : lang === 'mr'
        ? 'प्रत्येक सत्रापूर्वी २ मिनिटे आधी'
        : '2 mins before each session',
    stageDirection:
      length === 'short'
        ? lang === 'hi'
          ? 'संक्षिप्त 15 सेकंड की घोषणा रखें'
          : lang === 'mr'
          ? 'फक्त १५ सेकंदांची झटपट सूचना द्या'
          : 'Keep each announcement under 15 seconds'
        : lang === 'hi'
        ? 'स्थान और प्रभारी का नाम स्पष्ट बोलें'
        : lang === 'mr'
        ? 'ठिकाण आणि प्रमुखाचे नाव स्पष्ट सांगा'
        : 'Announce location and lead clearly so crowd moves smoothly',
    spokenText:
      lang === 'hi'
        ? 'कार्यक्रम के दौरान नीचे दिए गए समय अनुसार घोषणा करें:'
        : lang === 'mr'
        ? 'वेळापत्रकानुसार खालीलप्रमाणे सत्रांची घोषणा करा:'
        : 'Deliver these cues right before each block:',
    transitions: transitionSlots.map((slot) => ({
      slotTime: formatSlotRange(slot, lang),
      sessionTitle: slot.title,
      location: slot.location,
      cueLine: makeTransitionLine(slot),
    })),
  });

  // ENGAGEMENT & BREAK (Shown in Medium & Long, OR Short if Icebreaker toggled ON)
  if (length !== 'short' || includeIcebreaker) {
    const stepNumEng = length === 'long' ? '4' : '3';
    const stepNumEngMr = length === 'long' ? '४' : '३';

    const engagementPrompt = includeIcebreaker
      ? lang === 'hi'
        ? simplerWords
          ? 'बताइए अब तक का कार्यक्रम कैसा लगा? एक ज़ोरदार ताली बजाइए! '
          : 'एक सेकंड रुकिए — जोरदार तालियाँ बजाकर बताइए कि आज की ऊर्जा कैसी लग रही है? किसी एक अनजान साथी को मुस्कान के साथ हैलो कहिए! '
        : lang === 'mr'
        ? simplerWords
          ? 'आतापर्यंतचा कार्यक्रम कसा वाटला? एक जोरदार टाळी वाजवा! '
          : 'मित्रांनो, एक क्षण थांबा — जोरदार टाळ्यांनी सांगा आजचा उत्साह कसा आहे? शेजारी बसलेल्या एका नवीन व्यक्तीला हसत हॅलो म्हणा! '
        : simplerWords
        ? 'How is everyone feeling so far? Give a big clap! '
        : 'Hold on—by a loud round of applause, who is loving the energy in this room right now? Turn to someone nearby and give them a quick high-five! '
      : '';

    const breakLine =
      lang === 'hi'
        ? simplerWords
          ? `अब '${breakSlot?.title ?? 'ब्रेक'}' का समय है। कृपया ${breakSlot?.location ?? 'लाउंज'} में जाएं और समय पर लौटें।`
          : `अब समय है थोड़ा ताज़ा होने का — '${breakSlot?.title ?? 'ब्रेक'}' की शुरुआत ${breakSlot ? formatSlotRange(breakSlot, lang) : ''} के बीच ${breakSlot?.location ?? 'लाउंज'} में हो रही है। आराम से आनंद लें और ठीक समय पर वापस आएँ!`
        : lang === 'mr'
        ? simplerWords
          ? `आता '${breakSlot?.title ?? 'ब्रेक'}' ची वेळ झाली आहे. कृपया ${breakSlot?.location ?? 'लाउंज'} मध्ये जा आणि वेळेत परत या.`
          : `आता थोडा विसावा घेण्याची वेळ झाली आहे — '${breakSlot?.title ?? 'ब्रेक'}' हा टप्पा ${breakSlot ? formatSlotRange(breakSlot, lang) : ''} दरम्यान ${breakSlot?.location ?? 'लाउंज'} येथे सुरू होत आहे. कृपया निवांत आस्वाद घ्या आणि वेळेत परत या!`
        : simplerWords
        ? `It is now time for '${breakSlot?.title ?? 'our break'}' at ${breakSlot?.location ?? 'the lounge'}. Please enjoy and return on time.`
        : `It is time to recharge and connect! '${breakSlot?.title ?? 'Refreshment Break'}' is open from ${breakSlot ? formatSlotRange(breakSlot, lang) : 'now'} over at ${breakSlot?.location ?? 'the lounge'}. Grab refreshments, stretch, and we will see you right back on the dot!`;

    sections.push({
      id: 'anchor-engagement',
      kind: 'engagement',
      title:
        lang === 'hi'
          ? `${stepNumEng}. दर्शक संवाद एवं ब्रेक घोषणा`
          : lang === 'mr'
          ? `${stepNumEngMr}. प्रेक्षक संवाद आणि ब्रेकची घोषणा`
          : `${stepNumEng}. Audience Engagement & Break`,
      timingCue: breakSlot ? formatSlotRange(breakSlot, lang) : 'Break',
      stageDirection: includeIcebreaker
        ? lang === 'hi'
          ? 'दर्शकों के जवाब के लिए 3 सेकंड रुकें'
          : lang === 'mr'
          ? 'प्रेक्षकांच्या प्रतिसादासाठी ३ सेकंद थांबा'
          : 'Pause 3 seconds for crowd reaction before dismissing'
        : lang === 'hi'
        ? 'स्पष्ट और सहज घोषणा करें'
        : lang === 'mr'
        ? 'स्पष्ट आणि सहज सूचना द्या'
        : 'Clear, friendly dismissal cue',
      spokenText: `${engagementPrompt}${breakLine}`,
    });
  }

  // CLOSING & VOTE OF THANKS
  const closeNum =
    length === 'long'
      ? '5'
      : length === 'short' && !includeIcebreaker
      ? '3'
      : '4';
  const closeNumMr =
    length === 'long'
      ? '५'
      : length === 'short' && !includeIcebreaker
      ? '३'
      : '४';

  let closingText = '';
  if (lang === 'hi') {
    if (simplerWords) {
      closingText = `आज के "${eventType}" में आने के लिए सभी ${guests} मेहमानों और टीम का धन्यवाद! सुरक्षित घर जाएं।`;
    } else if (length === 'short') {
      closingText = `आज के "${eventType}" में शामिल होने के लिए सभी ${guests} मेहमानों और आयोजक टीम का बहुत-बहुत धन्यवाद! सुरक्षित घर लौटें।`;
    } else if (length === 'long') {
      closingText = `${draftIndex === 2 ? 'अद्भुत यादों के साथ, ' : ''}हम आज के "${eventType}" के समापन पर पहुँच चुके हैं। हमारे माननीय मुख्य अतिथि, सभी वक्ताओं, तकनीकी एवं भोजन व्यवस्थापकों और पर्दे के पीछे मेहनत करने वाले प्रत्येक स्वयंसेवक का हृदय से आभार! आप सभी ${guests} मेहमानों की उपस्थिति ने इस आयोजन को सफल बनाया। सुरक्षित यात्रा करें, फिर मिलेंगे!`;
    } else {
      closingText = `और इसी के साथ "${eventType}" का यह शानदार सफर यहीं समाप्त होता है। यहाँ पधारे सभी ${guests} मेहमानों, हमारे वक्ताओं और पूरी आयोजक टीम को दिल से धन्यवाद! सुरक्षित घर पहुँचें!`;
    }
  } else if (lang === 'mr') {
    if (simplerWords) {
      closingText = `आजच्या "${eventType}" ला आल्याबद्दल सर्व ${guests} पाहुण्यांचे आणि टीमचे धन्यवाद! सुरक्षित घरी जा.`;
    } else if (length === 'short') {
      closingText = `आजच्या "${eventType}" ला उपस्थित राहिल्याबद्दल सर्व ${guests} पाहुण्यांचे आणि टीमचे मनःपूर्वक आभार! शुभ दिवस!`;
    } else if (length === 'long') {
      closingText = `${draftIndex === 2 ? 'सुंदर आठवणींसोबत, ' : ''}आजच्या "${eventType}" च्या समारोपाकडे आपण येत आहोत. आमचे प्रमुख पाहुणे, सर्व वक्ते, तांत्रिक व भोजन व्यवस्थापक आणि पडद्यामागे राबलेल्या प्रत्येक स्वयंसेवकाचे मनापासून आभार! तुमच्या सर्व ${guests} पाहुण्यांच्या उपस्थितीमुळे आजचा सोहळा यशस्वी झाला. सुरक्षित घरी पोहोचा!`;
    } else {
      closingText = `आणि या टप्प्यावर आजच्या "${eventType}" चा समारोप होत आहे. उपस्थित असलेल्या सर्व ${guests} पाहुण्यांचे, मार्गदर्शकांचे आणि स्वयंसेवकांचे मनापासून आभार! सुरक्षित प्रवास करा!`;
    }
  } else {
    if (simplerWords) {
      closingText = `Thank you all ${guests} guests and helpers for coming to "${eventType}" today! Have a safe trip home.`;
    } else if (length === 'short') {
      closingText = `Thank you so much to all ${guests} guests, speakers, and volunteers for making "${eventType}" a huge success! Have a safe trip home!`;
    } else if (length === 'long') {
      closingText = `${draftIndex === 2 ? 'With hearts full of great memories, ' : ''}we have arrived at the formal closing of "${eventType}". First, our deepest gratitude to our Chief Guest and speakers for sharing their wisdom. Second, a huge applause for our hospitality, tech, and operations volunteers working tirelessly behind the scenes. Finally, thank you to every single one of our ${guests} guests—you brought this event to life. Travel safely and stay connected!`;
    } else {
      closingText = `And with that, we wrap up an unforgettable "${eventType}"! A heartfelt thank you to all ${guests} of you, our speakers, and our dedicated organizing crew who made every moment click seamlessly. Travel safely and thank you again!`;
    }
  }

  sections.push({
    id: 'anchor-closing',
    kind: 'closing',
    title:
      lang === 'hi'
        ? `${closeNum}. धन्यवाद ज्ञापन एवं समापन`
        : lang === 'mr'
        ? `${closeNumMr}. आभार प्रदर्शन आणि समारोप`
        : `${closeNum}. Vote of Thanks & Closing`,
    timingCue: closingSlot ? formatSlotRange(closingSlot, lang) : 'Wrap-up',
    stageDirection:
      tone === 'formal'
        ? lang === 'hi'
          ? 'सम्मानपूर्वक और स्पष्ट धन्यवाद दें'
          : lang === 'mr'
          ? 'आदराने आणि स्पष्टपणे आभार माना'
          : 'Measured, grateful closing cadence'
        : lang === 'hi'
        ? 'अंतिम तालियों के लिए आमंत्रित करें'
        : lang === 'mr'
        ? 'शेवटच्या टाळ्यांसाठी प्रेक्षकांना आमंत्रित करा'
        : 'Invite final applause for crew & guests',
    spokenText: closingText,
  });

  return sections;
}
