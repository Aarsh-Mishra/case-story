"""Lists the Hindi, Hinglish, and English words used to understand a report.

Each entry matches whole words. `*` matches any ending, so `phas*` covers `phasa` and `phase`.
Write Hindi without nukta or chandrabindu because reports are normalized the same way.
"""

CATEGORY_WORDS = {
    'lift_maintenance': ['lift*', 'elevator*', 'लिफ्ट*'],
    'water_supply': [
        'water', 'paani', 'pani', 'tap', 'taps', 'nal', 'pipe*', 'tank*', 'motor', 'pump*', 'leak*', 'geyser',
        'पानी', 'नल', 'पाइप*', 'टंकी', 'मोटर', 'पंप', 'लीक*',
    ],
    'electrical_lighting': [
        'light*', 'bulb*', 'tubelight*', 'electric*', 'bijli', 'power', 'current', 'switch*', 'wire*', 'wiring',
        'taar', 'spark*', 'short circuit', 'fuse', 'mcb', 'generator', 'inverter', 'fan', 'pankha', 'chingari',
        'लाइट*', 'बल्ब', 'बिजली', 'करंट', 'तार', 'स्विच', 'पंखा', 'चिंगारी', 'स्पार्क*', 'शॉर्ट सर्किट',
    ],
    'cleaning_waste': [
        'clean*', 'garbage', 'trash', 'waste', 'dustbin*', 'kachra', 'kachre', 'kooda', 'safai', 'ganda', 'gandagi',
        'sweep*', 'jhadu', 'smell*', 'badbu', 'drain*', 'sewage', 'sewer*', 'gutter*', 'naali', 'nali', 'toilet*',
        'कचरा', 'कचरे', 'कूडा', 'सफाई', 'गंदा', 'गंदगी', 'झाडू', 'बदबू', 'नाली', 'गटर', 'सीवर', 'डस्टबिन',
    ],
    'general_repair': [
        'door*', 'darwaza', 'darwaze', 'gate*', 'lock*', 'taala', 'latch', 'window*', 'khidki', 'wall*', 'deewar',
        'ceiling*', 'chhat', 'tile*', 'crack*', 'railing*', 'paint*', 'broken', 'repair*', 'toot*', 'tuta', 'tooti',
        'दरवाजा', 'दरवाजे', 'गेट', 'ताला', 'खिडकी', 'दीवार', 'छत', 'टाइल*', 'रेलिंग', 'टूट*', 'मरम्मत',
    ],
}

# Common words that show a report is real speech even when its topic is unfamiliar.
ENGLISH_WORDS = [
    'the', 'is', 'are', 'was', 'not', 'in', 'on', 'at', 'of', 'my', 'our', 'there', 'near', 'has', 'have', 'it',
    'this', 'that', 'since', 'and', 'too', 'very',
]
# Hindi typed in English letters.
HINGLISH_WORDS = [
    'hai', 'hain', 'nahi', 'nahin', 'mein', 'mai', 'ka', 'ki', 'ke', 'ko', 'se', 'aur', 'bahut', 'kharab', 'band',
    'raha', 'rahi', 'rahe', 'gaya', 'gayi', 'gaye', 'ho', 'hua', 'hui', 'kar', 'karo', 'wala', 'paas', 'yahan',
]
COMMON_WORDS = ENGLISH_WORDS + HINGLISH_WORDS + [
    'no', 'please', 'working', 'problem', 'issue', 'help',
    'है', 'हैं', 'नहीं', 'में', 'का', 'की', 'के', 'को', 'से', 'और', 'बहुत', 'खराब', 'बंद', 'रहा', 'रही', 'रहे',
    'गया', 'गई', 'गए', 'हो', 'हुआ', 'हुई', 'हुए', 'पास', 'यहां', 'समस्या', 'मदद',
]

LIFT = CATEGORY_WORDS['lift_maintenance']
WATER = ['water', 'paani', 'pani', 'पानी']
ELECTRICITY = ['bijli', 'light', 'power', 'electricity', 'बिजली', 'लाइट']
STUCK = ['stuck', 'trap*', 'phas*', 'phans*', 'fas', 'fasa', 'fase', 'fasi', 'fans*', 'atak*', 'फस*', 'फंस*', 'अटक*']
PEOPLE = [
    'koi', 'log', 'bach*', 'aadmi', 'aurat', 'uncle', 'aunty', 'mummy', 'papa', 'dadi', 'dada', 'buzurg', 'andar',
    'someone', 'somebody', 'person', 'people', 'man', 'woman', 'lady', 'child*', 'kid*', 'boy', 'girl', 'inside',
    'we', 'hum', 'i am', 'i m', 'main phas*', 'main phans*', 'main lift mein',
    'कोई', 'लोग', 'बच्च*', 'आदमी', 'औरत', 'अंकल', 'आंटी', 'मम्मी', 'पापा', 'दादी', 'दादा', 'बुजुर्ग', 'अंदर', 'हम', 'मैं',
]
NOT_WORKING = [
    'band', 'kharab', 'not working', 'stopped', 'stuck', 'ruk gayi', 'nahi chal*', 'chal nahi*',
    'बंद', 'खराब', 'रुक गई', 'नहीं चल*', 'चल नहीं',
]
MISSING = [
    'no water', 'no power', 'no electricity', 'no light', 'nahi aa*', 'nahin aa*', 'nahi hai', 'nahin hai', 'chali gayi',
    'not coming', 'power cut', 'नहीं आ*', 'नहीं है', 'चली गई',
]

# A rule applies when the report contains a word from every group. The first match wins.
EMERGENCY_RULES = [
    ('Someone may be trapped in a lift', [LIFT, STUCK, PEOPLE]),
    ('There may be a fire', [[
        'fire', 'aag', 'smoke', 'dhua', 'dhuan', 'dhuaan', 'burning', 'आग', 'धुआ', 'धुआं',
    ]]),
    ('Something may be burning', [
        ['wire*', 'wiring', 'taar', 'meter', 'switch*', 'kachra', 'तार', 'मीटर', 'स्विच', 'कचरा'],
        ['jal raha', 'jal rahi', 'jal gaya', 'जल रहा', 'जल रही', 'जल गया'],
    ]),
    ('There may be a gas leak', [['gas', 'lpg', 'गैस'], ['leak*', 'smell*', 'badbu', 'ris*', 'लीक*', 'बदबू', 'रिस*']]),
    ('There may be an electric shock risk', [[
        'spark*', 'chingari', 'short circuit', 'shock', 'current lag*', 'current maar*', 'live wire', 'naked wire',
        'open wire', 'nangi taar', 'khula taar', 'taar khula', 'taar khuli', 'khuli taar',
        'स्पार्क*', 'चिंगारी', 'शॉर्ट सर्किट', 'करंट लग*', 'करंट मार*', 'खुला तार', 'खुली तार', 'नंगा तार',
    ]]),
    ('Someone may be hurt', [['injured', 'unconscious', 'bleeding', 'behosh', 'ghayal', 'khoon', 'बेहोश', 'घायल', 'खून']]),
    ('Part of the building may be falling', [
        ['ceiling*', 'chhat', 'wall*', 'deewar', 'plaster', 'छत', 'दीवार', 'प्लास्टर'],
        ['fall*', 'fell', 'collaps*', 'gir', 'giri', 'gira', 'girne', 'गिर*'],
    ]),
]
URGENT_RULES = [
    ('The lift is not working', [LIFT, NOT_WORKING]),
    ('There is no water', [WATER, MISSING]),
    ('There may be no electricity', [ELECTRICITY, MISSING]),
    ('Water is flooding the area', [[
        'flood*', 'burst', 'overflow*', 'phat gaya', 'phat gayi', 'paani bhar*', 'pani bhar*',
        'फट गया', 'फट गई', 'पानी भर*', 'ओवरफ्लो*',
    ]]),
]

# These phrases sound like an emergency but describe something ordinary.
SAFE_PHRASES = [
    'fire extinguisher*', 'fire alarm*', 'fire exit*', 'fire safety', 'fire drill*', 'smoke detector*', 'smoke alarm*',
    'no fire', 'nahi jal*', 'nahin jal*', 'नहीं जल*', 'paani gir*', 'pani gir*', 'पानी गिर*',
    'wall paint', 'paint is falling', 'deewar ka paint', 'paint gir*', 'दीवार का पेंट',
    'no one is stuck', 'nobody is stuck', 'no one stuck', 'koi nahi phas*', 'koi phasa nahi', 'koi phansa nahi',
    'कोई नहीं फंस*', 'कोई फंसा नहीं',
]

PLACE_WORDS = {
    'Basement': ['basement', 'बेसमेंट'],
    'Parking': ['parking', 'पार्किंग'],
    'Main gate': ['main gate', 'मेन गेट'],
    'Garden': ['garden', 'park', 'गार्डन', 'पार्क'],
    'Terrace': ['terrace', 'chhat par', 'chhat pe', 'छत पर', 'टेरेस'],
    'Lobby': ['lobby', 'लॉबी'],
    'Stairs': ['stair*', 'seedhi*', 'sidhi*', 'सीढी*', 'सीढिय*'],
    'Corridor': ['corridor', 'passage', 'कॉरिडोर'],
    'Clubhouse': ['clubhouse', 'club house', 'क्लब हाउस'],
    'Playground': ['playground', 'play area'],
}
PRIVATE_PLACE_WORDS = [
    'flat', 'apartment', 'my house', 'my home', 'my kitchen', 'my bathroom', 'mere ghar', 'hamare ghar', 'ghar mein',
    'फ्लैट', 'मेरे घर', 'हमारे घर', 'घर में',
]

BUILDING_WORDS = {
    'block': 'Block', 'wing': 'Wing', 'tower': 'Tower', 'building': 'Building',
    'ब्लॉक': 'Block', 'विंग': 'Wing', 'टावर': 'Tower', 'बिल्डिंग': 'Building',
}
HINDI_LETTERS = {'ए': 'A', 'बी': 'B', 'सी': 'C', 'डी': 'D', 'ई': 'E', 'एफ': 'F', 'जी': 'G', 'एच': 'H'}
FLOOR_WORDS = ['floor', 'manzil', 'mala', 'फ्लोर', 'मंजिल', 'माला']
FLOOR_NUMBERS = {
    'ground': 0, 'first': 1, 'second': 2, 'third': 3, 'fourth': 4, 'fifth': 5, 'sixth': 6,
    'pehli': 1, 'pehla': 1, 'pehle': 1, 'doosri': 2, 'dusri': 2, 'doosre': 2, 'dusre': 2, 'teesri': 3, 'tisri': 3,
    'teesre': 3, 'tisre': 3, 'chauthi': 4, 'chauthe': 4, 'paanchvi': 5, 'panchvi': 5,
    'ग्राउंड': 0, 'पहली': 1, 'पहले': 1, 'दूसरी': 2, 'दूसरे': 2, 'तीसरी': 3, 'तीसरे': 3, 'चौथी': 4, 'पांचवी': 5,
}
DAY_NUMBERS = {
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7,
    'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'chaar': 4, 'paanch': 5, 'panch': 5, 'chhe': 6, 'saat': 7,
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'छह': 6, 'सात': 7,
}

# Short answers used while Mitra is asking a question.
AGREE_WORDS = [
    'yes', 'yeah', 'yep', 'ok', 'okay', 'sure', 'correct', 'right', 'haan', 'han', 'haa', 'ha', 'ji', 'sahi', 'theek', 'thik', 'bilkul',
    'हां', 'हा', 'जी', 'सही', 'ठीक', 'बिल्कुल', 'ओके', 'यस',
]
YES_WORDS = AGREE_WORDS + ['send', 'same', 'bhej*', 'wahi', 'भेज*', 'वही']
NO_WORDS = [
    'no', 'nope', 'not', 'wrong', 'different', 'change', 'nahi', 'nahin', 'galat', 'alag', 'mat',
    'नहीं', 'ना', 'गलत', 'अलग', 'मत', 'नो',
]
DIFFERENT_WORDS = ['different', 'another', 'not the same', 'not same', 'alag', 'dusra', 'dusri', 'doosra', 'doosri', 'अलग', 'दूसरा', 'दूसरी']
# These words only complete an answer, as in "bhej do" or "send it".
ANSWER_ENDINGS = ['do', 'karo', 'kar', 'it', 'please', 'dijiye', 'दो', 'करो', 'कर', 'दीजिए', 'प्लीज']
UNKNOWN_WORDS = ['dont know', 'don t know', 'not sure', 'skip', 'pata nahi', 'nahi pata', 'maloom nahi', 'पता नहीं', 'नहीं पता', 'मालूम नहीं']
CANCEL_WORDS = ['cancel', 'forget it', 'stop it', 'rehne do', 'rahne do', 'chhodo', 'chodo', 'कैंसल', 'रहने दो', 'छोडो', 'cancel karo']

# Words used while a worker or resident talks about an existing issue.
FINISHED_WORDS = [
    'done', 'fixed', 'finished', 'complete*', 'replaced', 'repaired', 'working now', 'ho gaya', 'ho gya', 'ho gayi', 'badal di*',
    'theek kar*', 'thik kar*', 'kar diya', 'theek hai', 'aa raha hai',
    'हो गया', 'हो गई', 'बदल दि*', 'बदल दी', 'ठीक कर*', 'कर दिया', 'ठीक है', 'आ रहा है', 'पूरा',
]
STILL_BROKEN_WORDS = ['still', 'again', 'abhi bhi', 'phir se kharab', 'thoda', 'अभी भी', 'फिर से खराब', 'थोडा']
ASK_WORDS = ['ask', 'poochh*', 'pooch*', 'puch*', 'पूछ*']
DOUBT_WORDS = ['lie', 'lying', 'false', 'jhooth', 'jhoot', 'jhuth', 'झूठ', 'झूठे']
QUESTION_WORDS = ASK_WORDS + [
    'which', 'where', 'when', 'kaunsa', 'kaunsi', 'kaun sa', 'kahan', 'kab',
    'कौन सा', 'कौनसा', 'कौन सी', 'कहां', 'कब',
]
NEXT_WORDS = ['next', 'skip', 'later', 'agla', 'agli', 'aage', 'baad mein', 'अगला', 'अगली', 'आगे', 'बाद में', 'नेक्स्ट']
REPEAT_WORDS = ['repeat', 'say again', 'phir se bol*', 'dobara', 'kya kaha', 'फिर से बोल*', 'दोबारा', 'क्या कहा']
STOP_WORDS = ['stop', 'bye', 'bas', 'band karo', 'बस', 'बंद करो', 'स्टॉप']

# A translation may write these words as digits.
NUMBER_WORDS = [
    'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'first', 'second', 'third', 'fourth', 'fifth',
    'ek', 'do', 'teen', 'char', 'chaar', 'paanch', 'chhe', 'saat', 'aath', 'nau', 'das', 'pehli', 'doosri', 'dusri', 'teesri',
    'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ', 'दस', 'पहली', 'दूसरी', 'तीसरी',
]

ALL_GOOD_WORDS = [
    'no problem', 'koi dikkat nahi', 'koi problem nahi', 'ab dikkat nahi', 'कोई दिक्कत नहीं', 'कोई समस्या नहीं', 'कोई प्रॉब्लम नहीं',
]
# These words turn a yes into something less certain, as in "haan lekin pressure kam hai".
CONDITION_WORDS = [
    'but', 'only', 'was', 'lekin', 'par', 'magar', 'phir', 'fir', 'kam', 'sirf', 'tha', 'thi', 'band', 'kharab',
    'लेकिन', 'पर', 'मगर', 'फिर', 'कम', 'सिर्फ', 'था', 'थी', 'बंद', 'खराब',
]
