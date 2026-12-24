import type { Metadata } from "next";
import SignUpForm from "@/components/lms/auth/SignUpForm";

export const metadata: Metadata = { title: "Create an account · ROTAGI Academy" };

export default function SignUpPage() {
  return <SignUpForm />;
}
