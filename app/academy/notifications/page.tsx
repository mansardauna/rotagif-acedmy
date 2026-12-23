"use client";
import PageHead from "@/components/lms/PageHead";
import EmailChoices from "@/components/lms/EmailChoices";

// The page every academy email links to.
export default function Notifications() {
  return (
    <>
      <PageHead title="Email settings" crumbs={[{ href: "/settings", label: "Settings" }]} />
      <div className="page"><div className="max-w-2xl"><EmailChoices /></div></div>
    </>
  );
}
