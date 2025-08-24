
/**
 * @fileoverview Firebase Cloud Functions for the Vehicle Booking app.
 *
 * This file contains the server-side logic for sending push notifications
 * when booking events occur in Firestore.
 */
import * as admin from "firebase-admin";
import {
  onDocumentCreated,
  onDocumentUpdated,
  Change,
  DocumentSnapshot,
} from "firebase-functions/v2/firestore";
import {getMessaging} from "firebase-admin/messaging";

admin.initializeApp();

const db = admin.firestore();

/**
 * Retrieves all FCM tokens for a specific user role.
 * @param {string} role The user role (e.g., "drivers").
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getTokensForRole(role: string): Promise<string[]> {
  if (role === "drivers") {
    const driversQuery = db.collection("drivers")
      .where("status", "in", ["Available", "Approved"]);

    const driversSnapshot = await driversQuery.get();
    if (driversSnapshot.empty) {
      console.log("No users found with role: drivers");
      return [];
    }
    
    // Collect all tokens from the fcmTokens array in each driver doc
    const allTokens = driversSnapshot.docs.flatMap(doc => doc.data().fcmTokens || []);
    return [...new Set(allTokens)]; // Return unique tokens
  }
  
  // Existing logic for other roles (e.g., approvers)
  const usersQuery = db.collection(role).where("status", "==", "Active");
  const usersSnapshot = await usersQuery.get();
  if (usersSnapshot.empty) {
    console.log(`No users found with role: ${role}`);
    return [];
  }

  const userIds = usersSnapshot.docs.map((doc) => doc.data().uid).filter(Boolean);
  if (!userIds.length) {
    console.log(`No UIDs found for users with role: ${role}`);
    return [];
  }

  const tokensSnapshot = await db.collection("fcmTokens")
    .where("userId", "in", userIds).get();
  return tokensSnapshot.docs.map((doc) => doc.data().token);
}


/**
 * Retrieves the FCM token for a specific user.
 * @param {string} userId The user's unique ID.
 * @return {Promise<string | null>} A promise that resolves with the user's
 * token or null if not found.
 */
async function getUserToken(userId: string): Promise<string | null> {
  const tokensSnapshot = await db.collection("fcmTokens")
    .where("userId", "==", userId).get();
  if (tokensSnapshot.empty) {
    console.log(`No FCM token found for user: ${userId}`);
    return null;
  }
  return tokensSnapshot.docs[0].data().token;
}

/**
 * Sends a notification when a new booking is created.
 */
export const onbookingcreated = onDocumentCreated(
  "bookings/{bookingId}",
  async (event: {data?: DocumentSnapshot}) => {
    if (!event.data) {
      console.log("No data associated with the event, skipping.");
      return;
    }
    const booking = event.data.data();
    if (!booking) {
      console.log("Booking data is empty, skipping.");
      return;
    }

    const driverTokens = await getTokensForRole("drivers");

    if (!driverTokens.length) {
      console.log("No driver tokens to send notification to.");
      return;
    }

    const payload = {
      notification: {
        title: "New Booking Request!",
        body:
          `${booking.user} has requested the ${booking.vehicle} ` +
          `for ${booking.purpose}.`,
        icon: "/icons/icon-192x192.png",
        click_action: "/trip-management",
      },
    };

    console.log("Sending new booking notification to drivers:", driverTokens);
    await getMessaging().sendToDevice(driverTokens, payload);
  }
);

/**
 * Sends a notification when a booking is approved.
 */
export const onbookingupdated = onDocumentUpdated(
  "bookings/{bookingId}",
  async (event: {data?: Change<DocumentSnapshot>}) => {
    if (!event.data) {
      console.log("No data associated with the event, skipping.");
      return;
    }

    const before = event.data.before.data();
    const after = event.data.after.data();

    if (!before || !after) {
      console.log("Before or after data is missing, skipping.");
      return;
    }

    // Check if status changed to Approved
    if (before.status !== "Approved" && after.status === "Approved") {
      const userId = after.userId;
      if (!userId) {
        console.log("Booking is missing a userId, cannot send notification.");
        return;
      }
      const userToken = await getUserToken(userId);

      if (!userToken) {
        console.log(`No token for user ${userId}, cannot send notification.`);
        return;
      }

      const payload = {
        notification: {
          title: "Booking Approved!",
          body:
            `Your booking for the ${after.vehicle} has been approved by ` +
            `${after.driver}.`,
          icon: "/icons/icon-192x192.png",
          click_action: "/activity",
        },
      };

      console.log(`Sending approval notification to user ${userId}:`, userToken);
      await getMessaging().sendToDevice(userToken, payload);
    }
  }
);


/**
 * Updates a driver document with their Firebase Auth UID after creation.
 */
export const ondrivercreated = onDocumentCreated(
  "drivers/{driverId}",
  async (event: {data?: DocumentSnapshot}) => {
    if (!event.data) {
      console.log("No driver data associated with the event, skipping.");
      return;
    }
    const driverDoc = event.data;
    const driverData = driverDoc.data();
    if (!driverData || !driverData.email) {
      console.log("Driver data or email is missing, skipping.");
      return;
    }

    try {
      const userRecord = await admin.auth().getUserByEmail(driverData.email);
      const uid = userRecord.uid;

      await driverDoc.ref.update({ uid: uid });
      console.log(`Successfully updated driver ${driverDoc.id} with UID ${uid}.`);
    } catch (error) {
      console.error(`Error fetching user or updating driver for email ${driverData.email}:`, error);
    }
  }
);
