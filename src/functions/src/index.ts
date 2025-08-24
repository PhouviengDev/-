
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
import {getMessaging, MessagingPayload} from "firebase-admin/messaging";

admin.initializeApp();

const db = admin.firestore();

/**
 * Retrieves all FCM tokens for a specific user role.
 * @param {string} role The user role (e.g., "drivers").
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getTokensForRole(role: string): Promise<string[]> {
  if (role === "drivers") {
    const driversQuery = db.collection("drivers").where("status", "in", ["Available", "Approved"]);
    const driversSnapshot = await driversQuery.get();

    if (driversSnapshot.empty) {
      console.log("No users found with role: drivers");
      return [];
    }
    
    const driverUids = driversSnapshot.docs.map(doc => doc.data().uid).filter(Boolean);
    if (driverUids.length === 0) {
        console.log("No drivers with UIDs found.");
        return [];
    }

    const tokenPromises = driverUids.map(uid => getUserToken(uid));
    const tokens = await Promise.all(tokenPromises);
    const validTokens = tokens.filter((token): token is string => token !== null);

    console.log(`Found ${validTokens.length} tokens for role: ${role}`);
    return [...new Set(validTokens)];

  }
  
  // Logic for other roles (e.g., approvers) remains the same if they use a similar structure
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
  
  const tokenPromises = userIds.map(uid => getUserToken(uid));
  const tokens = await Promise.all(tokenPromises);
  const validTokens = tokens.filter((token): token is string => token !== null);
  
  console.log(`Found ${validTokens.length} tokens for role: ${role}`);
  return validTokens;
}

/**
 * Retrieves the FCM token for a specific user from the unified `fcmTokens` collection.
 * @param {string} userId The user's unique ID.
 * @return {Promise<string | null>} A promise that resolves with the user's token or null if not found.
 */
async function getUserToken(userId: string): Promise<string | null> {
  try {
    const tokenDoc = await db.collection("fcmTokens").doc(userId).get();
    if (!tokenDoc.exists) {
      console.log(`No FCM token document found for user: ${userId}`);
      return null;
    }
    return tokenDoc.data()?.token || null;
  } catch (error) {
    console.error(`Error getting token for user ${userId}:`, error);
    return null;
  }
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
    console.log(`New booking created: ${event.data.id}. Fetching driver tokens.`);

    const driverTokens = await getTokensForRole("drivers");

    if (!driverTokens.length) {
      console.log("No driver tokens found to send notification to.");
      return;
    }

    const payload: MessagingPayload = {
      notification: {
        title: "New Booking Request!",
        body:
          `${booking.user} has requested the ${booking.vehicle} ` +
          `for ${booking.purpose}.`,
        icon: "/icons/icon-192x192.png",
      },
      webpush: {
        fcmOptions: {
            link: "/trip-management"
        }
      }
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
      console.log(`Booking ${event.data.after.id} approved. Sending notification to user: ${userId}`);
      const userToken = await getUserToken(userId);

      if (!userToken) {
        console.log(`No token for user ${userId}, cannot send notification.`);
        return;
      }

      const payload: MessagingPayload = {
        notification: {
          title: "Booking Approved!",
          body:
            `Your booking for the ${after.vehicle} has been approved by ` +
            `${after.driver}.`,
          icon: "/icons/icon-192x192.png",
        },
        webpush: {
          fcmOptions: {
            link: "/activity"
          }
        }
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

    // Prevent function from re-triggering itself on update
    if (driverData.uid) {
        console.log(`Driver ${driverDoc.id} already has a UID. Skipping.`);
        return;
    }

    try {
      console.log(`Looking up user by email: ${driverData.email}`);
      const userRecord = await admin.auth().getUserByEmail(driverData.email);
      const uid = userRecord.uid;

      await driverDoc.ref.update({ uid: uid });
      console.log(`Successfully updated driver ${driverDoc.id} with UID ${uid}.`);
    } catch (error) {
      console.error(`Error fetching user or updating driver for email ${driverData.email}:`, error);
    }
  }
);