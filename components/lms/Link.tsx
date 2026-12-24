import NextLink from "next/link";
import type { ComponentProps } from "react";
import { to } from "@/lib/lms/paths";

// next/link for the learning pages: paths are written from the root of the learning app and placed under /academy.
export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink href={typeof href === "string" ? to(href) : href} {...props} />;
}
