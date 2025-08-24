import * as functions from "firebase-functions/v2";
import * as admin from "firebase-admin";
import {getFirestore} from "firebase-admin/firestore";
import {getMessaging} from "firebase-admin/messaging";

admin.initializeApp();

const db = getFirestore();
const fcm = getMessaging();

/**
 * Retrieves all FCM tokens for available drivers
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getDriverTokens(): Promise<string[]> {
  // Changed from "Active" to "Available" to match your Firestore data
  const driversSnapshot = await db.collection("drivers")
    .where("status", "==", "Available").get();

  if (driversSnapshot.empty) {
    console.log("No available drivers found");
    return [];
  }

  console.log(`Found ${driversSnapshot.size} available drivers`);

  // Get tokens directly from driver documents
  const tokens: string[] = [];

  for (const driverDoc of driversSnapshot.docs) {
    const driverData = driverDoc.data();

    // Check if driver has fcmToken field
    if (driverData.fcmToken) {
      tokens.push(driverData.fcmToken);
      console.log(`Found token for driver: ${driverDoc.id}`);
    } else {
      console.log(`No FCM token found for driver: ${driverDoc.id}`);
    }
  }

  return tokens;
}

/**
 * Retrieves the FCM token for a specific user.
 * @param {string} userId The user's unique ID.
 * @return {Promise<string | null>} A promise that resolves with the user's
 * token or null if not found.
 */
async function getUserToken(userId: string): Promise<string | null> {
  try {
    // First try to get from user document
    const userDoc = await db.collection("users").doc(userId).get();
    if (userDoc.exists && userDoc.data()?.fcmToken) {
      return userDoc.data()?.fcmToken;
    }

    // Then try from fcmTokens collection (if it exists)
    const tokensSnapshot = await db.collection("fcmTokens")
      .where("userId", "==", userId).get();

    if (!tokensSnapshot.empty) {
      return tokensSnapshot.docs[0].data().token;
    }

    console.log(`No FCM token found for user: ${userId}`);
    return null;
  } catch (error) {
    console.error(`Error getting token for user ${userId}:`, error);
    return null;
  }
}

export const onBookingCreated = functions.firestore
  .onDocumentCreated("bookings/{bookingId}", async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      console.log("No data associated with the event");
      return;
    }

    const booking = snapshot.data();
    console.log("New booking created by:", booking.userId || booking.user);

    // Get tokens for all available drivers
    const driverTokens = await getDriverTokens();

    if (!driverTokens.length) {
      console.log("No driver tokens to send notification to.");
      return;
    }

    const user = booking.user || "A user";
    const vehicle = booking.vehicle || "vehicle";
    const purpose = booking.purpose || "a trip";
    const body = `${user} has requested the ${vehicle} for ${purpose}.`;

    const payload = {
      notification: {
        title: "New Booking Request!",
        body: body,
        icon: "/icons/icon-192x192.png",
        click_action: "/trip-management",
      },
      data: {
        bookingId: snapshot.id,
        type: "new_booking",
      },
    };

    console.log(`Sending notification to ${driverTokens.length} drivers`);
    await fcm.sendToDevice(driverTokens, payload);
  });

export const onBookingUpdated = functions.firestore
  .onDocumentUpdated("bookings/{bookingId}", async (event) => {
    const before = event.data?.before;
    const after = event.data?.after;

    if (!before || !after) {
      console.log("No data associated with the event");
      return;
    }

    const beforeData = before.data();
    const afterData = after.data();

    // Check if status changed to Approved
    if (beforeData.status !== "Approved" && afterData.status === "Approved") {
      const userId = afterData.userId || afterData.user;
      const userToken = await getUserToken(userId);

      if (!userToken) {
        console.log(`No token for user ${userId}, cannot send notification.`);
        return;
      }

      const vehicle = afterData.vehicle || "vehicle";
      const body = `Your booking for the ${vehicle} has been approved.`;

      const payload = {
        notification: {
          title: "Booking Approved!",
          body: body,
          icon: "/icons/icon-192x192.png",
          click_action: "/activity",
        },
        data: {
          bookingId: after.id,
          type: "booking_approved",
        },
      };

      await fcm.sendToDevice(userToken, payload);
    }
  });
