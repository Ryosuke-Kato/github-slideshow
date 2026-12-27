import {
  NOTIFICATION_DAYS,
  type NotificationDay,
  type NotificationMeridiem,
  type NotificationRoutine,
} from "./storage";

const FIRED_KEY = "currents.notification.fired.v1";
const READ_PATH = "/explore/read";

const JS_DAY_TO_WEEKDAY: NotificationDay[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export function to24Hour(hour12: number, meridiem: NotificationMeridiem): number {
  if (meridiem === "AM") return hour12 === 12 ? 0 : hour12;
  return hour12 === 12 ? 12 : hour12 + 12;
}

export function weekdayForDate(date: Date): NotificationDay {
  return JS_DAY_TO_WEEKDAY[date.getDay()] ?? "sunday";
}

export function routineMatches(routine: NotificationRoutine, date: Date): boolean {
  if (!routine.enabled) return false;
  if (routine.days.length === 0 || routine.meridiems.length === 0) return false;
  if (!routine.days.includes(weekdayForDate(date))) return false;
  if (date.getMinutes() !== routine.minute) return false;
  const hour = date.getHours();
  return routine.meridiems.some((meridiem) => to24Hour(routine.hour, meridiem) === hour);
}

export function fireSlotKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function loadFiredSlot(): string {
  try {
    return localStorage.getItem(FIRED_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveFiredSlot(slot: string): void {
  try {
    localStorage.setItem(FIRED_KEY, slot);
  } catch {
    // Ignore quota or private-mode failures; the reminder can fire again.
  }
}

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function ensureNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

async function showViaServiceWorker(title: string, body: string): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, {
      body,
      tag: "currents-read-routine",
      data: { url: READ_PATH },
    });
    return true;
  } catch {
    return false;
  }
}

export async function showReadReminder(title: string, body: string): Promise<void> {
  if (!notificationsSupported() || Notification.permission !== "granted") return;
  if (await showViaServiceWorker(title, body)) return;
  const notice = new Notification(title, {
    body,
    tag: "currents-read-routine",
    data: { url: READ_PATH },
  });
  notice.onclick = () => {
    window.focus();
    if (window.location.pathname !== READ_PATH) {
      window.location.assign(READ_PATH);
    }
    notice.close();
  };
}

export async function registerNotificationWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/notification-sw.js");
  } catch {
    // Page notifications still work when a worker cannot register.
  }
}

export { NOTIFICATION_DAYS, READ_PATH };
