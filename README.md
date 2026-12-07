# Spanboard

Spanboard is the dispatch desk for a server maintenance crew. It is where a coordinator logs a customer call, turns it into a visit, and sees whether the week still fits.

The company in the sample, Northspan Systems, is fictional. It covers server rooms and colo halls in Moscow, Saint Petersburg, and Kazan. The week on the board is generated for the current Monday, so the desk opens on work that is already in motion.

## What you can do

- Read the week as engineer lanes, not as one shared calendar. A visit sits on the person who will actually walk into the room.
- Log a request in the words the customer used. Dispatch names the customer, the site, the fault, and a slot.
- Leave a call in the inbox when it is not ready to schedule, and come back to it from the site or the crew list.
- Move work off someone who is over the hours they can travel. The sample week asks you to give Irina Volkova's fan-tray visit to Olga Belova.
- Mark a job done, or send it back to the inbox.

Changes stay in this browser. **Restore sample week** puts the fictional book back.

## How dispatch decides

A language model is a poor first scheduler. It will invent a free hour and send a network engineer to a RAID shelf. Spanboard treats assignment as a constraint problem and shows its working:

1. The note is read against the customer book and a maintenance lexicon (drives, ECC, POST, UPS, a meeting, a time of day).
2. Each engineer is kept only if they cover the skills the note named.
3. The search looks for a free block inside 09:00–18:00 Moscow, on weekdays, with 45 minutes of travel when the previous job is a different site, and never two cities on the same day.
4. The ranking prefers the right city, a slot inside the response window, a lighter week, and a person who is already in that room.

Response windows in the sample:

| Priority | Window |
| --- | --- |
| Critical | 8 working hours |
| High | end of the next business day |
| Normal | 3 business days |
| Low | 8 business days |

The sentences under a name are the reasons for that score, including the warnings. That is the part a coordinator can argue with.

## Run it

```bash
npm install
npm run dev
```

The desk is at `http://127.0.0.1:3847`.

```bash
npm test
npm run lint
```

`npm test` checks the note reader, the Kazan outage, the Severhost follow-up that waits for the engineer already in the hall, the overloaded week, and that a busy engineer is not double-booked.
