
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import {
  QueryDocumentSnapshot,
  Change,
} from "firebase-functions/v1/firestore";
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
      .filter((uid) => !!uid);

    if (driverUids.length === 0) {
      console.log("No drivers with UIDs found.");
      return [];
    }

    // Fetch all corresponding FCM tokens in a single batch query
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
 * @param {string} userAuthUid The user's Firebase Auth UID
 * @return {Promise<string | null>} A promise that resolves with the user's
 * token or null if not found.
 */
async function getUserToken(userAuthUid: string): Promise<string | null> {
  if (!userAuthUid) {
    console.log("getUserToken called with no userAuthUid.");
    return null;
  }

  try {
    const tokenDoc = await db.collection("fcmTokens").doc(userAuthUid).get();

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
    console.error(`Error fetching user token for UID ${userAuthUid}:`, error);
    return null;
  }
}

export const onbookingcreated = functions.firestore
  .document("bookings/{bookingId}")
  .onCreate(async (snapshot) => {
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

    // Use MulticastMessage for sending to multiple devices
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

    console.log(`Sending notification to ${driverTokens.length} drivers...`);

    try {
      const response = await fcm.sendEachForMulticast(multicastMessage);
      console.log("Notifications sent:", {
        success: response.successCount,
        failure: response.failureCount,
      });

      if (response.failureCount > 0) {
        response.responses.forEach((result, index) => {
          if (result.error) {
            console.error(
              `Error sending to driver token ${index}:`,
              result.error
            );
          }
        });
      }
    } catch (error) {
      console.error("Error sending driver notifications:", error);
    }
  });

export const onbookingupdated = functions.firestore
  .document("bookings/{bookingId}")
  .onUpdate(async (change: Change<QueryDocumentSnapshot>) => {
    if (!change) {
      console.log("No booking update data.");
      return;
    }
    const before = change.before.data();
    const after = change.after.data();

    if (!before || !after) {
      console.log("Missing before/after booking data.");
      return;
    }

    // If status changed to Approved → notify user
    if (before.status !== "Approved" && after.status === "Approved") {
      const statusChange =
        `Status changed from ${before.status} to ${after.status}`;
      console.log(`Booking approved! ${statusChange}`);
      const userAuthUid = after.userId;
      const processMessage =
        `Processing approval notification for user UID: ${userAuthUid}`;
      console.log(processMessage);

      if (!userAuthUid) {
        console.error("No userId found in booking data");
        return;
      }

      const userToken = await getUserToken(userAuthUid);

      if (!userToken) {
        console.log(`No token for user UID ${userAuthUid}`);
        return;
      }
      const tokenMessage =
        `Found FCM token for UID: ${userAuthUid}, ` +
        `token: ${userToken.substring(0, 20)}...`;
      console.log(tokenMessage);

      const vehicle = after.vehicle || "vehicle";
      const body = `Your booking for the ${vehicle} has been approved.`;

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
      const fcmMessage =
        `Attempting to send FCM message: ` +
        `${JSON.stringify(multicastMessage, null, 2)}`;
      console.log(fcmMessage);

      try {
        const response = await fcm.sendEachForMulticast(multicastMessage);
        const successMessage =
          `Approval notification sent to UID ${userAuthUid}. ` +
          `Success: ${response.successCount}, ` +
          `Failure: ${response.failureCount}`;
        console.log(successMessage);

        if (response.failureCount > 0) {
          response.responses.forEach((resp) => {
            if (!resp.success) {
              const error = resp.error;
              console.error(
                `Failure sending to token ${userToken}:`,
                error
              );
              if (
                error.code === "messaging/invalid-registration-token" ||
                error.code === "messaging/registration-token-not-registered"
              ) {
                const deleteMessage =
                  `Token for user ${userAuthUid} is invalid. Deleting...`;
                console.log(deleteMessage);
                db.collection("fcmTokens").doc(userAuthUid).delete();
              }
            }
          });
        }
      } catch (error: any) {
        const errorMessage =
          `❌ Error sending approval notification to UID ${userAuthUid}:`;
        console.error(errorMessage);
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);
        console.error("Full error:", JSON.stringify(error, null, 2));
      }
    }
  });

export const ondrivercreated = functions
  .region("us-central1")
  .firestore.document("drivers/{driverId}")
  .onCreate(async (snapshot: QueryDocumentSnapshot) => {
    const driverDoc = snapshot;
    if (!driverDoc) {
      console.log("No driver doc found.");
      return;
    }

    const driverData = driverDoc.data();
    if (!driverData) {
      console.log("Driver doc empty.");
      return;
    }

    // Skip if already has UID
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
      console.error(
        `Error finding user for driver ${driverDoc.id} (${email}):`,
        error
      );
    }
  });
