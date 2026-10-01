
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import {DocumentReference, getFirestore} from "firebase-admin/firestore";
import {
  getMessaging,
  MulticastMessage,
} from "firebase-admin/messaging";

admin.initializeApp({projectId: process.env.GCLOUD_PROJECT});

const db = getFirestore();
const fcm = getMessaging();

/**
 * A token plus all Firestore documents that reference it. Keeping the
 * references lets us remove expired subscriptions after an FCM response.
 */
type TokenRegistration = {
  token: string;
  refs: DocumentReference[];
  platform: "android" | "standard";
};

/**
 * Determines whether a stored web token belongs to an Android browser.
 * @param {unknown} userAgent Browser user-agent value stored with the token.
 * @return {"android" | "standard"} Notification payload group.
 */
function getDevicePlatform(userAgent: unknown): "android" | "standard" {
  return typeof userAgent === "string" && /Android/i.test(userAgent) ?
    "android" : "standard";
}

/**
 * Adds a Firestore token reference to a de-duplicated registration map.
 * @param {Map<string, TokenRegistration>} registrations Existing registrations.
 * @param {unknown} token Candidate token value from Firestore.
 * @param {DocumentReference} ref Document that owns the token.
 * @param {"android" | "standard"} platform Device notification platform.
 */
function mergeRegistration(
  registrations: Map<string, TokenRegistration>,
  token: unknown,
  ref: DocumentReference,
  platform: "android" | "standard" = "standard"
) {
  if (typeof token !== "string" || !token.trim()) return;

  const cleanToken = token.trim();
  const existing = registrations.get(cleanToken);
  if (existing) {
    existing.refs.push(ref);
    if (platform === "android") existing.platform = platform;
  } else {
    registrations.set(cleanToken, {
      token: cleanToken,
      refs: [ref],
      platform,
    });
  }
}

/**
 * Retrieves legacy and per-device tokens for one user.
 * @param {string} userAuthUid The user's Firebase Auth UID.
 * @return {Promise<TokenRegistration[]>} The user's device registrations.
 */
async function getUserTokens(
  userAuthUid: string
): Promise<TokenRegistration[]> {
  if (!userAuthUid) return [];

  const userTokenRef = db.collection("fcmTokens").doc(userAuthUid);
  const [legacySnapshot, deviceSnapshot] = await Promise.all([
    userTokenRef.get(),
    userTokenRef.collection("devices").get(),
  ]);
  const registrations = new Map<string, TokenRegistration>();

  if (legacySnapshot.exists) {
    mergeRegistration(
      registrations,
      legacySnapshot.data()?.token,
      userTokenRef
    );
  }
  deviceSnapshot.docs.forEach((deviceDoc) => {
    const device = deviceDoc.data();
    mergeRegistration(
      registrations,
      device.token,
      deviceDoc.ref,
      getDevicePlatform(device.userAgent)
    );
  });

  return [...registrations.values()];
}

/** Retrieves all FCM tokens for available drivers on all their devices. */
async function getDriverTokens(): Promise<TokenRegistration[]> {
  try {
    // Get all drivers who are not on leave
    const driversSnapshot = await db
      .collection("drivers")
      .where("status", "in", ["Available", "Approved", "Ongoing"])
      .get();

    if (driversSnapshot.empty) {
      console.log("No drivers with required status found.");
      return [];
    }

    // Extract UIDs from driver documents
    const driverUids = driversSnapshot.docs
      .map((doc) => doc.data().uid)
      .filter((uid): uid is string => typeof uid === "string" && !!uid);

    if (driverUids.length === 0) {
      console.log("No drivers with UIDs found.");
      return [];
    }

    const perUserTokens = await Promise.all(
      [...new Set(driverUids)].map((uid) => getUserTokens(uid))
    );
    const registrations = new Map<string, TokenRegistration>();
    perUserTokens.flat().forEach((registration) => {
      registration.refs.forEach((ref) => {
        mergeRegistration(
          registrations,
          registration.token,
          ref,
          registration.platform
        );
      });
    });

    console.log(`Collected ${registrations.size} driver device tokens.`);
    return [...registrations.values()];
  } catch (error) {
    console.error("Error in getDriverTokens:", error);
    return [];
  }
}

/**
 * Sends in FCM's supported batch size and removes expired registrations.
 * @param {Omit<MulticastMessage, "tokens">} message Notification payload.
 * @param {TokenRegistration[]} registrations Target device registrations.
 * @return {Promise<object>} Aggregate success and failure counts.
 */
async function sendToDevices(
  message: Omit<MulticastMessage, "tokens">,
  registrations: TokenRegistration[]
) {
  let successCount = 0;
  let failureCount = 0;

  for (let offset = 0; offset < registrations.length; offset += 500) {
    const batch = registrations.slice(offset, offset + 500);
    const response = await fcm.sendEachForMulticast({
      ...message,
      tokens: batch.map((registration) => registration.token),
    });
    successCount += response.successCount;
    failureCount += response.failureCount;

    const removals: Promise<unknown>[] = [];
    response.responses.forEach((result, index) => {
      const code = result.error?.code;
      if (
        code === "messaging/invalid-registration-token" ||
        code === "messaging/registration-token-not-registered"
      ) {
        batch[index].refs.forEach((ref) => removals.push(ref.delete()));
      } else if (result.error) {
        console.error("Error sending push notification:", result.error);
      }
    });
    await Promise.allSettled(removals);
  }

  return {successCount, failureCount};
}

/**
 * Adds attention-grabbing Web Notification options only for Android. Keeping
 * Apple's known-working payload unchanged avoids Safari delivery regressions.
 * @param {Omit<MulticastMessage, "tokens">} message Base notification payload.
 * @param {string} tag Stable notification identifier.
 * @return {Omit<MulticastMessage, "tokens">} Android heads-up payload.
 */
function createAndroidHeadsUpMessage(
  message: Omit<MulticastMessage, "tokens">,
  tag: string
): Omit<MulticastMessage, "tokens"> {
  const androidNotification = {...message.webpush?.notification};
  delete androidNotification.icon;

  return {
    ...message,
    webpush: {
      ...message.webpush,
      headers: {
        ...message.webpush?.headers,
        Urgency: "high",
        TTL: "86400",
      },
      notification: {
        ...androidNotification,
        badge: "/icons/notification-suv-badge.png",
        tag,
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [300, 100, 300, 100, 500],
        timestamp: Date.now(),
      },
    },
  };
}

/**
 * Sends an enhanced payload to Android and the safe payload everywhere else.
 * @param {Omit<MulticastMessage, "tokens">} message Base notification payload.
 * @param {TokenRegistration[]} registrations Target device registrations.
 * @param {string} tag Stable notification identifier.
 * @return {Promise<object>} Aggregate delivery and Android device counts.
 */
async function sendByPlatform(
  message: Omit<MulticastMessage, "tokens">,
  registrations: TokenRegistration[],
  tag: string
) {
  const android = registrations.filter(
    (registration) => registration.platform === "android"
  );
  const standard = registrations.filter(
    (registration) => registration.platform !== "android"
  );
  const [standardResponse, androidResponse] = await Promise.all([
    sendToDevices(message, standard),
    sendToDevices(createAndroidHeadsUpMessage(message, tag), android),
  ]);

  return {
    successCount:
      standardResponse.successCount + androidResponse.successCount,
    failureCount:
      standardResponse.failureCount + androidResponse.failureCount,
    androidCount: android.length,
  };
}

export const onbookingcreated = functions.firestore.onDocumentCreated(
  "bookings/{bookingId}",
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      console.log("No booking data found.");
      return;
    }
    const booking = snapshot.data();
    if (!booking) {
      console.log("Booking data empty.");
      return;
    }

    console.log("New booking created by:", booking.userId || booking.user);

    // Get driver tokens
    const driverTokens = await getDriverTokens();

    if (!driverTokens.length) {
      console.log("No driver tokens found.");
      return;
    }

    const user = booking.user || "A user";
    const vehicle = booking.vehicle || "vehicle";
    const purpose = booking.purpose || "a trip";
    const body = `${user} has requested the ${vehicle} for ${purpose}.`;

    const multicastMessage: Omit<MulticastMessage, "tokens"> = {
      notification: {
        title: "New Booking Request!",
        body,
      },
      webpush: {
        headers: {
          Urgency: "high",
        },
        notification: {
          title: "New Booking Request!",
          body,
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          data: {
            url: "/trip-management",
          },
        },
      },
      apns: {
        payload: {
          aps: {
            "content-available": 1,
            "sound": "default",
          },
        },
      },
    };

    const androidCount = driverTokens.filter(
      (registration) => registration.platform === "android"
    ).length;
    console.log(
      `Sending notification to ${driverTokens.length} devices ` +
      `(${androidCount} Android heads-up)...`
    );

    try {
      const response = await sendByPlatform(
        multicastMessage,
        driverTokens,
        `booking-request-${snapshot.id}`
      );
      console.log("Notifications sent:", {
        success: response.successCount,
        failure: response.failureCount,
      });
    } catch (error) {
      console.error("Error sending driver notifications:", error);
    }
  }
);

export const onbookingupdated = functions.firestore.onDocumentUpdated(
  "bookings/{bookingId}",
  async (event) => {
    if (!event.data) {
      console.log("No booking update data.");
      return;
    }
    const before = event.data.before.data();
    const after = event.data.after.data();

    if (!before || !after) {
      console.log("Missing before/after booking data.");
      return;
    }

    if (before.status !== "Approved" && after.status === "Approved") {
      const statusChange =
        `Booking approved! Status changed from ${before.status} to ` +
        `${after.status}`;
      console.log(statusChange);

      const userAuthUid = after.userId;
      if (!userAuthUid) {
        console.error("No userId found in booking data");
        return;
      }

      const userTokens = await getUserTokens(userAuthUid);
      if (!userTokens.length) {
        console.log(`No FCM token found for user UID ${userAuthUid}`);
        return;
      }

      const vehicle = after.vehicle || "vehicle";
      const body = `Your booking for the ${vehicle} has been approved.`;

      const message: Omit<MulticastMessage, "tokens"> = {
        notification: {
          title: "Booking Approved!",
          body,
        },
        webpush: {
          headers: {
            Urgency: "high",
          },
          notification: {
            title: "Booking Approved!",
            body,
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
            data: {
              url: "/activity",
            },
          },
        },
        apns: {
          payload: {
            aps: {
              "content-available": 1,
              "sound": "default",
            },
          },
        },
      };

      try {
        const response = await sendByPlatform(
          message,
          userTokens,
          `booking-approved-${event.params.bookingId}`
        );
        console.log(
          `Approval notification sent to UID ${userAuthUid}. ` +
          `Success: ${response.successCount}, ` +
          `Failure: ${response.failureCount}, ` +
          `Android heads-up: ${response.androidCount}`
        );
      } catch (error) {
        console.error(
          `Error sending approval notification to UID ${userAuthUid}:`, error
        );
      }
    }
  }
);

export const ondrivercreated = functions.firestore.onDocumentCreated(
  "drivers/{driverId}",
  async (event) => {
    const driverDoc = event.data;
    if (!driverDoc) {
      console.log("No driver doc found.");
      return;
    }
    const driverData = driverDoc.data();
    if (!driverData) {
      console.log("Driver doc empty.");
      return;
    }

    if (driverData.uid) {
      console.log(`Driver ${driverDoc.id} already has a UID, skipping.`);
      return;
    }

    const email = driverData.email;
    if (!email) {
      console.error(`Driver ${driverDoc.id} missing email.`);
      return;
    }

    try {
      const userRecord = await admin.auth().getUserByEmail(email);
      const uid = userRecord.uid;
      await driverDoc.ref.update({uid});
      console.log(`Driver ${driverDoc.id} updated with UID ${uid}.`);
    } catch (error) {
      const errorMessage =
        `Error finding user for driver ${driverDoc.id} (${email}):`;
      console.error(errorMessage, error);
    }
  }
);
