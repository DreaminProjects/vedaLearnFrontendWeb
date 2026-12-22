// Curriculum outline beyond the seeded units + real-life phrasebook packs.
// Units 3-8 are shown locked ("coming soon") until their seed data lands —
// adding a language/unit is data, not new code.
export const UPCOMING_UNITS = [
  { id: 'ne-a1-u3', level: 'A1', order: 3, title: 'Family and people', subtitle: 'Kinship words, this/that, my/your', lessons: [] },
  { id: 'ne-a1-u4', level: 'A1', order: 4, title: 'Food and tea shop', subtitle: 'Ordering, spicy or not, the bill', lessons: [] },
  { id: 'ne-a1-u5', level: 'A1', order: 5, title: 'Getting around', subtitle: 'Bus, taxi, left/right, where is…?', lessons: [] },
  { id: 'ne-a1-u6', level: 'A1', order: 6, title: 'Time and days', subtitle: 'Today/tomorrow, clock, opening hours', lessons: [] },
  { id: 'ne-a1-u7', level: 'A1', order: 7, title: 'Home and daily routine', subtitle: 'I go, I eat, I work — present tense', lessons: [] },
  { id: 'ne-a1-u8', level: 'A1', order: 8, title: 'Market and shopping', subtitle: 'Colours, sizes, kilo/litre, too expensive', lessons: [] },
];

export const LANGUAGES = [
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', available: true },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', available: false },
  { code: 'new', name: 'Nepal Bhasa', nativeName: 'नेपाल भाषा', available: false },
  { code: 'thq', name: 'Tharu', nativeName: 'थारु', available: false },
  { code: 'taj', name: 'Tamang', nativeName: 'तामाङ', available: false },
];

export const PHRASEBOOK = [
  {
    id: 'greetings', title: 'Greetings', icon: '🙏',
    phrases: [
      { devanagari: 'नमस्ते!', roman: 'Namaste!', english: 'Hello! (respectful)' },
      { devanagari: 'तपाईं कस्तो हुनुहुन्छ?', roman: 'Tapai kasto hunuhunchha?', english: 'How are you?' },
      { devanagari: 'म सन्चै छु, धन्यवाद।', roman: 'Ma sanchai chhu, dhanyabad.', english: 'I am fine, thank you.' },
      { devanagari: 'तपाईंको नाम के हो?', roman: 'Tapai ko naam ke ho?', english: 'What is your name?' },
      { devanagari: 'फेरि भेटौंला।', roman: 'Pheri bhetaula.', english: 'See you again.' },
      { devanagari: 'माफ गर्नुहोस्।', roman: 'Maaf garnuhos.', english: 'Excuse me / sorry.' },
    ],
  },
  {
    id: 'market', title: 'Market bargaining', icon: '🛍️',
    phrases: [
      { devanagari: 'यो कति हो?', roman: 'Yo kati ho?', english: 'How much is this?' },
      { devanagari: 'धेरै महँगो भयो।', roman: 'Dherai mahango bhayo.', english: 'That is too expensive.' },
      { devanagari: 'अलि सस्तो गर्नुहोस् न।', roman: 'Ali sasto garnuhos na.', english: 'Please make it a bit cheaper.' },
      { devanagari: 'ठीक छ, दिनुहोस्।', roman: 'Thik chha, dinuhos.', english: 'Okay, please give it to me.' },
      { devanagari: 'एक किलो दिनुहोस्।', roman: 'Ek kilo dinuhos.', english: 'Please give me one kilo.' },
      { devanagari: 'मलाई यो चाहियो।', roman: 'Malai yo chahiyo.', english: 'I want this one.' },
    ],
  },
  {
    id: 'transport', title: 'Bus and taxi', icon: '🚌',
    phrases: [
      { devanagari: 'बस कहाँ जान्छ?', roman: 'Bas kaha janchha?', english: 'Where does this bus go?' },
      { devanagari: 'यहाँ रोक्नुहोस्।', roman: 'Yaha roknuhos.', english: 'Please stop here.' },
      { devanagari: 'भाडा कति हो?', roman: 'Bhada kati ho?', english: 'How much is the fare?' },
      { devanagari: 'बायाँ / दायाँ / सिधा', roman: 'Baya / daya / sidha', english: 'Left / right / straight' },
      { devanagari: 'ट्याक्सी पाइन्छ?', roman: 'Taxi painchha?', english: 'Can I get a taxi?' },
    ],
  },
  {
    id: 'food', title: 'Food and tea shop', icon: '🍵',
    phrases: [
      { devanagari: 'एक कप चिया दिनुहोस्।', roman: 'Ek kap chiya dinuhos.', english: 'Please give me a cup of tea.' },
      { devanagari: 'पिरो नहाल्नुहोस्।', roman: 'Piro nahalnuhos.', english: 'Please do not make it spicy.' },
      { devanagari: 'मलाई भोक लाग्यो।', roman: 'Malai bhok lagyo.', english: 'I am hungry.' },
      { devanagari: 'बिल दिनुहोस्।', roman: 'Bill dinuhos.', english: 'Please give me the bill.' },
      { devanagari: 'खाना मिठो थियो।', roman: 'Khana mitho thiyo.', english: 'The food was delicious.' },
    ],
  },
  {
    id: 'festivals', title: 'Festivals', icon: '🪔',
    phrases: [
      { devanagari: 'दशैंको शुभकामना!', roman: 'Dashain ko shubhakamana!', english: 'Happy Dashain!' },
      { devanagari: 'तिहारको शुभकामना!', roman: 'Tihar ko shubhakamana!', english: 'Happy Tihar!' },
      { devanagari: 'टीका लगाइदिनुहोस्।', roman: 'Tika lagaidinuhos.', english: 'Please put tika on me.' },
    ],
  },
  {
    id: 'emergency', title: 'Emergency', icon: '🆘',
    phrases: [
      { devanagari: 'मलाई सहयोग चाहियो।', roman: 'Malai sahayog chahiyo.', english: 'I need help.' },
      { devanagari: 'अस्पताल कहाँ छ?', roman: 'Aspatal kaha chha?', english: 'Where is the hospital?' },
      { devanagari: 'प्रहरीलाई बोलाउनुहोस्।', roman: 'Prahari lai bolaunuhos.', english: 'Please call the police.' },
      { devanagari: 'म हराएँ।', roman: 'Ma haraen.', english: 'I am lost.' },
    ],
  },
];
