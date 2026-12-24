import { redirect } from "next/navigation";

// Learning now happens in ROTAGI Learning (the LMS) under /academy. This page used to show placeholder cards.
export default function Page() {
  redirect("/academy/dashboard");
}
