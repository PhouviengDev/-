import * as functions from "firebase-functions/v2";
import * as admin from "firebase-admin";
import {getFirestore} from "firebase-admin/firestore";
import {getMessaging} from "firebase-admin/messaging";

admin.initializeApp();

const db = getFirestore();
const fcm = getMessaging();

/**
 * Retrieves all FCM tokens for a specific user role.
 * @param {string} role The user role (e.g., "drivers").
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getTokensForRole(role: string): Promise<string[]> {
  const usersSnapshot = await db.collection(role)
    .where("status", "==", "Active").get();
  if (usersSnapshot.empty) {
    console.log(`No users found with role: ${role}`);
    return [];
  }

  const userIds = usersSnapshot.docs.map((doc) => doc.data().uid);
  if (!userIds.length) {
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

export const onBookingCreated = functions.firestore
  .onDocumentCreated("bookings/{bookingId}", async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      console.log("No data associated with the event");
      return;
    }

    const booking = snapshot.data();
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
      const userId = afterData.userId;
      const userToken = await getUserToken(userId);

      if (!userToken) {
        console.log(`No token for user ${userId}, cannot send notification.`);
        return;
      }

      const payload = {
        notification: {
          title: "Booking Approved!",
          body:
            `Your booking for the ${afterData.vehicle} has been approved by ` +
            `${afterData.driver}.`,
          icon: "/icons/icon-192x192.png",
          click_action: "/activity",
        },
      };

      await fcm.sendToDevice(userToken, payload);
    }
  });
