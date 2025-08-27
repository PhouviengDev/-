
import * as functions from "firebase-functions/v2";
import * as admin from "firebase-admin";
import {getFirestore, DocumentSnapshot, Change} from "firebase-admin/firestore";
import {getMessaging, MessagingPayload} from "firebase-admin/messaging";

admin.initializeApp();

const db = getFirestore();
const fcm = getMessaging();

/**
 * Retrieves all FCM tokens for available drivers.
 * @return {Promise<string[]>} A promise that resolves with an array of tokens.
 */
async function getDriverTokens(): Promise<string[]> {
  try {
    // Get all drivers who are not on leave, as they are all potential recipients.
    const driversSnapshot = await db.collection("drivers")
      .where("status", "in", ["Available", "Approved", "Ongoing"]).get();

    if (driversSnapshot.empty) {
      console.log("No available, approved, or ongoing drivers found.");
      return [];
    }
    console.log(`Found ${driversSnapshot.size} potentially available drivers.`);

    // Collect all valid Firebase Auth UIDs from the driver documents.
    const driverUids = driversSnapshot.docs
      .map(doc => doc.data().uid)
      .filter((uid): uid is string => !!uid); // Filter out any undefined/null UIDs.

    if (driverUids.length === 0) {
      console.log("No drivers with a valid Firebase Auth UID were found.");
      return [];
    }

    console.log(`Querying FCM tokens for ${driverUids.length} UIDs:`, driverUids);
    
    // Perform a single, efficient batch query for all tokens.
    // Firestore's 'in' query is limited to 30 items per query in Node.js Admin SDK v7+
    const batchSize = 30;
    const allTokens: string[] = [];
    
    for (let i = 0; i < driverUids.length; i += batchSize) {
      const batchUids = driverUids.slice(i, i + batchSize);
      
      const tokensSnapshot = await db.collection("fcmTokens")
        .where(admin.firestore.FieldPath.documentId(), "in", batchUids)
        .get();
        
      if (!tokensSnapshot.empty) {
        tokensSnapshot.forEach(doc => {
          const tokenData = doc.data();
          if (tokenData && tokenData.token) {
            allTokens.push(tokenData.token);
            console.log(`✓ Found token for UID: ${doc.id}`);
          }
        });
      }
    }
    
    console.log(`Successfully retrieved ${allTokens.length} FCM tokens.`);
    return allTokens;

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
        console.log(`Found token for Firebase Auth UID: ${userAuthUid}`);
        return tokenData.token;
      } else {
        console.log(`FCM token document exists for UID ${userAuthUid} but no token field found`);
      }
    }

    console.log(`No FCM token document found for Firebase Auth UID: ${userAuthUid}`);
    return null;
  } catch (error) {
    console.error(`Error getting token for Firebase Auth UID ${userAuthUid}:`, error);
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
    
    try {
      const response = await fcm.sendToDevice(driverTokens, payload);
      console.log("Notifications sent successfully");
      console.log("Success count:", response.successCount);
      console.log("Failure count:", response.failureCount);
      
      if (response.failureCount > 0) {
        response.results.forEach((result, index) => {
          if (result.error) {
            console.error(`Error sending to token ${index}:`, result.error);
          }
        });
      }
    } catch (error) {
      console.error("Error sending notifications:", error);
    }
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
      const userAuthUid = afterData.userId;
      const userToken = await getUserToken(userAuthUid);

      if (!userToken) {
        console.log(`No token for Firebase Auth UID ${userAuthUid}, cannot send notification.`);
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

      try {
        await fcm.sendToDevice(userToken, payload);
        console.log("Approval notification sent successfully");
      } catch (error) {
        console.error("Error sending approval notification:", error);
      }
    }
  });

export const ondrivercreated = functions.region("us-central1").firestore
  .onDocumentCreated("drivers/{driverId}", async (event) => {
    const driverDoc = event.data;
    if (!driverDoc) {
      console.log("No data associated with the event. Exiting.");
      return;
    }

    const driverData = driverDoc.data();
    if (!driverData) {
      console.log("Driver document data is empty. Exiting.");
      return;
    }

    // Prevent function from re-triggering itself
    if (driverData.uid) {
      console.log(`Driver ${driverDoc.id} already has a UID. Exiting.`);
      return;
    }

    const email = driverData.email;
    if (!email) {
      console.error(`Driver document ${driverDoc.id} is missing an email. Exiting.`);
      return;
    }

    try {
      console.log(`Looking up user by email: ${email}`);
      const userRecord = await admin.auth().getUserByEmail(email);
      const uid = userRecord.uid;
      
      console.log(`Found user with UID: ${uid}. Updating driver document ${driverDoc.id}.`);
      
      await driverDoc.ref.update({ uid: uid });
      
      console.log(`Successfully updated driver ${driverDoc.id} with UID ${uid}.`);

    } catch (error) {
      console.error(`Error looking up user or updating document for email ${email}:`, error);
    }
  });
