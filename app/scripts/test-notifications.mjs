/**
 * Reading-routine notifications match selected days, AM/PM, and quarter hours.
 */
import assert from "node:assert/strict";
import {
  fireSlotKey,
  nativeReminderPayloads,
  routineMatches,
  to24Hour,
  weekdayForDate,
} from "../src/lib/notifications.ts";
import { defaultNotification, normalizeNotification } from "../src/lib/storage.ts";

assert.equal(to24Hour(12, "AM"), 0);
assert.equal(to24Hour(8, "AM"), 8);
assert.equal(to24Hour(12, "PM"), 12);
assert.equal(to24Hour(8, "PM"), 20);

const mondayMorning = new Date("2026-12-28T08:00:00");
assert.equal(weekdayForDate(mondayMorning), "monday");

const routine = {
  ...defaultNotification(),
  enabled: true,
  meridiems: ["AM", "PM"],
  hour: 8,
  minute: 0,
  days: ["monday"],
};

assert.equal(routineMatches(routine, mondayMorning), true);
assert.equal(routineMatches(routine, new Date("2026-12-28T20:00:00")), true);
assert.equal(routineMatches(routine, new Date("2026-12-28T08:15:00")), false);
assert.equal(routineMatches(routine, new Date("2026-12-29T08:00:00")), false);
assert.equal(routineMatches({ ...routine, enabled: false }, mondayMorning), false);
assert.equal(routineMatches({ ...routine, days: [] }, mondayMorning), false);
assert.equal(fireSlotKey(mondayMorning), "2026-12-28T08:00");

const normalized = normalizeNotification({
  enabled: true,
  meridiems: ["PM", "noon"],
  hour: 13,
  minute: 10,
  days: ["monday", "funday"],
});
assert.deepEqual(normalized.meridiems, ["PM"]);
assert.equal(normalized.hour, 8);
assert.equal(normalized.minute, 0);
assert.deepEqual(normalized.days, ["monday"]);
assert.deepEqual(normalizeNotification(null), defaultNotification());

const native = nativeReminderPayloads(
  {
    ...routine,
    meridiems: ["AM", "PM"],
    days: ["monday", "sunday"],
  },
  "Polyjournal",
  "Hi! Your newsfeed is ready.",
);
assert.equal(native.length, 4);
assert.deepEqual(
  native.map((item) => [item.weekday, item.hour, item.minute, item.body]),
  [
    [2, 8, 0, "Hi! Your newsfeed is ready."],
    [2, 20, 0, "Hi! Your newsfeed is ready."],
    [1, 8, 0, "Hi! Your newsfeed is ready."],
    [1, 20, 0, "Hi! Your newsfeed is ready."],
  ],
);
assert.equal(nativeReminderPayloads({ ...routine, enabled: false }, "Polyjournal", "Hi!").length, 0);

console.log("notification routine checks passed");
