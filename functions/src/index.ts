import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import {getFirestore} from "firebase-admin/firestore";
import {
  getMessaging,
  MulticastMessage,
} from "firebase-admin/messaging";

admin.initializeApp({projectId: process.env.GCLOUD_PROJECT});

const db = getFirestore();
const fcm = getMessaging();

/**
 * Retrieves all FCM tokens for available drivers.
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getDriverTokens(): Promise<string[]> {
  try {
    const driversSnapshot = await db
      .collection("drivers")
      .where("status", "in", ["Available", "Approved", "Ongoing"])
      .get();

    if (driversSnapshot.empty) {
      console.log("No drivers with required status found.");
      return [];
    }

    const driverUids = driversSnapshot.docs
      .map((doc) => doc.data().uid)
      .filter((uid) => !!uid);

    if (driverUids.length === 0) {
      console.log("No drivers with UIDs found.");
      return [];
    }

    const fcmTokensSnapshot = await db
      .collection("fcmTokens")
      .where(admin.firestore.FieldPath.documentId(), "in", driverUids)
      .get();

    if (fcmTokensSnapshot.empty) {
      console.log(
        "No matching FCM token documents found for the driver UIDs:",
        driverUids
      );
      return [];
    }

    const tokens = fcmTokensSnapshot.docs.map((doc) => doc.data().token);
    console.log(`Successfully collected ${tokens.length} driver tokens.`);
    return tokens;
  } catch (error) {
    console.error("Error in getDriverTokens:", error);
    return [];
  }
}

/**
 * Retrieves the FCM token for a specific user.
 *
 * @param {string} userAuthUid - The Firebase Auth UID of the user.
 * @return {Promise<string|null>} The token string or null if not found.
 */
async function getUserToken(
  userAuthUid: string
): Promise<string | null> {
  if (!userAuthUid) {
    console.log("getUserToken called with no userAuthUid.");
    return null;
  }

  try {
    const tokenDoc = await db
      .collection("fcmTokens")
      .doc(userAuthUid)
      .get();

    if (tokenDoc.exists) {
      const tokenData = tokenDoc.data();
      if (tokenData && tokenData.token) {
        console.log(`Found token for user UID: ${userAuthUid}`);
        return tokenData.token;
      }
    }

    console.log(`No valid token found for UID ${userAuthUid}`);
    return null;
  } catch (error) {
    console.error(
      `Error fetching user token for UID ${userAuthUid}:`,
      error
    );
    return null;
  }
}

/**
 * Trigger when a booking is created.
 */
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

    const driverTokens = await getDriverTokens();
    if (!driverTokens.length) {
      console.log("No driver tokens found.");
      return;
    }

    const user = booking.user || "A user";
    const vehicle = booking.vehicle || "vehicle";
    const purpose = booking.purpose || "a trip";
    const body = `${user} has requested the ${vehicle} for ${purpose}.`;

    const multicastMessage: MulticastMessage = {
      notification: {
        title: "New Booking Request!",
        body,
      },
      webpush: {
        fcmOptions: {
          link: "/trip-management",
        },
      },
      tokens: driverTokens,
    };

    try {
      const response = await fcm.sendEachForMulticast(multicastMessage);
      console.log("Notifications sent:", {
        success: response.successCount,
        failure: response.failureCount,
      });
    } catch (error) {
      console.error("Error sending driver notifications:", error);
    }
  }
);

/**
 * Trigger when a booking is updated.
 */
export const onbookingupdated = functions.firestore.onDocumentUpdated(
  "bookings/{bookingId}",
  async (event) => {
    if (!event.data) {
      console.log("No event data found.");
      return;
    }

    const before = event.data.before.data();
    const after = event.data.after.data();

    if (!before || !after) {
      console.log("Missing before/after booking data.");
      return;
    }

    if (before.status !== "Approved" && after.status === "Approved") {
      console.log(
        `Booking approved! Status changed from ${before.status} to ` +
        `${after.status}`
      );
      const userAuthUid = after.userId;
      if (!userAuthUid) {
        console.error("No userId found in booking data");
        return;
      }

      const userToken = await getUserToken(userAuthUid);
      if (!userToken) {
        console.log(`No token for user UID ${userAuthUid}`);
        return;
      }

      // DEBUG: Log the token to verify it's the same one
      console.log(`Using token for user ${userAuthUid}: ${userToken}`);

      const vehicle = after.vehicle || "vehicle";
      const body = `Your booking for the ${vehicle} has been approved.`;

      // Use the exact same MulticastMessage structure as onbookingcreated
      const multicastMessage: MulticastMessage = {
        notification: {
          title: "Booking Approved!",
          body,
        },
        webpush: {
          fcmOptions: {
            link: "/activity",
          },
        },
        tokens: [userToken],
      };

      try {
        // Use sendEachForMulticast for consistency
        const response = await fcm.sendEachForMulticast(multicastMessage);
        console.log(
          `Approval notification sent to UID ${userAuthUid}. Success: ${
            response.successCount
          }, Failure: ${response.failureCount}`
        );

        // Handle token failures properly
        if (response.failureCount > 0) {
          response.responses.forEach((resp) => {
            if (resp.error) {
              console.log(
                "Failure sending to token:",
                resp.error
              );

              // Check for specific token invalidation errors
              if (
                resp.error.code === "messaging/invalid-registration-token" ||
                resp.error.code ===
                  "messaging/registration-token-not-registered"
              ) {
                console.log(
                  `Token for user ${userAuthUid} is invalid. Deleting...`
                );
                // Delete the invalid token from Firestore
                db.collection("fcmTokens").doc(userAuthUid).delete()
                  .then(() => {
                    console.log(`Successfully deleted token for user ${
                      userAuthUid
                    }`);
                  })
                  .catch((deleteError) => {
                    console.error(`Error deleting token for user ${
                      userAuthUid
                    }:`, deleteError);
                  });
              }
            }
          });
        }
      } catch (error: unknown) {
        const err = error as { code?: string; message?: string };
        console.error(
          `Error sending approval notification to UID ${userAuthUid}:`,
          err
        );
        if (err.message) {
          console.error("Full error message:", err.message);
        }
      }
    }
  }
);

/**
 * Trigger when a driver is created.
 */
export const ondrivercreated = functions.firestore.onDocumentCreated(
  "drivers/{driverId}",
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      console.log("No driver doc found.");
      return;
    }

    const driverData = snapshot.data();
    if (!driverData) {
      console.log("Driver doc empty.");
      return;
    }

    if (driverData.uid) {
      console.log(`Driver ${snapshot.id} already has a UID, skipping.`);
      return;
    }

    const email = driverData.email;
    if (!email) {
      console.error(`Driver ${snapshot.id} missing email.`);
      return;
    }

    try {
      const userRecord = await admin.auth().getUserByEmail(email);
      const uid = userRecord.uid;
      await snapshot.ref.update({uid});
      console.log(`Driver ${snapshot.id} updated with UID ${uid}.`);
    } catch (error) {
      console.error(
        `Error finding user for driver ${snapshot.id} (${email}):`,
        error
      );
    }
  }
);
