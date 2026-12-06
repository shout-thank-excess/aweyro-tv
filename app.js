/* Aweyro TV 2.6.2 — local-first TV surfer with bounded batch discovery. */
const STORE = "my-tv-2.0-state";
const DISCOVERY_BATCH_SIZE = 10;
const DAILY_NEW_VIDEO_LIMIT = 50;
const MAX_CHANNELS = 100;
const DAILY_SEARCH_ATTEMPT_LIMIT = 5;
const TV_OVERLAY_IDLE_MS = 5500;
const CHANNEL_ENTRY_DELAY_MS = 2000;
const PLAYBACK_TRANSPORT_KEYS = new Set([
  "MediaPlay", "MediaPause", "MediaPlayPause", "MediaStop",
  "MediaNextTrack", "MediaPreviousTrack", "MediaFastForward", "MediaRewind",
  "MediaTrackNext", "MediaTrackPrevious", "FastForward", "Rewind"
]);
const PLAYBACK_TRANSPORT_KEY_CODES = new Set([32, 85, 86, 87, 88, 89, 90, 126, 127, 272, 273]);
const DEFAULT_CHANNELS = [
  { name: "Movies", topic: "full movies official films", searchTopics: ["full-length feature films", "complete full movie official film", "independent feature-length movie"] },
  { name: "Classic Movies", topic: "classic full-length films public domain", searchTopics: ["classic feature film full movie official", "public domain classic movie full length", "restored classic cinema full film"] },
  { name: "Independent Films", topic: "independent feature films full movie", searchTopics: ["independent feature-length film official", "independent cinema full movie", "award-winning independent feature film"] },
  { name: "Action & Adventure Movies", topic: "action adventure feature films", searchTopics: ["action adventure full-length feature film", "official action movie full film", "adventure cinema full movie"] },
  { name: "Science Fiction & Fantasy Movies", topic: "science fiction fantasy full movies", searchTopics: ["science fiction feature film full movie", "fantasy adventure full-length movie", "official sci-fi film full movie"] },
  { name: "Romance & Drama Movies", topic: "romance drama full movies", searchTopics: ["romantic drama feature film full movie", "classic romance full film", "independent drama feature film"] },
  { name: "Mystery & Thriller Movies", topic: "mystery thriller full movies", searchTopics: ["mystery thriller feature film full movie", "crime mystery full-length movie", "suspense thriller film official"] },
  { name: "Family & Animated Movies", topic: "family animated feature films", searchTopics: ["family animated feature film official", "full-length animated movie", "family feature film full movie"] },
  { name: "Documentaries", topic: "full documentary science history nature", searchTopics: ["full-length science documentary", "nature documentary full film", "history documentary complete"] },
  { name: "Technology", topic: "technology science engineering latest tech", searchTopics: ["technology product review gadget engineering", "smartphone computer technology review", "new technology explained"] },
  { name: "Music", topic: "official music video live music performance", searchTopics: ["official music video", "live music concert performance", "official live music session"] },
  { name: "Education", topic: "educational lecture lesson science mathematics", searchTopics: ["educational science lecture lesson", "mathematics tutorial lesson", "educational course lecture"] },
  { name: "News", topic: "world news current affairs", searchTopics: ["world news current affairs report", "international news analysis", "news report world events"] },
  { name: "Sports", topic: "sports highlights live match", searchTopics: ["sports highlights match recap", "official game highlights", "sports analysis interview"] },
  { name: "Gaming", topic: "gaming gameplay esports", searchTopics: ["video game gameplay walkthrough", "gaming gameplay highlights", "esports tournament gameplay"] },
  { name: "Travel", topic: "travel destinations culture", searchTopics: ["travel destination guide documentary", "travel vlog destinations culture", "travel guide places to visit"] },
  { name: "Food & Cooking", topic: "cooking recipes food", searchTopics: ["cooking recipe tutorial", "food recipe cooking show", "baking recipe tutorial"] },
  { name: "Science & Nature", topic: "science wildlife nature", searchTopics: ["science wildlife nature documentary", "space science experiment explained", "wildlife behavior nature film"] },
  { name: "Comedy", topic: "comedy stand up sketches", searchTopics: ["stand-up comedy full special", "comedy sketch official", "stand-up comedy performance"] },
  { name: "Comedy Shows", topic: "comedy shows sitcom episodes", searchTopics: ["comedy show full episode official", "sitcom full episode official", "comedy series episode"] },
  { name: "History & Culture", topic: "history documentary world culture", searchTopics: ["history documentary ancient history", "world history culture documentary", "historical events explained"] },
  { name: "Health & Fitness", topic: "health fitness exercise science", searchTopics: ["fitness workout exercise instruction", "health science explained", "strength training workout"] },
  { name: "Animals", topic: "wildlife animals nature documentary", searchTopics: ["wildlife animals nature documentary", "animal behavior wildlife film", "animal rescue documentary"] },
  { name: "Art & Design", topic: "art design drawing creative process", searchTopics: ["art drawing design tutorial", "painting illustration creative process", "graphic design tutorial"] },
  { name: "Business & Finance", topic: "business finance economics explained", searchTopics: ["business finance economics explained", "personal finance investing education", "business case study interview"] },
  { name: "DIY & Crafts", topic: "DIY crafts woodworking projects", searchTopics: ["DIY woodworking project tutorial", "crafts handmade project tutorial", "home improvement DIY project"] },
  { name: "Kids & Family", topic: "family friendly educational videos", searchTopics: ["family friendly educational videos for kids", "kids science learning video", "family activities kids learning"] },
  { name: "Podcasts & Interviews", topic: "long form podcast interview", searchTopics: ["full podcast interview episode", "long-form conversation podcast", "expert interview podcast episode"] },
  { name: "Horror Movies", topic: "horror feature films full movie", searchTopics: ["horror feature film full movie", "classic horror film full-length", "independent horror movie full film"] },
  { name: "Western Movies", topic: "western feature films full movie", searchTopics: ["western feature film full movie", "classic western full-length movie", "spaghetti western full film"] },
  { name: "Short Films", topic: "award winning short films", searchTopics: ["award-winning short film", "animated short film official", "independent narrative short film"] },
  { name: "Anime", topic: "anime episodes animation", searchTopics: ["official anime episode", "anime series episode", "anime animation short film"] },
  { name: "Cartoons", topic: "classic cartoons animated series", searchTopics: ["classic cartoon full episode", "animated series full episode", "official cartoon episode"] },
  { name: "Live Concerts", topic: "full live concert performances", searchTopics: ["full live concert performance", "official concert film live music", "live music festival full set"] },
  { name: "Classical Music", topic: "classical music orchestra performance", searchTopics: ["classical orchestra full performance", "symphony concert classical music", "classical music recital performance"] },
  { name: "Jazz & Blues", topic: "jazz blues live performance", searchTopics: ["live jazz performance full set", "blues concert performance", "jazz musician concert session"] },
  { name: "Dance", topic: "dance performance choreography", searchTopics: ["dance performance choreography", "professional dance performance", "dance class choreography tutorial"] },
  { name: "Stand-Up Comedy", topic: "stand up comedy full performance", searchTopics: ["stand-up comedy full performance", "comedian full set live", "stand-up comedy special"] },
  { name: "Cooking Shows", topic: "cooking show recipes chef", searchTopics: ["cooking show full episode", "chef recipe cooking program", "baking show full episode"] },
  { name: "Home & Garden", topic: "home improvement gardening", searchTopics: ["home renovation project tour", "gardening how to guide", "landscaping garden design"] },
  { name: "Cars & Motorsports", topic: "cars automotive motorsports", searchTopics: ["motorsports race highlights", "car review road test", "automotive engineering documentary"] },
  { name: "Space & Astronomy", topic: "space astronomy planets universe", searchTopics: ["astronomy space documentary", "NASA space science explained", "planets universe astronomy lecture"] },
  { name: "Language Learning", topic: "language learning lessons", searchTopics: ["language learning lesson beginner", "learn languages conversation practice", "language grammar lesson"] },
  { name: "Philosophy & Ideas", topic: "philosophy ideas lectures", searchTopics: ["philosophy lecture ideas explained", "philosophical debate discussion", "history of philosophy lecture"] },
  { name: "Architecture", topic: "architecture buildings design", searchTopics: ["architecture building design documentary", "architectural history buildings", "modern architecture explained"] },
  { name: "Fashion & Style", topic: "fashion style design", searchTopics: ["fashion design documentary", "fashion history style explained", "fashion show runway collection"] },
  { name: "Personal Development", topic: "personal development skills", searchTopics: ["personal development practical skills", "communication skills learning", "productivity habits explained"] },
  { name: "Board Games & Tabletop", topic: "board games tabletop gameplay", searchTopics: ["board game playthrough tabletop", "tabletop roleplaying game session", "board game review and gameplay"] },
  { name: "Outdoor Adventures", topic: "outdoor adventure hiking camping", searchTopics: ["hiking outdoor adventure documentary", "camping wilderness skills", "mountain climbing adventure film"] },
  { name: "World Cinema", topic: "international feature films world cinema", searchTopics: ["international feature film full movie", "world cinema award-winning film", "foreign-language feature film official"] }
];
const LANGUAGE_SUGGESTIONS = [
  ["auto", "Any language"], ["en", "English"], ["es", "Spanish"], ["hi", "Hindi"],
  ["fr", "French"], ["ar", "Arabic"], ["pt", "Portuguese"], ["ru", "Russian"],
  ["ja", "Japanese"], ["ko", "Korean"], ["zh", "Chinese"], ["de", "German"],
  ["bn", "Bengali"], ["ur", "Urdu"], ["ta", "Tamil"], ["te", "Telugu"],
  ["it", "Italian"], ["tr", "Turkish"], ["id", "Indonesian"], ["th", "Thai"]
];
const LEGACY_LANGUAGE_NAMES = {
  aa: "Afar", ab: "Abkhazian", af: "Afrikaans", ak: "Akan", am: "Amharic", an: "Aragonese",
  ar: "Arabic", bh: "Bihari", bn: "Bengali", de: "German", en: "English", es: "Spanish",
  fr: "French", hi: "Hindi", id: "Indonesian", it: "Italian", ja: "Japanese", ko: "Korean",
  pl: "Polish", pt: "Portuguese", ru: "Russian", ta: "Tamil", te: "Telugu", th: "Thai",
  tr: "Turkish", ur: "Urdu", zh: "Chinese", zu: "Zulu",
  as: "Assamese", av: "Avaric", ae: "Avestan", ay: "Aymara", az: "Azerbaijani", ba: "Bashkir",
  bm: "Bambara", be: "Belarusian", bi: "Bislama", bo: "Tibetan", bs: "Bosnian", br: "Breton",
  bg: "Bulgarian", ca: "Catalan", cs: "Czech", ch: "Chamorro", ce: "Chechen", cu: "Church Slavic",
  cv: "Chuvash", kw: "Cornish", co: "Corsican", cr: "Cree", cy: "Welsh", da: "Danish",
  dv: "Divehi", dz: "Dzongkha", el: "Greek", eo: "Esperanto", et: "Estonian", eu: "Basque",
  ee: "Ewe", fo: "Faroese", fa: "Persian", fj: "Fijian", fi: "Finnish", fy: "Western Frisian",
  ff: "Fulah", gd: "Scottish Gaelic", ga: "Irish", gl: "Galician", gv: "Manx", gn: "Guarani",
  gu: "Gujarati", ht: "Haitian Creole", ha: "Hausa", he: "Hebrew", hz: "Herero", ho: "Hiri Motu",
  hr: "Croatian", hu: "Hungarian", hy: "Armenian", ig: "Igbo", io: "Ido", ii: "Sichuan Yi",
  iu: "Inuktitut", ie: "Interlingue", ia: "Interlingua", ik: "Inupiaq", is: "Icelandic", jv: "Javanese",
  kl: "Greenlandic", kn: "Kannada", ks: "Kashmiri", ka: "Georgian", kr: "Kanuri", kk: "Kazakh",
  km: "Khmer", ki: "Kikuyu", rw: "Kinyarwanda", ky: "Kyrgyz", kv: "Komi", kg: "Kongo",
  kj: "Kuanyama", ku: "Kurdish", lo: "Lao", la: "Latin", lv: "Latvian", li: "Limburgish",
  ln: "Lingala", lt: "Lithuanian", lb: "Luxembourgish", lu: "Luba-Katanga", lg: "Ganda",
  mh: "Marshallese", ml: "Malayalam", mr: "Marathi", mk: "Macedonian", mg: "Malagasy", mt: "Maltese",
  mn: "Mongolian", mi: "Maori", ms: "Malay", my: "Burmese", na: "Nauru", nv: "Navajo",
  nr: "South Ndebele", nd: "North Ndebele", ng: "Ndonga", ne: "Nepali", nl: "Dutch", nn: "Norwegian Nynorsk",
  nb: "Norwegian Bokmal", no: "Norwegian", ny: "Chichewa", oc: "Occitan", oj: "Ojibwa", or: "Odia",
  om: "Oromo", os: "Ossetian", pa: "Punjabi", pi: "Pali", ps: "Pashto", qu: "Quechua",
  rm: "Romansh", rn: "Rundi", ro: "Romanian", sa: "Sanskrit", sc: "Sardinian", sd: "Sindhi",
  se: "Northern Sami", sg: "Sango", si: "Sinhala", sk: "Slovak", sl: "Slovenian", sm: "Samoan",
  sn: "Shona", so: "Somali", st: "Southern Sotho", sq: "Albanian", sr: "Serbian", ss: "Swati",
  su: "Sundanese", sw: "Swahili", sv: "Swedish", tg: "Tajik", ti: "Tigrinya", tk: "Turkmen",
  tl: "Tagalog", tn: "Tswana", to: "Tongan", ts: "Tsonga", tt: "Tatar", tw: "Twi",
  ty: "Tahitian", ug: "Uyghur", uk: "Ukrainian", uz: "Uzbek", ve: "Venda", vi: "Vietnamese",
  vo: "Volapuk", wa: "Walloon", wo: "Wolof", xh: "Xhosa", yi: "Yiddish", yo: "Yoruba",
  za: "Zhuang"
};
const ALL_LANGUAGE_CODES = [
  "aa", "ab", "ae", "af", "ak", "am", "an", "ar", "as", "av", "ay", "az",
  "ba", "be", "bg", "bh", "bi", "bm", "bn", "bo", "br", "bs", "ca", "ce",
  "ch", "co", "cr", "cs", "cu", "cv", "cy", "da", "de", "dv", "dz", "ee",
  "el", "en", "eo", "es", "et", "eu", "fa", "ff", "fi", "fj", "fo", "fr",
  "fy", "ga", "gd", "gl", "gn", "gu", "gv", "ha", "he", "hi", "ho", "hr",
  "ht", "hu", "hy", "hz", "ia", "id", "ie", "ig", "ii", "ik", "io", "is",
  "it", "iu", "ja", "jv", "ka", "kg", "ki", "kj", "kk", "kl", "km", "kn",
  "ko", "kr", "ks", "ku", "kv", "kw", "ky", "la", "lb", "lg", "li", "ln",
  "lo", "lt", "lu", "lv", "mg", "mh", "mi", "mk", "ml", "mn", "mr", "ms",
  "mt", "my", "na", "nb", "nd", "ne", "ng", "nl", "nn", "no", "nr", "nv",
  "ny", "oc", "oj", "om", "or", "os", "pa", "pi", "pl", "ps", "pt", "qu",
  "rm", "rn", "ro", "ru", "rw", "sa", "sc", "sd", "se", "sg", "si", "sk",
  "sl", "sm", "sn", "so", "sq", "sr", "ss", "st", "su", "sv", "sw", "ta",
  "te", "tg", "th", "ti", "tk", "tl", "tn", "to", "tr", "ts", "tt", "tw",
  "ty", "ug", "uk", "ur", "uz", "ve", "vi", "vo", "wa", "wo", "xh", "yi",
  "yo", "za", "zh", "zu"
];
const languageDisplayNames = typeof Intl.DisplayNames === "function"
  ? new Intl.DisplayNames([navigator.language || "en"], { type: "language" })
  : null;
const LANGUAGE_NAME = [
  ...LANGUAGE_SUGGESTIONS,
  ...ALL_LANGUAGE_CODES.map(code => {
    let name = LEGACY_LANGUAGE_NAMES[code] || code.toUpperCase();
    try { name = languageDisplayNames?.of(code) || name; } catch {}
    return [code, name];
  })
].reduce((names, [code, name]) => {
  names[code] = name;
  return names;
}, {});
const LANGUAGE_CODE_BY_NAME = objectEntries(LANGUAGE_NAME).reduce((codes, [code, name]) => {
  codes[name.toLocaleLowerCase()] = code;
  return codes;
}, {});
const AUTO_RETRY_DELAYS_MS = [15000, 60000, 300000];
const THEME_PRESETS = ["ocean", "forest", "violet", "sunset", "rose"];
const THEME_OPTIONS = [["ocean", "Ocean blue"], ["forest", "Forest green"], ["violet", "Violet"], ["sunset", "Sunset orange"], ["rose", "Rose"]];
const UI_LANGUAGES = ["en", "es", "hi", "ar"];
const UI_LANGUAGE_OPTIONS = [["en", "English"], ["es", "Español"], ["hi", "हिन्दी"], ["ar", "العربية"]];
const FIRST_RUN_CHOICE_TITLES = {
  firstRunUiLanguage: "Interface language",
  firstRunLanguage: "Video discovery language",
  firstRunTheme: "App theme"
};
const UI_TEXT = {
  en: {
    settings: "Settings", guide: "Guide", channels: "Channels", nowPlaying: "NOW PLAYING",
    nothingPlaying: "Nothing playing", chooseChannel: "Choose a channel", previous: "Previous channel",
    next: "Next channel", channel: "CHANNEL", channelHelp: "UP / DOWN · SWITCH CHANNELS",
    lineup: "YOUR LINEUP", noChannels: "No channels yet. Create one to get started.",
    footer: "Aweyro TV · Data stays on this device.", appSettings: "Settings",
    about: "About", appVersion: "Version", githubRepository: "GitHub repository",
    privacyPolicy: "Privacy policy", versionUnavailable: "Unavailable",
    automaticDiscovery: "Automatic discovery", checkingQueues: "Checking channel queues…",
    discoveryHelp: "Fills channels with videos using YouTube search. Availability varies.",
    discoverNow: "Discover now", interfaceLanguage: "Interface language",
    discoveryLanguage: "Preferred discovery language", discoveryHint: "Guides future video searches.",
    appTheme: "App theme", saveSettings: "Save settings", channelTools: "Channels and manual tools",
    newChannel: "＋ New channel", searchManual: "Search YouTube or add a video manually",
    searchPlaceholder: "Search YouTube (opens YouTube search)", search: "Search YouTube",
    manualHint: "Manual tools are optional. Automatic discovery is the main way to fill your channels.",
    videoPlaceholder: "Paste a YouTube video URL", addVideo: "Add video",
    ocean: "Ocean blue", forest: "Forest green", violet: "Violet", sunset: "Sunset orange", rose: "Rose",
    languageSaved: "Settings saved. Language changes apply to future discovery; existing queues are kept.",
    menuTitle: "AWEYRO TV", menuSubtitle: "PERSONAL TV", useRemote: "Use the remote to choose a channel.",
    movies: "Movies", waitingVideos: "Waiting for videos", playing: "PLAYING",
    welcomeTitle: "Your TV, your channels."
  },
  es: {
    settings: "Ajustes", guide: "Guía", channels: "Canales", nowPlaying: "REPRODUCIENDO",
    nothingPlaying: "Nada en reproducción", chooseChannel: "Elige un canal", previous: "Canal anterior",
    next: "Canal siguiente", channel: "CANAL", channelHelp: "ARRIBA / ABAJO · CAMBIAR CANAL",
    lineup: "TUS CANALES", noChannels: "Aún no hay canales. Crea uno para empezar.",
    footer: "Aweyro TV · Los datos permanecen en este dispositivo.", appSettings: "Ajustes",
    about: "Acerca de", appVersion: "Versión", githubRepository: "Repositorio de GitHub",
    privacyPolicy: "Política de privacidad", versionUnavailable: "No disponible",
    automaticDiscovery: "Búsqueda automática", checkingQueues: "Comprobando canales…",
    discoveryHelp: "Busca videos para los canales en YouTube. La disponibilidad puede variar.",
    discoverNow: "Buscar ahora", interfaceLanguage: "Idioma de la interfaz",
    discoveryLanguage: "Idioma preferido de búsqueda", discoveryHint: "Se aplica a futuras búsquedas de videos.",
    appTheme: "Tema de la aplicación", saveSettings: "Guardar ajustes", channelTools: "Canales y herramientas manuales",
    newChannel: "＋ Nuevo canal", searchManual: "Buscar en YouTube o añadir un video manualmente",
    searchPlaceholder: "Buscar en YouTube (abre la búsqueda)", search: "Buscar en YouTube",
    manualHint: "Las herramientas manuales son opcionales. La búsqueda automática llena los canales.",
    videoPlaceholder: "Pega la URL de un video de YouTube", addVideo: "Añadir video",
    ocean: "Azul océano", forest: "Verde bosque", violet: "Violeta", sunset: "Naranja atardecer", rose: "Rosa",
    languageSaved: "Ajustes guardados. El idioma se aplica a futuras búsquedas; se conservan las listas.",
    menuTitle: "AWEYRO TV", menuSubtitle: "TELEVISIÓN PERSONAL", useRemote: "Usa el mando para elegir un canal.",
    movies: "Películas", waitingVideos: "Esperando videos", playing: "REPRODUCIENDO",
    welcomeTitle: "Tu TV, tus canales."
  },
  hi: {
    settings: "सेटिंग्स", guide: "गाइड", channels: "चैनल", nowPlaying: "अभी चल रहा है",
    nothingPlaying: "कुछ नहीं चल रहा", chooseChannel: "चैनल चुनें", previous: "पिछला चैनल",
    next: "अगला चैनल", channel: "चैनल", channelHelp: "ऊपर / नीचे · चैनल बदलें",
    lineup: "आपके चैनल", noChannels: "अभी कोई चैनल नहीं है। शुरू करने के लिए चैनल बनाएं।",
    footer: "Aweyro TV · डेटा इसी डिवाइस पर रहता है।", appSettings: "सेटिंग्स",
    about: "ऐप के बारे में", appVersion: "संस्करण", githubRepository: "GitHub रिपॉज़िटरी",
    privacyPolicy: "गोपनीयता नीति", versionUnavailable: "उपलब्ध नहीं",
    automaticDiscovery: "स्वचालित खोज", checkingQueues: "चैनल सूची जाँची जा रही है…",
    discoveryHelp: "YouTube खोज से चैनलों के लिए वीडियो ढूँढें। उपलब्धता अलग हो सकती है।",
    discoverNow: "अभी खोजें", interfaceLanguage: "ऐप की भाषा",
    discoveryLanguage: "खोज की पसंदीदा भाषा", discoveryHint: "आगे की वीडियो खोज पर लागू होगा।",
    appTheme: "ऐप थीम", saveSettings: "सेटिंग्स सहेजें", channelTools: "चैनल और अन्य विकल्प",
    newChannel: "＋ नया चैनल", searchManual: "YouTube खोजें या वीडियो जोड़ें",
    searchPlaceholder: "YouTube पर खोजें", search: "YouTube खोजें",
    manualHint: "मैन्युअल विकल्प वैकल्पिक हैं। चैनल भरने के लिए स्वचालित खोज का उपयोग करें।",
    videoPlaceholder: "YouTube वीडियो URL डालें", addVideo: "वीडियो जोड़ें",
    ocean: "समुद्री नीला", forest: "वन हरा", violet: "बैंगनी", sunset: "सूर्यास्त नारंगी", rose: "गुलाबी",
    languageSaved: "सेटिंग्स सहेजी गईं। भाषा आगे की खोज पर लागू होगी; मौजूदा सूची सुरक्षित है।",
    menuTitle: "AWEYRO TV", menuSubtitle: "आपका टीवी", useRemote: "चैनल चुनने के लिए रिमोट का उपयोग करें।",
    movies: "फ़िल्में", waitingVideos: "वीडियो की प्रतीक्षा", playing: "चल रहा है",
    welcomeTitle: "आपका टीवी, आपके चैनल।"
  },
  ar: {
    settings: "الإعدادات", guide: "الدليل", channels: "القنوات", nowPlaying: "يُعرض الآن",
    nothingPlaying: "لا يوجد تشغيل", chooseChannel: "اختر قناة", previous: "القناة السابقة",
    next: "القناة التالية", channel: "القناة", channelHelp: "أعلى / أسفل · تغيير القناة",
    lineup: "قنواتك", noChannels: "لا توجد قنوات بعد. أنشئ قناة للبدء.",
    footer: "Aweyro TV · تبقى البيانات على هذا الجهاز.", appSettings: "الإعدادات",
    about: "حول التطبيق", appVersion: "الإصدار", githubRepository: "مستودع GitHub",
    privacyPolicy: "سياسة الخصوصية", versionUnavailable: "غير متاح",
    automaticDiscovery: "اكتشاف تلقائي", checkingQueues: "جارٍ التحقق من القنوات…",
    discoveryHelp: "ابحث عن مقاطع للقنوات عبر YouTube. قد يختلف التوفر.",
    discoverNow: "اكتشف الآن", interfaceLanguage: "لغة الواجهة",
    discoveryLanguage: "لغة البحث المفضلة", discoveryHint: "تُطبّق على عمليات البحث القادمة.",
    appTheme: "مظهر التطبيق", saveSettings: "حفظ الإعدادات", channelTools: "القنوات والأدوات اليدوية",
    newChannel: "＋ قناة جديدة", searchManual: "ابحث في YouTube أو أضف مقطعًا يدويًا",
    searchPlaceholder: "ابحث في YouTube", search: "ابحث في YouTube",
    manualHint: "الأدوات اليدوية اختيارية. الاكتشاف التلقائي هو الطريقة الأساسية لملء القنوات.",
    videoPlaceholder: "ألصق رابط فيديو YouTube", addVideo: "إضافة فيديو",
    ocean: "أزرق محيطي", forest: "أخضر غابي", violet: "بنفسجي", sunset: "برتقالي الغروب", rose: "وردي",
    languageSaved: "تم حفظ الإعدادات. تُطبّق اللغة على عمليات البحث القادمة مع الاحتفاظ بالقوائم الحالية.",
    menuTitle: "AWEYRO TV", menuSubtitle: "تلفزيونك الشخصي", useRemote: "استخدم جهاز التحكم لاختيار قناة.",
    movies: "أفلام", waitingVideos: "بانتظار مقاطع الفيديو", playing: "يُعرض الآن",
    welcomeTitle: "تلفزيونك، قنواتك."
  }
};
let state = loadState();
let currentChannel = Math.max(0, state.channels.findIndex(channel => channel.id === state.playback?.channelId));
let currentVideo = state.channels[currentChannel]?.queueIndex || 0;
let player = null;
let playerReady = false;
let pendingPlayback = null;
let discoveryRunning = false;
let discoveryRetryCount = 0;
let discoveryRetryTimer = null;
let discoveryRetryOptions = {};
let waitingForRefillChannelId = null;
let refillDiscoveryInProgress = false;
let discoveryProgressActive = false;
let discoveryLibrarySnapshot = "";
const failedVideoIds = new Map();
let guideChannelId = null;
let overlayHideTimer = null;
let videoIsPlaying = false;
let channelEntryBuffer = "";
let channelEntryTimer = null;
let channelEntryGeneration = 0;
const $ = id => document.getElementById(id);
const nativeInvoke = window.__MY_TV_NATIVE_INVOKE__ || window.__TAURI__?.core?.invoke;
const isAndroidTvApp = /Android/i.test(navigator.userAgent) && Boolean(nativeInvoke);
if (isAndroidTvApp) {
  document.documentElement.classList.add("tv-mode");
  $("emptyStateMessage").textContent = "Press MENU on your remote to choose a channel.";
}

function objectEntries(value) {
  return Object.keys(value || {}).map(key => [key, value[key]]);
}

function padTwo(value) {
  const text = String(value);
  return text.length < 2 ? `0${text}` : text;
}

function slug(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "channel";
}

function makeChannelId(name, used = new Set()) {
  const base = slug(name);
  let id = base, suffix = 2;
  while (used.has(id)) id = `${base}-${suffix++}`;
  used.add(id);
  return id;
}

function getSearchTopics(channel, defaultChannel, topic) {
  const savedTopics = Array.isArray(channel.searchTopics)
    ? [...new Set(channel.searchTopics
      .filter(item => typeof item === "string" && item.trim())
      .map(item => item.trim()))].slice(0, 5)
    : [];
  if (savedTopics.length) return savedTopics;
  if (defaultChannel && (!channel.topic || channel.topic === defaultChannel.topic || channel.topic === channel.name)) {
    return defaultChannel.searchTopics;
  }
  return [topic];
}

function normalizeSearchLanguage(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return "auto";
  const key = raw.toLocaleLowerCase();
  if (Object.prototype.hasOwnProperty.call(LANGUAGE_NAME, key)) return key;
  if (LANGUAGE_CODE_BY_NAME[key]) return LANGUAGE_CODE_BY_NAME[key];
  if (raw.length > 80 || /[\u0000-\u001f\u007f]/.test(raw)) return null;
  if (/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(raw)) return raw.toLowerCase();
  return raw;
}

function languageSearchName(value) {
  if (value === "auto") return value;
  if (LANGUAGE_NAME[value]) return LANGUAGE_NAME[value];
  if (/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(value)) {
    try { return languageDisplayNames?.of(value) || value; } catch {}
  }
  return value;
}

function displayChannelName(channel) {
  return channel.name === "Movies" ? translate("movies") : channel.name;
}

function renderPlaybackMetadata() {
  const channel = state.channels[currentChannel];
  const video = channelVideos(channel).find(item => item.id === state.playback.videoId);
  $("channelLabel").textContent = channel ? displayChannelName(channel) : translate("chooseChannel");
  $("videoTitle").textContent = video?.title || (state.playback.videoId
    ? "YouTube video"
    : translate("nothingPlaying"));
}

function loadState() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE)); } catch {}
  const firstLaunch = !saved || !Array.isArray(saved.channels);
  if (firstLaunch) saved = { channels: [], playHistory: {} };

  const usedIds = new Set();
  saved.channels = saved.channels
    .filter(channel => channel && typeof channel.name === "string" && channel.name.trim())
    .map(channel => {
      const name = channel.name.trim();
      const defaultChannel = DEFAULT_CHANNELS.find(item => item.name.toLowerCase() === name.toLowerCase());
      const id = typeof channel.id === "string" && !usedIds.has(channel.id)
        ? (usedIds.add(channel.id), channel.id)
        : makeChannelId(name, usedIds);
      return {
        ...channel,
        id,
        name,
        topic: typeof channel.topic === "string" && channel.topic.trim() && channel.topic.trim() !== name
          ? channel.topic.trim()
          : defaultChannel?.topic || name,
        searchTopics: getSearchTopics(channel, defaultChannel, typeof channel.topic === "string" && channel.topic.trim()
          ? channel.topic.trim()
          : defaultChannel?.topic || name),
        videos: Array.isArray(channel.videos) ? channel.videos.filter(video => video && typeof video.id === "string") : [],
        queueIndex: Number.isInteger(channel.queueIndex) ? Math.max(0, channel.queueIndex) : 0
      };
    });

  for (const channel of DEFAULT_CHANNELS) {
    if (!saved.channels.some(item => item.name.toLowerCase() === channel.name.toLowerCase())) {
      saved.channels.push({ ...channel, id: makeChannelId(channel.name, usedIds), videos: [], queueIndex: 0 });
    }
  }
  saved.playHistory ||= {};
  saved.discoveryRuns ||= {};
  saved.discoveryErrors ||= {};
  saved.discoveryAttempts ||= {};
  saved.discoveryBlocked ||= {};
  saved.preferences ||= {};
  if (typeof saved.preferences.languageSetupComplete !== "boolean") {
    saved.preferences.languageSetupComplete = !firstLaunch;
  }
  saved.preferences.searchLanguage = normalizeSearchLanguage(saved.preferences.searchLanguage) || "auto";
  if (!THEME_PRESETS.includes(saved.preferences.theme)) saved.preferences.theme = "ocean";
  if (!UI_LANGUAGES.includes(saved.preferences.uiLanguage)) saved.preferences.uiLanguage = "en";
  saved.playback ||= {};
  for (const channel of saved.channels) {
    channel.playedVideoIds = Array.isArray(channel.playedVideoIds)
      ? [...new Set(channel.playedVideoIds.filter(id => typeof id === "string"))]
      : [];
    if (typeof channel.initialStartDone !== "boolean") {
      channel.initialStartDone = channel.queueIndex > 0
        || Object.keys(saved.playHistory[channel.name] || {}).length > 0;
    }
  }
  if (!saved.channels.some(channel => channel.id === saved.playback.channelId)) {
    saved.playback.channelId = saved.channels[0]?.id || null;
  }
  const playbackChannel = saved.channels.find(channel => channel.id === saved.playback.channelId);
  if (saved.playback.videoId && !playbackChannel?.videos.some(video => video.id === saved.playback.videoId)) {
    delete saved.playback.videoId;
  }
  return saved;
}

function localDateKey() {
  const date = new Date();
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

function save({ shouldRender = true } = {}) {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch (error) {
    message(`Could not save settings on this device: ${error.message || error}`);
    return false;
  }
  if (shouldRender) {
    document.documentElement.setAttribute("data-theme", state.preferences.theme);
    applyUiLanguage();
    render();
  }
  return true;
}

function message(text) {
  $("notice").textContent = text;
}

function translate(key) {
  return UI_TEXT[state.preferences.uiLanguage]?.[key] || UI_TEXT.en[key] || key;
}

async function updateAppVersion() {
  const getVersion = window.__MY_TV_GET_VERSION__;
  if (typeof getVersion !== "function") return;
  try {
    const version = await getVersion();
    if (typeof version !== "string" || !version.trim()) {
      throw new Error("App version metadata was empty.");
    }
    $("appVersion").textContent = version;
  } catch (error) {
    $("appVersion").textContent = translate("versionUnavailable");
    console.error("Could not read app version metadata:", error);
  }
}

function openExternalUrl(url, event) {
  const openUrl = window.__MY_TV_OPEN_URL__;
  if (typeof openUrl !== "function") return;
  event.preventDefault();
  return Promise.resolve(openUrl(url)).catch(error => {
    message(`Could not open link: ${error.message || error}`);
  });
}

function applyUiLanguage() {
  const language = state.preferences.uiLanguage || "en";
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  document.querySelectorAll?.("[data-i18n]").forEach(element => {
    element.textContent = translate(element.dataset.i18n);
  });
  document.querySelectorAll?.("[data-i18n-placeholder]").forEach(element => {
    element.placeholder = translate(element.dataset.i18nPlaceholder);
  });
  document.querySelectorAll?.("[data-i18n-aria]").forEach(element => {
    element.setAttribute("aria-label", translate(element.dataset.i18nAria));
  });
}

function revealTvOverlay() {
  if (!isAndroidTvApp) return;
  document.documentElement.classList.remove("tv-controls-hidden");
  clearTimeout(overlayHideTimer);
  overlayHideTimer = null;
  if (!videoIsPlaying || document.querySelector("dialog[open]")) return;
  overlayHideTimer = setTimeout(() => {
    if (videoIsPlaying && !document.querySelector("dialog[open]")) {
      document.documentElement.classList.add("tv-controls-hidden");
    }
  }, TV_OVERLAY_IDLE_MS);
}

function videoId(raw) {
  try {
    const url = new URL(raw);
    if (url.hostname === "youtu.be") return url.pathname.slice(1);
    if (url.searchParams.get("v")) return url.searchParams.get("v");
    const match = url.pathname.match(/\/(?:embed|shorts)\/([\w-]+)/);
    return match?.[1] || null;
  } catch {
    return /^[\w-]{11}$/.test(raw) ? raw : null;
  }
}

function onYouTubeIframeAPIReady() {
  if (pendingPlayback) ensurePlayer(pendingPlayback.id, pendingPlayback.startSeconds);
}
window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;

function setPlaybackNotice(text, needsGesture = false) {
  message(text);
  $("resumeBtn").hidden = !needsGesture;
}

function ensurePlayer(id, startSeconds = 0) {
  pendingPlayback = { id, startSeconds };
  $("emptyState").hidden = true;
  if (player && playerReady) {
    player.loadVideoById({ videoId: id, startSeconds });
    return;
  }
  if (player) return;
  if (!window.YT?.Player) {
    setPlaybackNotice("The YouTube player is still loading. Press Watch again in a moment.", true);
    return;
  }
  const initialPlayback = { id, startSeconds };
  player = new YT.Player("player", {
    width: "100%",
    height: "100%",
    videoId: id,
    playerVars: {
      playsinline: 1,
      rel: 0,
      controls: 0,
      disablekb: 1,
      start: Math.floor(startSeconds)
    },
    events: {
      onReady: () => {
        playerReady = true;
        if (pendingPlayback
          && (pendingPlayback.id !== initialPlayback.id
            || pendingPlayback.startSeconds !== initialPlayback.startSeconds)) {
          player.loadVideoById({
            videoId: pendingPlayback.id,
            startSeconds: pendingPlayback.startSeconds
          });
        }
        message("");
        $("resumeBtn").hidden = true;
        player.playVideo();
        revealTvOverlay();
      },
      onStateChange: event => {
        videoIsPlaying = event.data === YT.PlayerState.PLAYING;
        if (videoIsPlaying) revealTvOverlay();
        else {
          clearTimeout(overlayHideTimer);
          overlayHideTimer = null;
          document.documentElement.classList.remove("tv-controls-hidden");
        }
        if (event.data === YT.PlayerState.ENDED) nextVideo();
      },
      onAutoplayBlocked: () => setPlaybackNotice("Playback needs a user gesture. Press Play to continue.", true),
      onError: event => skipFailedVideo(event.data)
    }
  });
}

function channelVideos(channel) {
  return Array.isArray(channel?.videos) ? channel.videos : [];
}

function normalizeIndex(channel, index) {
  const length = channelVideos(channel).length;
  return length ? ((index % length) + length) % length : 0;
}

function randomInitialStart(channel, videoIndex) {
  if (channel.initialStartDone || channelVideos(channel).length < 1) return 0;
  const duration = Number(channelVideos(channel)[videoIndex]?.duration);
  if (!Number.isFinite(duration) || duration <= 3) return 0;
  const third = 1 + Math.min(1, Math.floor(Math.random() * 2));
  return Math.floor(duration * third / 3);
}

function leaveCurrentChannel({ persist = true } = {}) {
  const channel = state.channels[currentChannel];
  if (!channel || !player || !playerReady || channel.id !== state.playback.channelId) return;
  const video = channelVideos(channel)[currentVideo];
  if (!video) return;
  const position = Number(player.getCurrentTime());
  const duration = Number(player.getDuration());
  if (Number.isFinite(position) && position >= 0) {
    channel.livePositionSeconds = position;
  }
  if (Number.isFinite(duration) && duration > 0) {
    video.duration = duration;
  }
  channel.liveVideoId = video.id;
  channel.offAirAt = Date.now();
  player.stopVideo?.();
  if (persist) save({ shouldRender: false });
}

function resumeChannelPosition(channel) {
  const videos = channelVideos(channel);
  const activeIndex = videos.findIndex(video => video.id === channel.liveVideoId);
  const index = activeIndex >= 0 ? activeIndex : normalizeIndex(channel, channel.queueIndex);
  let position = Number(channel.livePositionSeconds) || 0;
  const offAirAt = Number(channel.offAirAt);
  const elapsed = Number.isFinite(offAirAt) && offAirAt > 0
    ? Math.max(0, (Date.now() - offAirAt) / 1000)
    : 0;
  delete channel.offAirAt;

  const activeVideo = videos[index];
  const activeDuration = Number(activeVideo?.duration);
  if (!Number.isFinite(activeDuration) || activeDuration <= 0) {
    return { index, startSeconds: Math.floor(position) };
  }
  position = Math.min(position, activeDuration);
  let remaining = elapsed;
  if (remaining < activeDuration - position) {
    return { index, startSeconds: Math.floor(position + remaining) };
  }
  remaining -= activeDuration - position;
  channel.playedVideoIds ||= [];
  if (activeVideo && !channel.playedVideoIds.includes(activeVideo.id)) {
    channel.playedVideoIds.push(activeVideo.id);
  }
  if (remaining === 0) {
    const nextIndex = nextPlayableIndex(channel, index);
    if (nextIndex !== null) {
      channel.queueIndex = nextIndex;
      return { index: nextIndex, startSeconds: 0 };
    }
    channel.queueIndex = index;
    return { index, startSeconds: Math.max(0, Math.floor(activeDuration - 1)) };
  }

  let cursor = index;
  while (remaining > 0) {
    const nextIndex = nextPlayableIndex(channel, cursor);
    if (nextIndex === null) {
      channel.queueIndex = cursor;
      return { index: cursor, startSeconds: Math.max(0, Math.floor(Number(videos[cursor]?.duration) - 1)) };
    }
    cursor = nextIndex;
    const video = videos[cursor];
    const duration = Number(video?.duration);
    channel.queueIndex = cursor;
    if (!Number.isFinite(duration) || duration <= 0) {
      return { index: cursor, startSeconds: 0 };
    }
    if (remaining < duration) {
      return { index: cursor, startSeconds: Math.floor(remaining) };
    }
    remaining -= duration;
    if (!channel.playedVideoIds.includes(video.id)) channel.playedVideoIds.push(video.id);
    if (remaining === 0) {
      const afterIndex = nextPlayableIndex(channel, cursor);
      if (afterIndex !== null) {
        channel.queueIndex = afterIndex;
        return { index: afterIndex, startSeconds: 0 };
      }
      return { index: cursor, startSeconds: Math.max(0, Math.floor(duration - 1)) };
    }
  }
  return { index: cursor, startSeconds: 0 };
}

function playAt(channelIndex, videoIndex = null, { randomizeInitial = false } = {}) {
  clearChannelEntry();
  const channel = state.channels[channelIndex];
  if (channelIndex !== currentChannel) leaveCurrentChannel({ persist: false });
  if (!channel || !channelVideos(channel).length) {
    setPlaybackNotice("This channel is waiting for videos. Automatic discovery will try to fill it.");
    if (channel) {
      currentChannel = channelIndex;
      currentVideo = channel.queueIndex || 0;
      state.playback.channelId = channel.id;
      delete state.playback.videoId;
      waitingForRefillChannelId = channel.id;
      renderPlaybackMetadata();
      renderChannelNumber();
      updateCurrentChannelSelection();
      save({ shouldRender: false });
      void startDiscovery({ automatic: true, channelIds: [channel.id], refill: true });
    }
    return;
  }
  channel.playedVideoIds ||= [];
  const resumeTarget = channel.offAirAt ? resumeChannelPosition(channel) : null;
  currentChannel = channelIndex;
  const initialRandom = randomizeInitial && !channel.initialStartDone;
  const candidates = channelVideos(channel)
    .map((video, index) => ({ video, index }))
    .filter(({ video }) => !channel.playedVideoIds.includes(video.id));
  const selectedIndex = resumeTarget?.index ?? (initialRandom && candidates.length
    ? candidates[Math.floor(Math.random() * candidates.length)].index
    : videoIndex ?? channel.queueIndex);
  currentVideo = normalizeIndex(channel, selectedIndex);
  const startSeconds = resumeTarget?.startSeconds
    ?? (initialRandom ? randomInitialStart(channel, currentVideo) : 0);
  channel.queueIndex = currentVideo;
  channel.initialStartDone = true;
  channel.liveVideoId = channel.videos[currentVideo].id;
  channel.livePositionSeconds = startSeconds;
  if (!channel.playedVideoIds.includes(channel.videos[currentVideo].id)) {
    channel.playedVideoIds.push(channel.videos[currentVideo].id);
  }
  state.playback.channelId = channel.id;
  state.playback.videoId = channel.videos[currentVideo].id;
  state.playHistory[channel.name] ||= {};
  state.playHistory[channel.name][state.playback.videoId] = Date.now();
  const video = channel.videos[currentVideo];
  renderPlaybackMetadata();
  renderChannelNumber();
  $("resumeBtn").hidden = true;
  updateCurrentChannelSelection();
  save({ shouldRender: false });
  ensurePlayer(video.id, startSeconds);
}

function nextPlayableIndex(channel, fromIndex) {
  const videos = channelVideos(channel);
  if (!videos.length) return null;
  channel.playedVideoIds ||= [];
  const failed = failedVideoIds.get(channel.id) || new Set();
  for (let step = 1; step <= videos.length; step++) {
    const index = normalizeIndex(channel, fromIndex + step);
    if (!failed.has(videos[index].id) && !channel.playedVideoIds.includes(videos[index].id)) return index;
  }
  return null;
}

async function nextVideo() {
  const channel = state.channels[currentChannel];
  if (!channel) return;
  const nextIndex = nextPlayableIndex(channel, currentVideo);
  if (nextIndex === null) {
    setPlaybackNotice("Finding the next batch for this channel…");
    waitingForRefillChannelId = channel.id;
    refillDiscoveryInProgress = true;
    await startDiscovery({ automatic: true, channelIds: [channel.id], refill: true });
    refillDiscoveryInProgress = false;
    const refilledIndex = nextPlayableIndex(channel, currentVideo);
    if (refilledIndex !== null) {
      waitingForRefillChannelId = null;
      playAt(currentChannel, refilledIndex);
      return;
    }
    $("emptyState").hidden = false;
    setPlaybackNotice("This channel's queue is finished for now. Discovery will retry when available.");
    return;
  }
  playAt(currentChannel, nextIndex);
}

function resumeWaitingRefill() {
  if (refillDiscoveryInProgress) return;
  if (!waitingForRefillChannelId && !state.playback.videoId) {
    const selected = state.channels[currentChannel];
    if (selected?.id === state.playback.channelId && channelVideos(selected).length) {
      waitingForRefillChannelId = selected.id;
    }
  }
  const channel = state.channels.find(item => item.id === waitingForRefillChannelId);
  if (!channel || channel.id !== state.playback.channelId) return;
  const index = nextPlayableIndex(channel, currentVideo);
  if (index === null) return;
  waitingForRefillChannelId = null;
  playAt(currentChannel, index, { randomizeInitial: !channel.initialStartDone });
}

function skipFailedVideo(errorCode) {
  const channel = state.channels[currentChannel];
  const video = channel?.videos[currentVideo];
  if (!channel || !video) {
    setPlaybackNotice(`YouTube player error ${errorCode}.`);
    return;
  }
  const failed = failedVideoIds.get(channel.id) || new Set();
  failed.add(video.id);
  failedVideoIds.set(channel.id, failed);
  setPlaybackNotice(`Skipping an unavailable video (player error ${errorCode}).`);
  void nextVideo();
}

async function changeChannel(delta) {
  if (!state.channels.length) return;
  const index = (currentChannel + delta + state.channels.length) % state.channels.length;
  return playAt(index, state.channels[index].queueIndex, { randomizeInitial: true });
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "Duration unknown";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;
  return hours ? `${hours}:${padTwo(minutes)}:${padTwo(remainder)}` : `${minutes}:${padTwo(remainder)}`;
}

function formatOffset(seconds) {
  if (!Number.isFinite(seconds)) return "Timing unknown";
  if (seconds <= 0) return "Next";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `In ${minutes ? `${minutes}m ` : ""}${remainder}s`;
}

function formatClockTime(timestamp) {
  if (!Number.isFinite(timestamp)) return "Time unknown";
  return new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatGuideTime(entry) {
  if (entry.current) return "Now";
  const offset = Number.isFinite(entry.offset) ? formatOffset(entry.offset) : null;
  if (!Number.isFinite(entry.scheduledAt)) return offset ? `Time unknown · ${offset}` : "Time unknown";
  return `${formatClockTime(entry.scheduledAt)} · ${offset}`;
}

function spokenLanguage(video) {
  const explicit = video.audioLanguage || video.spokenLanguage;
  if (typeof explicit === "string" && explicit.trim()) {
    const code = explicit.trim().toLowerCase();
    return { code, confidence: "confirmed", evidence: "explicit audio-language metadata" };
  }

  const text = `${video.title || ""} ${video.description || ""}`;
  const titleLanguage = LANGUAGE_SUGGESTIONS.slice(1).find(([, name]) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:\\bin\\s+|\\b)${escaped}(?:\\s+(?:audio|dubbed|language|version)\\b)`, "i").test(text);
  });
  if (titleLanguage) return { code: titleLanguage[0], confidence: "likely", evidence: "title or description" };

  const scripts = [
    ["hi", /[\u0900-\u097f]/],
    ["bn", /[\u0980-\u09ff]/],
    ["ta", /[\u0b80-\u0bff]/],
    ["te", /[\u0c00-\u0c7f]/],
    ["ja", /[\u3040-\u30ff]/],
    ["ko", /[\uac00-\ud7af]/],
    ["zh", /[\u3400-\u4dbf\u4e00-\u9fff]/],
    ["ar", /[\u0600-\u06ff]/]
  ];
  const scriptLanguage = scripts.find(([, pattern]) => pattern.test(text));
  if (scriptLanguage) return { code: scriptLanguage[0], confidence: "likely", evidence: "title script; audio unverified" };
  return { code: null, confidence: "unknown", evidence: "no reliable spoken-language metadata" };
}

function languageLabel(video) {
  const info = spokenLanguage(video);
  if (info.confidence === "unknown") return { text: "Audio unknown", confidence: "unknown" };
  const name = LANGUAGE_NAME[info.code] || info.code.toUpperCase();
  if (info.confidence === "confirmed") return { text: `Confirmed ${name}`, confidence: "confirmed" };
  return { text: `Likely ${name} · audio unverified`, confidence: "likely" };
}

function guideEntries(channel, maximum = 10) {
  const videos = channelVideos(channel);
  if (!videos.length) return [];
  const now = Date.now();
  let offset = 0;
  let timingKnown = true;
  const active = channel.id === state.playback.channelId && playerReady && player?.getCurrentTime;
  const isPlayingChannel = channel.id === state.playback.channelId;
  const start = normalizeIndex(channel, channel.queueIndex);
  const hasCurrentVideo = isPlayingChannel && videos[start]?.id === state.playback.videoId;
  const baseIndex = hasCurrentVideo ? start : normalizeIndex(channel, start - 1);
  const indices = [];
  if (hasCurrentVideo) indices.push(start);
  for (let step = 1; step <= videos.length && indices.length < maximum; step++) {
    const index = normalizeIndex(channel, baseIndex + step);
    if (!channel.playedVideoIds?.includes(videos[index].id)) indices.push(index);
  }
  if (!indices.length) return [];
  let currentRemaining = null;
  if (active) {
    const video = videos[indices[0]];
    let duration = Number.isFinite(video.duration) ? video.duration : NaN;
    if (!Number.isFinite(duration) && player.getDuration) {
      const playerDuration = player.getDuration();
      if (Number.isFinite(playerDuration) && playerDuration >= 0) duration = playerDuration;
    }
    const currentTime = player.getCurrentTime();
    if (Number.isFinite(duration) && Number.isFinite(currentTime)) {
      currentRemaining = Math.max(0, duration - currentTime);
    }
  }
  const entries = [];
  for (let step = 0; step < Math.min(maximum, indices.length); step++) {
    const index = indices[step];
    const video = videos[index];
    entries.push({
      index,
      video,
      offset: timingKnown ? offset : null,
      scheduledAt: timingKnown ? now + offset * 1000 : null,
      current: isPlayingChannel && video.id === state.playback.videoId
    });
    const duration = Number(video.duration);
    const durationToAdd = step === 0 && active && entries[step].current ? currentRemaining : duration;
    if (Number.isFinite(durationToAdd) && durationToAdd >= 0 && timingKnown) offset += durationToAdd;
    else timingKnown = false;
  }
  return entries;
}

function createLanguageOptions() {
  const suggestions = $("languageSuggestions");
  suggestions.replaceChildren();
  const options = new Map(LANGUAGE_SUGGESTIONS);
  for (const code of ALL_LANGUAGE_CODES) options.set(code, LANGUAGE_NAME[code]);
  const sortedOptions = [...options].sort(([firstCode, firstName], [secondCode, secondName]) => {
    if (firstCode === "auto") return -1;
    if (secondCode === "auto") return 1;
    return firstName.localeCompare(secondName);
  });
  for (const [, name] of sortedOptions) {
    const option = document.createElement("option");
    option.value = name;
    suggestions.append(option);
  }
  const setupLanguage = $("firstRunLanguage");
  setupLanguage.replaceChildren();
  for (const [code, name] of sortedOptions) {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = name;
    setupLanguage.append(option);
  }
  setupLanguage.value = state.preferences.searchLanguage;
  for (const [id, values] of [["firstRunUiLanguage", UI_LANGUAGE_OPTIONS], ["firstRunTheme", THEME_OPTIONS]]) {
    const select = $(id);
    select.replaceChildren();
    for (const [value, name] of values) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = name;
      select.append(option);
    }
  }
  const selected = LANGUAGE_NAME[state.preferences.searchLanguage] || state.preferences.searchLanguage;
  $("settingsLanguage").value = selected;
  $("firstRunUiLanguage").value = state.preferences.uiLanguage;
  $("firstRunTheme").value = state.preferences.theme;
  for (const id of ["firstRunUiLanguage", "firstRunLanguage", "firstRunTheme"]) updateFirstRunChoice(id);
}

function firstRunChoiceIndex(select) {
  for (let index = 0; index < select.children.length; index++) {
    if (select.children[index].value === select.value) return index;
  }
  return 0;
}

function updateFirstRunChoice(id) {
  const select = $(id);
  const choice = $(`${id}Choice`);
  const option = select.children[firstRunChoiceIndex(select)];
  if (!option) return;
  choice.textContent = option.textContent;
  choice.setAttribute("aria-label", `${FIRST_RUN_CHOICE_TITLES[id]}: ${option.textContent}`);
}

function openFirstRunChoice(id) {
  const select = $(id);
  const choice = $(`${id}Choice`);
  $("firstRunChoiceTitle").textContent = FIRST_RUN_CHOICE_TITLES[id];
  const options = $("firstRunChoiceOptions");
  options.replaceChildren();
  const selectedIndex = firstRunChoiceIndex(select);
  for (let index = 0; index < select.children.length; index++) {
    const option = select.children[index];
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option.textContent;
    button.value = option.value;
    button.setAttribute("aria-pressed", String(index === selectedIndex));
    button.onclick = () => {
      select.selectedIndex = index;
      select.value = option.value;
      updateFirstRunChoice(id);
      $("firstRunChoiceDialog").close();
      choice.focus?.();
    };
    options.append(button);
  }
  $("firstRunChoiceDialog").showModal();
  options.children[selectedIndex]?.focus?.();
}

function makeGuideList(channel, channelIndex) {
  const list = document.createElement("ol");
  list.className = "guide-list";
  const entries = guideEntries(channel, 10);
  if (!entries.length) {
    const empty = document.createElement("li");
    empty.className = "muted";
    empty.textContent = "Waiting for videos";
    list.append(empty);
    return list;
  }
  for (const entry of entries) {
    const item = document.createElement("li");
    item.className = `guide-program${entry.current ? " current-program" : ""}`;
    const select = document.createElement("button");
    select.className = "quiet program-title";
    select.textContent = entry.video.title || "YouTube video";
    select.title = `Play ${entry.video.title || "YouTube video"} now`;
    select.onclick = () => {
      playAt(channelIndex, entry.index);
      $("guideDialog").close();
    };
    const meta = document.createElement("span");
    meta.className = "program-meta";
    const timing = document.createElement("span");
    timing.textContent = formatGuideTime(entry);
    timing.title = "Estimated from the current playback position and known video durations.";
    const duration = document.createElement("span");
    duration.textContent = formatDuration(Number(entry.video.duration));
    const language = languageLabel(entry.video);
    const badge = document.createElement("span");
    badge.className = `language-badge ${language.confidence}`;
    badge.textContent = language.text;
    badge.title = spokenLanguage(entry.video).evidence;
    meta.append(timing, duration, badge);
    item.append(select, meta);
    list.append(item);
  }
  return list;
}

function openGuide(channel, channelIndex) {
  guideChannelId = channel.id;
  $("guideTitle").textContent = `${displayChannelName(channel)} ${translate("guide").toLocaleLowerCase()}`;
  $("guideSummary").textContent = `${channelVideos(channel).length} videos in this channel queue. Times are estimates from known durations.`;
  $("guideContent").replaceChildren(makeGuideList(channel, channelIndex));
  $("guideDialog").showModal();
}

function renderTvChannels() {
  const list = $("tvChannelList");
  list.replaceChildren();
  if (!state.channels.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = translate("noChannels");
    list.append(empty);
    return;
  }
  state.channels.forEach((channel, index) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = `tv-channel-option${index === currentChannel ? " active" : ""}`;
    option.setAttribute("aria-current", index === currentChannel ? "true" : "false");
    const details = document.createElement("span");
    details.className = "tv-channel-copy";
    const name = document.createElement("strong");
    name.textContent = `${padTwo(index + 1)}  ${displayChannelName(channel)}`;
    const count = document.createElement("small");
    count.textContent = `${channelVideos(channel).length} videos`;
    details.append(name, count);
    const status = document.createElement("small");
    status.className = "tv-channel-status";
    status.textContent = index === currentChannel ? translate("playing") : "";
    option.append(details, status);
    option.onclick = () => {
      playAt(index, channel.queueIndex, { randomizeInitial: true });
      $("tvMenuDialog").close();
    };
    list.append(option);
  });
}

function openTvMenu() {
  clearChannelEntry();
  revealTvOverlay();
  const menu = $("tvMenuDialog");
  if (menu.open) {
    menu.close();
    document.documentElement.classList.remove("tv-menu-open");
    return;
  }
  for (const id of ["settingsDialog", "guideDialog", "channelDialog"]) {
    if ($(id).open) $(id).close();
  }
  renderTvChannels();
  document.documentElement.classList.add("tv-menu-open");
  menu.showModal();
  $("tvGuideBtn").focus?.();
}

function moveDialogFocus(dialog, direction) {
  const controls = [...dialog.querySelectorAll("button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)")]
    .filter(control => !control.hidden);
  if (!controls.length) return;
  const index = controls.indexOf(document.activeElement);
  const step = direction === "down" ? 1 : -1;
  controls[(index + step + controls.length) % controls.length].focus();
}

function handleTvDpad(direction) {
  if (!isAndroidTvApp) return;
  revealTvOverlay();
  const dialogs = [...document.querySelectorAll("dialog[open]")];
  const openDialog = dialogs[dialogs.length - 1];
  if (openDialog) {
    moveDialogFocus(openDialog, direction);
    return;
  }
  void changeChannel(direction === "up" ? 1 : -1);
}

function renderChannelNumber() {
  const element = $("channelNumber");
  if (channelEntryBuffer) {
    element.textContent = padTwo(channelEntryBuffer);
    element.setAttribute("data-channel-entry", "true");
  } else {
    const channel = state.channels[currentChannel];
    element.textContent = channel ? padTwo(currentChannel + 1) : "--";
    element.removeAttribute("data-channel-entry");
  }
}

function clearChannelEntry() {
  channelEntryGeneration += 1;
  clearTimeout(channelEntryTimer);
  channelEntryTimer = null;
  channelEntryBuffer = "";
  renderChannelNumber();
}

function enterChannelDigit(digit) {
  if (!state.channels.length) return;
  if (channelEntryBuffer.length >= 2) channelEntryBuffer = "";
  channelEntryBuffer += digit;
  renderChannelNumber();
  revealTvOverlay();

  const generation = ++channelEntryGeneration;
  clearTimeout(channelEntryTimer);
  channelEntryTimer = setTimeout(() => {
    if (generation !== channelEntryGeneration) return;
    const channelIndex = Number(channelEntryBuffer) - 1;
    channelEntryBuffer = "";
    channelEntryTimer = null;
    renderChannelNumber();
    if (channelIndex >= 0 && channelIndex < state.channels.length) {
      playAt(channelIndex, state.channels[channelIndex].queueIndex, { randomizeInitial: true });
    }
  }, CHANNEL_ENTRY_DELAY_MS);
}

function channelDigitFromEvent(event) {
  if (event.type === "tv-digit") {
    return /^\d$/.test(String(event.detail?.digit)) ? String(event.detail.digit) : null;
  }
  if (/^\d$/.test(event.key)) return event.key;
  const code = event.code || "";
  const codeMatch = code.match(/^(?:Digit|Numpad)(\d)$/);
  if (codeMatch) return codeMatch[1];
  const keyCode = Number(event.keyCode);
  if (keyCode >= 48 && keyCode <= 57) return String(keyCode - 48);
  if (keyCode >= 96 && keyCode <= 105) return String(keyCode - 96);
  return null;
}

function isEditableTarget(target) {
  return Boolean(target?.isContentEditable)
    || ["INPUT", "SELECT", "TEXTAREA"].includes(target?.tagName);
}

function handleTvRemoteKey(event) {
  if (PLAYBACK_TRANSPORT_KEYS.has(event.key) || PLAYBACK_TRANSPORT_KEY_CODES.has(Number(event.keyCode))) {
    event.preventDefault?.();
    event.stopPropagation?.();
    event.stopImmediatePropagation?.();
    return;
  }
  const digit = channelDigitFromEvent(event);
  if (digit !== null) {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey
      || isEditableTarget(event.target || document.activeElement)
      || document.querySelector("dialog[open]")) return;
    event.preventDefault?.();
    enterChannelDigit(digit);
    return;
  }
  if (channelEntryBuffer && !["Shift", "Control", "Alt", "Meta"].includes(event.key)) {
    clearChannelEntry();
  }
  if (!isAndroidTvApp) return;
  revealTvOverlay();
  if (event.type === "tv-menu"
    || ["ContextMenu", "Menu", "TVMenu"].includes(event.key)
    || event.code === "ContextMenu"
    || event.keyCode === 82
    || event.keyCode === 93) {
    event.preventDefault?.();
    openTvMenu();
    return;
  }
  if (event.key === "Escape" && $("tvMenuDialog").open) {
    event.preventDefault();
    $("tvMenuDialog").close();
    return;
  }
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  handleTvDpad(event.key === "ArrowUp" ? "up" : "down");
}

function renderChannels() {
  $("channels").replaceChildren();
  state.channels.forEach((channel, index) => {
    const card = document.createElement("article");
    card.className = `channel${index === currentChannel ? " active" : ""}`;
    card.setAttribute("aria-current", index === currentChannel ? "true" : "false");
    const top = document.createElement("div");
    top.className = "channel-top";
    const title = document.createElement("h3");
    title.textContent = displayChannelName(channel);
    const number = document.createElement("small");
    number.textContent = padTwo(index + 1);
    top.append(title, number);
    const description = document.createElement("p");
    description.textContent = `${channelVideos(channel).length} videos · topic: ${channel.topic}`;
    const actions = document.createElement("div");
    actions.className = "channel-actions";
    const watch = document.createElement("button");
    watch.textContent = "Watch";
    watch.onclick = () => playAt(index, channel.queueIndex, { randomizeInitial: true });
    const guideToggle = document.createElement("button");
    guideToggle.className = "quiet";
    guideToggle.textContent = "Guide";
    guideToggle.setAttribute("aria-haspopup", "dialog");
    guideToggle.onclick = () => openGuide(channel, index);
    actions.append(watch, guideToggle);
    card.append(top, description, actions);
    $("channels").append(card);
  });
  renderTvChannels();

  const target = $("targetChannel");
  const selected = target.value;
  target.replaceChildren();
  state.channels.forEach((channel, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = channel.name;
    target.append(option);
  });
  if (selected && Number(selected) < state.channels.length) target.value = selected;
}

function updateCurrentChannelSelection() {
  const cards = $("channels").children;
  for (let index = 0; index < cards.length; index += 1) {
    const current = index === currentChannel;
    cards[index].className = `channel${current ? " active" : ""}`;
    cards[index].setAttribute("aria-current", String(current));
  }
  const options = $("tvChannelList").children;
  for (let index = 0; index < options.length; index += 1) {
    const current = index === currentChannel;
    options[index].className = `tv-channel-option${current ? " active" : ""}`;
    options[index].setAttribute("aria-current", String(current));
    if (options[index].children[1]) {
      options[index].children[1].textContent = current ? translate("playing") : "";
    }
  }
}

function render() {
  renderChannels();
  renderChannelNumber();
  document.documentElement.setAttribute("data-theme", state.preferences.theme);
  const selectedLanguage = LANGUAGE_NAME[state.preferences.searchLanguage] || state.preferences.searchLanguage;
  $("settingsLanguage").value = selectedLanguage;
  $("settingsUiLanguage").value = state.preferences.uiLanguage;
  $("settingsTheme").value = state.preferences.theme;
  applyUiLanguage();
  renderPlaybackMetadata();
  if (guideChannelId && $("guideDialog").open) {
    const index = state.channels.findIndex(channel => channel.id === guideChannelId);
    const channel = state.channels[index];
    if (channel) {
      $("guideSummary").textContent = `${channelVideos(channel).length} videos in this channel queue. Times are estimates from known durations.`;
      $("guideContent").replaceChildren(makeGuideList(channel, index));
    }
  }
}

function mergeLibrary(library) {
  for (const [name, videos] of objectEntries(library)) {
    let channel = state.channels.find(item => item.name.toLowerCase() === name.toLowerCase());
    if (!channel) {
      channel = {
        name,
        id: makeChannelId(name, new Set(state.channels.map(item => item.id))),
        topic: name,
        videos: [],
        queueIndex: 0,
        playedVideoIds: [],
        initialStartDone: false
      };
      state.channels.push(channel);
    }
    const ids = new Set(channel.videos.map(video => video.id));
    for (const video of videos) {
      if (!ids.has(video.id)) {
        channel.videos.push(video);
        ids.add(video.id);
      }
    }
  }
}

async function refreshLibrary(channelNames = null) {
  if (nativeInvoke) return;
  try {
    const query = channelNames?.length
      ? `?channels=${encodeURIComponent(channelNames.join(","))}`
      : "";
    const response = await fetch(`/api/library${query}`);
    if (!response.ok) throw new Error(`Library request failed (${response.status})`);
    mergeLibrary(await response.json());
    save();
  } catch (error) {
    $("discoveryStatus").textContent = `Could not refresh the video library: ${error.message}`;
  }
}

async function migrateLegacyState() {
  if (nativeInvoke || localStorage.getItem("my-tv-2.0-migrated") === "1") return;
  try {
    const response = await fetch("/api/migrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeKey: STORE, state })
    });
    if (!response.ok) throw new Error(`Migration request failed (${response.status})`);
    const result = await response.json();
    if (result.migrated) localStorage.setItem("my-tv-2.0-migrated", "1");
  } catch (error) {
    message(`Existing channel data could not be synced to the website server: ${error.message}`);
  }
}

function discoveryLimit(channel, { manual = false, refill = false } = {}) {
  const day = localDateKey();
  const foundToday = Number(state.discoveryRuns[day]?.[channel.name] || 0);
  const attempts = Number(state.discoveryAttempts[day]?.[channel.name] || 0);
  if (foundToday >= DAILY_NEW_VIDEO_LIMIT || attempts >= DAILY_SEARCH_ATTEMPT_LIMIT) return 0;
  const needed = manual || refill
    ? DISCOVERY_BATCH_SIZE
    : Math.max(0, DISCOVERY_BATCH_SIZE - channelVideos(channel).length);
  return Math.min(needed, DAILY_NEW_VIDEO_LIMIT - foundToday);
}

function showDiscoveryProgress(pending) {
  const progress = $("discoveryProgressBar");
  $("discoveryProgressWrap").hidden = false;
  progress.max = Math.max(1, pending.length);
  progress.value = 0;
  if (nativeInvoke) progress.removeAttribute("value");
  $("discoveryProgressLabel").textContent = `Searching ${pending.length} channel(s)…`;
  discoveryProgressActive = true;
}

function updateDiscoveryProgress(status) {
  if (!discoveryProgressActive || !status?.running) return;
  const progress = $("discoveryProgressBar");
  progress.max = Math.max(1, Number(status.total) || 1);
  progress.value = Math.min(progress.max, Number(status.done) || 0);
  $("discoveryProgressLabel").textContent = `${status.message} (${progress.value}/${progress.max})`;
}

function hideDiscoveryProgress() {
  $("discoveryProgressWrap").hidden = true;
  discoveryProgressActive = false;
}

function pendingChannelsForToday(options = {}) {
  const allowedIds = options.channelIds ? new Set(options.channelIds) : null;
  return state.channels.reduce((pending, channel) => {
    if (allowedIds && !allowedIds.has(channel.id)) return pending;
    const limit = discoveryLimit(channel, options);
    const topics = channel.searchTopics?.length ? channel.searchTopics : [channel.topic];
    const attempt = Number(state.discoveryAttempts[localDateKey()]?.[channel.name] || 0);
    const offset = attempt % topics.length;
    if (limit) pending.push({
      ...channel,
      limit,
      topics: [...topics.slice(offset), ...topics.slice(0, offset)],
      videoCount: channelVideos(channel).length,
      newVideosToday: Number(state.discoveryRuns[localDateKey()]?.[channel.name] || 0)
    });
    return pending;
  }, []);
}

function hasDiscoveryBudget() {
  return state.channels.some(channel => discoveryLimit(channel, { manual: true }) > 0);
}

function scheduleAutomaticRetry(reason, options = discoveryRetryOptions) {
  if (discoveryRetryTimer || !pendingChannelsForToday(options).length) return;
  const delay = AUTO_RETRY_DELAYS_MS[discoveryRetryCount];
  if (delay === undefined) {
    $("discoveryStatus").textContent = `${reason} Automatic retries paused after ${AUTO_RETRY_DELAYS_MS.length} attempts; use Discover now to retry.`;
    $("discoverBtn").disabled = !hasDiscoveryBudget();
    return;
  }
  discoveryRetryCount++;
  discoveryRetryOptions = options;
  $("discoveryStatus").textContent = `${reason} Retrying automatically in ${Math.ceil(delay / 1000)} seconds (${discoveryRetryCount}/${AUTO_RETRY_DELAYS_MS.length}).`;
  discoveryRetryTimer = setTimeout(() => {
    discoveryRetryTimer = null;
    startDiscovery({ ...discoveryRetryOptions, automatic: true });
  }, delay);
}

async function refreshStatus({ suppressAutoStart = false } = {}) {
  if (nativeInvoke) {
    const pending = pendingChannelsForToday();
    const total = state.channels.reduce((sum, channel) => sum + channelVideos(channel).length, 0);
    const filled = state.channels.filter(channel => channelVideos(channel).length >= DISCOVERY_BATCH_SIZE).length;
    $("discoveryStatus").textContent = pending.length
      ? `${total} videos saved · filling ${pending.length} channel queue(s) in batches of 10`
      : `${total} videos saved · ${filled}/${state.channels.length} channel queues have at least 10 videos`;
    $("discoverBtn").disabled = discoveryRunning || !hasDiscoveryBudget();
    if (!suppressAutoStart && !discoveryRunning && !discoveryRetryTimer && discoveryRetryCount === 0 && pending.length) {
      startDiscovery({ automatic: true });
    }
    return null;
  }

  try {
    const response = await fetch("/api/status");
    if (!response.ok) throw new Error(`Status request failed (${response.status})`);
    const status = await response.json();
    const completed = status.daily || {};
    state.discoveryRuns[localDateKey()] ||= {};
    for (const [name, count] of objectEntries(completed)) state.discoveryRuns[localDateKey()][name] = count;
    state.discoveryAttempts[localDateKey()] ||= {};
    for (const [name, count] of objectEntries(status.attempts || {})) {
      state.discoveryAttempts[localDateKey()][name] = count;
    }
    state.discoveryErrors[localDateKey()] = status.errors || {};
    if (status.running) {
      updateDiscoveryProgress(status);
      const completed = objectEntries(status.counts || {})
        .filter(([, count]) => Number(count) > 0)
        .map(([name]) => name);
      const snapshot = `${status.done}/${status.total}:${completed.join("|")}`;
      if (snapshot !== discoveryLibrarySnapshot) {
        discoveryLibrarySnapshot = snapshot;
        if (completed.length) {
          await refreshLibrary(completed);
          render();
          resumeWaitingRefill();
        }
      }
    } else {
      discoveryLibrarySnapshot = "";
      await refreshLibrary();
    }
    const total = state.channels.reduce((sum, channel) => sum + channelVideos(channel).length, 0);
    const pending = pendingChannelsForToday();
    const filled = state.channels.filter(channel => channelVideos(channel).length >= DISCOVERY_BATCH_SIZE).length;
    $("discoveryStatus").textContent = status.running
    ? `${status.message} (${status.done}/${status.total})`
      : `${total} videos saved · ${filled}/${state.channels.length} channel queues have at least 10 videos`;
    $("discoverBtn").disabled = discoveryRunning || status.running || !hasDiscoveryBudget();
    if (!suppressAutoStart && !discoveryRunning && !status.running && !discoveryRetryTimer && discoveryRetryCount === 0 && pending.length) {
      startDiscovery({ automatic: true });
    }
    return status;
  } catch (error) {
    $("discoveryStatus").textContent = `Automatic discovery is unavailable: ${error.message}`;
    $("discoverBtn").disabled = !hasDiscoveryBudget();
    if (!suppressAutoStart && discoveryRetryCount < AUTO_RETRY_DELAYS_MS.length) {
      scheduleAutomaticRetry(`Automatic discovery is unavailable: ${error.message}`);
    }
    return null;
  }
}

function mergeDiscoveryResults(discovered) {
  const counts = {};
  for (const [name, videos] of objectEntries(discovered)) {
    let channel = state.channels.find(item => item.name.toLowerCase() === name.toLowerCase());
    if (!channel) {
      channel = {
        name,
        id: makeChannelId(name, new Set(state.channels.map(item => item.id))),
        topic: name,
        videos: [],
        queueIndex: 0,
        playedVideoIds: [],
        initialStartDone: false
      };
      state.channels.push(channel);
    }
    const ids = new Set(channel.videos.map(video => video.id));
    counts[name] = 0;
    for (const video of videos) {
      if (!ids.has(video.id)) {
        channel.videos.push(video);
        ids.add(video.id);
        counts[name]++;
      }
    }
  }
  return counts;
}

async function startDiscovery({
  automatic = false,
  channelIds = null,
  refill = false,
  manual = false
} = {}) {
  const options = { channelIds, refill, manual };
  if (discoveryRunning) return;
  if (!automatic && !options.manual) {
    discoveryRetryCount = 0;
    if (discoveryRetryTimer) clearTimeout(discoveryRetryTimer);
    discoveryRetryTimer = null;
  }
  discoveryRetryOptions = options;
  discoveryLibrarySnapshot = "";
  discoveryRunning = true;
  $("discoverBtn").disabled = true;
  const pending = pendingChannelsForToday(options);
  if (!pending.length) {
    discoveryRunning = false;
    hideDiscoveryProgress();
    $("discoveryStatus").textContent = "No channels currently need another discovery batch.";
    $("discoverBtn").disabled = !hasDiscoveryBudget();
    resumeWaitingRefill();
    return;
  }
  message(`Searching ${pending.length} channel(s) for up to 10 new videos each.`);
  $("discoveryStatus").textContent = `Searching ${pending.length} channel(s) for the next batch…`;
  showDiscoveryProgress(pending);
  const channels = pending.map(({ name, topic, topics, limit, newVideosToday }) => ({
    name,
    topic,
    topics,
    limit,
    newVideosToday
  }));
  const preferredLanguage = languageSearchName(state.preferences.searchLanguage);
  if (nativeInvoke) {
    let failedNames = [];
    let shouldContinueFilling = false;
    const errors = {};
    let totalAdded = 0;
    const savedErrors = { ...(state.discoveryErrors[localDateKey()] || {}) };
    state.discoveryRuns[localDateKey()] ||= {};
    state.discoveryAttempts[localDateKey()] ||= {};
    state.discoveryErrors[localDateKey()] ||= {};
    for (let index = 0; index < channels.length; index++) {
      const channel = channels[index];
      $("discoveryProgressLabel").textContent = `Searching ${channel.name} (${index + 1}/${channels.length})…`;
      $("discoveryStatus").textContent = `Searching ${channel.name} (${index + 1}/${channels.length}); completed results are being added as they arrive.`;
      const progress = $("discoveryProgressBar");
      progress.max = channels.length;
      progress.value = index;
      try {
        const response = await nativeInvoke("discover_videos", {
          today: localDateKey(),
          channels: [channel],
          preferredLanguage
        });
        const results = response.results || response;
        const counts = mergeDiscoveryResults(results);
        const added = Number(counts[channel.name] || 0);
        totalAdded += added;
        state.discoveryRuns[localDateKey()][channel.name] =
          Number(state.discoveryRuns[localDateKey()][channel.name] || 0) + added;
        state.discoveryAttempts[localDateKey()][channel.name] =
          Number(state.discoveryAttempts[localDateKey()][channel.name] || 0) + 1;
        const channelError = response.errors?.[channel.name];
        if (channelError) {
          errors[channel.name] = channelError;
          savedErrors[channel.name] = channelError;
        } else {
          delete savedErrors[channel.name];
        }
      } catch (error) {
        const detail = String(error);
        errors[channel.name] = detail;
        savedErrors[channel.name] = detail;
        state.discoveryAttempts[localDateKey()][channel.name] =
          Number(state.discoveryAttempts[localDateKey()][channel.name] || 0) + 1;
      }
      state.discoveryErrors[localDateKey()] = { ...savedErrors };
      save();
      render();
      resumeWaitingRefill();
      progress.value = index + 1;
    }
    failedNames = Object.keys(errors);
    shouldContinueFilling = !options.refill && !failedNames.length && pendingChannelsForToday().length > 0;
    discoveryRunning = false;
    $("discoverBtn").disabled = !hasDiscoveryBudget();
    if (!failedNames.length) resumeWaitingRefill();
    if (failedNames.length) {
      discoveryRetryOptions = {
        ...options,
        channelIds: pending.filter(channel => failedNames.includes(channel.name)).map(channel => channel.id)
      };
      hideDiscoveryProgress();
      const detail = failedNames.map(name => `${name}: ${errors[name]}`).join(" · ");
      $("discoveryStatus").textContent = `Some channels could not be searched (${detail}).`;
      message("Some channel searches failed; successful results were kept.");
      scheduleAutomaticRetry(`Some channels could not be searched (${detail}).`, discoveryRetryOptions);
    } else if (shouldContinueFilling) {
      discoveryRetryCount = 0;
      $("discoveryStatus").textContent = totalAdded
        ? `${totalAdded} new videos added. Channel queues will refill as needed.`
        : "No new videos were found in this batch; existing videos were preserved.";
      message(totalAdded ? `${totalAdded} new videos added.` : "No new videos were found in this batch.");
      void startDiscovery({ automatic: true });
    } else {
      discoveryRetryCount = 0;
      $("discoveryStatus").textContent = totalAdded
        ? `${totalAdded} new videos added. Channel queues will refill as needed.`
        : "No new videos were found in this batch; existing videos were preserved.";
      message(totalAdded ? `${totalAdded} new videos added.` : "No new videos were found in this batch.");
      hideDiscoveryProgress();
    }
    return;
  }

  let shouldContinueFilling = false;
  let failedNames = [];
  try {
    const response = await fetch("/api/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channels, preferredLanguage })
    });
    if (!response.ok) throw new Error(`Discovery request failed (${response.status})`);
    const result = await response.json();
    message(result.message);
    if (!result.started) {
      $("discoveryStatus").textContent = result.message;
    } else {
      const status = await pollDiscovery(pending);
      failedNames = status.failedNames;
      shouldContinueFilling = !options.refill && failedNames.length === 0
        && pendingChannelsForToday().length > 0;
    }
  } catch (error) {
    message(`The local discovery server is unavailable: ${error.message}`);
    $("discoveryStatus").textContent = `The local discovery server is unavailable: ${error.message}`;
    failedNames = pending.map(channel => channel.name);
    discoveryRetryOptions = options;
  } finally {
    discoveryRunning = false;
    $("discoverBtn").disabled = !hasDiscoveryBudget();
  }
  if (!failedNames.length) resumeWaitingRefill();
  if (failedNames.length) {
    hideDiscoveryProgress();
    scheduleAutomaticRetry("Some channel searches failed.", discoveryRetryOptions);
  } else if (shouldContinueFilling) {
    void startDiscovery({ automatic: true });
  } else {
    hideDiscoveryProgress();
  }
}

async function pollDiscovery(requested) {
  let status = null;
  for (let attempt = 0; attempt < 180; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    status = await refreshStatus({ suppressAutoStart: true });
    if (status && !status.running) break;
  }
  await refreshLibrary();
  render();
  const day = localDateKey();
  state.discoveryRuns[day] ||= {};
  state.discoveryAttempts[day] ||= {};
  for (const [name, count] of objectEntries(status?.daily || {})) state.discoveryRuns[day][name] = count;
  for (const [name, count] of objectEntries(status?.attempts || {})) state.discoveryAttempts[day][name] = count;
  save();
  return { failedNames: Object.keys(failures), status };
}

$("discoverBtn").onclick = () => {
  if (commitSettings({ closeDialog: false, refresh: false })) startDiscovery({ manual: true });
};
$("settingsBtn").onclick = () => {
  $("settingsLanguage").value = LANGUAGE_NAME[state.preferences.searchLanguage] || state.preferences.searchLanguage;
  $("settingsUiLanguage").value = state.preferences.uiLanguage;
  $("settingsTheme").value = state.preferences.theme;
  $("settingsDialog").showModal();
};
$("repositoryLink").onclick = event => {
  return openExternalUrl("https://github.com/shout-thank-excess/aweyro-tv", event);
};
$("privacyPolicyLink").onclick = event => {
  return openExternalUrl("https://github.com/shout-thank-excess/aweyro-tv/blob/main/PRIVACY.md", event);
};
$("closeSettings").onclick = () => $("settingsDialog").close();
$("closeGuide").onclick = () => $("guideDialog").close();
function readLanguagePreference(input) {
  const raw = input.value.trim();
  if (!raw) {
    input.setCustomValidity("Choose a language or Any language.");
    input.reportValidity();
    return null;
  }
  const language = normalizeSearchLanguage(raw);
  if (!language) {
    input.setCustomValidity("Enter a language name or language code, up to 80 characters.");
    input.reportValidity();
    return null;
  }
  input.setCustomValidity("");
  return language;
}
function commitSettings({ closeDialog = true, refresh = true } = {}) {
  const searchLanguage = readLanguagePreference($("settingsLanguage"));
  if (!searchLanguage) return false;
  const uiLanguage = $("settingsUiLanguage").value;
  const selectedTheme = $("settingsTheme").value;
  const previousPreferences = { ...state.preferences };
  state.preferences.searchLanguage = searchLanguage;
  state.preferences.uiLanguage = UI_LANGUAGES.includes(uiLanguage) ? uiLanguage : "en";
  state.preferences.languageSetupComplete = true;
  state.preferences.theme = THEME_PRESETS.includes(selectedTheme) ? selectedTheme : "ocean";
  if (!save()) {
    state.preferences = previousPreferences;
    render();
    return false;
  }
  if (closeDialog) $("settingsDialog").close();
  message(translate("languageSaved"));
  if (refresh) refreshStatus();
  return true;
}
$("firstRunForm").onsubmit = event => {
  event.preventDefault();
  const searchLanguage = normalizeSearchLanguage($("firstRunLanguage").value);
  const uiLanguage = $("firstRunUiLanguage").value;
  const selectedTheme = $("firstRunTheme").value;
  if (!searchLanguage || !UI_LANGUAGES.includes(uiLanguage) || !THEME_PRESETS.includes(selectedTheme)) return;
  const previousPreferences = { ...state.preferences };
  state.preferences.searchLanguage = searchLanguage;
  state.preferences.uiLanguage = uiLanguage;
  state.preferences.theme = selectedTheme;
  state.preferences.languageSetupComplete = true;
  if (!save()) {
    state.preferences = previousPreferences;
    render();
    return;
  }
  $("firstRunDialog").close();
  void refreshStatus();
  if (isAndroidTvApp) openTvMenu();
};
for (const id of ["firstRunUiLanguage", "firstRunLanguage", "firstRunTheme"]) {
  $(`${id}Choice`).onclick = () => openFirstRunChoice(id);
}
$("closeFirstRunChoice").onclick = () => $("firstRunChoiceDialog").close();
$("settingsForm").onsubmit = event => {
  event.preventDefault();
  commitSettings();
};
$("resumeBtn").onclick = () => {
  if (player && playerReady) {
    player.playVideo();
    $("resumeBtn").hidden = true;
  } else if (state.channels[currentChannel]?.videos.length) {
    playAt(currentChannel, currentVideo);
  }
};
$("addChannelBtn").onclick = () => $("channelDialog").showModal();
$("tvAddChannelBtn").onclick = () => {
  $("tvMenuDialog").close();
  $("channelDialog").showModal();
};
$("cancelDialog").onclick = () => $("channelDialog").close();
$("channelForm").onsubmit = event => {
  event.preventDefault();
  const name = $("channelName").value.trim();
  const topic = $("channelTopic").value.trim() || name;
  if (state.channels.length >= MAX_CHANNELS) {
    message(`Aweyro TV supports up to ${MAX_CHANNELS} channels.`);
    return;
  }
  if (!name || state.channels.some(channel => channel.name.toLowerCase() === name.toLowerCase())) {
    message(name ? "A channel with that name already exists." : "Enter a channel name.");
    return;
  }
  const channel = {
    id: makeChannelId(name, new Set(state.channels.map(channel => channel.id))),
    name,
    topic,
    searchTopics: [topic],
    videos: [],
    queueIndex: 0,
    playedVideoIds: [],
    initialStartDone: false
  };
  state.channels.push(channel);
  $("channelName").value = "";
  $("channelTopic").value = "";
  $("channelDialog").close();
  if (!save()) {
    state.channels.pop();
    render();
    return;
  }
  $("discoverBtn").disabled = false;
  refreshStatus();
};
$("searchForm").onsubmit = event => {
  event.preventDefault();
  const query = $("searchInput").value.trim();
  if (query) window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank", "noopener,noreferrer");
};
$("addVideoForm").onsubmit = event => {
  event.preventDefault();
  const id = videoId($("videoUrl").value.trim());
  if (!id) {
    message("That doesn't look like a supported YouTube video URL.");
    return;
  }
  const channel = state.channels[Number($("targetChannel").value)];
  if (!channel) return;
  if (!channel.videos.some(video => video.id === id)) channel.videos.push({ id, title: "YouTube video" });
  $("videoUrl").value = "";
  save();
  message("Video added to the end of the channel queue.");
  refreshStatus();
};
$("prevBtn").onclick = () => changeChannel(-1);
$("nextBtn").onclick = () => changeChannel(1);
$("tvMenuButton").onclick = openTvMenu;
$("closeTvMenu").onclick = () => {
  $("tvMenuDialog").close();
  document.documentElement.classList.remove("tv-menu-open");
};
$("settingsDialog").onclose = revealTvOverlay;
$("guideDialog").onclose = revealTvOverlay;
$("channelDialog").onclose = revealTvOverlay;
$("tvMenuDialog").onclose = () => {
  document.documentElement.classList.remove("tv-menu-open");
  revealTvOverlay();
};
$("tvGuideBtn").onclick = () => {
  const channel = state.channels[currentChannel];
  if (!channel) {
    $("tvMenuDialog").close();
    message("Create a channel in Settings before opening the guide.");
    return;
  }
  $("tvMenuDialog").close();
  openGuide(channel, currentChannel);
};
$("tvSettingsBtn").onclick = () => {
  $("tvMenuDialog").close();
  $("settingsDialog").showModal();
};
window.addEventListener("tv-dpad", event => handleTvDpad(event.detail.direction));
window.addEventListener("tv-menu", handleTvRemoteKey);
window.addEventListener("tv-digit", handleTvRemoteKey);
window.addEventListener("keydown", handleTvRemoteKey, true);
window.addEventListener("pointerdown", () => {
  clearChannelEntry();
  revealTvOverlay();
});
window.addEventListener("click", revealTvOverlay);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

let installPrompt = null;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("installBtn").hidden = false;
});
$("installBtn").onclick = async () => {
  if (installPrompt) {
    installPrompt.prompt();
    installPrompt = null;
    $("installBtn").hidden = true;
  }
};
window.addEventListener("pagehide", leaveCurrentChannel);

createLanguageOptions();
render();
void updateAppVersion();
migrateLegacyState();
const firstRunSetupRequired = isAndroidTvApp && !state.preferences.languageSetupComplete;
if (firstRunSetupRequired) {
  $("firstRunDialog").showModal();
  $("firstRunUiLanguageChoice").focus?.();
} else {
  refreshStatus();
  if (isAndroidTvApp
    && state.channels[currentChannel]?.id === state.playback.channelId
    && state.playback.videoId
    && state.channels[currentChannel]?.videos.length) {
    playAt(currentChannel, currentVideo);
  } else if (isAndroidTvApp) {
    openTvMenu();
  }
}
