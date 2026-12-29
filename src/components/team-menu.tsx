"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TeamMenu() {
  const path = usePathname();
  const onToday = path === "/today";
  return (
    <nav>
      <Link href="/" aria-current={onToday ? undefined : "page"}>
        Orders
      </Link>
      <Link href="/today" aria-current={onToday ? "page" : undefined}>
        Pick 10 for today
      </Link>
    </nav>
  );
}
