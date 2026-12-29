import { TeamMenu } from "@/components/team-menu";
import { TODAY } from "@/lib/config";
import { formatDay } from "@/lib/labels";

// The (team) folder groups the staff pages. It isn't part of the URL. The
// customer page is outside it, so customers don't see this menu.
export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="top-bar">
        <strong className="brand">PaperTrail</strong>
        <TeamMenu />
        <span className="today">Today: {formatDay(TODAY)}</span>
      </header>
      <main>{children}</main>
    </>
  );
}
