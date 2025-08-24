
import * as functions from "firebase-functions/v2";
import * as admin from "firebase-admin";
import {getFirestore, DocumentSnapshot, Change} from "firebase-admin/firestore";
import {getMessaging, MessagingPayload} from "firebase-admin/messaging";

admin.initializeApp();

const db = getFirestore();
const fcm = getMessaging();

/**
 * Retrieves all FCM tokens for available drivers
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getDriverTokens(): Promise<string[]> {
  // Get all drivers with status "Available"
  const driversSnapshot = await db.collection("drivers")
    .where("status", "==", "Available").get();

  if (driversSnapshot.empty) {
    console.log("No available drivers found");
    return [];
  }

  console.log(`Found ${driversSnapshot.size} available drivers`);

  // Get tokens from both fcmTokens collection and driver documents
  const tokens: string[] = [];
  const uniqueTokens = new Set<string>();

  for (const driverDoc of driversSnapshot.docs) {
    const driverData = driverDoc.data();
    const driverUid = driverData.uid; // Use UID for lookup

    if (!driverUid) {
        console.log(`No UID for driver: ${driverDoc.id}, skipping token search.`);
        continue;
    }

    try {
      // First try to get from fcmTokens collection using UID
      const tokenDoc = await db.collection("fcmTokens").doc(driverUid).get();
      
      if (tokenDoc.exists) {
        const tokenData = tokenDoc.data();
        if (tokenData && tokenData.token) {
          uniqueTokens.add(tokenData.token);
          console.log(`Found token in fcmTokens for driver UID: ${driverUid}`);
          continue; // Found it, move to next driver
        }
      }

      // Fallback: check if token is stored in driver document
      if (driverData.fcmToken) {
        uniqueTokens.add(driverData.fcmToken);
        console.log(`Found token in driver document for: ${driverDoc.id}`);
      } else {
        console.log(`No FCM token document found for driver: ${driverDoc.id} (UID: ${driverUid})`);
      }
    } catch (error) {
      console.error(`Error getting token for driver ${driverDoc.id}:`, error);
    }
  }

  tokens.push(...uniqueTokens);
  console.log(`Total unique tokens found: ${tokens.length}`);
  return tokens;
}

/**
 * Retrieves the FCM token for a specific user.
 * @param {string} userId The user's unique ID.
 * @return {Promise<string | null>} A promise that resolves with the user's
 * token or null if not found.
 */
async function getUserToken(userId: string): Promise<string | null> {
    if (!userId) {
        console.log("getUserToken called with no userId.");
        return null;
    }
  try {
    const tokenDoc = await db.collection("fcmTokens").doc(userId).get();
    
    if (tokenDoc.exists) {
      const tokenData = tokenDoc.data();
      if (tokenData && tokenData.token) {
        return tokenData.token;
      }
    }

    console.log(`No FCM token found for user: ${userId}`);
    return null;
  } catch (error) {
    console.error(`Error getting token for user ${userId}:`, error);
    return null;
  }
}

export const onbookingcreated = functions.firestore
  .onDocumentCreated("bookings/{bookingId}", async (event: {data?: DocumentSnapshot}) => {
    const snapshot = event.data;
    if (!snapshot) {
      console.log("No data associated with the event");
      return;
    }

    const booking = snapshot.data();
    if (!booking) {
        console.log("Booking data is empty.");
        return;
    }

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

    const payload: MessagingPayload = {
      notification: {
        title: "New Booking Request!",
        body: body,
        icon: "/icons/icon-192x192.png",
      },
       webpush: {
        fcmOptions: {
            link: "/trip-management",
        },
      },
    };

    console.log(`Sending notification to ${driverTokens.length} drivers`);
    await fcm.sendToDevice(driverTokens, payload);
  });

export const onbookingupdated = functions.firestore
  .onDocumentUpdated("bookings/{bookingId}", async (event: {data?: Change<DocumentSnapshot>}) => {
    const before = event.data?.before;
    const after = event.data?.after;

    if (!before || !after) {
      console.log("No data associated with the event");
      return;
    }

    const beforeData = before.data();
    const afterData = after.data();

    if (!beforeData || !afterData) {
        console.log("Before or after data is missing.");
        return;
    }

    // Check if status changed to Approved
    if (beforeData.status !== "Approved" && afterData.status === "Approved") {
      const userId = afterData.userId;
      const userToken = await getUserToken(userId);

      if (!userToken) {
        console.log(`No token for user ${userId}, cannot send notification.`);
        return;
      }

      const vehicle = afterData.vehicle || "vehicle";
      const body = `Your booking for the ${vehicle} has been approved.`;

      const payload: MessagingPayload = {
        notification: {
          title: "Booking Approved!",
          body: body,
          icon: "/icons/icon-192x192.png",
        },
        webpush: {
          fcmOptions: {
            link: "/activity",
          },
        },
      };

      await fcm.sendToDevice(userToken, payload);
    }
  });

  /**
 * Updates a driver document with their Firebase Auth UID after creation.
 */
export const ondrivercreated = functions.firestore.onDocumentCreated(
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
