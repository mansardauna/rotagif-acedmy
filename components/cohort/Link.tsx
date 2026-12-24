import NextLink from "next/link";
import type { ComponentProps } from "react";
import { to } from "@/lib/cohort/paths";

// next/link for the cohort pages: paths are written from the root of the portal and placed under /cohort.
export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink href={typeof href === "string" ? to(href) : href} {...props} />;
}
