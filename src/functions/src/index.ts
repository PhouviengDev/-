
import * as functions from "firebase-functions/v2";
import * as admin from "firebase-admin";
import {getFirestore, DocumentSnapshot, Change} from "firebase-admin/firestore";
import {getMessaging, MessagingPayload} from "firebase-admin/messaging";

admin.initializeApp();

const db = getFirestore();
const fcm = getMessaging();

/**
 * Retrieves all FCM tokens for available drivers.
 * This function is now corrected to use a single batch query for efficiency and reliability.
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getDriverTokens(): Promise<string[]> {
  // Get all drivers with status "Available" or "Approved"
  const driversSnapshot = await db.collection("drivers")
    .where("status", "in", ["Available", "Approved"]).get();

  if (driversSnapshot.empty) {
    console.log("No available or approved drivers found.");
    return [];
  }

  // Correctly extract the `uid` from each driver document.
  const driverUids = driversSnapshot.docs
    .map((doc) => doc.data().uid)
    .filter((uid) => !!uid); // Filter out any documents that might be missing a UID.

  if (driverUids.length === 0) {
    console.log("Found available drivers but none have a valid UID to look up.");
    return [];
  }

  console.log(`Found ${driverUids.length} driver UIDs to check for tokens:`, driverUids);

  // Use a single "in" query to fetch all tokens at once. This is more efficient.
  const tokensSnapshot = await db.collection("fcmTokens")
      .where(admin.firestore.FieldPath.documentId(), "in", driverUids)
      .get();

  if (tokensSnapshot.empty) {
      console.log("No FCM tokens found for any of the driver UIDs.");
      return [];
  }

  const tokens = tokensSnapshot.docs.map((doc) => doc.data().token);
  console.log(`Successfully retrieved ${tokens.length} FCM tokens.`);
  return tokens;
}

/**
 * Retrieves the FCM token for a specific user.
 * @param {string} userId The user's unique ID (UID).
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
export const ondrivercreated = functions.region("us-central1").firestore.onDocumentCreated(
    "drivers/{driverId}",
    async (event) => {
        const snapshot = event.data;
        if (!snapshot) {
            console.log("No data associated with the event, skipping.");
            return;
        }

        const driverData = snapshot.data();
        if (!driverData) {
            console.log("Driver data is missing, skipping.");
            return;
        }

        // Prevent function from re-triggering itself on update
        if (driverData.uid) {
            console.log(`Driver ${snapshot.id} already has a UID. Skipping.`);
            return;
        }
        
        if (!driverData.email) {
            console.log(`Driver ${snapshot.id} is missing an email. Skipping.`);
            return;
        }

        try {
            console.log(`Looking up user by email: ${driverData.email}`);
            const userRecord = await admin.auth().getUserByEmail(driverData.email);
            const uid = userRecord.uid;

            await snapshot.ref.update({ uid: uid });
            console.log(`Successfully updated driver ${snapshot.id} with UID ${uid}.`);
        } catch (error) {
            console.error(`Error fetching user or updating driver for email ${driverData.email}:`, error);
        }
    }
);
