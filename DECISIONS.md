# Decisions so far

Notes for the README.

- **Dates are stored as text** (`2027-01-11`), so time zones can't move them by a day.
- **Emails are cleaned when loaded** (spaces removed, lower case). PT-1003 needed this.
- **PT-1007 and PT-1008 look like duplicates.** Both are kept, because we can't be sure it is a mistake.
- **PT-1009 is on hold with no reason.** It is left empty, not invented. New holds must have a reason.
- **History uses the app's "today"** with the real clock time, so it matches the other dates.
- **Prisma 7, not 8.** Version 8 was about a week old when we started.
- **A hold does not pause the due date.** Otherwise held orders drop off the late list and get forgotten, which is the problem PaperTrail already has. PT-1009 is late because of this choice.
- **The due date comes only from the service target.** `neededBy` is what the customer hopes for, so it doesn't change late or at risk. PT-1011 is on track, but the customer needs it before our due date, so we should use `neededBy` in Part 2.
- **An order received at a weekend** (PT-1006) starts counting on Monday.
