import { useEffect } from "react";
import { useApp } from "../context/AppContext";
import {
  fireSlotKey,
  loadFiredSlot,
  registerNotificationWorker,
  routineMatches,
  saveFiredSlot,
  showReadReminder,
} from "../lib/notifications";
import { uiCopyFor } from "../lib/uiCopy";

export function NotificationScheduler() {
  const { settings } = useApp();
  const routine = settings.notification;
  const copy = uiCopyFor(settings.firstLanguage);

  useEffect(() => {
    void registerNotificationWorker();
  }, []);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      if (!routineMatches(routine, now)) return;
      const slot = fireSlotKey(now);
      if (loadFiredSlot() === slot) return;
      saveFiredSlot(slot);
      void showReadReminder(copy.notificationTitle, copy.notificationBody);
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
