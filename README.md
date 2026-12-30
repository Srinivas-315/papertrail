# PaperTrail

A small app for tracking document orders. The team sees which orders are late or at risk, moves them through their stages, and gets a list of 10 orders to work on today. Customers can check where their order is.

Built with Next.js, TypeScript, Prisma and SQLite.

## Run it

You need Node.js 22.12 or newer.

```
npm run setup
npm run dev
npm test
```

`setup` installs everything and loads the 12 sample orders. Running it again resets the data. `dev` keeps running, so use a second terminal for `npm test`.

| Page | Address |
|---|---|
| Team: all orders | http://localhost:3000 |
| Team: pick 10 for today | http://localhost:3000/today |
| Customer: order status | http://localhost:3000/track (try `PT-1004` with `lucas.pereira@example.com`) |

"Today" is set in one place: `TODAY` in `src/lib/config.ts`.

## Choices where the rules or data were unclear

**Rules**

- **A hold does not pause the due date.** If it did, held orders would drop off the late list and be forgotten, which is the problem PaperTrail already has.
- **Late and at risk use our own target only.** The date the customer needs the document (`neededBy`) is used on the "pick 10" page instead.
- **An order can only move from the stage the person saw.** If two people click "next" at once, the second is asked to reload. Otherwise the order would jump two stages.
- **History uses the app's "today"** with the real clock time, so it matches the other dates.
- **Dates are stored as text** (`2027-01-11`), so time zones can't move them by a day.
- **Prisma 7, not 8.** Version 8 was about a week old when the project started. `npm install` reports 4 warnings that come from Prisma 7's command-line tool, not from the app's own code.

**Sample data**

- **PT-1003** has capitals and a space in its email. Emails are cleaned when loaded and when a customer searches.
- **PT-1006** was received on a Saturday. Day 1 is the Monday after.
- **PT-1007 and PT-1008** look like the same order entered twice. Both are kept and marked "possible duplicate", because a person should decide.
- **PT-1009** is on hold with no reason. The app shows "No reason recorded". New holds must have a reason.

**What customers don't see**

- Hold reasons, staff names, and the words "late" and "at risk". A late order says it is taking longer than planned.
- Whether an order number exists. A wrong email and an unknown reference give the same message.

## Part 2: which 10 orders?

The "Pick 10 for today" page ranks open orders by **spare days**: working days left minus steps left. The fewest spare days come first. The deadline is our due date, or the day the customer needs it if that is sooner. Each order shows why it was picked.

I used spare days because a due date alone is misleading. An order due tomorrow with four steps to go is in more trouble than one due tomorrow with one step to go.

**Where it picks badly:** it assumes every step takes one day and that she can act on every order. PT-1001 is second on the list, but it has been submitted and may only be waiting for the authority. It could take a place from an order she could finish today.

**What I'd ask her before building more:**

- Which stages can you move forward yourself, and which are waiting for someone else?
- How long does each step usually take?
- Is it better to finish an order that is already late, or to save one that isn't late yet?

## The tool that was new to me

Prisma was new to me. I learned it by going through this project's `schema.prisma` line by line with Claude, and answering questions about it.

The thing that confused me most was the relationship between `Order` and `HistoryEvent`. At first I thought `history` and `order` were real database columns. Then I understood that they are Prisma relation fields that connect the two models. The only real link in the database is the `orderRef` column.

## How I used AI

I used Claude Code, and it wrote most of the code. I chose the approach with it, including Prisma as my new tool and not pausing the due date during a hold.

One thing it got wrong: the first version of the history table saved the computer's real date. The app's "today" is 11 January 2027, so new changes would have looked older than the orders. It was changed to use the app's date.

What I checked myself, by using the app:

- The late filter shows the 4 late orders.
- An order can't be moved without a name. With a name, the move is saved and shows in the history.
- After I moved PT-1003, the customer page showed the new status. With a wrong email, it showed nothing about the order.
- I counted the due date of PT-1012 by hand (Friday 8 January), and the app shows the same date.

## Unfinished, and what I'd do next

- **There is no login.** Anyone who can open the team pages can change orders, and the name in the history is whatever was typed. This must be fixed before real use.
- **The customer page has no limit on attempts**, so someone could keep guessing.
- **A wrong move can't be undone** in the app.
- **Next:** a morning job that sends the team the late list, for example with BullMQ.

Time spent: roughly 6 hours.
