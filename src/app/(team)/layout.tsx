import Link from "next/link";
import { TODAY } from "@/lib/config";
import { formatDay } from "@/lib/labels";

// The (team) folder groups the staff pages. It isn't part of the URL. The
// customer page is outside it, so customers don't see this menu.
export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="top-bar">
        <strong>PaperTrail</strong>
        <nav>
          <Link href="/">Orders</Link>
          <Link href="/today">Pick 10 for today</Link>
        </nav>
        <span className="muted">Today: {formatDay(TODAY)}</span>
      </header>
      <main>{children}</main>
    </>
  );
}
