# The Ninth Bell — SPEC

Original thief text adventure, client-only PWA, from `ninth-bell-design.md`.

## Game
- 32 rooms (shore/castle/undercroft), 9 treasures each with clues + alternate
  solution, 9 Veyr letters, tide states (low/turning/high, wait-able, no-trap
  exits), bells advance on treasures, household characters (Maud, Tomas,
  Pell, bell-ringer, gardener, Biscuit), trust/kindness, discoveries, score
  and ranks, 5 endings (Ferryman's Price, Guild, Keeper, Tenth Bell,
  Honest Thief).
- Tap-first: exits, objects, verbs; typing optional with forgiving parser.
- Tiered hints (3 per treasure), fill-in map, journal, resume recap,
  spot SVG illustration per zone, optional WebAudio bell, dark/light themes.

## Rock-solid state (the point)
- Autosave after **every action** (and on hide/unload).
- **Dual-slot A/B**: write inactive slot → verify readback checksum → flip
  pointer. Crash mid-write leaves previous slot intact and pointed to.
- Envelope: schema version, timestamp, cyrb53 checksum over payload.
- Boot validates checksum; corrupt slot is **quarantined** (preserved under a
  quarantine key, never overwritten) and boot falls back to the older slot.
- Journal of last 50 actions inside state; undo stack (30) persisted.
- 3 manual save slots; export/import save JSON file and copy/paste code,
  checksum-verified on import, current game untouched on rejection.
- Schema migration v1→v2 on load/import.

## Mobile UX shell (nb00005)
100dvh flex app shell; transcript is the only scroll region and auto-scrolls
to the newest entry (highlighted, room-headed). Compact sticky top status;
sticky bottom command bar (verb sheet, things here, exits, typed input,
tools) with safe-area padding, always visible. visualViewport sizing keeps
the bar above the on-screen keyboard; 16px input stops iOS focus zoom.
Illustration collapsible (hidden on phones, title hidden too — screen
real estate goes to the story). Autosave is silent: no save-state text in
the top bar, transcript, or command bar; manual slots and export/import
live only deep in the ☰ help sheet. Status shows room, bell, treasures
only. Map/journal/ending panel sits above the command bar.
Intuitiveness (nb00005): pill rows carry tiny labels ("Tap a thing:",
"Go:"); tapping a thing selects it and shows full-sentence actions
("Examine wreckage", "Take …" only if portable, "Talk to …" only for
people/Biscuit, else "Use …"); exits read "Go east to The Shingle
Beach"; a one-line contextual hint sits above the pills; placeholder
explains typing; first-run 3-step coach overlay (tap thing → choose
action / Go / or type), shown once, skippable.

Boot narration (nb00005): opening composed once (opening + jetty room
text, which does not retell the ferryman dialogue); returning players
get the recap alone, never recap plus room description; a fresh
autosave (0 turns) still opens with the opening, not a recap.

## Tests (`npm test`, 9 + UX shell)
Graph reachability (32/32), full headless walkthrough to Tenth Bell ending
(9 treasures + 9 letters), alternate solutions, all endings, parser/hints,
crash-mid-write recovery + quarantine, checksum tamper rejection,
export/import roundtrip, manual slots, v1 migration, journal cap/recap.

## PWA
Manifest, 192/512/maskable + Apple-touch + favicons (original bell art),
service worker precache + network-first navigation, versioned assets
`20261224-nb00005`, install section in page.
