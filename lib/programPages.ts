// Content for the program pages under the "Program" menu:
//   /our-programs/tech-star-school
//   /our-programs/ai-digital-bridge
//
// All wording comes from ROTAGI's own program documents ("Tech Star School
// Program" and "AI & Digital Bridge"). Nothing here is generated filler.
//
// Sections that the organization still has to supply content for (the girls'
// questions) are left empty below and do NOT appear on the page until they are
// filled in. To add them, put entries in `questions.items` and redeploy.

export type Photo = {
  src: string;
  alt: string;
  /** CSS object-position, to choose which part of a photo stays visible when it is cropped. */
  position?: string;
};

export type ModelIcon = "recruit" | "train" | "curriculum" | "partner" | "deliver" | "monitor";

export type Block = {
  heading: string;
  /** Pink line shown under the heading. */
  kicker?: string;
  paragraphs?: string[];
  listIntro?: string;
  list?: string[];
  /** A highlighted line. `lead` is a number that counts up from 0. */
  highlight?: { lead?: string; text: string };
  photo: Photo;
  photoSide: "left" | "right";
};

export type ProgramPage = {
  slug: string;
  /** Name shown in the Program menu. */
  menuLabel: string;
  /** Short name used in sentences, e.g. "Bring Tech Star to Your School". */
  shortName?: string;
  title: string;
  subtitle?: string;
  /** Wide photo across the top of the page. */
  heroImage: Photo;
  intro?: string[];
  /** Portrait photo beside the introduction. */
  cardPhoto: Photo;
  /** Buttons under the introduction. "school-form" opens the school request form. */
  heroActions?: { label: string; href?: string; action?: "school-form"; style: "donate" | "outline" }[];
  /** One large, counted number under the introduction. */
  headlineStat?: { value: string; text: string };
  blocks: Block[];
  /** A full-width photo between sections. */
  bandPhoto?: Photo;
  questions?: { heading: string; kicker: string; intro: string[]; items: string[]; photo?: Photo };
  voices?: {
    heading: string;
    kicker: string;
    intro: string[];
    items: { quote: string; name: string; detail?: string }[];
    /** A photo shown beside the quotes. */
    photo?: Photo;
  };
  model?: { heading: string; kicker: string; steps: { title: string; body: string; icon: ModelIcon }[]; closing: string };
  cta: {
    heading: string;
    body: string[];
    primary: { label: string; href?: string; action?: "school-form" };
    secondary?: { label: string; href: string };
  };
  /** The donate button: a floating button while scrolling, and the circle at the end of the page. */
  support: { label: string; href: string };
};

export const PROGRAM_PAGES: ProgramPage[] = [
  {
    slug: "tech-star-school",
    menuLabel: "Tech Star School",
    shortName: "Tech Star",
    title: "Tech Star School Program",
    subtitle: "AI Education & Life Skills for Adolescent Girls",
    // Photographs from the Tech Star sessions in Abuja (JSS Kagini).
    heroImage: {
      src: "/programs/techstar/abuja-group-banner.jpg",
      alt: "Girls in school uniform standing together beside the ROTAGI banner after a Tech Star session",
      position: "50% 26%",
    },
    cardPhoto: {
      src: "/programs/techstar/abuja-girl-digital-innovator.jpg",
      alt: "A smiling girl holding a sign that reads I am a digital innovator",
    },
    intro: [
      "The ROTAGI Tech Star School Program equips adolescent girls with knowledge and practical skills in Artificial Intelligence (AI), alongside essential life skills that help them learn, grow and navigate an increasingly AI-driven world.",
      "Through regular school-based sessions, hands-on activities and guided discussions, girls explore AI and its everyday applications while developing confidence, critical thinking, communication, problem-solving and leadership skills.",
    ],
    headlineStat: {
      value: "100",
      text: "Girls Reached. Girls are gaining the knowledge and confidence to explore, question and use AI responsibly.",
    },
    heroActions: [
      { label: "Support Tech Star", href: "/donate", style: "donate" },
      { label: "Bring Tech Star to Your School", action: "school-form", style: "outline" },
    ],
    blocks: [
      {
        heading: "Tech Star: Learning AI, Building Life Skills",
        paragraphs: [
          "Through Tech Star, we bring AI and life skills education directly into schools, giving adolescent girls opportunities to learn through practical activities, guided exploration and mentorship.",
          "Our trained community ambassadors help girls understand AI, explore how it can support their learning and develop essential skills for everyday life.",
          "By combining AI education with life skills, we encourage girls to think independently, express their ideas and approach new opportunities with confidence.",
        ],
        highlight: { lead: "100", text: "girls have participated in Tech Star across three schools in Akure and Abuja, Nigeria." },
        photo: {
          src: "/programs/techstar/abuja-girl-the-future.jpg",
          alt: "A girl in a headscarf holding a sign that reads I am the future",
        },
        photoSide: "left",
      },
      {
        heading: "Tech Star School Clubs",
        kicker: "Bringing Learning into Schools",
        paragraphs: [
          "We establish Tech Star clubs in schools, creating spaces where girls can explore Artificial Intelligence and develop essential life skills.",
          "Through structured sessions and interactive activities, girls learn together, ask questions and practice what they have been taught.",
          "Working with schools and local community ambassadors, we bring learning opportunities closer to girls and support their participation in AI education.",
        ],
        highlight: { lead: "3", text: "schools have participated in Tech Star across 2 locations in Nigeria." },
        photo: {
          src: "/programs/techstar/abuja-girl-fearless.jpg",
          alt: "A smiling girl holding a sign that reads I am fearless and unstoppable",
        },
        photoSide: "right",
      },
    ],
    // Short, anonymous reflections from the Tech Star student feedback forms,
    // shown as speech bubbles on the laptop background.
    //
    // The organization's document also has a "Questions Our Girls Ask AI" section
    // (heading: "Questions Our Girls Ask AI", kicker: "Every Question Opens a New
    // Possibility"). That needs the real prompts the girls typed or asked during
    // sessions, which have not been supplied yet. When they are, replace the text
    // below with that heading, the three intro lines from the document, and the
    // questions as `items`.
    questions: {
      heading: "In Their Own Words",
      kicker: "What Our Girls Took Away",
      intro: ["Short reflections written by girls after their Tech Star sessions."],
      items: [
        "I need to be more careful about what I share online.",
        "I learned that I can be more disciplined if I focus on one thing at a time.",
        "I learned that I am capable of making responsible financial decisions.",
        "I identified my communication style.",
        "I learned that I can save money when I plan properly.",
        "I learned that I have clear dreams and ambitions for my future.",
        "I liked the session on internet rules and staying safe online.",
        "I learned how to say thank you and communicate well with my friends.",
      ],
      photo: { src: "/programs/questions-laptop.jpg", alt: "", position: "50% 85%" },
    },
    // Anonymous reflections from Tech Star student feedback forms, approved by
    // the organization for use. Credited only as "Tech Star participant".
    voices: {
      heading: "Voices From Tech Star",
      kicker: "Learning Through Their Own Experiences",
      intro: [
        "Every girl has a story to tell.",
        "Through their reflections, we hear what they have discovered, what they enjoyed and how learning about AI and life skills has influenced the way they see themselves and their opportunities.",
        "Their experiences help us celebrate progress and improve how we deliver the program.",
      ],
      items: [
        { quote: "I learned that I am actually capable of saving money when I have a clear goal.", name: "Tech Star participant" },
        {
          quote: "I enjoyed creating my future vision because it helped me imagine the kind of person I want to become.",
          name: "Tech Star participant",
        },
        { quote: "I learned that I dream bigger than I thought and that I want more for my future.", name: "Tech Star participant" },
        {
          quote: "I learned that listening is just as important as speaking when communicating with others.",
          name: "Tech Star participant",
        },
        { quote: "I learned that I can achieve my goals if I break them into smaller steps.", name: "Tech Star participant" },
        {
          quote: "I learned that it is okay to speak up for myself and express my opinions confidently while still respecting others.",
          name: "Tech Star participant",
        },
        { quote: "I discovered that I don't want to hurt others online.", name: "Tech Star participant" },
        { quote: "I realized that I pay more attention when activities are engaging.", name: "Tech Star participant" },
      ],
      photo: {
        src: "/programs/techstar/abuja-classroom-1.jpg",
        alt: "Girls writing at their desks in a Tech Star classroom session",
        position: "42% 50%",
      },
    },
    bandPhoto: {
      src: "/programs/techstar/abuja-group-steps.jpg",
      alt: "Girls in school uniform holding up papers on the school steps with a ROTAGI facilitator",
      position: "50% 30%",
    },
    model: {
      heading: "Our Implementation Model",
      kicker: "Community Led. School Based. Designed for Girls.",
      steps: [
        {
          icon: "recruit",
          title: "We Recruit Local Community Ambassadors",
          body: "We recruit ambassadors from the communities where we work, building local connections that support program delivery.",
        },
        {
          icon: "train",
          title: "We Train Our Ambassadors",
          body: "We equip our ambassadors with the knowledge and facilitation skills needed to represent ROTAGI and deliver AI and life skills education.",
        },
        {
          icon: "curriculum",
          title: "We Develop Our Curriculum",
          body: "We create structured AI and life skills learning content, with practical activities and discussions designed for adolescent girls.",
        },
        {
          icon: "partner",
          title: "We Build Partnerships",
          body: "We work with schools, education authorities and community stakeholders to bring Tech Star to girls within their learning environments.",
        },
        {
          icon: "deliver",
          title: "We Deliver School-Based Training",
          body: "Our ambassadors deliver interactive AI and life skills sessions through Tech Star school clubs, encouraging girls to learn, practice and participate.",
        },
        {
          icon: "monitor",
          title: "We Monitor and Evaluate",
          body: "We track participation, gather feedback and review program delivery to understand what is working and where improvements are needed.",
        },
      ],
      closing: "We are working to bring Tech Star to more schools and communities across Africa.",
    },
    cta: {
      heading: "Bring Tech Star to Your School",
      body: [
        "Every girl deserves an opportunity to learn about AI and develop the skills to navigate her future.",
        "We welcome schools and education partners interested in bringing Tech Star to their students.",
      ],
      primary: { label: "Bring Tech Star to Your School", action: "school-form" },
      secondary: { label: "Partner With ROTAGI", href: "/partner" },
    },
    support: { label: "Support Tech Star", href: "/donate" },
  },
  {
    slug: "ai-digital-bridge",
    menuLabel: "AI & Digital Bridge",
    title: "AI & Digital Bridge",
    subtitle: "Designed to bring AI literacy and digital skills to girls and young women in underserved African communities.",
    heroImage: {
      src: "/programs/field-group-1.jpg",
      alt: "A large group of girls and young women standing together outdoors",
      position: "50% 30%",
    },
    cardPhoto: { src: "/programs/field-lab-1.jpg", alt: "Girls working at computers in a community training room" },
    headlineStat: {
      value: "50",
      text: "Girls and young women reached. The first AI & Digital Bridge project equipped 50 girls and young women with early AI awareness and foundational digital skills.",
    },
    heroActions: [
      { label: "Support AI & Digital Bridge", href: "/donate", style: "donate" },
      { label: "Partner With Us", href: "/partner", style: "outline" },
    ],
    blocks: [
      {
        heading: "About the Program",
        paragraphs: [
          "AI & Digital Bridge was designed to expand access to artificial intelligence and digital education for girls and young women in underserved communities. Through community based learning sessions, participants develop AI awareness, digital literacy, and responsible technology skills.",
          "The program introduces girls to practical uses of AI, digital tools, and emerging technologies, helping them build the confidence and capabilities needed to participate in a technology driven world.",
        ],
        photo: { src: "/programs/field-certificate-1.jpg", alt: "A participant receiving her certificate from a facilitator" },
        photoSide: "left",
      },
      {
        heading: "What Participants Will Learn",
        listIntro: "Participants engage in practical sessions covering:",
        list: [
          "Foundational AI concepts and everyday applications",
          "Basic computer and digital literacy",
          "AI assisted learning and productivity tools",
          "Safe, responsible, and ethical use of technology",
          "Creativity, critical thinking, and problem solving",
          "Digital communication and collaboration",
        ],
        photo: { src: "/programs/field-kids-session.jpg", alt: "Children gathered around a laptop during a community session" },
        photoSide: "right",
      },
      {
        heading: "Our Impact",
        paragraphs: [
          "Many participants gained their first practical experience using digital tools and exploring how technology can support learning, creativity, and community problem solving.",
          "The program lays the foundation for ROTAGI's wider commitment to expanding AI literacy and digital inclusion for African girls and young women.",
        ],
        highlight: { lead: "50", text: "girls and young women equipped with early AI awareness and foundational digital skills." },
        photo: {
          src: "/programs/field-volunteers.jpg",
          alt: "Four ROTAGI volunteers smiling in front of the event backdrop",
          position: "50% 40%",
        },
        photoSide: "left",
      },
    ],
    bandPhoto: { src: "/programs/field-group-2.jpg", alt: "Participants holding certificates outside a community building", position: "50% 45%" },
    cta: {
      heading: "Get Involved",
      body: [
        "ROTAGI welcomes partners, donors, schools, and community organizations who wish to support the expansion of AI and digital education for girls in underserved communities.",
        "Partner with us to reach the next generation of AI-ready girls.",
      ],
      primary: { label: "Partner With Us", href: "/partner" },
    },
    support: { label: "Support AI & Digital Bridge", href: "/donate" },
  },
];

export const getProgramPage = (slug: string) => PROGRAM_PAGES.find((p) => p.slug === slug);
