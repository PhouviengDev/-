
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import {DocumentReference, getFirestore} from "firebase-admin/firestore";
import {
  getMessaging,
  MulticastMessage,
} from "firebase-admin/messaging";
import {onSchedule} from "firebase-functions/v2/scheduler";

admin.initializeApp({projectId: process.env.GCLOUD_PROJECT});

const db = getFirestore();
const fcm = getMessaging();

type DevicePlatform = "android" | "ios" | "desktop" | "standard";

/**
 * A token plus all Firestore documents that reference it. Keeping the
 * references lets us remove expired subscriptions after an FCM response.
 */
type TokenRegistration = {
  token: string;
  refs: DocumentReference[];
  platform: DevicePlatform;
};

/**
 * Determines the payload group for a stored web token.
 * @param {unknown} platform Platform value stored with the device token.
 * @param {unknown} userAgent Browser user-agent value stored with the token.
 * @return {DevicePlatform} Notification payload group.
 */
function getDevicePlatform(
  platform: unknown,
  userAgent: unknown
): DevicePlatform {
  if (
    platform === "android" ||
    platform === "ios" ||
    platform === "desktop"
  ) {
    return platform;
  }
  if (typeof userAgent !== "string") return "standard";
  if (/Android/i.test(userAgent)) return "android";
  if (/iPad|iPhone|iPod|Macintosh.*Mobile/i.test(userAgent)) return "ios";
  return "desktop";
}

/**
 * Adds a Firestore token reference to a de-duplicated registration map.
 * @param {Map<string, TokenRegistration>} registrations Existing registrations.
 * @param {unknown} token Candidate token value from Firestore.
 * @param {DocumentReference} ref Document that owns the token.
 * @param {DevicePlatform} platform Device notification platform.
 */
function mergeRegistration(
  registrations: Map<string, TokenRegistration>,
  token: unknown,
  ref: DocumentReference,
  platform: DevicePlatform = "standard"
) {
  if (typeof token !== "string" || !token.trim()) return;

  const cleanToken = token.trim();
  const existing = registrations.get(cleanToken);
  if (existing) {
    existing.refs.push(ref);
    if (existing.platform === "standard" && platform !== "standard") {
      existing.platform = platform;
    }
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
      getDevicePlatform(device.platform, device.userAgent)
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
 * Keeps supported desktop notifications visible until the user handles them.
 * @param {Omit<MulticastMessage, "tokens">} message Base notification payload.
 * @param {string} tag Stable notification identifier.
 * @return {Omit<MulticastMessage, "tokens">} Desktop attention payload.
 */
function createDesktopAttentionMessage(
  message: Omit<MulticastMessage, "tokens">,
  tag: string
): Omit<MulticastMessage, "tokens"> {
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
        ...message.webpush?.notification,
        tag,
        renotify: true,
        requireInteraction: true,
        silent: false,
        timestamp: Date.now(),
      },
    },
  };
}

/**
 * Sends tailored payloads to Android, desktop, and Apple/legacy devices.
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
  const desktop = registrations.filter(
    (registration) => registration.platform === "desktop"
  );
  const standard = registrations.filter(
    (registration) =>
      registration.platform !== "android" &&
      registration.platform !== "desktop"
  );
  const [standardResponse, androidResponse, desktopResponse] =
    await Promise.all([
      sendToDevices(message, standard),
      sendToDevices(createAndroidHeadsUpMessage(message, tag), android),
      sendToDevices(createDesktopAttentionMessage(message, tag), desktop),
    ]);

  return {
    successCount:
      standardResponse.successCount +
      androidResponse.successCount +
      desktopResponse.successCount,
    failureCount:
      standardResponse.failureCount +
      androidResponse.failureCount +
      desktopResponse.failureCount,
    androidCount: android.length,
    desktopCount: desktop.length,
    appleOrLegacyCount: standard.length,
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

    const user = booking.user || "ຜູ້ໃຊ້";
    const vehicle = booking.vehicle || "ລົດ";
    const purpose = booking.purpose || "ການເດີນທາງ";
    const title = "ມີການຂໍຈອງໃໝ່!";
    const body = `${user} ຂໍຈອງລົດ ${vehicle} ເພື່ອ ${purpose}.`;

    const multicastMessage: Omit<MulticastMessage, "tokens"> = {
      notification: {
        title,
        body,
      },
      webpush: {
        headers: {
          Urgency: "high",
        },
        notification: {
          title,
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
        android: response.androidCount,
        desktop: response.desktopCount,
        appleOrLegacy: response.appleOrLegacyCount,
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

      const vehicle = after.vehicle || "ລົດ";
      const title = "ອະນຸມັດການຈອງແລ້ວ!";
      const body = `ການຈອງລົດ ${vehicle} ຂອງທ່ານໄດ້ຮັບການອະນຸມັດແລ້ວ.`;

      const message: Omit<MulticastMessage, "tokens"> = {
        notification: {
          title,
          body,
        },
        webpush: {
          headers: {
            Urgency: "high",
          },
          notification: {
            title,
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
          `Android heads-up: ${response.androidCount}, ` +
          `Desktop attention: ${response.desktopCount}, ` +
          `Apple/legacy: ${response.appleOrLegacyCount}`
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

export const updateHomeHeader = functions.https.onCall(
  async (request) => {
    const email = request.auth?.token.email;
    if (typeof email !== "string" || !email) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "You must be signed in to update the home header."
      );
    }

    const approverSnapshot = await db
      .collection("approvers")
      .where("email", "==", email)
      .where("status", "==", "Active")
      .limit(1)
      .get();

    if (approverSnapshot.empty) {
      throw new functions.https.HttpsError(
        "permission-denied",
        "Only active administrators can update the home header."
      );
    }

    const title = typeof request.data?.title === "string" ?
      request.data.title.trim() : "";
    const subtitle = typeof request.data?.subtitle === "string" ?
      request.data.subtitle.trim() : "";

    if (!title || title.length > 60 || !subtitle || subtitle.length > 100) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Use a title of 1-60 characters and subtitle of 1-100 characters."
      );
    }

    await db.collection("settings").doc("homeHeader").set({
      title,
      subtitle,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedBy: email,
    }, {merge: true});

    return {success: true};
  }
);

export const autoCancelExpiredBookingRequests = onSchedule(
  {
    schedule: "0 5 * * *",
    timeZone: "Asia/Vientiane",
    region: "asia-southeast1",
  },
  async () => {
    const dateParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Vientiane",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const getPart = (type: Intl.DateTimeFormatPartTypes) =>
      dateParts.find((part) => part.type === type)?.value || "";
    const today = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

    const requestingSnapshot = await db
      .collection("bookings")
      .where("status", "==", "Requesting")
      .get();
    const expiredBookings = requestingSnapshot.docs.filter((bookingDoc) => {
      const startDate = bookingDoc.data().startDate;
      return typeof startDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(startDate) &&
        startDate < today;
    });

    if (expiredBookings.length === 0) {
      console.log(`No expired booking requests found before ${today}.`);
      return;
    }

    const cancelledAt = new Date().toISOString();
    const batchSize = 450;
    for (let offset = 0; offset < expiredBookings.length; offset += batchSize) {
      const batch = db.batch();
      const bookingBatch = expiredBookings.slice(
        offset,
        offset + batchSize
      );
      bookingBatch.forEach((bookingDoc) => {
        batch.update(bookingDoc.ref, {
          status: "Cancelled",
          updatedAt: cancelledAt,
          autoCancelledAt: cancelledAt,
          autoCancelled: true,
          cancellationReason:
            "Booking request was not accepted before the next morning.",
        });
      });
      await batch.commit();
    }

    console.log(
      `Auto-cancelled ${expiredBookings.length} request(s) before ${today}.`
    );
  }
);
