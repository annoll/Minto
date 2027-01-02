/**
 * Hands the reminders to the phone as local notifications, changing only what
 * differs from those already waiting. Nothing leaves the device.
 */
import { useReminderStore } from "../reminder-store";
import { buildReminders, diffReminders, LATE_DELIVERY } from "../utils/reminders";
import { listPlans } from "./plan-queries";

const CHANNEL = "installments";

type Notifications = typeof import("expo-notifications");

/** Loaded when first needed, so a phone that can't use it still runs the app. */
export function loadNotifications(): Notifications | null {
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
  const notifications = loadNotifications();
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
  const notifications = loadNotifications();
  if (!notifications) return;

  // Until the saved settings are read, the defaults would be used.
  if (!useReminderStore.persist.hasHydrated()) await useReminderStore.persist.rehydrate();

  const scheduled = await notifications.getAllScheduledNotificationsAsync();
  const granted = (await notifications.getPermissionsAsync()).granted;
  const now = Date.now();
  const wanted = granted
    ? buildReminders(listPlans(), useReminderStore.getState(), now - LATE_DELIVERY)
    : [];
  const { cancel, schedule } = diffReminders(scheduled, wanted, now);

  for (const id of cancel) await notifications.cancelScheduledNotificationAsync(id);
  if (schedule.length === 0) return;

  await prepare(notifications);
  for (const reminder of schedule) {
    await notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: {
        title: reminder.title,
        body: reminder.body,
        data: { planId: reminder.planId, at: reminder.at },
      },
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
