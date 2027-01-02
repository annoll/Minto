import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useToast } from "@/components/ui/toast";
import { getPlan } from "../services/plan-queries";
import { loadNotifications } from "../services/reminder-scheduler";
import { getReminderTarget } from "../utils/reminder-target";

/**
 * Opens the installment a tapped reminder is about, whether the app was running
 * or the tap started it. Use inside the toast provider, once screens exist.
 */
export function useReminderTaps() {
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    const notifications = loadNotifications();
    if (!notifications) return;

    function open() {
      // Null once handled, so one tap opens one screen.
      const response = notifications!.getLastNotificationResponse();
      if (!response) return;
      notifications!.clearLastNotificationResponse();

      const { identifier, content } = response.notification.request;
      const target = getReminderTarget(identifier, content.data, (id) => getPlan(id) !== null);
      if (!target) return;

      if (target.missing) {
        toast.info({ title: "That installment is no longer here" });
      }
      router.push(
        target.planId
          ? { pathname: "/installments/[id]", params: { id: target.planId } }
          : "/installments",
      );
    }

    try {
      // After the first screen's redirect, so it doesn't replace this one.
      const timer = setTimeout(open, 0);
      const subscription = notifications.addNotificationResponseReceivedListener(open);

      return () => {
        clearTimeout(timer);
        subscription.remove();
      };
    } catch (reason) {
      console.warn("Could not listen for reminder taps:", reason);
    }
  }, [router, toast]);
}
