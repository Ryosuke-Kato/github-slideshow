import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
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

/** Capacitor weekday values: Sunday = 1 … Saturday = 7. */
const NATIVE_WEEKDAY: Record<NotificationDay, number> = {
  sunday: 1,
  monday: 2,
  tuesday: 3,
  wednesday: 4,
  thursday: 5,
  friday: 6,
  saturday: 7,
};

const NATIVE_ID_BASE = 4100;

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
  if (Capacitor.isNativePlatform()) return true;
  return typeof window !== "undefined" && "Notification" in window;
}

export async function ensureNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (Capacitor.isNativePlatform()) {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === "granted") return "granted";
      if (current.display === "denied") return "denied";
      const next = await LocalNotifications.requestPermissions();
      return next.display === "granted" ? "granted" : "denied";
    } catch {
      return "unsupported";
    }
  }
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

export function nativeReminderPayloads(
  routine: NotificationRoutine,
  title: string,
  body: string,
): Array<{
  id: number;
  title: string;
  body: string;
  weekday: number;
  hour: number;
  minute: number;
}> {
  if (!routine.enabled || routine.days.length === 0 || routine.meridiems.length === 0) {
    return [];
  }
  const payloads = [];
  let offset = 0;
  for (const day of routine.days) {
    for (const meridiem of routine.meridiems) {
      payloads.push({
        id: NATIVE_ID_BASE + offset,
        title,
        body,
        weekday: NATIVE_WEEKDAY[day],
        hour: to24Hour(routine.hour, meridiem),
        minute: routine.minute,
      });
      offset += 1;
    }
  }
  return payloads;
}

export async function syncNativeReadReminders(
  routine: NotificationRoutine,
  title: string,
  body: string,
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const pending = await LocalNotifications.getPending();
    const ours = pending.notifications.filter((item) => item.id >= NATIVE_ID_BASE);
    if (ours.length > 0) {
      await LocalNotifications.cancel({
        notifications: ours.map((item) => ({ id: item.id })),
      });
    }
    const payloads = nativeReminderPayloads(routine, title, body);
    if (payloads.length === 0) return;
    const permission = await ensureNotificationPermission();
    if (permission !== "granted") return;
    await LocalNotifications.schedule({
      notifications: payloads.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        schedule: {
          on: {
            weekday: item.weekday,
            hour: item.hour,
            minute: item.minute,
          },
          repeats: true,
          allowWhileIdle: true,
        },
        extra: { url: READ_PATH },
      })),
    });
  } catch {
    // The Settings routine still saves if the device cannot schedule yet.
  }
}

export async function listenForNativeReminderOpen(): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) return () => {};
  const handle = await LocalNotifications.addListener(
    "localNotificationActionPerformed",
    () => {
      if (window.location.pathname !== READ_PATH) {
        window.location.assign(READ_PATH);
      }
    },
  );
  return () => {
    void handle.remove();
  };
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

export async function showReadReminder(title: string, body: string): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== "granted") return false;
  if (await showViaServiceWorker(title, body)) return true;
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
  return true;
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
