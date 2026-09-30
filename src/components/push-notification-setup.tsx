"use client";

import { useEffect, useState } from "react";
import { Bell, Loader2, Share, Smartphone } from "lucide-react";
import { useAppContext } from "@/context/app-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  getPushEnvironmentStatus,
  isIphoneDevice,
  needsIphonePushRepair,
  PUSH_SETUP_STATUS_EVENT,
  repairAndSaveToken,
  requestAndSaveToken,
  type PushSetupResult,
} from "@/lib/firebase-messaging";

type PushUiStatus = PushSetupResult | "ready" | "iphone-repair";

export function PushNotificationSetup() {
  const { user } = useAppContext();
  const [status, setStatus] = useState<PushUiStatus | null>(null);
  const [isEnabling, setIsEnabling] = useState(false);

  useEffect(() => {
    if (!user) {
      setStatus(null);
      return;
    }

    const refreshStatus = () => {
      const environment = getPushEnvironmentStatus();
      setStatus(
        environment === "ready" && isIphoneDevice() && needsIphonePushRepair()
          ? "iphone-repair"
          : environment,
      );
    };
    const handlePushStatus = (event: Event) => {
      setStatus((event as CustomEvent<PushSetupResult>).detail);
    };

    refreshStatus();
    window.addEventListener(PUSH_SETUP_STATUS_EVENT, handlePushStatus);
    return () => window.removeEventListener(PUSH_SETUP_STATUS_EVENT, handlePushStatus);
  }, [user]);

  if (!user || status === null || status === "ready" || status === "enabled" || status === "unsupported") {
    return null;
  }

  const enableNotifications = async () => {
    setIsEnabling(true);
    const result = status === "iphone-repair" ||
      (status === "error" && isIphoneDevice())
      ? await repairAndSaveToken(user.uid)
      : await requestAndSaveToken(user.uid);
    setStatus(result);
    setIsEnabling(false);
  };

  if (status === "iphone-repair") {
    return (
      <Alert className="mb-4 border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-50">
        <Bell className="h-4 w-4" />
        <AlertTitle>Reconnect iPhone notifications</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Refresh this iPhone&apos;s notification connection so booking alerts can arrive reliably.
          </p>
          <Button type="button" size="sm" onClick={enableNotifications} disabled={isEnabling}>
            {isEnabling ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bell className="mr-2 h-4 w-4" />}
            Reconnect
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (status === "ios-install-required") {
    return (
      <Alert className="mb-4 border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-50">
        <Smartphone className="h-4 w-4" />
        <AlertTitle>Enable notifications on iPhone or iPad</AlertTitle>
        <AlertDescription className="space-y-2">
          <p>
            On iOS 16.4 or later, tap <Share className="mx-1 inline h-4 w-4" />
            <strong>Share</strong>, choose <strong>Add to Home Screen</strong>, then open the installed app.
            You will then see a button to enable notifications.
          </p>
        </AlertDescription>
      </Alert>
    );
  }

  if (status === "permission-denied") {
    return (
      <Alert className="mb-4">
        <Bell className="h-4 w-4" />
        <AlertTitle>Notifications are blocked</AlertTitle>
        <AlertDescription>
          Allow notifications for Vehicle Booking in your browser or device settings, then reopen the app.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert className="mb-4 border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950/40">
      <Bell className="h-4 w-4" />
      <AlertTitle>{status === "error" ? "Notification setup was not completed" : "Stay updated"}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {status === "error"
            ? "Please try again. If this continues, ask an administrator to verify the Web Push VAPID key."
            : "Enable push notifications for booking requests and status updates on this device."}
        </p>
        <Button type="button" size="sm" onClick={enableNotifications} disabled={isEnabling}>
          {isEnabling ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bell className="mr-2 h-4 w-4" />}
          Enable notifications
        </Button>
      </AlertDescription>
    </Alert>
  );
}
