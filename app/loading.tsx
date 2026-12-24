import Preloader from "@/components/ui/Preloader";

// Shown by Next.js while any page without its own loading screen is being prepared on the server.
export default function Loading() {
  return <Preloader variant="page" />;
}
