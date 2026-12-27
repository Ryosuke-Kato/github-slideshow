import { useApp } from "../context/AppContext";
import { ensureNotificationPermission } from "../lib/notifications";
import {
  NOTIFICATION_DAYS,
  NOTIFICATION_HOURS,
  NOTIFICATION_MERIDIEMS,
  NOTIFICATION_MINUTES,
  type NotificationDay,
  type NotificationHour,
  type NotificationMeridiem,
  type NotificationMinute,
  type NotificationRoutine,
} from "../lib/storage";
import { uiCopyFor } from "../lib/uiCopy";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function NotificationSettings() {
  const { settings, setNotification } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const routine = settings.notification;

  const update = (patch: Partial<NotificationRoutine>) => {
    setNotification({ ...routine, ...patch });
  };

  const toggleEnabled = async () => {
    const enabled = !routine.enabled;
    update({ enabled });
    if (enabled) await ensureNotificationPermission();
  };

  const toggleMeridiem = (meridiem: NotificationMeridiem) => {
    const selected = routine.meridiems.includes(meridiem);
    const meridiems = selected
      ? routine.meridiems.filter((item) => item !== meridiem)
      : NOTIFICATION_MERIDIEMS.filter(
          (item) => item === meridiem || routine.meridiems.includes(item),
        );
    update({ meridiems });
  };

  const toggleDay = (day: NotificationDay) => {
    const days = routine.days.includes(day)
      ? routine.days.filter((item) => item !== day)
      : NOTIFICATION_DAYS.filter((item) => item === day || routine.days.includes(item));
    update({ days });
  };

  return (
    <section className="tag-section notification-section">
      <div className="tag-section__head">
        <h2>{copy.notification}</h2>
        <p>{copy.notificationHint}</p>
      </div>

      <button
        type="button"
        className={`notify-toggle ${routine.enabled ? "is-on" : ""}`}
        role="switch"
        aria-checked={routine.enabled}
        aria-label={copy.notification}
        onClick={() => void toggleEnabled()}
      >
        <span className="notify-toggle__track" aria-hidden="true">
          <span className="notify-toggle__thumb" />
        </span>
        <span className="notify-toggle__label">
          {routine.enabled ? copy.notificationOn : copy.notificationOff}
        </span>
      </button>

      {routine.enabled ? (
        <div className="notify-routine">
          <div className="notify-time">
            <div className="notify-meridiem" role="group" aria-label={copy.notificationMeridiem}>
              {NOTIFICATION_MERIDIEMS.map((meridiem) => {
                const selected = routine.meridiems.includes(meridiem);
                return (
                  <button
                    key={meridiem}
                    type="button"
                    className={`notify-meridiem__btn ${selected ? "is-on" : ""}`}
                    aria-pressed={selected}
                    onClick={() => toggleMeridiem(meridiem)}
                  >
                    {meridiem === "AM" ? copy.notificationAm : copy.notificationPm}
                  </button>
                );
              })}
            </div>
            <label className="notify-select">
              <span className="visually-hidden">{copy.notificationHour}</span>
              <select
                value={routine.hour}
                aria-label={copy.notificationHour}
                onChange={(event) =>
                  update({ hour: Number(event.target.value) as NotificationHour })
                }
              >
                {NOTIFICATION_HOURS.map((hour) => (
                  <option key={hour} value={hour}>
                    {pad2(hour)}
                  </option>
                ))}
              </select>
            </label>
            <span className="notify-time__colon" aria-hidden="true">
              :
            </span>
            <label className="notify-select">
              <span className="visually-hidden">{copy.notificationMinute}</span>
              <select
                value={routine.minute}
                aria-label={copy.notificationMinute}
                onChange={(event) =>
                  update({ minute: Number(event.target.value) as NotificationMinute })
                }
              >
                {NOTIFICATION_MINUTES.map((minute) => (
                  <option key={minute} value={minute}>
                    {pad2(minute)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="notify-days" role="group" aria-label={copy.notificationDays}>
            {NOTIFICATION_DAYS.map((day) => {
              const selected = routine.days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  className={`notify-day ${selected ? "is-on" : ""}`}
                  aria-pressed={selected}
                  aria-label={copy[day]}
                  onClick={() => toggleDay(day)}
                />
              );
            })}
          </div>
          <div className="notify-days__labels">
            <span>{copy.monday}</span>
            <span>{copy.sunday}</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}
