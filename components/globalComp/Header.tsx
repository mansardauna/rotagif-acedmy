"use client";

import { useState, useEffect, useRef } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Button from "@/components/ui/Button";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import React from "react";

const weAreDropdown = [
  {
    label: "About Us",
    href: "/about",
    description: "Our mission, story, and why we exist",
    iconSrc: "/icons/about-us.png",
  },
  {
    label: "Our Team",
    href: "/team",
    description: "The people behind ROTAGI",
    iconSrc: "/icons/team.png",
  },
  {
    label: "Volunteer",
    href: "/volunteer",
    description: "Give your time and skills",
    iconSrc: "/icons/volunteer.png",
  },
  {
    label: "Partner",
    href: "/partner",
    description: "Collaborate with us",
    iconSrc: "/icons/partner.png",
  },
];

type ProgrammeLink = {
  label: string;
  description: string;
  // No href means the program has no page yet, so it is shown but not clickable.
  href?: string;
  children?: { label: string; href: string }[];
};

const programmesGroups: { heading: string; items: ProgrammeLink[] }[] = [
  {
    heading: "Past",
    items: [
      {
        label: "TECH STAR School",
        description: "A past ROTAGI program",
      },
    ],
  },
  {
    heading: "Upcoming",
    items: [
      {
        label: "SHE Empower",
        description: "Our flagship program for girls in tech",
        href: "/sheempower",
      },
      {
        label: "AI & Digital Bridge",
        description: "Our AI and digital skills bridge program",
      },
      {
        label: "Program Pathways",
        description: "Learning pathways for every age",
        href: "/programs",
        children: [
          { label: "SHE Ignite", href: "/programs/she-ignite" },
          { label: "SHE Blossom", href: "/programs/she-blossom" },
          { label: "SHE Blaze", href: "/programs/she-blaze" },
          { label: "SHE Ascend", href: "/programs/she-ascend" },
        ],
      },
    ],
  },
];

const PROGRAMME_PREFIXES = ["/programs", "/sheempower"];

const navItems = [
  { label: "Who We Are", dropdown: weAreDropdown },
  // The Program dropdown is hidden from the nav for now, per org request.
  // Remove `hidden: true` to bring it back.
  { label: "Program", groups: programmesGroups, hidden: true },
  // Hidden until the org approves /our-programs. The page is live at that
  // address for review; remove `hidden: true` to show it in the menu.
  { label: "Activities", href: "/our-programs", hidden: true },
  { label: "Cohort", href: "/cohort" },
  { label: "SHE EMPOWER", href: "/sheempower" },
  // { label: "Blog", href: "/blog" }, hidden from the nav for now, per org request
  { label: "Contact", href: "/contact" },
] as const;

const visibleNavItems = navItems.filter((item) => !("hidden" in item));

export default function Header() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [lastProgramSlug, setLastProgramSlug] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  // Which desktop / mobile dropdown is open, by its nav label (null = none).
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => {
    setIsOpen(false);
    setMobileMenu(null);
  };

  // Close an open desktop dropdown on outside click or Escape.
  useEffect(() => {
    if (!openMenu) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openMenu]);

  useEffect(() => {
    const checkAuth = () => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("accessToken")
          : null;
      setIsLoggedIn(Boolean(token));

      const adminUser =
        typeof window !== "undefined"
          ? localStorage.getItem("adminUser")
          : null;
      setIsAdmin(Boolean(adminUser));

      const slug =
        typeof window !== "undefined"
          ? localStorage.getItem("lastProgramSlug")
          : null;
      setLastProgramSlug(slug);
    };

    checkAuth();

    // Listen for storage changes (e.g., logout in another tab or manual clear)
    window.addEventListener("storage", checkAuth);

    // Also check on focus to be sure
    window.addEventListener("focus", checkAuth);

    return () => {
      window.removeEventListener("storage", checkAuth);
      window.removeEventListener("focus", checkAuth);
    };
  }, []);

  const isWeAreActive = weAreDropdown.some((item) => pathname.startsWith(item.href));
  const isProgrammesActive = PROGRAMME_PREFIXES.some((p) => pathname.startsWith(p));
  const isMenuActive = (label: string) =>
    label === "Program" ? isProgrammesActive : isWeAreActive;

  const isProgramsPage = pathname === "/programs";
  const isProgramDetailPage =
    pathname.startsWith("/programs/") && pathname !== "/programs";
  const programSlug = isProgramDetailPage
    ? pathname.split("/").pop() || null
    : null;

  const getProgramName = (slug: string | null) => {
    switch (slug) {
      case "she-ignite":
        return "She Ignite";
      case "she-blossom":
        return "She Blossom";
      case "she-blaze":
        return "She Blaze";
      case "she-ascend":
        return "She Ascend";
      default:
        return "";
    }
  };

  const programName = getProgramName(programSlug);

  const getStartedText = isLoggedIn ? "Dashboard" : "Join Waitlist";

  const getStartedHref = isLoggedIn
    ? isAdmin
      ? "/admin/dashboard"
      : lastProgramSlug
        ? `/program/${lastProgramSlug}/dashboard`
        : "/dashboard"
    : "https://forms.office.com/r/EEBttdeyFE?origin=lprLink";

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-white backdrop-blur-md">
        <div className="mx-auto flex max-w-11/12 items-center justify-between px-4 py-3 md:px-10">
          {/* Logo */}
          <div className="shrink-0">
            <Link
              href="/"
              aria-label="ROTAGI Home"
              className="transition-opacity hover:opacity-80"
            >
              <Image
                src="/logo.png"
                alt="ROTAGI Logo"
                width={120}
                height={50}
                className="h-12 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav
            ref={navRef}
            className="hidden items-center gap-6 2xl:gap-8 xl:flex"
            aria-label="Desktop navigation"
          >
            {visibleNavItems.map((item) =>
              "groups" in item ? (
                <div key={item.label} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === item.label ? null : item.label))}
                    aria-expanded={openMenu === item.label}
                    aria-haspopup="true"
                    className={`flex items-center gap-1 text-sm font-medium uppercase transition-colors hover:text-secondary focus-visible:outline-2 focus-visible:outline-secondary focus-visible:outline-offset-4 rounded-sm ${
                      isMenuActive(item.label) ? "text-secondary" : "text-gray-700"
                    }`}
                  >
                    {item.label}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${openMenu === item.label ? "rotate-180" : ""}`}
                    />
                  </button>

                  <AnimatePresence>
                    {openMenu === item.label && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute left-1/2 top-full z-10 mt-4 w-96 max-h-[75vh] -translate-x-1/2 overflow-y-auto rounded-3xl border border-gray-100 bg-white p-3 shadow-2xl shadow-black/10"
                      >
                        {item.groups.map((group, gi) => (
                          <div key={group.heading} className={gi > 0 ? "mt-2 border-t border-gray-100 pt-3" : ""}>
                            <p className="px-3.5 pb-1 text-[11px] font-bold uppercase tracking-widest text-secondary">
                              {group.heading}
                            </p>
                            {group.items.map((sub) => {
                              const active = sub.href ? (sub.href === "/programs" ? pathname === "/programs" : pathname.startsWith(sub.href)) : false;
                              const body = (
                                <>
                                  <span
                                    className={`text-sm font-semibold uppercase tracking-wide ${
                                      active ? "text-secondary" : "text-gray-900"
                                    }`}
                                  >
                                    {sub.label}
                                    {!sub.href && (
                                      <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium normal-case tracking-normal text-gray-500">
                                        Page coming soon
                                      </span>
                                    )}
                                  </span>
                                  <span className="mt-0.5 text-xs leading-snug text-gray-500">{sub.description}</span>
                                </>
                              );
                              return (
                                <div key={sub.label}>
                                  {sub.href ? (
                                    <Link
                                      href={sub.href}
                                      onClick={() => setOpenMenu(null)}
                                      className={`flex flex-col rounded-2xl px-3.5 py-2.5 transition-colors ${
                                        active ? "bg-primary" : "hover:bg-primary/60"
                                      }`}
                                    >
                                      {body}
                                    </Link>
                                  ) : (
                                    <div className="flex flex-col rounded-2xl px-3.5 py-2.5 opacity-80">{body}</div>
                                  )}
                                  {sub.children && (
                                    <div className="ml-6 mb-1 flex flex-col border-l border-gray-100 pl-3">
                                      {sub.children.map((c) => (
                                        <Link
                                          key={c.href}
                                          href={c.href}
                                          onClick={() => setOpenMenu(null)}
                                          className={`rounded-lg px-3 py-1.5 text-sm transition-colors hover:bg-primary/60 hover:text-secondary ${
                                            pathname === c.href ? "font-semibold text-secondary" : "text-gray-700"
                                          }`}
                                        >
                                          {c.label}
                                        </Link>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : "dropdown" in item ? (
                <div key={item.label} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === item.label ? null : item.label))}
                    aria-expanded={openMenu === item.label}
                    aria-haspopup="true"
                    className={`flex items-center gap-1 text-sm font-medium uppercase transition-colors hover:text-secondary focus-visible:outline-2 focus-visible:outline-secondary focus-visible:outline-offset-4 rounded-sm ${
                      isWeAreActive ? "text-secondary" : "text-gray-700"
                    }`}
                  >
                    {item.label}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${openMenu === item.label ? "rotate-180" : ""}`}
                    />
                  </button>

                  <AnimatePresence>
                    {openMenu === item.label && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute left-1/2 top-full z-10 mt-4 w-80 -translate-x-1/2 overflow-hidden rounded-3xl border border-gray-100 bg-white p-2 shadow-2xl shadow-black/10"
                      >
                        {/* Beak pointing back to the trigger */}
                        <div className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-gray-100 bg-white" />

                        {item.dropdown.map((sub) => {
                          const active = pathname.startsWith(sub.href);
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              onClick={() => setOpenMenu(null)}
                              className={`group/item relative flex items-start gap-3.5 rounded-2xl px-3.5 py-3 transition-colors ${
                                active ? "bg-primary" : "hover:bg-primary/60"
                              }`}
                            >
                              <span
                                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white border transition-all ${
                                  active
                                    ? "border-secondary ring-2 ring-secondary/30"
                                    : "border-gray-100 group-hover/item:border-secondary group-hover/item:ring-2 group-hover/item:ring-secondary/30 group-hover/item:scale-105"
                                }`}
                              >
                                <Image
                                  src={sub.iconSrc}
                                  alt=""
                                  width={50}
                                  height={50}
                                  className="h-[50px] w-[50px] object-contain"
                                />
                              </span>
                              <span className="flex flex-col pt-0.5">
                                <span
                                  className={`text-sm font-semibold uppercase tracking-wide ${
                                    active ? "text-secondary" : "text-gray-900"
                                  }`}
                                >
                                  {sub.label}
                                </span>
                                <span className="mt-0.5 text-xs leading-snug text-gray-500">
                                  {sub.description}
                                </span>
                              </span>
                            </Link>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  className="text-sm font-medium text-gray-700 uppercase transition-colors hover:text-secondary focus-visible:outline-2 focus-visible:outline-secondary focus-visible:outline-offset-4 rounded-sm"
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          {/* Desktop Action */}
          <div className="hidden xl:block">
            <Button
              variant="secondary"
              size="md"
              href={getStartedHref}
              className="mr-2 border-2 text-sm uppercase border-gray-300 rounded-full font-medium cursor-pointer"
            >
              {getStartedText}
            </Button>
            <Button
              variant="primary"
              size="md"
              href="/donate"
              className="uppercase text-sm cursor-pointer"
            >
              Donate Now
            </Button>
          </div>

          {/* Mobile Hamburger Button */}
          <button
            className="rounded-full p-2 text-gray-900 transition-colors hover:bg-gray-100 xl:hidden focus-visible:ring-2 focus-visible:ring-secondary outline-none"
            onClick={toggleMenu}
            aria-label={isOpen ? "Close main menu" : "Open main menu"}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu Panel */}
        <div
          id="mobile-menu"
          className={`fixed inset-x-0 top-[60px] z-50 overflow-y-auto bg-white shadow-xl transition-all duration-300 ease-in-out xl:hidden ${
            isOpen
              ? "max-h-[calc(100vh-60px)] border-b border-gray-100 opacity-100"
              : "max-h-0 opacity-0"
          }`}
        >
          <div className="flex flex-col gap-4 p-6">
            <nav className="flex flex-col gap-4" aria-label="Mobile navigation">
              {visibleNavItems.map((item) =>
                "groups" in item ? (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => setMobileMenu((prev) => (prev === item.label ? null : item.label))}
                      aria-expanded={mobileMenu === item.label}
                      className={`flex w-full items-center justify-between text-lg font-medium uppercase transition-colors hover:text-secondary ${
                        isMenuActive(item.label) ? "text-secondary" : "text-gray-900"
                      }`}
                    >
                      {item.label}
                      <ChevronDown
                        className={`h-5 w-5 transition-transform duration-200 ${mobileMenu === item.label ? "rotate-180" : ""}`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {mobileMenu === item.label && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="flex flex-col gap-1 py-2 pl-1">
                            {item.groups.map((group) => (
                              <div key={group.heading} className="mb-2">
                                <p className="px-3 pb-1 text-xs font-bold uppercase tracking-widest text-secondary">
                                  {group.heading}
                                </p>
                                {group.items.map((sub) => (
                                  <div key={sub.label}>
                                    {sub.href ? (
                                      <Link
                                        href={sub.href}
                                        onClick={closeMenu}
                                        className="flex flex-col rounded-xl px-3 py-2 text-gray-800 transition-colors hover:bg-primary/60"
                                      >
                                        <span className="text-base font-medium uppercase">{sub.label}</span>
                                        <span className="text-xs text-gray-500">{sub.description}</span>
                                      </Link>
                                    ) : (
                                      <div className="flex flex-col rounded-xl px-3 py-2 text-gray-500">
                                        <span className="text-base font-medium uppercase">
                                          {sub.label}{" "}
                                          <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] normal-case">
                                            Page coming soon
                                          </span>
                                        </span>
                                        <span className="text-xs">{sub.description}</span>
                                      </div>
                                    )}
                                    {sub.children && (
                                      <div className="ml-5 flex flex-col border-l border-gray-100 pl-3">
                                        {sub.children.map((c) => (
                                          <Link
                                            key={c.href}
                                            href={c.href}
                                            onClick={closeMenu}
                                            className="rounded-lg px-3 py-1.5 text-sm text-gray-700 hover:bg-primary/60 hover:text-secondary"
                                          >
                                            {c.label}
                                          </Link>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : "dropdown" in item ? (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => setMobileMenu((prev) => (prev === item.label ? null : item.label))}
                      aria-expanded={mobileMenu === item.label}
                      className={`flex w-full items-center justify-between text-lg font-medium uppercase transition-colors hover:text-secondary ${
                        isWeAreActive ? "text-secondary" : "text-gray-900"
                      }`}
                    >
                      {item.label}
                      <ChevronDown
                        className={`h-5 w-5 transition-transform duration-200 ${mobileMenu === item.label ? "rotate-180" : ""}`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {mobileMenu === item.label && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="flex flex-col gap-1 py-2 pl-1">
                            {item.dropdown.map((sub) => {
                              const active = pathname.startsWith(sub.href);
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                                    active ? "bg-primary text-secondary" : "text-gray-600 hover:bg-primary/60"
                                  }`}
                                  onClick={closeMenu}
                                >
                                  <span
                                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white border ${
                                      active ? "border-secondary ring-2 ring-secondary/30" : "border-gray-100"
                                    }`}
                                  >
                                    <Image
                                      src={sub.iconSrc}
                                      alt=""
                                      width={40}
                                      height={40}
                                      className="h-10 w-10 object-contain"
                                    />
                                  </span>
                                  <span className="text-base font-medium uppercase">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="text-lg font-medium text-gray-900 uppercase transition-colors hover:text-secondary"
                    onClick={closeMenu}
                  >
                    {item.label}
                  </Link>
                ),
              )}
            </nav>

            <Button
              variant="secondary"
              size="sm"
              href={getStartedHref}
              onClick={() => closeMenu()}
              className="mr-2 border border-gray-300 uppercase text-sm"
            >
              {getStartedText}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={closeMenu}
              href="/donate"
              className="w-full justify-center text-sm uppercase"
            >
              Donate Now
            </Button>
          </div>
        </div>

        {/* Mobile Overlay */}
        {isOpen && (
          <div
            className="fixed inset-0 top-[60px] z-40 bg-black/10 backdrop-blur-[2px] xl:hidden"
            onClick={closeMenu}
          />
        )}
      </header>

    </>
  );
}
