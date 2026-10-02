import Image from "next/image";
import { User } from "lucide-react";

type Person = {
  name?: string;
  role?: string;
  department?: string;
  image?: string;
  // Most headshots crop safely from the top (object-top). A few have a lot
  // of empty headroom above the actual head, which crops into the face
  // instead — those get an explicit CSS object-position override here.
  objectPosition?: string;
};

// Real people already used elsewhere on the site (About page's leadership
// carousel) — reused here rather than duplicated with different data.
const STAFF: Person[] = [
  { name: "Arokoyo Olayemi", role: "Executive Director", image: "/Arokoyo.png" },
  { name: "Halimah Muhammad", role: "Junior Project Manager", department: "Operations Department", image: "/team/halimah-muhammad.jpg" },
  { name: "Paul Anyebe", role: "Full Stack Developer", department: "IT Department", image: "/team/paul-anyebe.jpeg" },
  { name: "Courage Umunna", role: "Social Media Manager", department: "Designer Department", image: "/team/courage-umunna.jpg" },
  { name: "Barnabas Orsar", role: "Junior Project Manager", department: "Brand Storytelling & Communications", image: "/team/barnabas-orsar.jpeg" },
  { name: "Lola Inès Raïssa Agondogo", role: "Junior Project Manager", department: "Program Department", image: "/team/lola-agondogo.jpeg", objectPosition: "center 24%" },
  { name: "Precious Oyewole", role: "Junior Project Manager", department: "Communication Department", image: "/team/precious-oyewole.jpeg" },
  // Unlike the others, this photo has a lot of empty wall space above his
  // head — top-cropping this one cuts into his chin/beard instead, so it
  // needs its own crop position rather than the shared default.
  { name: "Samuel Kofoworola", role: "Junior Project Manager", department: "Program Department", image: "/team/samuel-kofoworola.jpeg", objectPosition: "center 41%" },
  { name: "Ali Muhammad", role: "Accountant", department: "Account Department", image: "/team/ali-muhammad.jpeg" },
  { name: "Olajumoke Oguntoyinbo", role: "Community & Operation Coordinator", image: "/team/olajumoke-oguntoyinbo.jpg" },
  { name: "Tosin Adebowale", role: "Ambassador", image: "/team/tosin-adebowale.jpeg" },
  { name: "Isah Godslove Sunday", role: "Ambassador", image: "/team/isah-sunday.jpg" },
  { name: "Mary Oyetunji", role: "Ambassador", image: "/team/mary-oyetunji.jpg" },
];

const ADVISORY_BOARD: Person[] = [
  { name: "Dr. Tolulope Oko-Igare", role: "Advisory Board", image: "/Tolulope.png" },
  { name: "Adetoro Okide", role: "Advisory Board", image: "/Adetoro.png" },
  { name: "Abisayo Busari Akinnadeju", role: "Advisory Board", image: "/Busari.png" },
];

// Reserved, clearly-labeled slots so the page reads as "more team members
// coming soon" rather than looking incomplete or broken. Swap these out for
// real Person entries (with a photo) as bios/headshots come in.
// Staff photos are in now — no more blank reserved slots needed.
const STAFF_PLACEHOLDER_COUNT = 0;
// Advisory board is complete at 3 members for now — no reserved slots.
const ADVISORY_PLACEHOLDER_COUNT = 0;

function PersonCard({ person }: { person: Person }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="relative w-full aspect-square bg-white">
        {person.image ? (
          <Image
            src={person.image}
            alt={person.name || "Team member"}
            fill
            className="object-cover"
            style={{ objectPosition: person.objectPosition || "top" }}
          />
        ) : null}
      </div>
      <div className="p-5 text-center">
        {person.name ? (
          <h3 className="font-cal-sans text-gray-900 text-lg">{person.name}</h3>
        ) : (
          <h3 className="font-cal-sans text-gray-400 text-lg italic">Name Coming Soon</h3>
        )}
        {person.role ? (
          <p className="text-secondary text-sm font-semibold mt-1">{person.role}</p>
        ) : (
          <p className="text-gray-400 text-sm font-semibold italic mt-1">Role Coming Soon</p>
        )}
        {person.department ? (
          <p className="text-gray-500 text-xs mt-0.5">{person.department}</p>
        ) : null}
      </div>
    </div>
  );
}

function PlaceholderCard({ role }: { role: string }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-gray-200 overflow-hidden">
      <div className="relative w-full aspect-square bg-gray-50 flex items-center justify-center">
        <User className="w-14 h-14 text-gray-300" strokeWidth={1.5} />
      </div>
      <div className="p-5 text-center">
        <h3 className="font-cal-sans text-gray-400 text-lg italic">Name Coming Soon</h3>
        <p className="text-gray-400 text-sm font-semibold mt-1">{role}</p>
      </div>
    </div>
  );
}

export default function TeamPage() {
  return (
    <main className="min-h-screen bg-white font-dm-sans">
      {/* Hero */}
      <section className="bg-secondary py-20 px-6 text-center lg:mx-4 lg:rounded-2xl mt-6 md:mt-0">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-white font-cal-sans text-4xl md:text-5xl uppercase mb-4">
            Our Team &amp; Advisory Board
          </h1>
          <p className="text-white/80 text-sm md:text-base leading-relaxed">
            Meet the people driving ROTAGI&apos;s mission to equip African girls and young
            women with the skills, mentorship, and opportunities to thrive in tech.
          </p>
        </div>
      </section>

      {/* Staff */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-cal-sans text-3xl md:text-4xl text-gray-900 mb-3">Our Team</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
            {STAFF.map((person) => (
              <PersonCard key={person.name || person.image} person={person} />
            ))}
            {Array.from({ length: STAFF_PLACEHOLDER_COUNT }, (_, i) => (
              <PlaceholderCard key={`staff-placeholder-${i}`} role="Staff" />
            ))}
          </div>
        </div>
      </section>

      {/* Advisory Board */}
      <section className="py-20 px-6 bg-primary">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-cal-sans text-3xl md:text-4xl text-gray-900 mb-3">
              Advisory Board
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Experienced voices guiding ROTAGI&apos;s strategy and growth.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
            {ADVISORY_BOARD.map((person) => (
              <PersonCard key={person.name} person={person} />
            ))}
            {Array.from({ length: ADVISORY_PLACEHOLDER_COUNT }, (_, i) => (
              <PlaceholderCard key={`advisory-placeholder-${i}`} role="Advisory Board" />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
