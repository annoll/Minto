/**
 * Hands the reminders to the phone as local notifications, replacing the ones
 * scheduled before. Nothing leaves the device.
 */
import { useReminderStore } from "../reminder-store";
import { buildReminders } from "../utils/reminders";
import { listPlans } from "./plan-queries";

const CHANNEL = "installments";

type Notifications = typeof import("expo-notifications");

/** Loaded when first needed, so a phone that can't use it still runs the app. */
function load(): Notifications | null {
  try {
    const notifications = require("expo-notifications") as Notifications;
    notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });

    return notifications;
  } catch {
    return null;
  }
}

async function prepare(notifications: Notifications) {
  // Android asks for permission only once a channel exists.
  await notifications.setNotificationChannelAsync(CHANNEL, {
    name: "Installment reminders",
    importance: notifications.AndroidImportance.DEFAULT,
  });
}

/** Whether notifications are allowed, asking if it hasn't been answered. */
export async function askReminderPermission() {
  const notifications = load();
  if (!notifications) return false;

  try {
    await prepare(notifications);
    if ((await notifications.getPermissionsAsync()).granted) return true;

    return (await notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function run() {
  const notifications = load();
  if (!notifications) return;

  const scheduled = await notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((entry) => entry.identifier.startsWith("installment:"))
      .map((entry) => notifications.cancelScheduledNotificationAsync(entry.identifier)),
  );
  if (!(await notifications.getPermissionsAsync()).granted) return;

  await prepare(notifications);
  for (const reminder of buildReminders(listPlans(), useReminderStore.getState(), Date.now())) {
    await notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: { title: reminder.title, body: reminder.body },
      trigger: {
        type: notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.at,
        channelId: CHANNEL,
      },
    });
  }
}

let queue = Promise.resolve();

/** Brings the scheduled reminders up to date. Safe to call after any change. */
export function syncReminders() {
  queue = queue.then(run).catch((reason) => console.warn("Could not set reminders:", reason));

  return queue;
}
