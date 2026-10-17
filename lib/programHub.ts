// Content for the "Our Programs" hub (/our-programs and /our-programs/[slug]).
//
// Source: the ROTAGI Programme Register (17 Oct 2026), the Tech Star School
// program page draft, and the Q3 2026 report. Edit statuses and copy here;
// both pages read from this file.

export type ProgramStatus = "ongoing" | "upcoming" | "past";
export type Pillar = "Mindset" | "Skillset" | "Future-Set";
export type ProgramIcon = "school" | "laptop" | "map" | "chart" | "platform" | "sparkles" | "compass";

export type Module = {
  name: string;
  audience: string;
  ages?: string;
  format: string;
  pillar?: Pillar;
  note?: string;
};

export type ProgramLink = { label: string; href: string; external?: boolean };

export type ProgramHubItem = {
  slug: string;
  title: string;
  tagline: string;
  /** TODO(confirm): statuses marked "confirm" below were not stated in the register. */
  status: ProgramStatus;
  summary: string;
  icon: ProgramIcon;
  pillars: Pillar[];
  audience: string;
  ages?: string;
  format: string;
  location?: string;
  /** Card and hero image. Omit to use the brand gradient. */
  image?: string;
  /** If set, the card links here instead of to the detail page. */
  externalPage?: string;
  about: string[];
  modules?: { heading: string; items: Module[] };
  highlights?: { title: string; body: string }[];
  steps?: { title: string; body: string }[];
  stats?: { value: string; label: string }[];
  places?: { place: string; lines: string[] }[];
  gallery?: { src: string; alt: string }[];
  note?: string;
  cta: { heading: string; body: string; links: ProgramLink[] };
};

export const STATUS_LABEL: Record<ProgramStatus, string> = {
  ongoing: "Ongoing",
  upcoming: "Upcoming",
  past: "Past",
};

export const PILLARS: { name: Pillar; meaning: string; blurb: string }[] = [
  {
    name: "Mindset",
    meaning: "Confidence and leadership",
    blurb: "Building the self-belief, communication and decision-making skills that help girls lead.",
  },
  {
    name: "Skillset",
    meaning: "Practical digital tech training",
    blurb: "Hands-on skills in the tools and technologies that open doors to work and business.",
  },
  {
    name: "Future-Set",
    meaning: "AI literacy",
    blurb: "Understanding, questioning and using artificial intelligence with confidence.",
  },
];

const WAITLIST = "https://forms.office.com/r/EEBttdeyFE?origin=lprLink";

export const PROGRAM_HUB: ProgramHubItem[] = [
  {
    slug: "tech-star-school",
    title: "Tech Star School",
    tagline: "AI, digital and life skills, taught in the classroom.",
    status: "past", // confirmed in chat: Tech Star School is a past program
    summary:
      "ROTAGI's school-based learning initiative bringing foundational AI education, digital skills, responsible technology use and life skills into African schools.",
    icon: "school",
    pillars: ["Mindset", "Future-Set"],
    audience: "Girls in school, with a pathway for women",
    ages: "10 to 18 (and 18 to 40)",
    format: "In person, with self-paced versions coming on the ROTAGI LMS",
    location: "Akure, Ondo State and Abuja, FCT",
    image: "/GroupOfStudent.png",
    about: [
      "Tech Star is ROTAGI's school-based learning initiative, created to make early technology education accessible, engaging and relevant for African girls.",
      "Through structured school clubs, practical activities and guided discussions, girls are introduced to artificial intelligence, basic digital skills, responsible technology use and life skills.",
      "Launched in Akure, Ondo State, on 11 June 2026, the program later expanded to Abuja, FCT. Using technology is not the same as understanding it, so Tech Star helps girls begin to understand, question and engage confidently with the digital tools shaping their lives.",
    ],
    highlights: [
      { title: "AI literacy", body: "Foundational AI concepts, everyday applications and how AI can support learning." },
      { title: "Basic digital skills", body: "Familiarity with digital tools and confidence in technology-enabled learning." },
      { title: "Responsible technology use", body: "Digital safety, critical thinking and the thoughtful, ethical use of AI." },
      { title: "Life skills", body: "Communication, confidence, problem-solving and informed decision-making." },
    ],
    modules: {
      heading: "Tech Star School strands",
      items: [
        { name: "She Ignite", ages: "10 to 12", audience: "Girls", format: "In person / self-paced (LMS)", pillar: "Mindset" },
        { name: "She Blossom (Life Skills)", ages: "13 to 15", audience: "Girls", format: "In person / self-paced (LMS)", pillar: "Mindset" },
        { name: "She Blaze (Life Skills)", ages: "16 to 18", audience: "Girls", format: "In person / self-paced (LMS)", pillar: "Mindset" },
        { name: "She Ascend", ages: "18 to 40", audience: "Women", format: "To be decided after survey results", pillar: "Mindset" },
        { name: "She Blossom (AI Skills)", ages: "13 to 15", audience: "Girls", format: "Paper-based (in person) / self-paced (LMS)", pillar: "Future-Set" },
        { name: "She Blaze (AI Skills)", ages: "16 to 18", audience: "Girls", format: "Paper-based (in person) / self-paced (LMS)", pillar: "Future-Set" },
      ],
    },
    steps: [
      { title: "In-school access", body: "Learning comes directly to participating schools and familiar classroom environments." },
      { title: "Practical exploration", body: "Approachable explanations, activities and discussion connect AI with everyday life." },
      { title: "Confidence and growth", body: "Technology foundations are combined with life skills and room to ask questions." },
    ],
    stats: [
      { value: "100", label: "Girls reached" },
      { value: "3", label: "Participating schools" },
      { value: "2", label: "Locations in Nigeria" },
      { value: "16", label: "Learning sessions" },
    ],
    places: [
      {
        place: "Akure, Ondo State",
        lines: ["Where Tech Star began, launched on 11 June 2026.", "Owajoba High School", "Muslim Unity Secondary Academy"],
      },
      {
        place: "Abuja, FCT",
        lines: ["Expanded here after the Akure launch.", "Junior Secondary School (JSS) Kagini"],
      },
    ],
    note: "The first implementation used a four-week, club-based model with 16 structured learning sessions.",
    cta: {
      heading: "Help bring Tech Star to more schools",
      body: "We welcome enquiries from schools, educators, foundations, companies, technical volunteers and partners who share our commitment to girls' technology education.",
      links: [
        { label: "Partner with us", href: "/partner" },
        { label: "Volunteer", href: "/volunteer" },
        { label: "Donate", href: "/donate" },
      ],
    },
  },
  {
    slug: "she-tech-skills",
    title: "She Tech Skills",
    tagline: "Online tech trainings for women, one practical skill at a time.",
    status: "ongoing", // confirm: new intakes open as they are announced (see /cohort)
    summary:
      "Seven online trainings that help women learn practical digital skills, from design and marketing to coding and AI video.",
    icon: "laptop",
    pillars: ["Skillset", "Future-Set"],
    audience: "Women",
    ages: "Adult",
    format: "Online",
    image: "/cohort-images/uiux.jpg",
    about: [
      "She Tech Skills is ROTAGI's set of online trainings for adult women. Each training focuses on one practical skill that can be used to find work, grow a business or move into tech.",
      "Intakes open as cohorts are announced. See the Cohort page for what is open right now and how to apply.",
    ],
    modules: {
      heading: "Trainings in this program",
      items: [
        { name: "Canva", audience: "Women", format: "Online", pillar: "Skillset" },
        { name: "UI-UX", audience: "Women", format: "Online", pillar: "Skillset" },
        { name: "Digital Marketing", audience: "Women", format: "Online", pillar: "Skillset" },
        { name: "Financial Literacy", audience: "Women", format: "Online", pillar: "Skillset" },
        { name: "Vibe Coding", audience: "Women", format: "Online", pillar: "Skillset" },
        { name: "Price It Right", audience: "Women", format: "Online", pillar: "Skillset" },
        { name: "AI Video Creation", audience: "Women", format: "Online", pillar: "Future-Set" },
      ],
    },
    stats: [
      { value: "7", label: "Online trainings" },
      { value: "288", label: "Registered for UI/UX Design" },
      { value: "246", label: "Registered for AI Video Creation" },
    ],
    cta: {
      heading: "See what is open for applications",
      body: "Browse the full course list on the Cohort page and apply for any training that is open.",
      links: [{ label: "View cohort courses", href: "/cohort" }],
    },
  },
  {
    slug: "community-bridge-project",
    title: "AI & Digital Bridge",
    tagline: "Taking digital and AI skills to the Isokan community, Akure.",
    status: "upcoming", // confirmed in chat: AI & Digital Bridge is upcoming
    summary:
      "The Community Bridge Project brings in-person digital foundations and practical computer and AI skills to girls and women in the Isokan Community, Akure South, Ondo State.",
    icon: "map",
    pillars: ["Skillset", "Future-Set"],
    audience: "Girls and women",
    ages: "10 to 40",
    format: "In person",
    location: "Isokan Community, Akure South, Ondo State",
    image: "/programs/field-group-1.jpg",
    about: [
      "The Community Bridge Project (AI & Digital Bridge) takes technology training to where girls and women live, starting with the Isokan Community in Akure South, Ondo State.",
      "Younger girls begin with digital foundations. Older girls and women learn practical computer and AI skills they can use in school, work and business.",
    ],
    modules: {
      heading: "Learning tracks",
      items: [
        { name: "Digital foundations", ages: "10 to 14", audience: "Girls", format: "In person", pillar: "Skillset", note: "Isokan Community, Akure South" },
        { name: "Practical computer and AI skills", ages: "15 to 40", audience: "Girls and women", format: "In person", pillar: "Future-Set", note: "Isokan Community, Akure South" },
      ],
    },
    gallery: [
      { src: "/programs/field-group-2.jpg", alt: "A large group of girls and women holding certificates outside a community building" },
      { src: "/programs/field-lab-1.jpg", alt: "Girls working at computers in a community training room" },
      { src: "/programs/field-lab-2.jpg", alt: "A facilitator helping two learners at a computer" },
      { src: "/programs/field-certificate-1.jpg", alt: "A learner receiving a certificate from a facilitator" },
      { src: "/programs/field-certificate-2.jpg", alt: "A learner holding up her certificate beside the facilitator" },
      { src: "/programs/field-registration.jpg", alt: "Volunteers registering participants at a branded table" },
      { src: "/programs/field-kids-laptop.jpg", alt: "Young children gathered around a laptop with a volunteer" },
      { src: "/programs/field-team.jpg", alt: "The ROTAGI team and volunteers standing in front of the event backdrop" },
    ],
    cta: {
      heading: "Be part of the bridge",
      body: "Volunteer on the ground, partner with us or support the next sessions.",
      links: [
        { label: "Volunteer", href: "/volunteer" },
        { label: "Partner with us", href: "/partner" },
        { label: "Donate", href: "/donate" },
      ],
    },
  },
  {
    slug: "datacamp-scholarship",
    title: "DataCamp Scholarship",
    tagline: "Data analytics skills for women, with 50 scholarship licences.",
    status: "ongoing", // confirm: register lists Cohort 1 but gives no dates or status
    summary:
      "A scholarship that gives women access to DataCamp's data analytics learning, self-paced online with a weekly live session.",
    icon: "chart",
    pillars: ["Skillset"],
    audience: "Women",
    format: "Online, self-paced, with a weekly live session",
    image: "/cohort-images/data-analysis.png",
    about: [
      "The DataCamp Scholarship supports women to learn data analytics online, at their own pace, with a weekly live session to keep learners on track.",
      "Cohort 1 offers 50 licences.",
    ],
    modules: {
      heading: "Cohort",
      items: [{ name: "Data Analytics, Cohort 1", audience: "Women", format: "Online, self-paced, weekly live session", pillar: "Skillset", note: "50 licences" }],
    },
    stats: [{ value: "50", label: "Scholarship licences in Cohort 1" }],
    cta: {
      heading: "Interested in the next intake?",
      body: "Get in touch and we will share how applications will work.",
      links: [{ label: "Contact us", href: "/contact" }],
    },
  },
  {
    slug: "rotagi-lms",
    title: "ROTAGI Learning Platform",
    tagline: "One online home for She Ignite, Blossom, Blaze and Ascend.",
    status: "upcoming", // register note: LMS currently in development
    summary:
      "ROTAGI's learning platform will host the self-paced versions of the She Ignite, She Blossom, She Blaze and She Ascend programs.",
    icon: "platform",
    pillars: ["Mindset", "Skillset", "Future-Set"],
    audience: "All She participants",
    ages: "10 to 40",
    format: "Online platform",
    image: "/KeyBoardgirls.png",
    about: [
      "The ROTAGI Learning Platform is being built to host She Ignite, She Blossom, She Blaze and She Ascend, so girls and women can learn at their own pace.",
      "The platform is currently in development. The self-paced versions of the school programs become available when it launches.",
    ],
    cta: {
      heading: "Be first to know",
      body: "Join the waitlist and we will tell you when the platform opens.",
      links: [{ label: "Join the waitlist", href: WAITLIST, external: true }],
    },
  },
  {
    slug: "she-empower",
    title: "SHE Empower",
    tagline: "ROTAGI's flagship program for girls in tech.",
    status: "upcoming", // confirmed in chat: upcoming
    summary: "Our flagship program for girls in tech. Full details are on the SHE Empower page.",
    icon: "sparkles",
    pillars: ["Mindset", "Skillset", "Future-Set"],
    audience: "Girls",
    format: "See the SHE Empower page",
    image: "/she-empower-image.jpg",
    externalPage: "/sheempower",
    about: ["Full details are on the SHE Empower page."],
    cta: { heading: "Learn more", body: "", links: [{ label: "Go to SHE Empower", href: "/sheempower" }] },
  },
  {
    slug: "program-pathways",
    title: "Program Pathways",
    tagline: "A learning pathway for every age, from 10 to 40.",
    status: "upcoming", // confirmed in chat: Pathways are upcoming
    summary: "Four pathways, She Ignite, She Blossom, She Blaze and She Ascend, that grow with a girl from first curiosity to confident leadership.",
    icon: "compass",
    pillars: ["Mindset", "Future-Set"],
    audience: "Girls and women",
    ages: "10 to 40",
    format: "In person and self-paced",
    image: "/programs-hero.jpg",
    externalPage: "/programs",
    about: ["See the full pathways, with outcomes and prerequisites for each age group, on the Programs page."],
    cta: { heading: "Explore the pathways", body: "", links: [{ label: "View pathways", href: "/programs" }] },
  },
];

export const getHubProgram = (slug: string) => PROGRAM_HUB.find((p) => p.slug === slug);
