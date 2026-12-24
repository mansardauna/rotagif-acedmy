// The academy demo's starting data: ROTAGI staff and learners, six live courses across the four age pathways, one
// course waiting for approval, and a believable history (progress, quizzes, handed-in work, certificates, concerns,
// the content register and the audit log). The history is built with the same rules the routes use, so every
// report figure agrees with what testers see on the other pages.
import { DEMO_PASSWORD, newId } from "../core";
import { audit, buildWith, db, type Asset, type Concern, type Content, type Course, type DB, type Guardian, type Lesson, type Role, type User } from "./db";
import { askGuardian } from "./auth";
import { courseOutline, markActive, progressRow, settleCompletion } from "./learning";

const DAY = 86400000;
// A moment `days` ago (fractions allowed), at a daytime hour so the history reads naturally.
const ago = (days: number, hour = 10) => {
  const t = new Date(Date.now() - days * DAY);
  if (days >= 1) t.setHours(hour, (days * 37) % 60, 0, 0);
  return t.toISOString();
};
// A date of birth that makes someone `years` old today, with a birthday `months` from now.
const bornYearsAgo = (years: number, months = 3) => {
  const t = new Date();
  t.setUTCFullYear(t.getUTCFullYear() - years);
  t.setUTCMonth(t.getUTCMonth() + months);
  if (t > new Date(Date.now() - years * 365.25 * DAY)) t.setUTCFullYear(t.getUTCFullYear() - 1);
  return t.toISOString().slice(0, 10);
};

// ---- Lesson content ----------------------------------------------------------------------------------------------
type Q = [prompt: string, options: string[], correct: number[]];
const quiz = (passPercent: number, maxAttempts: number, questions: Q[]): Content["quiz"] => ({ passPercent, maxAttempts, questions: questions.map(([prompt, options, correct]) => ({ prompt, options, correct })) });
const lesson = (title: string, parts: Partial<Content>): Content => ({ title, youtubeId: null, text: "", transcript: "", resources: [], quiz: null, assignment: null, ...parts });

type CourseDef = { slug: string; title: string; summary: string; minAge: number; maxAge: number | null; instructor: string; published: boolean; modules: [string, Content[]][] };

const COURSES: CourseDef[] = [
  {
    slug: "staying-safe-online", title: "Staying Safe Online", minAge: 10, maxAge: null, instructor: "testinstructor", published: true,
    summary: "Your phone opens up the whole world, and a few people in it do not mean well. Learn to protect your privacy, spot scams and fake friends, and know exactly who to tell when something feels wrong.",
    modules: [
      ["Your life online", [
        lesson("Welcome: being smart and safe online", {
          text: "Welcome to ROTAGI Academy!\n\nMost of us carry the internet in our pocket. We use it to learn, to chat with friends on WhatsApp, to watch videos and to find opportunities. That is wonderful, and it is also why we need to be careful.\n\nIn this course you will learn:\n• what personal information is, and why you should guard it\n• how to set strong passwords and keep them secret\n• how to spot scams, phishing messages and fake friends\n• who to tell, and how, when something online makes you uncomfortable\n\nA promise from ROTAGI: if anything online ever worries you, you can use \"Report a concern\" at the bottom of every page. A trained Child Protection Officer will read it.\n\nWhen you are ready, press \"I have finished this lesson\" and move on.",
          resources: [{ title: "UNICEF: How to stay safe online", url: "https://www.unicef.org/end-violence/how-to-stop-cyberbullying" }],
        }),
        lesson("Safe surfing: top tips", {
          youtubeId: "yrln8nyVBLU",
          text: "Watch the video, then think about your own phone.\n\nKey points:\n• Never share your home address, school name or location with people you only know online.\n• Use a different strong password for each account. A short sentence is easier to remember than a jumble.\n• Keep your social media accounts private, and check who can see your posts.\n• If a website or app asks for more information than it needs, stop and ask an adult you trust.",
          quiz: quiz(70, 3, [
            ["Someone you met in a game asks which school you go to. What should you do?", ["Tell them, they seem friendly", "Do not share it, and tell an adult you trust if they keep asking", "Send a photo of your uniform instead"], [1]],
            ["Which of these is the strongest password?", ["amina2010", "password123", "MyGoatEats3RedMangoes!"], [2]],
            ["Which of these are personal information you should keep private? (Choose all that apply)", ["Your home address", "Your favourite colour", "Your phone number"], [0, 2]],
          ]),
        }),
      ]],
      ["Spotting danger", [
        lesson("Scams, phishing and fake friends", {
          youtubeId: "AuYNXgO_f3Y",
          text: "Scammers try to trick people into giving away passwords, money or photos. They often pretend to be a bank, a mobile network, a celebrity giving away prizes, or a new \"friend\" who is a little too interested in you.\n\nWarning signs:\n• You are rushed: \"Reply in 10 minutes or lose your prize!\"\n• You are asked for a PIN, a password or an OTP code. Nobody genuine ever needs these.\n• Someone you have never met asks for photos, or asks you to keep your chats secret.\n• A link looks almost right, but not quite (rotagif.com versus r0tagif.com).",
          quiz: quiz(75, 3, [
            ["You get an SMS: \"Your bank account is blocked. Send your ATM PIN to unblock it.\" What is it?", ["A real message from the bank", "A scam", "A system upgrade"], [1]],
            ["An online friend asks you to keep your chats a secret from your parents. This is…", ["Normal", "A warning sign", "A sign they really like you"], [1]],
            ["What is an OTP code for?", ["Sharing with friends who ask", "Proving it is really you when you sign in or pay", "Entering competitions"], [1]],
            ["Which link should you be careful with?", ["https://rotagif.com/academy", "https://r0tagif-prizes.win/claim"], [1]],
          ]),
        }),
        lesson("Who to tell and how to get help", {
          text: "If something online makes you feel scared, uncomfortable or pressured, it is never your fault, and you never have to deal with it alone.\n\nYou can:\n1. Stop replying. Do not delete the messages: take screenshots instead.\n2. Block and report the account on the app.\n3. Tell an adult you trust: a parent, guardian, teacher or your ROTAGI mentor.\n4. Use \"Report a concern\" in the academy. A trained Child Protection Officer reads every report.",
          assignment: { instructions: "Write your personal safety plan. List three things you will do to stay safe online, and name two adults you could talk to if something worried you. (You do not need to write their phone numbers.)", allowText: true, allowFile: false },
        }),
      ]],
    ],
  },
  {
    slug: "science-is-everywhere", title: "Science Is Everywhere", minAge: 10, maxAge: 12, instructor: "funmi.adeyemi", published: true,
    summary: "A She Ignite course for curious girls aged 10 to 12. Find the science in your garden, your kitchen and your mum's phone, and try a real experiment at home.",
    modules: [
      ["Living things", [
        lesson("How plants make their own food", {
          youtubeId: "UPBMG5EYydo",
          text: "Plants are amazing cooks. Using sunlight, water and air, they make sugar to grow. This is called photosynthesis.\n\nLook around your compound: the cassava, the mango tree and the grass are all busy making food right now!",
          quiz: quiz(60, 3, [
            ["What do plants need to make their food?", ["Sunlight, water and carbon dioxide", "Sand and salt", "Only darkness"], [0]],
            ["Which gas do plants give out that we breathe?", ["Oxygen", "Smoke", "Carbon monoxide"], [0]],
            ["What is the green substance in leaves called?", ["Chlorophyll", "Chocolate", "Calcium"], [0]],
          ]),
        }),
        lesson("Germs, vaccines and staying healthy", {
          youtubeId: "rb7TVW77ZCs",
          text: "Germs are tiny living things that can make us sick. Vaccines teach our body to recognise a germ before it can harm us, a bit like a practice match before the big game.\n\nWashing hands with soap, clean water and vaccines together have saved millions of lives across Africa.",
          quiz: quiz(60, 3, [
            ["How does a vaccine help your body?", ["It teaches your immune system to recognise a germ", "It makes you taller", "It replaces food"], [0]],
            ["What is one of the best ways to stop germs spreading?", ["Washing hands with soap", "Sharing cups", "Coughing into your hands"], [0]],
          ]),
        }),
      ]],
      ["Science at home", [
        lesson("What's inside a computer?", {
          youtubeId: "AkFi90lZmXA",
          text: "Every phone and computer has the same main parts: a processor that does the thinking, memory that remembers, storage that keeps your files, and inputs and outputs like the screen and keyboard.",
        }),
        lesson("Kitchen science: make a rainbow", {
          text: "You can make a rainbow at home!\n\nYou need: a clear glass of water, a sheet of white paper and a sunny window.\n\n1. Fill the glass with water and place it on the window ledge in bright sunlight.\n2. Hold the paper on the floor below the glass.\n3. Move the paper until you see a small rainbow.\n\nWhy does it happen? Sunlight is made of many colours. Water bends each colour by a different amount, so they spread out.",
          assignment: { instructions: "Try the rainbow experiment. Tell us what you saw, what colours appeared, and what happened when you moved the glass. You can also attach a photo of your rainbow (no faces, please).", allowText: true, allowFile: true },
        }),
      ]],
    ],
  },
  {
    slug: "discover-coding-with-scratch", title: "Discover Coding with Scratch", minAge: 13, maxAge: 15, instructor: "testinstructor", published: true,
    summary: "A She Blossom course. Learn how computers think, then build your first animated story in Scratch, the free coding tool used by millions of young people. No experience needed.",
    modules: [
      ["Thinking like a coder", [
        lesson("What is coding?", {
          youtubeId: "nKIu9yen5nc",
          text: "Coding is giving a computer instructions in a language it understands. Apps like WhatsApp, Opay and the games you play were all written by people, and more of those people should be African girls!",
        }),
        lesson("How computers work", {
          youtubeId: "mCq8-xTH7jA",
          text: "Every computer does four things: it takes input, stores information, processes it and produces output. Think of a POS machine: the card is input, the bank's computer processes it and the receipt is output.",
          quiz: quiz(70, 3, [
            ["Which of these is an input device?", ["Keyboard", "Speaker", "Printer"], [0]],
            ["What are the four things every computer does? (Choose all that apply)", ["Input", "Storage", "Processing", "Output", "Cooking"], [0, 1, 2, 3]],
            ["A program is…", ["A list of instructions for a computer", "A type of screen", "A charger"], [0]],
          ]),
        }),
      ]],
      ["Make it move", [
        lesson("Meet Scratch", {
          youtubeId: "jXUZaf5D12A",
          text: "Scratch lets you code by snapping blocks together like puzzle pieces. Open scratch.mit.edu in a browser. You can use it without an account, and it works on a phone, though a computer is easier.",
          resources: [{ title: "Open Scratch", url: "https://scratch.mit.edu/projects/editor/" }],
          quiz: quiz(60, 3, [
            ["In Scratch, the characters you program are called…", ["Sprites", "Ghosts", "Pixels"], [0]],
            ["Which block makes a sprite move?", ["move 10 steps", "play sound", "say Hello!"], [0]],
          ]),
        }),
        lesson("Your first animated story", {
          text: "Create a short Scratch story with at least two sprites who talk to each other. Use \"when green flag clicked\", \"say\" and \"move\" blocks.\n\nIdeas: two friends meeting at the market, a tortoise and a hare race, or you explaining your dream job.",
          assignment: { instructions: "Describe your Scratch story: who are the characters and what happens? Paste the share link if you have one, or attach a screenshot of your blocks.", allowText: true, allowFile: true },
        }),
      ]],
    ],
  },
  {
    slug: "python-first-steps", title: "Python Programming: First Steps", minAge: 16, maxAge: 18, instructor: "testinstructor", published: true,
    summary: "A She Blaze course. Write real Python code from your first line to a small project you can show off: a market price calculator. Python powers data science, AI and many of the tech jobs coming to Lagos, Nairobi and Kigali.",
    modules: [
      ["Getting started", [
        lesson("Why girls should code", {
          text: "Africa has the youngest population in the world, and tech companies across the continent are hiring. Yet fewer than one in three software developers is a woman.\n\nPython is a great first language: it reads almost like English, it is free, and you can practise it in a browser without installing anything.\n\nIn this course you will write programs that do maths, make decisions and help solve a real problem from your community.",
          resources: [{ title: "Try Python in your browser (Programiz)", url: "https://www.programiz.com/python-programming/online-compiler/" }, { title: "Python.org beginners' guide", url: "https://wiki.python.org/moin/BeginnersGuide" }],
        }),
        lesson("Your first Python program", {
          youtubeId: "kqtD5dpn9C8",
          text: "Watch the first part of the video (up to about 20 minutes) and type along. Your very first program is one line:\n\nprint(\"Hello, ROTAGI!\")\n\nTry changing the message. Then try print(2 + 3).",
          quiz: quiz(75, 3, [
            ["What does print(\"Hello\") do?", ["Shows Hello on the screen", "Prints on paper", "Deletes Hello"], [0]],
            ["What will print(2 + 3) show?", ["2 + 3", "5", "23"], [1]],
            ["Python is…", ["A programming language", "A kind of keyboard", "A website"], [0]],
            ["Which of these are text (strings) in Python? (Choose all that apply)", ["\"Lagos\"", "42", "'Kano'"], [0, 2]],
          ]),
        }),
      ]],
      ["Working with data", [
        lesson("Variables, numbers and text", {
          text: "A variable is a labelled box that holds a value.\n\nname = \"Amina\"\nprice = 1500\nquantity = 3\ntotal = price * quantity\nprint(name, \"pays\", total)\n\nRules: variable names cannot start with a number and cannot have spaces. Use underscores: market_price.\n\nTo ask the user for something, use input():\n\ncity = input(\"Where do you live? \")\nprint(\"Hello from\", city)\n\nRemember: input() always gives you text. Use int() to turn it into a whole number.",
          quiz: quiz(80, 2, [
            ["Which is a valid variable name?", ["2price", "market price", "market_price"], [2]],
            ["If price = 1500 and quantity = 3, what is price * quantity?", ["1503", "4500", "15003"], [1]],
            ["What does input() give you?", ["Always text", "Always a number", "Nothing"], [0]],
            ["How do you turn the text \"25\" into the number 25?", ["int(\"25\")", "number(\"25\")", "\"25\" + 0"], [0]],
            ["What will print(\"Hi \" * 2) show?", ["Hi Hi ", "Hi 2", "An error"], [0]],
          ]),
        }),
        lesson("Mini project: market price calculator", {
          text: "Time to build something useful! Many traders still add up prices by hand. Write a program that:\n\n1. asks for the name of an item,\n2. asks for its price in naira and how many the customer wants,\n3. prints the total, and\n4. gives a 10% discount when the total is over ₦10,000.\n\nTest it with a few different numbers before you hand it in.",
          assignment: { instructions: "Paste your Python code for the market price calculator, and tell us one thing you would add next. You can also attach a PDF or screenshot of your code running.", allowText: true, allowFile: true },
        }),
      ]],
      ["Going further", [
        lesson("Making decisions with if", {
          text: "Programs become clever when they make decisions.\n\nscore = 72\nif score >= 50:\n    print(\"You passed!\")\nelse:\n    print(\"Try again\")\n\nNotice the colon and the four spaces. Python uses indentation to know which lines belong to the if.",
          quiz: quiz(70, 3, [
            ["What does this print when score = 40?  if score >= 50: print(\"Pass\") else: print(\"Try again\")", ["Pass", "Try again", "Nothing"], [1]],
            ["What does Python use to group the lines inside an if?", ["Indentation (spaces)", "Brackets only", "Full stops"], [0]],
          ]),
        }),
        lesson("Where to go next", {
          youtubeId: "rfscVS0vtbw",
          text: "Congratulations on getting this far! This free, longer course from freeCodeCamp takes you through everything in Python. Watch it a section at a time. Join a ROTAGI coding club or a local tech hub to keep learning with others.",
        }),
      ]],
    ],
  },
  {
    slug: "money-smart", title: "Money Smart: Saving & Budgeting", minAge: 13, maxAge: 18, instructor: "funmi.adeyemi", published: true,
    summary: "Learn to tell needs from wants, make a simple budget with the 50/30/20 rule, and save towards a goal, whether with a bank, a mobile wallet or your family's ajo or esusu group.",
    modules: [
      ["Budgeting basics", [
        lesson("Needs and wants", {
          youtubeId: "sVKQn2I4HDM",
          text: "A need is something you must have to live and learn: food, transport to school, data for your lessons. A want is nice to have: new shoes when your old ones are fine, or the latest phone.\n\nNeither is bad! A budget simply helps you pay for your needs first.",
          quiz: quiz(70, 3, [
            ["Which of these is usually a need?", ["Transport to school", "A third pair of trainers", "Premium music subscription"], [0]],
            ["What is a budget?", ["A plan for how you will use your money", "A type of bank account", "A loan"], [0]],
          ]),
        }),
        lesson("The 50/30/20 rule", {
          youtubeId: "HQzoZfc3GwQ",
          text: "A simple way to plan: 50% of your money for needs, 30% for wants and 20% for savings.\n\nExample: if you earn ₦20,000 from a holiday job, that is ₦10,000 for needs, ₦6,000 for wants and ₦4,000 to save.",
          quiz: quiz(70, 3, [
            ["Using 50/30/20, how much of ₦20,000 should you save?", ["₦2,000", "₦4,000", "₦10,000"], [1]],
            ["In the 50/30/20 rule, the 50% is for…", ["Needs", "Wants", "Savings"], [0]],
          ]),
        }),
      ]],
      ["Saving with a goal", [
        lesson("Saving with a goal: ajo, esusu and the bank", {
          text: "Saving is easier with a clear goal: a laptop for coding, school fees, or starting a small business.\n\nWays to save:\n• A bank or microfinance savings account\n• A mobile money wallet with a savings feature\n• Ajo or esusu: a trusted group where everyone pays in regularly and takes turns collecting\n\nAlways save with people and services you trust, and never share your PIN.",
          assignment: { instructions: "Choose one savings goal. Write down what it is, how much it costs, how much you can save each week, and how many weeks it will take.", allowText: true, allowFile: false },
        }),
      ]],
    ],
  },
  {
    slug: "career-launchpad", title: "Career Launchpad: CVs, Interviews & Confidence", minAge: 19, maxAge: 40, instructor: "testinstructor", published: true,
    summary: "A She Ascend course for young women ready for work, further study or their own business. Write a CV that gets read, prepare for interviews, and speak with confidence.",
    modules: [
      ["Getting ready", [
        lesson("Learn anything in 20 hours", {
          youtubeId: "5MgBikgcWnY",
          text: "You do not need 10,000 hours to get good enough at a new skill. Break it into small parts, practise the most important ones first, and remove distractions.",
        }),
        lesson("Writing a CV that gets read", {
          text: "Recruiters spend under a minute on a CV. Make every line count:\n\n• Put your name, a professional email and your city at the top. No need for your date of birth, religion or a photo.\n• Start with a two-line profile saying who you are and what you are looking for.\n• List experience with what you achieved, not just what you did: \"Trained 25 girls in basic Excel\" beats \"Volunteer\".\n• Include ROTAGI courses and certificates under Training.\n• Keep it to one or two pages, and save it as a PDF.",
          assignment: { instructions: "Upload your CV as a PDF (remove your phone number and home address first). In the box, tell us what kind of role you are applying for.", allowText: true, allowFile: true },
        }),
      ]],
      ["Speaking with confidence", [
        lesson("How to speak so people listen", {
          youtubeId: "eIho2S0ZahI",
          text: "Your voice is a powerful tool. Notice how pace, pitch and pauses change the way a message lands. Practise answering \"Tell me about yourself\" out loud in under a minute.",
          quiz: quiz(70, 3, [
            ["Which habit makes people stop listening?", ["Complaining and gossip", "Honesty", "Kindness"], [0]],
            ["A good answer to \"Tell me about yourself\" is…", ["Your whole life story", "A short summary of who you are and what you can offer", "\"It's on my CV\""], [1]],
          ]),
        }),
        lesson("Think fast, talk smart", {
          youtubeId: "HAnw168huqA",
          text: "Not every conversation can be prepared. Use a simple structure when you are put on the spot: What? So what? Now what?",
        }),
      ]],
    ],
  },
  {
    slug: "lead-out-loud", title: "Lead Out Loud: Leadership & Public Speaking", minAge: 16, maxAge: 18, instructor: "testinstructor", published: false,
    summary: "A new She Blaze course, waiting for approval. Build the confidence to lead a club, run a meeting and give a short speech that people remember.",
    modules: [
      ["Finding your voice", [
        lesson("Confidence and body language", {
          youtubeId: "Ks-_Mh1QhMc",
          text: "How you stand changes how others see you, and how you feel. Before a speech or an interview, find a quiet place and stand tall for two minutes.",
        }),
        lesson("Planning a two-minute speech", {
          text: "Every great short speech has three parts: a hook that grabs attention, one clear message with a story or example, and a call to action.\n\nWrite your hook first. A question, a surprising fact or a short story from your own life all work well.",
          quiz: quiz(70, 3, [
            ["What are the three parts of a short speech?", ["Hook, message, call to action", "Hello, middle, goodbye", "Title, list, thanks"], [0]],
            ["Which is the best hook?", ["\"Um, so today I will talk about…\"", "\"Did you know only 3 in 10 engineers in Nigeria are women?\""], [1]],
          ]),
        }),
      ]],
      ["Leading a team", [
        lesson("Running your first club meeting", {
          text: "Good meetings have a purpose, an agenda and someone keeping time. Give everyone a chance to speak, write down who will do what, and end on time.",
          assignment: { instructions: "Write an agenda for the first meeting of a club you would like to start at school or in your community.", allowText: true, allowFile: true },
        }),
      ]],
    ],
  },
];

// ---- People ------------------------------------------------------------------------------------------------------
type PersonDef = { key: string; first: string; last: string; age: number; roles?: Role[]; email?: string; username?: string; joined: number; status?: User["status"]; guardian?: Guardian };
const STAFF: PersonDef[] = [
  { key: "testinstructor", first: "Ngozi", last: "Okafor", age: 34, roles: ["author"], username: "testinstructor", email: "ngozi.okafor@rotagi.example", joined: 160 },
  { key: "testapprover", first: "Chiamaka", last: "Eze", age: 39, roles: ["publisher"], username: "testapprover", email: "chiamaka.eze@rotagi.example", joined: 160 },
  { key: "testadmin", first: "Halima", last: "Yusuf", age: 41, roles: ["admin"], username: "testadmin", email: "halima.yusuf@rotagi.example", joined: 170 },
  { key: "testsafeguard", first: "Grace", last: "Nwosu", age: 45, roles: ["safeguarding"], username: "testsafeguard", email: "grace.nwosu@rotagi.example", joined: 165 },
  { key: "testviewer", first: "Kemi", last: "Adebayo", age: 31, roles: ["viewer"], username: "testviewer", email: "kemi.adebayo@rotagi.example", joined: 150 },
  { key: "funmi.adeyemi", first: "Funmilayo", last: "Adeyemi", age: 29, roles: ["author"], username: "funmi.adeyemi", email: "funmi.adeyemi@rotagi.example", joined: 140 },
];
const g = (name: string, relationship: string, email: string): Guardian => ({ name, relationship, email });
const LEARNERS: PersonDef[] = [
  { key: "testlearner", first: "Amina", last: "Bello", age: 17, username: "testlearner", joined: 75, guardian: g("Hauwa Bello", "Mother", "hauwa.bello@example.com") },
  { key: "zainab", first: "Zainab", last: "Abdullahi", age: 11, username: "zainab.abdullahi", joined: 70, guardian: g("Musa Abdullahi", "Father", "musa.abdullahi@example.com") },
  { key: "chidinma", first: "Chidinma", last: "Obi", age: 12, username: "chidinma.obi", joined: 88, guardian: g("Ngozi Obi", "Mother", "ngozi.obi@example.com") },
  { key: "precious", first: "Precious", last: "Effiong", age: 10, username: "precious.effiong", joined: 30, guardian: g("Iniobong Effiong", "Aunt", "ini.effiong@example.com") },
  { key: "fatima", first: "Fatima", last: "Musa", age: 14, username: "fatima.musa", joined: 52, guardian: g("Aisha Musa", "Mother", "aisha.musa@example.com") },
  { key: "ifeoma", first: "Ifeoma", last: "Nnaji", age: 13, username: "ifeoma.nnaji", joined: 64, guardian: g("Chukwuemeka Nnaji", "Father", "emeka.nnaji@example.com") },
  { key: "temitope", first: "Temitope", last: "Ajayi", age: 15, username: "temitope.ajayi", joined: 95, guardian: g("Folake Ajayi", "Mother", "folake.ajayi@example.com") },
  { key: "aisha", first: "Aisha", last: "Lawal", age: 16, username: "aisha.lawal", joined: 58, guardian: g("Rukayat Lawal", "Mother", "rukayat.lawal@example.com") },
  { key: "adaeze", first: "Adaeze", last: "Chukwu", age: 17, username: "adaeze.chukwu", joined: 100, guardian: g("Obiageli Chukwu", "Grandmother", "obiageli.chukwu@example.com") },
  { key: "mariam", first: "Mariam", last: "Sani", age: 18, email: "mariam.sani@example.com", joined: 40 },
  { key: "blessing", first: "Blessing", last: "Okon", age: 16, username: "blessing.okon", joined: 66, guardian: g("Esther Okon", "Mother", "esther.okon@example.com") },
  { key: "blessing2", first: "Blessing", last: "Okon", age: 16, username: "blessingokon10", joined: 21, guardian: g("Esther Okon", "Mother", "esther.okon@example.com") },
  { key: "oluwaseun", first: "Oluwaseun", last: "Adeleke", age: 22, email: "seun.adeleke@example.com", joined: 110 },
  { key: "ruth", first: "Ruth", last: "Gyang", age: 25, email: "ruth.gyang@example.com", joined: 47 },
  { key: "joy", first: "Joy", last: "Akpan", age: 20, email: "joy.akpan@example.com", joined: 18 },
  { key: "hauwa", first: "Hauwa", last: "Ibrahim", age: 19, email: "hauwa.ibrahim@example.com", joined: 36 },
  { key: "esther", first: "Esther", last: "Danjuma", age: 28, email: "esther.danjuma@example.com", joined: 80, status: "disabled" },
  { key: "hadiza", first: "Hadiza", last: "Garba", age: 11, username: "hadiza.garba", joined: 2, status: "pending_guardian", guardian: g("Garba Usman", "Father", "garba.usman@example.com") },
  { key: "chioma", first: "Chioma", last: "Nwankwo", age: 14, username: "chioma.nwankwo", joined: 12, status: "declined", guardian: g("Uche Nwankwo", "Uncle", "uche.nwankwo@example.com") },
];

// The same name gives the same birthday, so the two Blessing Okon accounts show up as likely duplicates.
const monthsFor = (name: string) => ([...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 10) + 1;

const FEEDBACK = [
  "Well done! This is clear and thoughtful. Keep it up.",
  "Great work. I like how you explained your thinking step by step.",
  "Excellent. You followed every part of the task.",
  "Lovely effort. Next time, add one more example to make it even stronger.",
];

export function seed(): DB {
  const d: DB = {
    session: null, users: [], tokens: [], consents: [], courses: [], modules: [], lessons: [], versions: [], enrolments: [], progress: [], attempts: [],
    grants: [], submissions: [], activity: [], certificates: [], concerns: [], assets: [], settings: { welcomeVideo: null }, audit: [],
  };
  buildWith(d, () => build());
  d.audit.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return d;
}

function build() {
  const d = db();
  const people = new Map<string, User>();
  const who = (key: string) => people.get(key)!;

  // ---- Accounts ----
  for (const p of STAFF) {
    const u: User = {
      id: newId(), firstName: p.first, lastName: p.last, email: p.email, username: p.username, password: DEMO_PASSWORD, birthDate: bornYearsAgo(p.age, 5),
      roles: p.roles!, status: "active", mfaEnabled: true, notify: { progress: true, reminders: true }, createdAt: ago(p.joined, 9),
    };
    d.users.push(u);
    people.set(p.key, u);
  }
  const admin = who("testadmin");
  for (const s of STAFF.filter((x) => x.key !== "testadmin")) {
    const u = who(s.key);
    audit(admin.id, "user.changed", "User", u.id, { reason: "New ROTAGI staff member", roles: { from: ["learner"], to: u.roles } }, ago(s.joined - 0.1, 11));
  }
  for (const u of d.users) audit(u.id, "account.mfa_enabled", "User", u.id, undefined, ago((Date.now() - new Date(u.createdAt).getTime()) / DAY - 0.2, 12));

  for (const p of LEARNERS) {
    const child = p.age < 18;
    const created = ago(p.joined, 15);
    const u: User = {
      id: newId(), firstName: p.first, lastName: p.last, email: p.email, username: p.username, password: DEMO_PASSWORD, birthDate: bornYearsAgo(p.age, monthsFor(`${p.first} ${p.last}`)),
      roles: ["learner"], status: p.status ?? "active", mfaEnabled: false, notify: { progress: true, reminders: p.key !== "ruth" }, createdAt: created,
      ...(child && { guardian: p.guardian }),
    };
    d.users.push(u);
    people.set(p.key, u);
    audit(u.id, "account.registered", "User", u.id, { child }, created);
    if (!child) continue;
    if (u.status === "pending_guardian") { askGuardian(u, p.guardian!, created); continue; }
    if (u.status === "declined") {
      d.tokens.push({ token: newId(), userId: u.id, purpose: "guardian_consent", data: p.guardian, usedAt: ago(p.joined - 3), expiresAt: ago(p.joined - 7), createdAt: created });
      u.declinedUsername = u.username;
      delete u.username;
      audit(undefined, "consent.declined", "User", u.id, undefined, ago(p.joined - 3, 19));
      continue;
    }
    // Most families answered the emailed link; a few gave consent on paper at a ROTAGI session.
    const onPaper = ["chidinma", "temitope", "blessing2"].includes(p.key);
    const consent = {
      id: newId(), childId: u.id, policyVersion: "draft-1", giverName: p.guardian!.name, relationship: p.guardian!.relationship,
      giverContact: p.guardian!.email, method: onPaper ? ("staff_recorded" as const) : ("guardian_link" as const), grantedAt: ago(p.joined - 0.5, 18),
      withdrawToken: newId(), ...(onPaper && { recordedBy: admin.id, note: "Signed paper form collected at the Ilorin community centre session. Kept in the safeguarding cabinet." }),
    };
    d.consents.push(consent);
    audit(onPaper ? admin.id : undefined, onPaper ? "consent.recorded" : "consent.granted", "Consent", consent.id, { childId: u.id }, consent.grantedAt);
  }

  // ---- Content register ----
  const approver = who("testapprover");
  const instructor = who("testinstructor");
  const funmi = who("funmi.adeyemi");
  const VIDEOS: [string, string, string, string][] = [
    ["yrln8nyVBLU", "Safe web surfing: top tips for kids and teens", "Staying Safe Online", "watchwellcast (YouTube). Embedded with the standard YouTube player; not downloaded or re-uploaded."],
    ["AuYNXgO_f3Y", "The Internet: cybersecurity and crime", "Staying Safe Online", "Code.org series, embedded from YouTube under its standard terms."],
    ["UPBMG5EYydo", "Photosynthesis for kids", "Science Is Everywhere", "Happy Learning, embedded from YouTube."],
    ["rb7TVW77ZCs", "How do vaccines work? (TED-Ed)", "Science Is Everywhere", "TED-Ed, CC BY-NC-ND, embedded from YouTube."],
    ["AkFi90lZmXA", "Inside your computer (TED-Ed)", "Science Is Everywhere", "TED-Ed, CC BY-NC-ND, embedded from YouTube."],
    ["nKIu9yen5nc", "What most schools don't teach", "Discover Coding with Scratch", "Code.org, embedded from YouTube."],
    ["mCq8-xTH7jA", "How computers work: what makes a computer", "Discover Coding with Scratch", "Code.org, embedded from YouTube."],
    ["jXUZaf5D12A", "What is Scratch?", "Discover Coding with Scratch", "Scratch Foundation, embedded from YouTube."],
    ["kqtD5dpn9C8", "Python for beginners (Programming with Mosh)", "Python Programming: First Steps", "Programming with Mosh, embedded from YouTube."],
    ["rfscVS0vtbw", "Learn Python: full course for beginners", "Python Programming: First Steps", "freeCodeCamp.org, embedded from YouTube."],
    ["sVKQn2I4HDM", "Budgeting basics (Two Cents)", "Money Smart", "PBS Two Cents, embedded from YouTube."],
    ["HQzoZfc3GwQ", "How to manage your money: the 50/30/20 rule", "Money Smart", "WhiteBoard Finance, embedded from YouTube."],
    ["5MgBikgcWnY", "The first 20 hours: how to learn anything", "Career Launchpad", "TEDx, embedded from YouTube."],
    ["eIho2S0ZahI", "How to speak so that people want to listen", "Career Launchpad", "TED, CC BY-NC-ND, embedded from YouTube."],
    ["HAnw168huqA", "Think fast, talk smart", "Career Launchpad", "Stanford GSB, embedded from YouTube."],
  ];
  const asset = (a: Partial<Asset> & Pick<Asset, "kind" | "title" | "status">, by: User, at: string, reviewedAt?: string, note?: string) => {
    const history: Asset["history"] = [{ type: "proposed", by: by.id, at }];
    if (reviewedAt && a.status !== "proposed") history.push({ type: a.status === "retired" ? "retired" : "approved", note, by: approver.id, at: reviewedAt });
    const row: Asset = {
      id: newId(), programme: "", visibility: a.kind === "video" ? "public" : "not_applicable", captions: a.kind === "video", transcriptReady: false,
      sourceLocation: "ROTAGI SharePoint › Academy › Curriculum masters", owner: "ROTAGI Programmes team", rights: "", notes: "", createdBy: by.id,
      revision: history.length - 1, history, updatedAt: reviewedAt ?? at, ...a,
    };
    d.assets.push(row);
    audit(by.id, "register.proposed", "ContentAsset", row.id, undefined, at);
    if (reviewedAt && a.status !== "proposed") audit(approver.id, `register.${a.status === "retired" ? "retired" : "approved"}`, "ContentAsset", row.id, note ? { note } : undefined, reviewedAt);
  };
  VIDEOS.forEach(([youtubeId, title, programme, rights], i) => {
    const by = ["Science Is Everywhere", "Money Smart"].includes(programme) ? funmi : instructor;
    asset({ kind: "video", title, programme, youtubeId, rights, status: "approved", sourceLocation: `YouTube (public). Lesson notes: ROTAGI SharePoint › Academy › ${programme}` }, by, ago(150 - i, 10), ago(148 - i, 14));
  });
  asset({ kind: "video", title: "Your body language may shape who you are (TED)", programme: "Lead Out Loud", youtubeId: "Ks-_Mh1QhMc", rights: "TED, CC BY-NC-ND, embedded from YouTube.", status: "proposed", notes: "For the new leadership course. Captions available on YouTube in English, French and Hausa." }, instructor, ago(6, 16));
  asset({ kind: "video", title: "What was coding like 40 years ago?", programme: "Discover Coding with Scratch", youtubeId: "7r83N3c2kPw", rights: "The Coding Train, embedded from YouTube.", status: "retired" }, instructor, ago(140), ago(90), "Replaced by a shorter, more suitable video for 13 to 15 year olds.");
  asset({ kind: "guide", title: "Facilitator guide: Staying Safe Online", programme: "Staying Safe Online", rights: "Written by ROTAGI staff. ROTAGI owns it.", status: "approved", notes: "For mentors running the course in community centres." }, instructor, ago(145), ago(143));
  asset({ kind: "file", title: "Scratch starter project (sprites and backgrounds)", programme: "Discover Coding with Scratch", rights: "Made by ROTAGI volunteers from Scratch's free library (CC BY-SA).", status: "proposed" }, instructor, ago(4, 13));

  // ---- Courses ----
  const courses = new Map<string, Course>();
  const lessonsOf = new Map<string, Lesson[]>();
  COURSES.forEach((def, ci) => {
    const teacher = who(def.instructor);
    const created = ago(def.published ? 135 - ci * 3 : 9, 11);
    const course: Course = { id: newId(), slug: def.slug, title: def.title, summary: def.summary, minAge: def.minAge, maxAge: def.maxAge, sequential: true, published: def.published, instructorId: teacher.id, createdAt: created };
    d.courses.push(course);
    courses.set(def.slug, course);
    audit(teacher.id, "course.created", "Course", course.id, undefined, created);
    const list: Lesson[] = [];
    def.modules.forEach(([title, contents], mi) => {
      const mod = { id: newId(), courseId: course.id, title, order: mi + 1, createdAt: created };
      d.modules.push(mod);
      contents.forEach((content, li) => {
        const l: Lesson = { id: newId(), courseId: course.id, moduleId: mod.id, order: li + 1, draft: structuredClone(content), draftRevision: 1, publishedVersion: 0, publishedRevision: 0, archived: false, createdAt: created };
        d.lessons.push(l);
        list.push(l);
        if (def.published) {
          const at = ago(128 - ci * 3, 15);
          d.versions.push({ lessonId: l.id, version: 1, content: structuredClone(content), publishedBy: approver.id, createdAt: at });
          Object.assign(l, { publishedVersion: 1, publishedRevision: 1 });
          audit(approver.id, "lesson.published", "Lesson", l.id, { version: 1 }, at);
        }
      });
    });
    lessonsOf.set(def.slug, list);
    if (def.published) audit(approver.id, "course.published", "Course", course.id, undefined, ago(127 - ci * 3, 16));
  });
  // An improved quiz waiting for release, and a new lesson drafted, so the approver has something to check on a live course.
  const python = lessonsOf.get("python-first-steps")!;
  const ifLesson = python[4];
  ifLesson.draft.quiz!.questions.push({ prompt: "Which symbol means \"is equal to\" when comparing in Python?", options: ["=", "==", "=>"], correct: [1] });
  ifLesson.draft.text += "\n\nYou can check more than two cases with elif:\n\nif score >= 70:\n    print(\"Distinction\")\nelif score >= 50:\n    print(\"Pass\")\nelse:\n    print(\"Try again\")";
  ifLesson.draftRevision = 2;
  audit(instructor.id, "lesson.draft_saved", "Lesson", ifLesson.id, undefined, ago(3, 17));
  const goingFurther = d.modules.find((m) => m.id === ifLesson.moduleId)!;
  const loops: Lesson = {
    id: newId(), courseId: ifLesson.courseId, moduleId: goingFurther.id, order: 3, draftRevision: 1, publishedVersion: 0, publishedRevision: 0, archived: false, createdAt: ago(2, 11),
    draft: lesson("Loops: repeating yourself", { text: "A loop repeats code so you do not have to.\n\nfor day in [\"Monday\", \"Tuesday\", \"Wednesday\"]:\n    print(\"Study on\", day)\n\nTry a loop that prints the 5 times table." }),
  };
  d.lessons.push(loops);
  audit(instructor.id, "lesson.created", "Lesson", loops.id, undefined, loops.createdAt);
  const careerCourse = courses.get("career-launchpad")!;
  audit(approver.id, "course.instructor_changed", "Course", careerCourse.id, { instructorId: instructor.id }, ago(100));

  // ---- Learning history ----
  const enrol = (u: User, slug: string, daysAgo: number) => {
    const course = courses.get(slug)!;
    const at = ago(daysAgo, 16);
    d.enrolments.push({ id: newId(), userId: u.id, courseId: course.id, createdAt: at });
    audit(u.id, "enrolment.created", "Course", course.id, undefined, at);
    return course;
  };
  const teacherOf = (c: Course) => d.users.find((u) => u.id === c.instructorId)!;
  let fb = 0;
  // A lesson done properly: material read, quiz passed (after `fails` wrong tries), work accepted by the instructor.
  const complete = (u: User, course: Course, l: Lesson, at: number, fails = 0) => {
    const version = d.versions.find((v) => v.lessonId === l.id && v.version === l.publishedVersion)!;
    const { quiz: q, assignment, youtubeId } = version.content;
    const p = progressRow(u.id, course.id, l.id, ago(at, 16));
    p.contentViewedAt = ago(at, 16);
    p.positionSeconds = youtubeId ? 240 + ((at * 53) % 400) : 0;
    p.updatedAt = p.contentViewedAt;
    markActive(u.id, course.id, ago(at, 16));
    if (q) {
      for (let i = 0; i < fails; i += 1) tryQuiz(u, course, l, at, false);
      tryQuiz(u, course, l, at, true);
    }
    if (assignment) {
      const s = handIn(u, course, l, at);
      const reviewedDaysAgo = Math.max(0.05, at - 1);
      Object.assign(s, { status: "accepted", feedback: FEEDBACK[fb++ % FEEDBACK.length], reviewedBy: teacherOf(course).id, reviewedAt: ago(reviewedDaysAgo, 11) });
      audit(teacherOf(course).id, "submission.accepted", "Submission", s.id, undefined, s.reviewedAt);
      p.assignmentPassedAt = s.reviewedAt;
      settleCompletion(u.id, l.id, course, version, s.reviewedAt);
    } else settleCompletion(u.id, l.id, course, version, ago(at, 16));
  };
  const tryQuiz = (u: User, course: Course, l: Lesson, at: number, pass: boolean) => {
    const version = d.versions.find((v) => v.lessonId === l.id && v.version === l.publishedVersion)!;
    const q = version.content.quiz!;
    const attempt = d.attempts.filter((a) => a.userId === u.id && a.lessonId === l.id).length + 1;
    const right = pass ? q.questions.length : Math.max(0, Math.ceil((q.passPercent / 100) * q.questions.length) - 1);
    const answers = q.questions.map((x, i) => (i < right ? x.correct : [x.correct[0] === 0 ? 1 : 0]));
    const scorePercent = Math.round((right / q.questions.length) * 100);
    const createdAt = ago(at, 17);
    d.attempts.push({ id: newId(), userId: u.id, lessonId: l.id, version: version.version, attempt, answers, scorePercent, passed: pass, createdAt });
    audit(u.id, "quiz.attempted", "Lesson", l.id, { scorePercent, passed: pass }, createdAt);
    markActive(u.id, course.id, createdAt);
    if (pass) progressRow(u.id, course.id, l.id, createdAt).quizPassedAt = createdAt;
  };
  const SAMPLES: Record<string, string> = {
    "staying-safe-online": "1. I will keep my Instagram private and only accept people I know in real life.\n2. I will never share my location or school name with online friends.\n3. I will use a different password for every account.\n\nAdults I can talk to: my mum and my ROTAGI mentor.",
    "science-is-everywhere": "I put the glass on the window in the afternoon. I saw red, orange, yellow, green, blue and purple on the paper! When I moved the glass closer to the edge the rainbow got bigger.",
    "discover-coding-with-scratch": "My story is about two friends, Ada and Kemi, meeting at the market. Ada asks Kemi what she wants to be and Kemi says a software engineer. Then they walk off together. I used say blocks and move blocks and a wait block.",
    "python-first-steps": "item = input(\"Item: \")\nprice = int(input(\"Price in naira: \"))\nqty = int(input(\"How many: \"))\ntotal = price * qty\nif total > 10000:\n    total = total * 0.9\n    print(\"You get 10% off!\")\nprint(item, \"total:\", total)\n\nNext I would add a loop so the trader can add many items.",
    "money-smart": "My goal is a second-hand laptop for coding, about ₦120,000. I can save ₦3,000 a week from my weekend job, so it will take 40 weeks. My mum says she will add something at Christmas.",
    "career-launchpad": "I am applying for a junior data entry or customer service role at a bank or fintech in Abuja.",
  };
  const handIn = (u: User, course: Course, l: Lesson, at: number, withFile = false) => {
    const version = d.versions.find((v) => v.lessonId === l.id && v.version === l.publishedVersion)!;
    const number = d.submissions.filter((s) => s.userId === u.id && s.lessonId === l.id).length + 1;
    const fileWanted = withFile || course.slug === "career-launchpad";
    const s = {
      id: newId(), userId: u.id, courseId: course.id, lessonId: l.id, version: version.version, number, text: SAMPLES[course.slug] ?? "Here is my work.",
      ...(fileWanted && version.content.assignment?.allowFile && { file: course.slug === "career-launchpad" ? { name: `${u.firstName}-${u.lastName}-CV.pdf`, type: "application/pdf", size: 182_413 } : { name: "my-work.png", type: "image/png", size: 348_022 } }),
      status: "submitted" as const, createdAt: ago(at, 18),
    };
    d.submissions.push(s);
    // Work is handed in after reading the lesson.
    const p = progressRow(u.id, course.id, l.id, s.createdAt);
    p.contentViewedAt ??= s.createdAt;
    audit(u.id, "assignment.submitted", "Lesson", l.id, undefined, s.createdAt);
    markActive(u.id, course.id, s.createdAt);
    return s as typeof s & { status: "submitted" | "accepted" | "returned"; feedback?: string; reviewedBy?: string; reviewedAt?: string };
  };
  const view = (u: User, course: Course, l: Lesson, at: number, seconds: number) => {
    const p = progressRow(u.id, course.id, l.id, ago(at, 16));
    p.positionSeconds = seconds;
    p.updatedAt = ago(at, 16);
    markActive(u.id, course.id, p.updatedAt);
  };
  // Takes a learner through the first `count` lessons, evenly between two days.
  const learn = (key: string, slug: string, joinedAgo: number, count: number, endAgo: number, fails: Record<number, number> = {}) => {
    const u = who(key);
    const course = enrol(u, slug, joinedAgo);
    const lessons = courseOutline(u.id, course).map((i) => i.lesson);
    const n = Math.min(count, lessons.length);
    for (let i = 0; i < n; i += 1) {
      const at = n === 1 ? endAgo : joinedAgo - 0.5 - ((joinedAgo - 0.5 - endAgo) * i) / (n - 1);
      complete(u, course, lessons[i], Math.max(at, 0.1), fails[i] ?? 0);
    }
    return { u, course, lessons };
  };

  // Amina (testlearner): a finished course with a certificate, a course in progress with work waiting, one just started.
  learn("testlearner", "staying-safe-online", 72, 4, 54, { 2: 1 });
  const amina = learn("testlearner", "python-first-steps", 40, 3, 6, { 2: 1 });
  handIn(amina.u, amina.course, amina.lessons[3], 2);
  const aminaMoney = enrol(amina.u, "money-smart", 1.2);
  view(amina.u, aminaMoney, courseOutline(amina.u.id, aminaMoney)[0].lesson, 0.5, 95);
  for (const back of [33, 26, 19, 12]) markActive(amina.u.id, amina.course.id, ago(back, 19));

  learn("zainab", "staying-safe-online", 66, 4, 30);
  learn("zainab", "science-is-everywhere", 28, 2, 8);
  learn("chidinma", "science-is-everywhere", 85, 4, 50);
  learn("chidinma", "staying-safe-online", 45, 1, 44);
  const precious = learn("precious", "science-is-everywhere", 28, 1, 25);
  view(precious.u, precious.course, precious.lessons[1], 20, 130);
  // Fatima has used every attempt on a quiz: her instructor sees she needs help.
  const fatima = learn("fatima", "discover-coding-with-scratch", 50, 1, 47);
  view(fatima.u, fatima.course, fatima.lessons[1], 44, 210);
  progressRow(fatima.u.id, fatima.course.id, fatima.lessons[1].id).contentViewedAt = ago(44, 16);
  for (const at of [44, 41, 9]) tryQuiz(fatima.u, fatima.course, fatima.lessons[1], at, false);
  enrol(fatima.u, "money-smart", 10);
  const ifeoma = learn("ifeoma", "discover-coding-with-scratch", 60, 3, 9);
  handIn(ifeoma.u, ifeoma.course, ifeoma.lessons[3], 4, true);
  learn("ifeoma", "staying-safe-online", 62, 4, 35);
  learn("temitope", "discover-coding-with-scratch", 92, 4, 60, { 1: 1 });
  learn("temitope", "money-smart", 30, 2, 15);
  const aisha = learn("aisha", "python-first-steps", 55, 3, 7);
  handIn(aisha.u, aisha.course, aisha.lessons[3], 1);
  learn("aisha", "money-smart", 50, 3, 20);
  learn("adaeze", "python-first-steps", 98, 6, 45, { 2: 1 });
  learn("adaeze", "staying-safe-online", 96, 4, 80);
  const mariam = learn("mariam", "python-first-steps", 38, 2, 16);
  view(mariam.u, mariam.course, mariam.lessons[2], 5, 0);
  tryQuiz(mariam.u, mariam.course, mariam.lessons[2], 5, false);
  learn("blessing", "python-first-steps", 64, 1, 60);
  learn("blessing", "money-smart", 63, 1, 61);
  learn("blessing2", "staying-safe-online", 20, 2, 11);
  learn("blessing2", "python-first-steps", 19, 2, 10);
  learn("oluwaseun", "career-launchpad", 105, 4, 70);
  learn("oluwaseun", "staying-safe-online", 100, 4, 90);
  // Ruth's CV came back for changes, and she has sent a new one.
  const ruth = learn("ruth", "career-launchpad", 45, 1, 40);
  const first = handIn(ruth.u, ruth.course, ruth.lessons[1], 30);
  Object.assign(first, { status: "returned", feedback: "Good start, Ruth. Please remove your home address and add the Excel training you did with ROTAGI under Training.", reviewedBy: instructor.id, reviewedAt: ago(28, 12) });
  audit(instructor.id, "submission.returned", "Submission", first.id, undefined, first.reviewedAt);
  handIn(ruth.u, ruth.course, ruth.lessons[1], 3);
  const hauwa = learn("hauwa", "career-launchpad", 34, 1, 30);
  const back = handIn(hauwa.u, hauwa.course, hauwa.lessons[1], 14);
  Object.assign(back, { status: "returned", feedback: "Thanks Hauwa. Your CV is three pages: try to fit it on one or two, and add a short profile at the top.", reviewedBy: instructor.id, reviewedAt: ago(12, 10) });
  audit(instructor.id, "submission.returned", "Submission", back.id, undefined, back.reviewedAt);
  learn("joy", "career-launchpad", 16, 1, 11);
  enrol(who("joy"), "staying-safe-online", 15);
  learn("esther", "career-launchpad", 78, 1, 76);
  audit(admin.id, "user.changed", "User", who("esther").id, { reason: "Asked us to close her account while she relocates.", disabled: true }, ago(20, 10));

  // ---- Child protection concerns ----
  const officer = who("testsafeguard");
  const concern = (c: Omit<Concern, "id" | "history"> & { history?: Concern["history"] }) => {
    const row: Concern = { id: newId(), history: [], ...c };
    d.concerns.push(row);
    audit(c.reporterId, "concern.raised", "Concern", row.id, undefined, c.createdAt);
    for (const h of row.history) audit(h.by, "concern.updated", "Concern", row.id, { type: h.type }, h.at);
  };
  concern({
    reporterId: who("zainab").id, status: "new", priority: "unassessed", createdAt: ago(0.4),
    message: "Someone who says they are in my coding class sent me a message on WhatsApp asking for photos and where I live. I did not reply. I don't know who it is and I don't want to go to the next session.",
  });
  concern({
    reporterId: who("aisha").id, status: "reviewing", priority: "urgent", assignedTo: officer.id, createdAt: ago(6, 20),
    message: "A girl in my study group told me her uncle will not let her come to sessions any more and she seemed scared when she talked about home. She asked me not to tell anyone but I am worried about her.",
    history: [
      { type: "take", by: officer.id, at: ago(6, 21) },
      { type: "priority", priority: "urgent", by: officer.id, at: ago(6, 21) },
      { type: "note", text: "Spoke with Aisha by phone with her mother present. She shared the friend's first name and community. No immediate danger reported today.", by: officer.id, at: ago(5, 10) },
      { type: "escalate", to: "State Child Protection Network focal person", text: "Called the focal person and shared the details. They will arrange a home visit with the community social worker this week. Follow up on Friday.", by: officer.id, at: ago(5, 15) },
    ],
  });
  concern({
    reporterId: who("mariam").id, status: "reviewing", priority: "routine", assignedTo: officer.id, createdAt: ago(9, 13),
    message: "Someone left rude comments under one of the course videos on YouTube saying girls can't code. It is not on our site but some of the younger girls might see it.",
    history: [
      { type: "take", by: officer.id, at: ago(8, 9) },
      { type: "priority", priority: "routine", by: officer.id, at: ago(8, 9) },
      { type: "note", text: "The video is on a third-party channel, so we cannot remove comments. Asked the Programmes team whether the lesson should use YouTube's privacy-enhanced player without comments. It already does.", by: officer.id, at: ago(7, 14) },
    ],
  });
  concern({
    contact: "Parent, via the community centre office", status: "closed", priority: "routine", assignedTo: officer.id, createdAt: ago(24, 18),
    message: "I am a parent. At the Saturday session at the community centre an adult volunteer was taking photos of the girls on his own phone. Nobody asked us for permission.",
    history: [
      { type: "take", by: officer.id, at: ago(24, 19) },
      { type: "note", text: "Met the centre coordinator. The volunteer was taking photos for the ROTAGI newsletter without following the photo consent procedure.", by: officer.id, at: ago(22, 11) },
      { type: "close", text: "Photos deleted in the coordinator's presence. Volunteer re-briefed on the photo and device policy and signed it again. Parent informed of the outcome.", by: officer.id, at: ago(20, 16) },
    ],
  });

  // ---- A little more of the record ----
  const viewer = who("testviewer");
  audit(viewer.id, "report.exported", "Report", undefined, { kind: "summary", reason: "Quarterly update for the board of trustees", rows: 13, filters: {} }, ago(18, 11));
  audit(admin.id, "report.exported", "Report", undefined, { kind: "enrolments", reason: "Annual monitoring report for our funding partner", rows: 31, filters: { from: ago(120).slice(0, 10) } }, ago(8, 15));
  audit(admin.id, "user.viewed", "User", who("hadiza").id, undefined, ago(1, 9));
  audit(officer.id, "concern.list_viewed", "Concern", undefined, undefined, ago(5, 9));
}
