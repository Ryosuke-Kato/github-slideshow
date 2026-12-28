import { Capacitor } from "@capacitor/core";
import { useEffect } from "react";
import { useApp } from "../context/AppContext";
import {
  fireSlotKey,
  listenForNativeReminderOpen,
  loadFiredSlot,
  registerNotificationWorker,
  routineMatches,
  saveFiredSlot,
  showReadReminder,
  syncNativeReadReminders,
} from "../lib/notifications";
import { uiCopyFor } from "../lib/uiCopy";

export function NotificationScheduler() {
  const { settings } = useApp();
  const routine = settings.notification;
  const copy = uiCopyFor(settings.firstLanguage);

  useEffect(() => {
    void registerNotificationWorker();
    let stop: (() => void) | undefined;
    void listenForNativeReminderOpen().then((unsubscribe) => {
      stop = unsubscribe;
    });
    return () => stop?.();
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void syncNativeReadReminders(routine, copy.notificationTitle, copy.notificationBody);
  }, [copy.notificationBody, copy.notificationTitle, routine]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const tick = () => {
      const now = new Date();
      if (!routineMatches(routine, now)) return;
      const slot = fireSlotKey(now);
      if (loadFiredSlot() === slot) return;
      void showReadReminder(copy.notificationTitle, copy.notificationBody).then((shown) => {
        if (shown) saveFiredSlot(slot);
      });
    };

    tick();
    const timer = window.setInterval(tick, 10_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", tick);
    };
  }, [copy.notificationBody, copy.notificationTitle, routine]);

  return null;
}
