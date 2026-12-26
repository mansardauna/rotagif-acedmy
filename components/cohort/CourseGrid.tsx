"use client";

import Image from "next/image";
import { Brain, PenTool, Layout, Video, Code, Briefcase, CheckSquare, Headset, Search, Star, DollarSign, Share2, Clock, MonitorPlay, UserCheck } from "lucide-react";
import Slider from "./Slider";

// Every ROTAGI learning track, with which ones are taking applications. Kept up to date by the content team.

const COURSES = [
  {
    id: "price-for-profit",
    title: "Price for Profit",
    description: "Learn how to price your products for profit using practical business strategies.",
    icon: DollarSign,
    color: "bg-emerald-50 text-emerald-600",
    image: "/cohort-images/price-for-profit.jpg",
    available: false,
    applyUrl: "https://forms.gle/H1ykVRWtZ5ske7TS9",
  },
  {
    id: "artificial-intelligence",
    title: "Artificial Intelligence Skills Training",
    description: "Learn how to use AI tools to work faster and solve real problems.",
    icon: Brain,
    color: "bg-purple-50 text-purple-600",
    image: "/cohort-images/artificial-intelligence.jpg",
    available: false,
    applyUrl: "https://forms.gle/9QzVoZRTnuo7jALj6",
  },
  {
    id: "canva-training",
    title: "Canva Training",
    description: "Learn how to design eye catching graphics and marketing materials using simple tools.",
    icon: PenTool,
    color: "bg-pink-50 text-pink-600",
    image: "/cohort-images/canva-training.jpg",
    available: false,
  },
  {
    id: "product-design",
    title: "Product Design (UI/UX)",
    description: "Learn how to design user friendly digital products, create wireframes, and build clean app and website interfaces.",
    icon: Layout,
    color: "bg-teal-50 text-teal-600",
    image: "/cohort-images/uiux.jpg",
    available: false,
  },
  {
    id: "ai-video-creation",
    title: "AI Video Creation",
    description: "Learn how to create professional AI powered videos using modern tools and creative workflows.",
    icon: Video,
    color: "bg-indigo-50 text-indigo-600",
    image: "/cohort-images/ai-video-creation.jpg",
    available: false,
  },
  {
    id: "vibe-coding",
    title: "VIBE Coding",
    description: "Learn how to develop websites using modern AI and no code tools.",
    icon: Code,
    color: "bg-blue-50 text-blue-600",
    image: "/cohort-images/vibe-coding.jpg",
    available: false,
  },
  {
    id: "product-management",
    title: "Product Management",
    description: "Learn how to manage products from idea to launch using practical tools.",
    icon: Briefcase,
    color: "bg-orange-50 text-orange-600",
    image: "/cohort-images/product-management.jpg",
    available: false,
  },
  {
    id: "project-management",
    title: "Project Management",
    description: "Learn how to plan and deliver projects using effective methods.",
    icon: CheckSquare,
    color: "bg-green-50 text-green-600",
    image: "/cohort-images/project-management.jpg",
    available: false,
  },
  {
    id: "virtual-assistance",
    title: "Virtual Assistance",
    description: "Learn the tools and skills to support businesses remotely.",
    icon: Headset,
    color: "bg-pink-50 text-pink-600",
    image: "/cohort-images/virtual-assistance.jpg",
    available: false,
  },
  {
    id: "content-marketing-seo",
    title: "Content Marketing & SEO",
    description: "Learn how to create content that attracts, ranks, and converts.",
    icon: Search,
    color: "bg-yellow-50 text-yellow-600",
    image: "/cohort-images/content-marketing.jpg",
    available: false,
  },
  {
    id: "lead-with-confidence",
    title: "Lead with Confidence",
    description: "Learn how to lead with confidence, make clear decisions, and motivate others.",
    icon: Star,
    color: "bg-purple-50 text-purple-600",
    image: "/cohort-images/lead-with-confidence.jpg",
    available: false,
  },
  {
    id: "social-media-management",
    title: "Social Media Management/Marketing",
    description: "Learn how to create content, manage pages, grow audiences, and promote brands online.",
    icon: Share2,
    color: "bg-sky-50 text-sky-600",
    image: "/cohort-images/social-media.jpg",
    available: false,
  }
];

export default function CourseGrid() {
  const open = COURSES.filter((c) => c.available).length;
  return (
    <Slider
      id="tracks"
      kicker="Learning tracks"
      title="Explore our learning tracks"
      intro="Build relevant skills, gain practical experience and prepare for opportunities in the digital economy."
      aside={<span className="chip">{COURSES.length} tracks{open ? ` · ${open} open` : ""}</span>}
      items={COURSES}
      keyOf={(c) => c.id}
      render={(c) => (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-[0_18px_40px_-20px_rgb(65_18_43/0.35)]">
          <div className="relative aspect-[16/10] overflow-hidden bg-blush">
            <Image src={c.image} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 90vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#41122B]/60 to-transparent" />
            <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold ${c.available ? "bg-brand text-white" : "bg-white/90 text-plum"}`}>{c.available ? "Applications open" : "Opening soon"}</span>
            <span className="absolute bottom-3 left-3 grid size-8 place-items-center rounded-full bg-white text-brand-dark shadow-sm"><c.icon aria-hidden="true" size={15} strokeWidth={1.75} /></span>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="text-xl leading-snug">{c.title}</h3>
            <p className="mt-1.5 text-sm text-ink/80">{c.description}</p>
            <ul className="mt-4 grid gap-2 border-t border-line pt-4 text-[0.82rem]">
              <li className="flex items-center gap-2"><MonitorPlay aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-brand" />Instructor-led sessions and practical projects</li>
              <li className="flex items-center gap-2"><Clock aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-brand" />Duration to be confirmed for each intake</li>
              <li className="flex items-center gap-2"><UserCheck aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-brand" />See published cohort requirements</li>
            </ul>
            <div className="mt-auto pt-5">
              {c.available && c.applyUrl
                ? <a href={c.applyUrl} target="_blank" rel="noopener noreferrer" className="btn">Explore track →</a>
                : <span className="inline-flex items-center rounded-full bg-pale px-3 py-1 text-xs font-semibold text-plum">Applications opening soon</span>}
            </div>
          </div>
        </article>
      )}
    />
  );
}
