/* ============================================================
   Exam bank — Book Vision 1, Lessons 1–4
   ------------------------------------------------------------
   Every paper is self-contained. Question types:
   mcq  · multiple choice
   tf   · true / false
   fill · fill in the blank (one point per blank)
   image· picture-based multiple choice
   desc · descriptive / written response (teacher-review, no auto point)
   ============================================================ */
(function () {
  'use strict';

  function mcq(prompt, options, answer, explain) {
    return { type: 'mcq', prompt: prompt, options: options, answer: answer, explain: explain };
  }

  function tf(prompt, answer, explain) {
    return { type: 'tf', prompt: prompt, answer: answer, explain: explain };
  }

  function fill(prompt, blanks, explain) {
    return {
      type: 'fill',
      prompt: prompt,
      blanks: blanks.map(function (blank) {
        return Array.isArray(blank) ? blank : [blank];
      }),
      explain: explain
    };
  }

  function pic(prompt, items, answer, explain, caption) {
    return {
      type: 'image',
      prompt: prompt,
      figure: { items: items, caption: caption || '' },
      options: items.map(function (item, index) {
        return String.fromCharCode(65 + index) + ' · ' + item.n;
      }),
      answer: answer,
      explain: explain
    };
  }

  function desc(prompt, model) {
    return { type: 'desc', prompt: prompt, model: model };
  }

  /* Listening items reuse the other constructors and add a script. */
  function listen(question, script) {
    question.audio = script;
    return question;
  }

  var SKILLS = {
    conversation: {
      name: 'Conversation',
      fa: 'گفتگو',
      icon: '💬',
      accent: '#36f1cd',
      blurb: 'Understand the dialogue, its setting, and what the speakers plan to do.',
      blurbFa: 'گفت‌وگو، موقعیت آن و برنامهٔ گویندگان را درک کنید.'
    },
    words: {
      name: 'Words & Expressions',
      fa: 'واژه‌ها و عبارت‌ها',
      icon: '📚',
      accent: '#8b5cff',
      blurb: 'Check meaning, word families, collocations, and new words in context.',
      blurbFa: 'معنی، خانوادهٔ واژه، همنشینی‌ها و واژه‌های تازه را در جمله بررسی کنید.'
    },
    reading: {
      name: 'Reading',
      fa: 'خواندن و درک مطلب',
      icon: '📖',
      accent: '#ff5ca8',
      blurb: 'Main idea, details, inference, and vocabulary from the lesson text.',
      blurbFa: 'ایدهٔ اصلی، جزئیات، استنباط و واژه‌های متن درس.'
    },
    grammar: {
      name: 'Grammar',
      fa: 'دستور زبان',
      icon: '🧩',
      accent: '#ffd166',
      blurb: 'Form, meaning, and accuracy with the lesson’s key structure.',
      blurbFa: 'شکل، معنی و دقت در ساختار کلیدی درس.'
    },
    listening: {
      name: 'Listening & Speaking',
      fa: 'شنیدن و صحبت کردن',
      icon: '🎧',
      accent: '#6cc7ff',
      blurb: 'Hear a short script, then answer questions about plans, details, or obligations.',
      blurbFa: 'یک متن کوتاه را بشنوید و به پرسش‌ها دربارهٔ برنامه‌ها، جزئیات یا وظایف پاسخ دهید.'
    },
    pronunciation: {
      name: 'Pronunciation',
      fa: 'تلفظ',
      icon: '🔊',
      accent: '#ff9a76',
      blurb: 'Intonation, stress, and the sound patterns that change meaning.',
      blurbFa: 'آهنگ، تکیه و الگوهای صوتی که معنی را تغییر می‌دهند.'
    },
    writing: {
      name: 'Writing',
      fa: 'نوشتن',
      icon: '✍️',
      accent: '#9dffb0',
      blurb: 'Sentence building, word forms, punctuation, and a short guided response.',
      blurbFa: 'جمله‌سازی، شکل واژه، نشانه‌گذاری و یک پاسخ کوتاه هدایت‌شده.'
    }
  };

  var EXAMS = [
    /* ==========================================================
       LESSON 01 · SAVING NATURE
       ========================================================== */
    {
      id: 'l1-conversation',
      type: 'lesson',
      lesson: 1,
      skill: 'conversation',
      minutes: 6,
      focus: 'Museum dialogue · cheetah facts · museum plans',
      focusFa: 'گفت‌وگوی موزه · دانستنی‌های یوزپلنگ · برنامه‌های موزه',
      items: [
        mcq('Where does the conversation take place?', [
          'In a museum of nature and wildlife',
          'In a zoo',
          'In a school library'
        ], 0, 'Maryam is visiting the Museum of Nature and Wildlife.'),
        tf('Maryam first thinks the animal is a cheetah.', false, 'She first asks if it is a leopard. Mr. Razavi says it is a cheetah.'),
        fill('Mr. Razavi says the animal is an Iranian ___, an endangered animal.', [['cheetah']], 'The animal is an Iranian cheetah.'),
        mcq('About how many Iranian cheetahs are alive?', [
          'About 70',
          'About 700',
          'About 7,000'
        ], 0, 'Maryam says she heard around 70 of them are alive.'),
        desc('What are the museum’s plans to help the cheetahs? Write two plans.', 'They are going to protect the cheetahs’ homes, make movies about their life, and teach people how to take more care of them.')
      ]
    },
    {
      id: 'l1-words',
      type: 'lesson',
      lesson: 1,
      skill: 'words',
      minutes: 6,
      focus: 'Endangered wildlife · word families · opposites',
      focusFa: 'حیات وحش در خطر · خانوادهٔ واژه · متضادها',
      items: [
        mcq('What does “endangered” mean?', [
          'In danger of disappearing forever',
          'Living in a forest',
          'Very fast and strong'
        ], 0, 'Endangered animals are in danger of disappearing forever.'),
        fill('The opposite of “increase” is ___.', [['decrease']], 'Increase ↔ decrease.'),
        tf('“A few” means almost none.', false, '“A few” means a small number. “Few” can suggest almost none.'),
        pic('Which animal is the fastest land animal?', [
          { e: '🐆', n: 'cheetah' },
          { e: '🐢', n: 'turtle' },
          { e: '🐘', n: 'elephant' }
        ], 0, 'The cheetah is the fastest land animal.', 'Look at the three animals and choose the fastest one.'),
        desc('Use “protect” and “future” in one sentence about nature.', 'We must protect wildlife so that future generations can see these animals.')
      ]
    },
    {
      id: 'l1-reading',
      type: 'lesson',
      lesson: 1,
      skill: 'reading',
      minutes: 7,
      focus: 'Endangered Animals · causes · cheetah habitat',
      focusFa: 'حیوانات در معرض خطر · علت‌ها · زیستگاه یوزپلنگ',
      items: [
        mcq('Which animal is NOT mentioned as endangered in the reading?', [
          'Horse',
          'Panda',
          'Whale'
        ], 0, 'The text mentions whales, pandas, tigers and Asian elephants, but not horses.'),
        tf('The Iranian cheetah lives in forests.', false, 'Its natural home is the plain.'),
        fill('People need more places, so they ___ the natural homes of animals.', [['destroy']], 'People destroy the animals’ natural homes.'),
        mcq('In the last paragraph, “in this way” refers to…', [
          'Families, students and hunters changing their behavior',
          'Cutting down trees',
          'Building more roads'
        ], 0, 'It refers to people paying attention and taking care of wildlife.'),
        desc('Why is the Iranian cheetah in danger? Write one reason.', 'People destroy its natural home, and only about 70 cheetahs are alive.')
      ]
    },
    {
      id: 'l1-grammar',
      type: 'lesson',
      lesson: 1,
      skill: 'grammar',
      minutes: 7,
      focus: 'Simple future · will / won’t · be going to',
      focusFa: 'آیندهٔ ساده · will / won’t · be going to',
      items: [
        mcq('She ___ visit Shiraz tomorrow.', [
          'will',
          'is',
          'does'
        ], 0, 'Use will + base verb for the future: She will visit Shiraz tomorrow.'),
        fill('They ___ (not / play) football tomorrow.', [['won’t play', 'will not play']], 'The negative of will is will not / won’t.'),
        tf('After “will”, the main verb takes -s for he, she and it.', false, 'Will is followed by the base verb: He will go.'),
        mcq('Look at those clouds! It ___ rain.', [
          'is going to',
          'will',
          'are going to'
        ], 0, 'We use be going to for a prediction based on evidence we can see now.'),
        desc('Write a prediction about the future of wildlife. Use “will” or “won’t”.', 'If we protect their homes, the number of cheetahs will increase. / If we destroy forests, many animals will die out.')
      ]
    },
    {
      id: 'l1-listening',
      type: 'lesson',
      lesson: 1,
      skill: 'listening',
      minutes: 7,
      focus: 'Weekend plans · waterfall · desert trip',
      focusFa: 'برنامه‌های آخر هفته · آبشار · سفر به کویر',
      items: [
        listen(mcq('Listen: What is Alice going to visit?', [
          'A waterfall',
          'A museum',
          'A desert'
        ], 0, 'Alice says, “I’m going to visit the waterfall.”'), 'I’m going to visit the waterfall. Tomorrow I will take photos.'),
        listen(tf('Alice will take photos tomorrow.', true, 'She says, “Tomorrow I will take photos.”'), 'I’m going to visit the waterfall. Tomorrow I will take photos.'),
        listen(fill('Shahab is going to drive to the ___.', [['desert']], 'Shahab says, “I’m going to drive to the desert.”'), 'I’m going to drive to the desert. My family will come on Friday.'),
        mcq('Which question asks about plans?', [
          'What are you going to do this weekend?',
          'What did you do last weekend?',
          'Where are you from?'
        ], 0, '“Be going to” asks about a plan for the future.'),
        desc('Answer the question: What are you going to do this weekend? Use “I am going to…”.', 'I am going to visit my relatives and study English.')
      ]
    },
    {
      id: 'l1-pronunciation',
      type: 'lesson',
      lesson: 1,
      skill: 'pronunciation',
      minutes: 6,
      focus: 'Falling intonation · statements · wh-questions',
      focusFa: 'آهنگ نزولی · جمله‌های خبری · پرسش‌های wh',
      items: [
        mcq('Wh-questions usually end with…', [
          'Falling intonation ↘',
          'Rising intonation ↗',
          'No intonation'
        ], 0, 'Wh-questions ask for new information, so the voice usually falls.'),
        tf('“Where are you going to go?” ends with rising intonation.', false, 'It is a Wh-question, so it usually falls ↘.'),
        mcq('Which sentence ends with falling intonation?', [
          'What does your brother do?',
          'Is it big?',
          'Are you ready?'
        ], 0, 'The Wh-question asks for new information and falls ↘.'),
        fill('At the end of a statement that gives new information, the voice ___.', [['falls', 'goes down']], 'Statements that give new information usually fall ↘.'),
        desc('Mark the intonation with ↗ or ↘: (1) Are you going to Bam? (2) I am going to Bam.', '(1) ↗  (2) ↘')
      ]
    },
    {
      id: 'l1-writing',
      type: 'lesson',
      lesson: 1,
      skill: 'writing',
      minutes: 6,
      focus: 'Nouns · plurals · proper nouns · articles',
      focusFa: 'اسم‌ها · جمع · اسم خاص · حرف تعریف',
      items: [
        mcq('Which word is a proper noun?', [
          'Damavand',
          'bear',
          'tree'
        ], 0, 'Damavand is the name of a specific place, so it is a proper noun.'),
        fill('Plural of “wolf”: ___.', [['wolves']], 'Words ending in -f often change to -ves: wolf → wolves.'),
        fill('Plural of “child”: ___.', [['children']], 'Child has an irregular plural: children.'),
        tf('We use “an” before consonant sounds.', false, 'We use “an” before vowel sounds: an elephant, an ear.'),
        desc('Write two sentences about nature. Include one common noun and one proper noun.', 'Iran has many beautiful forests. The cheetah lives on a wide plain.')
      ]
    },

    /* ==========================================================
       LESSON 02 · WONDERS OF CREATION
       ========================================================== */
    {
      id: 'l2-conversation',
      type: 'lesson',
      lesson: 2,
      skill: 'conversation',
      minutes: 6,
      focus: 'Observatory visit · planets · telescopes',
      focusFa: 'بازدید رصدخانه · سیاره‌ها · تلسکوپ‌ها',
      items: [
        mcq('Where is Alireza?', [
          'At an observatory',
          'At a museum',
          'At school'
        ], 0, 'Alireza is visiting an observatory and talking to Ms. Tabesh.'),
        fill('Jupiter is the ___ planet.', [['largest', 'biggest']], 'Ms. Tabesh says Jupiter is the largest planet.'),
        tf('We can see Uranus and Neptune without a telescope.', false, 'They can be seen only with powerful telescopes.'),
        mcq('Which planet has more than sixty moons?', [
          'Jupiter',
          'Mars',
          'Saturn'
        ], 0, 'Ms. Tabesh says Jupiter has more than sixty moons.'),
        desc('How are the planets different? Write two ways.', 'They have different colors, sizes and orbits. Some are rocky, some have rings, and some have moons.')
      ]
    },
    {
      id: 'l2-words',
      type: 'lesson',
      lesson: 2,
      skill: 'words',
      minutes: 6,
      focus: 'Blood · body words · health vocabulary',
      focusFa: 'خون · واژه‌های بدن · واژگان سلامت',
      items: [
        mcq('“Plasma” is…', [
          'The clear yellow liquid part of blood',
          'A red blood cell',
          'A planet with rings'
        ], 0, 'Plasma is the clear, yellow liquid part of blood.'),
        fill('The heart ___ blood around the body.', [['pumps']], 'The heart pumps blood around the body.'),
        tf('A “microbe” is a very large animal.', false, 'A microbe is a tiny living thing that can cause illness.'),
        pic('Which picture shows a liquid?', [
          { e: '💧', n: 'water' },
          { e: '🪨', n: 'a rock' },
          { e: '🪵', n: 'a piece of wood' }
        ], 0, 'Water is a liquid. A rock and a piece of wood are solids.', 'Choose the picture that matches the word “liquid”.'),
        desc('Use “healthy” and “exercise” in one sentence.', 'Daily exercise keeps our body healthy.')
      ]
    },
    {
      id: 'l2-reading',
      type: 'lesson',
      lesson: 2,
      skill: 'reading',
      minutes: 7,
      focus: 'A Wonderful Liquid · plasma · blood cells',
      focusFa: 'یک مایع شگفت‌انگیز · پلاسما · سلول‌های خون',
      items: [
        mcq('More than half of blood is…', [
          'Plasma',
          'Red cells',
          'White cells'
        ], 0, 'The text says more than half of blood is plasma.'),
        tf('Red blood cells are bigger than white blood cells.', false, 'White cells are bigger than red cells.'),
        fill('Red cells carry ___ around the body.', [['oxygen']], 'Red cells carry oxygen and collect carbon dioxide.'),
        mcq('What do white cells do?', [
          'They defend the body against microbes',
          'They carry oxygen',
          'They make plasma'
        ], 0, 'White cells defend the body against microbes.'),
        desc('How can we thank Allah for our body? Write two ways.', 'We can eat healthy food, do daily exercise, and donate blood to people who need it.')
      ]
    },
    {
      id: 'l2-grammar',
      type: 'lesson',
      lesson: 2,
      skill: 'grammar',
      minutes: 7,
      focus: 'Adjectives · comparative · superlative · as … as',
      focusFa: 'صفت‌ها · برتر · برترین · as … as',
      items: [
        mcq('Jupiter is ___ than Mars.', [
          'bigger',
          'biggest',
          'more big'
        ], 0, 'Big is a short adjective: big → bigger → the biggest.'),
        fill('This is the ___ (difficult) problem in the book.', [['most difficult']], 'Difficult is a long adjective: the most difficult.'),
        tf('“More taller” is the correct comparative form.', false, 'Use only one form: taller, not more taller.'),
        mcq('Sara is as kind ___ Neda.', [
          'as',
          'than',
          'most'
        ], 0, 'The equal form is as + adjective + as.'),
        desc('Compare two animals. Use one comparative adjective.', 'A cheetah is faster than a leopard. / An elephant is bigger than a horse.')
      ]
    },
    {
      id: 'l2-listening',
      type: 'lesson',
      lesson: 2,
      skill: 'listening',
      minutes: 7,
      focus: 'Describing clothes · hobbies · detail questions',
      focusFa: 'توصیف لباس · سرگرمی‌ها · پرسش‌های جزئیات',
      items: [
        listen(mcq('Listen: What did she buy?', [
          'A red dress',
          'A blue shirt',
          'A pair of shoes'
        ], 0, 'She says, “I bought a red dress.”'), 'I bought a red dress. It was long and beautiful.'),
        listen(tf('The dress was short and old.', false, 'The dress was long and beautiful.'), 'I bought a red dress. It was long and beautiful.'),
        listen(mcq('Listen: What does she like?', [
          'Cooking',
          'Swimming',
          'Reading'
        ], 0, 'She says, “I like cooking.”'), 'I like cooking. Cooking is interesting and easy.'),
        mcq('Which question asks about color?', [
          'What color is it?',
          'How was it?',
          'Was it modern?'
        ], 0, '“What color…?” asks about color.'),
        desc('Describe your best friend with two adjectives.', 'My best friend is kind and helpful. She is tall and young.')
      ]
    },
    {
      id: 'l2-pronunciation',
      type: 'lesson',
      lesson: 2,
      skill: 'pronunciation',
      minutes: 6,
      focus: 'Rising intonation · yes/no questions · wh-questions',
      focusFa: 'آهنگ صعودی · پرسش‌های بله/خیر · پرسش‌های wh',
      items: [
        mcq('Yes/No questions usually end with…', [
          'Rising intonation ↗',
          'Falling intonation ↘',
          'A pause'
        ], 0, 'Yes/No questions check information, so the voice usually rises ↗.'),
        tf('“How was your trip?” ends with rising intonation.', false, 'It is a Wh-question, so it usually falls ↘.'),
        mcq('Which question ends with rising intonation?', [
          'Is this your new car?',
          'What is your name?',
          'I went to Japan.'
        ], 0, '“Is this your new car?” is a yes/no question, so it rises ↗.'),
        fill('In a Wh-question that asks for new information, the voice ___ at the end.', [['falls', 'goes down']], 'Wh-questions usually fall ↘.'),
        desc('Mark ↗ or ↘: (1) Was the book interesting? (2) It was very interesting.', '(1) ↗  (2) ↘')
      ]
    },
    {
      id: 'l2-writing',
      type: 'lesson',
      lesson: 2,
      skill: 'writing',
      minutes: 6,
      focus: 'Adjective order · spelling · comparison forms',
      focusFa: 'ترتیب صفت · املا · شکل‌های مقایسه',
      items: [
        mcq('Choose the correct adjective order.', [
          'A beautiful big old red Iranian wooden table',
          'A big beautiful red old Iranian wooden table',
          'A red beautiful big old Iranian wooden table'
        ], 0, 'The usual order is opinion → size → age → color → nationality → material.'),
        fill('The adjective form of “cloud” is ___.', [['cloudy']], 'Cloud → cloudy.'),
        fill('The comparative form of “hot” is ___.', [['hotter']], 'Double the final consonant: hot → hotter.'),
        tf('Adjectives take -s before plural nouns.', false, 'Adjectives do not change: red cells, not reds cells.'),
        desc('Describe your best friend with three adjectives and one comparison.', 'My best friend is kind, tall and young. She is taller than me.')
      ]
    },

    /* ==========================================================
       LESSON 03 · THE VALUE OF KNOWLEDGE
       ========================================================== */
    {
      id: 'l3-conversation',
      type: 'lesson',
      lesson: 3,
      skill: 'conversation',
      minutes: 6,
      focus: 'Library dialogue · Iranian scientists · discoveries',
      focusFa: 'گفت‌وگوی کتابخانه · دانشمندان ایرانی · اکتشافات',
      items: [
        mcq('Where were Roya and Mahsa?', [
          'In the library',
          'In the laboratory',
          'At the observatory'
        ], 0, 'Roya and Mahsa were leaving the library.'),
        fill('Mahsa was reading about famous Iranian ___.', [['scientists']], 'She was reading a book about famous Iranian scientists.'),
        tf('Razi taught medicine while he was working in Ray Hospital.', true, 'Mahsa gives this example in the conversation.'),
        mcq('Toosi built Maragheh Observatory when he was…', [
          'Studying the planets',
          'Teaching medicine',
          'Travelling to Ray'
        ], 0, 'He built it when he was studying the planets.'),
        desc('What does “Believe me!” mean?', 'It means “I am telling you the truth.”')
      ]
    },
    {
      id: 'l3-words',
      type: 'lesson',
      lesson: 3,
      skill: 'words',
      minutes: 6,
      focus: 'Scientists · inventions · success vocabulary',
      focusFa: 'دانشمندان · اختراعات · واژگان موفقیت',
      items: [
        mcq('“Quit” means…', [
          'Stop doing something',
          'Start something new',
          'Win a prize'
        ], 0, 'Quit means to stop doing something.'),
        fill('Edison ___ the first light bulb.', [['invented']], 'Edison invented the first light bulb.'),
        tf('“Research” is countable and takes -s in the plural.', false, 'In this lesson, research is uncountable: a lot of research.'),
        pic('Which object did Edison invent?', [
          { e: '💡', n: 'the light bulb' },
          { e: '✈️', n: 'the airplane' },
          { e: '📷', n: 'the camera' }
        ], 0, 'Edison invented the first light bulb.', 'Look at the pictures and choose Edison’s invention.'),
        desc('Use “success” and “hard work” in one sentence.', 'Success comes from hard work and belief in yourself.')
      ]
    },
    {
      id: 'l3-reading',
      type: 'lesson',
      lesson: 3,
      skill: 'reading',
      minutes: 7,
      focus: 'No Pain No Gain · Edison · key to success',
      focusFa: 'نابرده رنج گنج میسر نمی‌شود · ادیسون · کلید موفقیت',
      items: [
        mcq('Where did Edison learn science?', [
          'In the library',
          'At school',
          'In a laboratory'
        ], 0, 'He did not attend school; he learned science by reading books in the library.'),
        tf('Edison lost his hearing at the age of 12.', true, 'The text says he lost his hearing at the age of 12.'),
        fill('Edison had more than ___ inventions.', [['1,000', '1000', 'one thousand']], 'He had more than 1,000 inventions.'),
        mcq('What is the key to success according to the reading?', [
          'Hard work and belief in yourself',
          'Money and luck',
          'A good school'
        ], 0, 'The text says the key is hard work and belief in themselves.'),
        desc('Why did Edison never give up?', 'He was interested in science, worked hard, and believed in himself. He said he never quit until he got what he was after.')
      ]
    },
    {
      id: 'l3-grammar',
      type: 'lesson',
      lesson: 3,
      skill: 'grammar',
      minutes: 7,
      focus: 'Past progressive · when / while · self pronouns',
      focusFa: 'گذشتهٔ استمراری · when / while · ضمایر تأکیدی',
      items: [
        mcq('They ___ working when the teacher came in.', [
          'were',
          'was',
          'are'
        ], 0, 'They takes were: They were working.'),
        fill('I ___ (read) a book when he called.', [['was reading']], 'I takes was: I was reading.'),
        tf('After “was/were” we use the base verb without -ing.', false, 'Past progressive = was/were + verb-ing.'),
        mcq('She did the experiment ___.', [
          'herself',
          'himself',
          'themselves'
        ], 0, 'The self pronoun must match the subject: she → herself.'),
        desc('Write one sentence with “while” and the past progressive.', 'While I was walking home, it started to rain.')
      ]
    },
    {
      id: 'l3-listening',
      type: 'lesson',
      lesson: 3,
      skill: 'listening',
      minutes: 7,
      focus: 'Narrating a story · interrupted actions',
      focusFa: 'روایت داستان · کنش‌های قطع‌شده',
      items: [
        listen(mcq('Listen: What was Leila doing when a motorbike hit her?', [
          'Crossing the street',
          'Reading a book',
          'Waiting for a bus'
        ], 0, 'Leila was crossing the street when the motorbike hit her.'), 'Leila was crossing the street when a motorbike hit her. The driver stopped and called an ambulance.'),
        listen(tf('The driver drove away after the accident.', false, 'The driver stopped and called an ambulance.'), 'Leila was crossing the street when a motorbike hit her. The driver stopped and called an ambulance.'),
        listen(mcq('Listen: What was Amir reading?', [
          'Parvin Etesami’s Divan',
          'A science book',
          'A newspaper'
        ], 0, 'Amir was reading Parvin Etesami’s Divan.'), 'Amir was reading Parvin Etesami’s Divan when his friend called. He was enjoying the poems, so he did not answer.'),
        mcq('Which tense tells the background of a story?', [
          'Past progressive',
          'Simple present',
          'Future'
        ], 0, 'The past progressive describes the background or longer action.'),
        desc('What were you doing yesterday at 8 o’clock? Answer in one sentence.', 'At 8 o’clock yesterday, I was doing my homework.')
      ]
    },
    {
      id: 'l3-pronunciation',
      type: 'lesson',
      lesson: 3,
      skill: 'pronunciation',
      minutes: 6,
      focus: 'Emphatic stress · changing meaning',
      focusFa: 'تکیهٔ تأکیدی · تغییر معنی',
      items: [
        mcq('In “Mina’s dress is white,” stress on “white” answers…', [
          'What color is it?',
          'Whose dress is it?',
          'What is it?'
        ], 0, 'Stress on the color answers a question about color.'),
        tf('Emphatic stress can change the meaning of a sentence.', true, 'The stressed word tells the listener which information is important.'),
        mcq('“No, his car is white.” Which word is stressed?', [
          'white',
          'car',
          'his'
        ], 0, 'The contrast is about the color, so “white” is stressed.'),
        fill('To emphasize a word, we say it more ___.', [['strongly', 'loudly', 'clearly']], 'Emphatic stress is stronger, longer, and often higher.'),
        desc('Which word would you stress to answer “Whose dress is white?”', 'Mina’s — “Mina’s dress is white.”')
      ]
    },
    {
      id: 'l3-writing',
      type: 'lesson',
      lesson: 3,
      skill: 'writing',
      minutes: 6,
      focus: 'Action and state verbs · simple vs continuous',
      focusFa: 'فعل کنشی و حالتی · ساده در برابر استمراری',
      items: [
        mcq('Which is a state verb?', [
          'know',
          'run',
          'build'
        ], 0, 'Know expresses a thought or state, not an action.'),
        fill('State verbs usually do not take the ___ form.', [['continuous', '-ing', 'progressive']], 'We say “I know”, not “I am knowing”.'),
        tf('“I am knowing him” is correct English.', false, 'Use the simple present: I know him.'),
        mcq('Choose the correct sentence.', [
          'I want to go.',
          'I am wanting to go.',
          'I wanting to go.'
        ], 0, 'Want is a state verb, so use the simple present.'),
        desc('Write three sentences about a past experience. Use one action verb and one state verb.', 'Yesterday I visited my grandmother. I wanted to help her. We cooked dinner together and felt happy.')
      ]
    },

    /* ==========================================================
       LESSON 04 · TRAVEL IN THE EARTH
       ========================================================== */
    {
      id: 'l4-conversation',
      type: 'lesson',
      lesson: 4,
      skill: 'conversation',
      minutes: 6,
      focus: 'Travel agency · destinations · Iran’s attractions',
      focusFa: 'آژانس مسافرتی · مقصدها · جاذبه‌های ایران',
      items: [
        mcq('Where is Diego from?', [
          'Spain',
          'Italy',
          'Iran'
        ], 0, 'Diego is a Spanish tourist in Madrid.'),
        fill('Carlos Sabato is a travel ___.', [['agent']], 'Carlos is a travel agent in Madrid.'),
        tf('China is famous for the Great Wall.', true, 'Carlos says China is famous for the Great Wall.'),
        mcq('Which country does Carlos suggest?', [
          'Iran',
          'India',
          'China'
        ], 0, 'Carlos says, “Probably Iran is the best choice.”'),
        desc('Why is Iran a good choice for Diego? Write two reasons.', 'Iran is a four-season country with historical sites, amazing nature, and hospitable people.')
      ]
    },
    {
      id: 'l4-words',
      type: 'lesson',
      lesson: 4,
      skill: 'words',
      minutes: 6,
      focus: 'Travel documents · tourism · culture',
      focusFa: 'مدارک سفر · گردشگری · فرهنگ',
      items: [
        mcq('“Domestic tourists” travel…', [
          'In their own country',
          'Abroad',
          'Only by plane'
        ], 0, 'Domestic tourism happens inside one’s own country.'),
        fill('You need a ___ to travel abroad.', [['passport']], 'A passport is an official document for travelling abroad.'),
        tf('“Destination” means the place you are travelling to.', true, 'Destination = the place you are travelling to.'),
        pic('Which item do you need to enter another country?', [
          { e: '🛂', n: 'a passport' },
          { e: '🎫', n: 'a ticket' },
          { e: '🗺️', n: 'a map' }
        ], 0, 'You need a passport (and often a visa) to enter another country.', 'Choose the travel document.'),
        desc('Use “hospitable” and “tourist” in one sentence.', 'Iranian people are hospitable to every tourist.')
      ]
    },
    {
      id: 'l4-reading',
      type: 'lesson',
      lesson: 4,
      skill: 'reading',
      minutes: 7,
      focus: 'Iran: A True Paradise · continents · tourism',
      focusFa: 'ایران: بهشتی واقعی · قاره‌ها · گردشگری',
      items: [
        mcq('Which country is a four-season country?', [
          'Iran',
          'Brazil',
          'Egypt'
        ], 0, 'The text says Iran is a four-season country.'),
        tf('Peru and Chile are famous for their ancient history and amazing nature.', true, 'The text says this about Brazil, Peru and Chile.'),
        fill('Egypt is famous for its wonderful ___.', [['pyramids']], 'Egypt is famous for its pyramids.'),
        mcq('In which continent are Brazil, Peru and Chile?', [
          'South America',
          'Asia',
          'Europe'
        ], 0, 'They are in South America.'),
        desc('Why is Iran a true paradise for tourists? Write two reasons.', 'It has four seasons, historical sites, amazing nature, holy shrines, and hospitable people.')
      ]
    },
    {
      id: 'l4-grammar',
      type: 'lesson',
      lesson: 4,
      skill: 'grammar',
      minutes: 7,
      focus: 'Modals · prepositions of time and place',
      focusFa: 'افعال کمکی · حروف اضافهٔ زمان و مکان',
      items: [
        mcq('You ___ get a passport before travelling abroad.', [
          'must',
          'may',
          'can'
        ], 0, 'Must shows a strong obligation.'),
        fill('He can ___ (speak) English.', [['speak']], 'After a modal, use the base verb: can speak.'),
        tf('After “must” we use “to + verb”.', false, 'After modals, use the base verb without to: must go.'),
        mcq('We arrive ___ Monday.', [
          'on',
          'in',
          'at'
        ], 0, 'Use on with days: on Monday.'),
        desc('Give one piece of advice for a trip. Use “should”.', 'You should book your hotel early and pack your bag carefully.')
      ]
    },
    {
      id: 'l4-listening',
      type: 'lesson',
      lesson: 4,
      skill: 'listening',
      minutes: 7,
      focus: 'Airport plans · obligations · permission',
      focusFa: 'برنامه‌های فرودگاه · وظایف · اجازه',
      items: [
        listen(mcq('Listen: Where is the man going?', [
          'The airport',
          'The embassy',
          'The museum'
        ], 0, 'The man is going to the airport.'), 'The man is going to the airport. His brother is coming from Dubai. He must be there at 9 o’clock.'),
        listen(tf('His brother is coming from Dubai.', true, 'The script says his brother is coming from Dubai.'), 'The man is going to the airport. His brother is coming from Dubai. He must be there at 9 o’clock.'),
        listen(fill('He must be there at ___.', [['9 o’clock', '9', 'nine o’clock']], 'He must be there at 9 o’clock.'), 'The man is going to the airport. His brother is coming from Dubai. He must be there at 9 o’clock.'),
        mcq('Which question asks for permission?', [
          'May I leave the class?',
          'Must I leave the class?',
          'Can he leave the class?'
        ], 0, '“May I…?” is a polite way to ask for permission.'),
        desc('What must you do before a trip? Write two things.', 'I must get a passport and a visa. I should also book a hotel and pack my bag.')
      ]
    },
    {
      id: 'l4-pronunciation',
      type: 'lesson',
      lesson: 4,
      skill: 'pronunciation',
      minutes: 6,
      focus: 'Contrastive stress · either / or choices',
      focusFa: 'تکیهٔ تقابلی · انتخاب either / or',
      items: [
        mcq('In “Do you leave on Tuesday or Thursday?”, the stress is on…', [
          'Tuesday and Thursday',
          'do and leave',
          'on and or'
        ], 0, 'Contrastive stress falls on both choices.'),
        tf('Contrastive stress helps the listener see the difference between two choices.', true, 'Both choices are said with emphasis.'),
        mcq('Which words are stressed in “Is the Taj Mahal in India or China?”', [
          'India and China',
          'Taj Mahal',
          'is and in'
        ], 0, 'The two contrasting countries are stressed.'),
        fill('Contrastive stress makes both choices more ___.', [['emphatic', 'strong', 'stressed']], 'Both options receive stronger stress.'),
        desc('Write a contrastive question with “or”.', 'Do you want tea or coffee? / Are you going to Mashhad or Shiraz?')
      ]
    },
    {
      id: 'l4-writing',
      type: 'lesson',
      lesson: 4,
      skill: 'writing',
      minutes: 6,
      focus: 'Adverbs of manner · -ly spelling · irregular adverbs',
      focusFa: 'قیدهای حالت · املای -ly · قیدهای بی‌قاعده',
      items: [
        mcq('The adverb of “careful” is…', [
          'carefully',
          'carefuly',
          'careffully'
        ], 0, 'Add -ly: careful → carefully.'),
        fill('The adverb of “easy” is ___.', [['easily']], 'Change y to i and add -ly: easy → easily.'),
        tf('The adverb of “good” is “goodly”.', false, 'The adverb is “well”.'),
        mcq('Choose the correct sentence.', [
          'He drives carefully.',
          'He drives careful.',
          'He drives carefuly.'
        ], 0, 'The verb “drives” is described by the adverb “carefully”.'),
        desc('Write one travel sentence with an adverb of manner.', 'We walked quietly into the ancient shrine.')
      ]
    },

    /* ==========================================================
       MIDTERM A · Lessons 01–02
       ========================================================== */
    {
      id: 'mid-a',
      type: 'midterm',
      lesson: '1-2',
      title: 'Midterm A',
      fa: 'میان‌ترم الف',
      minutes: 18,
      focus: 'Saving Nature & Wonders of Creation · vocabulary, grammar, reading, conversation, pronunciation',
      focusFa: 'حفاظت از طبیعت و شگفتی‌های آفرینش · واژه، دستور، خواندن، گفت‌وگو، تلفظ',
      items: [
        mcq('“Endangered” means…', [
          'In danger of disappearing forever',
          'Very common',
          'Living in a zoo'
        ], 0, 'Endangered animals are in danger of disappearing forever.'),
        fill('The opposite of “increase” is ___.', [['decrease']], 'Increase ↔ decrease.'),
        mcq('She ___ visit Shiraz tomorrow.', [
          'will',
          'is',
          'does'
        ], 0, 'Will + base verb expresses the future.'),
        fill('Jupiter is ___ (large) than Mars.', [['larger']], 'Large → larger (comparative).'),
        tf('“More taller” is a correct comparative form.', false, 'Use only one form: taller.'),
        mcq('More than half of blood is…', [
          'Plasma',
          'Red cells',
          'White cells'
        ], 0, 'More than half of blood is plasma.'),
        tf('The Iranian cheetah lives in forests.', false, 'Its natural home is the plain.'),
        pic('Which animal is the Iranian cheetah?', [
          { e: '🐆', n: 'cheetah' },
          { e: '🐅', n: 'tiger' },
          { e: '🐘', n: 'elephant' }
        ], 0, 'The cheetah is the spotted wild cat of Iran.', 'Choose the animal that matches the description.'),
        mcq('Yes/No questions usually end with…', [
          'Rising intonation ↗',
          'Falling intonation ↘',
          'A pause'
        ], 0, 'Yes/No questions usually rise ↗.'),
        desc('Write two sentences about nature. Use one comparative adjective and one future form.', 'The Iranian cheetah is smaller than a tiger. We will protect its home so it will not die out.')
      ]
    },

    /* ==========================================================
       MIDTERM B · Lessons 03–04
       ========================================================== */
    {
      id: 'mid-b',
      type: 'midterm',
      lesson: '3-4',
      title: 'Midterm B',
      fa: 'میان‌ترم ب',
      minutes: 18,
      focus: 'The Value of Knowledge & Travel in the Earth · vocabulary, grammar, reading, conversation, pronunciation',
      focusFa: 'ارزش دانش و سفر در زمین · واژه، دستور، خواندن، گفت‌وگو، تلفظ',
      items: [
        mcq('“Quit” means…', [
          'Stop doing something',
          'Start something new',
          'Win a prize'
        ], 0, 'Quit means to stop doing something.'),
        fill('Edison ___ the first light bulb.', [['invented']], 'Edison invented the first light bulb.'),
        mcq('They ___ working when the teacher came in.', [
          'were',
          'was',
          'are'
        ], 0, 'They were working (past progressive).'),
        fill('You ___ get a passport before travelling abroad. (strong obligation)', [['must']], 'Must shows strong obligation.'),
        tf('After “must” we use “to + verb”.', false, 'Use the base verb without to: must go.'),
        mcq('Where did Edison learn science?', [
          'In the library',
          'At school',
          'In a laboratory'
        ], 0, 'He learned science by reading books in the library.'),
        tf('Iran is a four-season country.', true, 'The reading describes Iran as a four-season country.'),
        mcq('Diego is from…', [
          'Spain',
          'Italy',
          'Iran'
        ], 0, 'Diego is a Spanish tourist.'),
        mcq('In “Do you leave on Tuesday or Thursday?”, the stress is on…', [
          'Tuesday and Thursday',
          'do and leave',
          'on and or'
        ], 0, 'Contrastive stress falls on both choices.'),
        desc('Write about a journey. Use the past progressive and one modal.', 'Last summer I was travelling to Mashhad. We had to buy tickets quickly, and we should plan our trip carefully.')
      ]
    },

    /* ==========================================================
       FINAL TERM · Lessons 01–04
       ========================================================== */
    {
      id: 'final',
      type: 'final',
      lesson: '1-4',
      title: 'Final Term',
      fa: 'پایان‌ترم',
      minutes: 30,
      focus: 'All four lessons · 18 scored questions + 2 written responses',
      focusFa: 'هر چهار درس · ۱۸ پرسش نمره‌دار + ۲ پاسخ نوشتاری',
      items: [
        mcq('“Endangered” means…', [
          'In danger of disappearing forever',
          'Very common',
          'Living in a zoo'
        ], 0, 'Endangered animals are in danger of disappearing forever.'),
        fill('The opposite of “increase” is ___.', [['decrease']], 'Increase ↔ decrease.'),
        mcq('More than half of blood is…', [
          'Plasma',
          'Red cells',
          'White cells'
        ], 0, 'More than half of blood is plasma.'),
        fill('Edison ___ the first light bulb.', [['invented']], 'Edison invented the first light bulb.'),
        mcq('“Domestic tourists” travel…', [
          'In their own country',
          'Abroad',
          'Only by plane'
        ], 0, 'Domestic tourism happens inside one’s own country.'),
        mcq('She ___ visit Shiraz tomorrow.', [
          'will',
          'is',
          'does'
        ], 0, 'Will + base verb expresses the future.'),
        fill('They ___ (not / play) football tomorrow.', [['won’t play', 'will not play']], 'The negative of will is will not / won’t.'),
        mcq('Jupiter is ___ than Mars.', [
          'bigger',
          'biggest',
          'more big'
        ], 0, 'Big → bigger (comparative).'),
        fill('This is the ___ (difficult) problem in the book.', [['most difficult']], 'Difficult → the most difficult.'),
        mcq('They ___ working when the teacher came in.', [
          'were',
          'was',
          'are'
        ], 0, 'They were working (past progressive).'),
        fill('I ___ (read) a book when he called.', [['was reading']], 'I was reading (past progressive).'),
        mcq('You ___ get a passport before travelling abroad.', [
          'must',
          'may',
          'can'
        ], 0, 'Must shows strong obligation.'),
        fill('We arrive ___ Monday.', [['on']], 'Use on with days: on Monday.'),
        tf('The Iranian cheetah lives in forests.', false, 'Its natural home is the plain.'),
        mcq('What do white cells do?', [
          'They defend the body against microbes',
          'They carry oxygen',
          'They make plasma'
        ], 0, 'White cells defend the body against microbes.'),
        tf('Edison attended school and learned science there.', false, 'He did not attend school; he learned science in the library.'),
        mcq('In which continent are Brazil, Peru and Chile?', [
          'South America',
          'Asia',
          'Europe'
        ], 0, 'They are in South America.'),
        pic('Which item do you need to enter another country?', [
          { e: '🛂', n: 'a passport' },
          { e: '🎫', n: 'a ticket' },
          { e: '🗺️', n: 'a map' }
        ], 0, 'You need a passport (and often a visa) to enter another country.', 'Choose the travel document.'),
        desc('What is the key to success? Write two sentences.', 'The key to success is hard work and belief in yourself. If you never give up, you can reach your goal.'),
        desc('Why is Iran a true paradise for tourists? Write two sentences.', 'Iran is a four-season country with historical sites and amazing nature. Its people are hospitable, and there are many holy shrines to visit.')
      ]
    }
  ];

  window.VisionExamData = {
    skills: SKILLS,
    exams: EXAMS
  };
})();
