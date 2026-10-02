import { db } from './firebase';
import { collection, addDoc, getDocs, doc, setDoc, updateDoc, deleteDoc, deleteField, where, query, arrayUnion, getDoc, serverTimestamp } from 'firebase/firestore';
import type { Vehicle, Driver, Booking, Attendee, Approver, Reporter, DriverTransfer } from './types';

const VEHICLES_COLLECTION = 'vehicles';
const DRIVERS_COLLECTION = 'drivers';
const BOOKINGS_COLLECTION = 'bookings';
const ATTENDEES_COLLECTION = 'attendees';
const APPROVERS_COLLECTION = 'approvers';
const REPORTERS_COLLECTION = 'reporters';
const FCM_TOKENS_COLLECTION = 'fcmTokens';

// Clean undefined values from object - Firestore does not support 'undefined'
const cleanUndefined = (data: any) => {
    const clean: any = {};
    for (const key in data) {
        if (data[key] !== undefined) {
            clean[key] = data[key];
        }
    }
    return clean;
};

// Add a new vehicle to Firestore
export const addVehicle = async (vehicleData: Omit<Vehicle, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, VEHICLES_COLLECTION), cleanUndefined(vehicleData));
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        throw e;
    }
};

// Get all vehicles from Firestore
export const getVehicles = async (): Promise<Vehicle[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, VEHICLES_COLLECTION));
        const vehicles: Vehicle[] = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            vehicles.push({ 
                id: doc.id, 
                ...data,
            } as Vehicle);
        });
        return vehicles;
    } catch (e) {
        console.error("Error getting documents: ", e);
        return [];
    }
};

// Update a vehicle in Firestore
export const updateVehicle = async (vehicleId: string, vehicleData: Partial<Omit<Vehicle, 'id'>>) => {
    try {
        const vehicleRef = doc(db, VEHICLES_COLLECTION, vehicleId);
        
        // Firestore does not support 'undefined' values. We need to clean the object.
        const cleanData: { [key: string]: any } = {};
        for (const key in vehicleData) {
            if (Object.prototype.hasOwnProperty.call(vehicleData, key)) {
                const value = (vehicleData as any)[key];
                if (value === undefined) {
                    // If a value is explicitly undefined, we remove it from the document.
                    cleanData[key] = deleteField();
                } else {
                    cleanData[key] = value;
                }
            }
        }
        
        await updateDoc(vehicleRef, cleanData);
    } catch (e) {
        console.error("Error updating document: ", e);
        throw e;
    }
}

// Delete a vehicle from Firestore
export const deleteVehicle = async (vehicleId: string) => {
    try {
        await deleteDoc(doc(db, VEHICLES_COLLECTION, vehicleId));
    } catch (e) {
        console.error("Error deleting document: ", e);
        throw e;
    }
};


// Add a new driver to Firestore
export const addDriver = async (driverData: Omit<Driver, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, DRIVERS_COLLECTION), cleanUndefined(driverData));
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        // Throw the original error object
        throw e;
    }
};

export const getDriverByEmail = async (email: string): Promise<(Driver & { id: string }) | null> => {
    try {
      const q = query(collection(db, DRIVERS_COLLECTION), where("email", "==", email));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        return null;
      }
      const driverDoc = querySnapshot.docs[0];
      return { id: driverDoc.id, ...driverDoc.data() } as Driver & { id: string };
    } catch (error) {
      console.error("Error getting driver by email: ", error);
      return null;
    }
  };

// Get all drivers from Firestore
export const getDrivers = async (): Promise<Driver[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, DRIVERS_COLLECTION));
        const drivers: Driver[] = [];
        querySnapshot.forEach((doc) => {
            drivers.push({ id: doc.id, ...doc.data() } as Driver);
        });
        return drivers;
    } catch (e) {
        console.error("Error getting documents: ", e);
        return [];
    }
};

// Update a driver in Firestore
export const updateDriver = async (driverId: string, driverData: Partial<Driver>) => {
    try {
        const driverRef = doc(db, DRIVERS_COLLECTION, driverId);
        
        // Clean undefined values
        const cleanData: { [key: string]: any } = {};
        for (const key in driverData) {
            if (Object.prototype.hasOwnProperty.call(driverData, key)) {
                const value = (driverData as any)[key];
                if (value !== undefined) {
                    cleanData[key] = value;
                }
            }
        }
        
        await updateDoc(driverRef, cleanData);
    } catch (e) {
        console.error("Error updating document: ", e);
        throw e;
    }
}

// Delete a driver from Firestore
export const deleteDriver = async (driverId: string) => {
    try {
        await deleteDoc(doc(db, DRIVERS_COLLECTION, driverId));
    } catch (e) {
        console.error("Error deleting document: ", e);
        throw e;
    }
};


// Add a new booking to Firestore
export const addBooking = async (bookingData: Omit<Booking, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, BOOKINGS_COLLECTION), cleanUndefined(bookingData));
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        throw e;
    }
};

// Get all bookings from Firestore
export const getBookings = async (): Promise<Booking[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, BOOKINGS_COLLECTION));
        const bookings: Booking[] = [];
        querySnapshot.forEach((doc) => {
            bookings.push({ id: doc.id, ...doc.data() } as Booking);
        });
        return bookings;
    } catch (e) {
        console.error("Error getting documents: ", e);
        return [];
    }
}

// Update a booking in Firestore
export const updateBooking = async (bookingId: string, bookingData: Partial<Booking>) => {
    try {
        const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);
        
        // Clean undefined values - Firestore updateDoc fails if any value is undefined
        const cleanData: { [key: string]: any } = {};
        for (const key in bookingData) {
            if (Object.prototype.hasOwnProperty.call(bookingData, key)) {
                const value = (bookingData as any)[key];
                if (value !== undefined) {
                    cleanData[key] = value;
                }
            }
        }
        
        await updateDoc(bookingRef, cleanData);
    } catch (e) {
        console.error("Error updating document: ", e);
        throw e;
    }
}

export const transferBookingDriver = async (
    bookingId: string,
    newDriver: string,
    transfer: DriverTransfer,
) => {
    const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);
    await updateDoc(bookingRef, {
        driver: newDriver,
        updatedAt: transfer.transferredAt,
        transferHistory: arrayUnion(transfer),
    });
};

// Get all attendees from Firestore
export const getAttendees = async (): Promise<Attendee[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, ATTENDEES_COLLECTION));
        const attendees: Attendee[] = [];
        querySnapshot.forEach((doc) => {
            attendees.push({ id: doc.id, ...doc.data() } as Attendee);
        });
        return attendees;
    } catch (e) {
        console.error("Error getting documents: ", e);
        return [];
    }
};

// Add a new attendee to Firestore
export const addAttendee = async (attendeeData: Omit<Attendee, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, ATTENDEES_COLLECTION), cleanUndefined(attendeeData));
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        throw e;
    }
};

// Update an attendee in Firestore
export const updateAttendee = async (attendeeId: string, attendeeData: Partial<Attendee>) => {
    try {
        const attendeeRef = doc(db, ATTENDEES_COLLECTION, attendeeId);
        
        // Clean undefined values
        const cleanData: { [key: string]: any } = {};
        for (const key in attendeeData) {
            if (Object.prototype.hasOwnProperty.call(attendeeData, key)) {
                const value = (attendeeData as any)[key];
                if (value !== undefined) {
                    cleanData[key] = value;
                }
            }
        }
        
        await updateDoc(attendeeRef, cleanData);
    } catch (e) {
        console.error("Error updating document: ", e);
        throw e;
    }
};

// Delete an attendee from Firestore
export const deleteAttendee = async (attendeeId: string) => {
    try {
        await deleteDoc(doc(db, ATTENDEES_COLLECTION, attendeeId));
    } catch (e) {
        console.error("Error deleting document: ", e);
        throw e;
    }
};

// Get all approvers from Firestore
export const getApprovers = async (): Promise<Approver[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, APPROVERS_COLLECTION));
        const approvers: Approver[] = [];
        querySnapshot.forEach((doc) => {
            approvers.push({ id: doc.id, ...doc.data() } as Approver);
        });
        return approvers;
    } catch (e) {
        console.error("Error getting documents: ", e);
        return [];
    }
};

// Add a new approver to Firestore
export const addApprover = async (approverData: Omit<Approver, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, APPROVERS_COLLECTION), cleanUndefined(approverData));
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        throw e;
    }
};

// Update an approver in Firestore
export const updateApprover = async (approverId: string, approverData: Partial<Approver>) => {
    try {
        const approverRef = doc(db, APPROVERS_COLLECTION, approverId);
        
        // Clean undefined values
        const cleanData: { [key: string]: any } = {};
        for (const key in approverData) {
            if (Object.prototype.hasOwnProperty.call(approverData, key)) {
                const value = (approverData as any)[key];
                if (value !== undefined) {
                    cleanData[key] = value;
                }
            }
        }
        
        await updateDoc(approverRef, cleanData);
    } catch (e) {
        console.error("Error updating document: ", e);
        throw e;
    }
};

// Delete an approver from Firestore
export const deleteApprover = async (approverId: string) => {
    try {
        await deleteDoc(doc(db, APPROVERS_COLLECTION, approverId));
    } catch (e) {
        console.error("Error deleting document: ", e);
        throw e;
    }
};

// Get all reporters from Firestore
export const getReporters = async (): Promise<Reporter[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, REPORTERS_COLLECTION));
        const reporters: Reporter[] = [];
        querySnapshot.forEach((doc) => {
            reporters.push({ id: doc.id, ...doc.data() } as Reporter);
        });
        return reporters;
    } catch (e) {
        console.error("Error getting documents: ", e);
        return [];
    }
};

// Add a new reporter to Firestore
export const addReporter = async (reporterData: Omit<Reporter, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, REPORTERS_COLLECTION), cleanUndefined(reporterData));
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        throw e;
    }
};

// Update a reporter in Firestore
export const updateReporter = async (reporterId: string, reporterData: Partial<Reporter>) => {
    try {
        const reporterRef = doc(db, REPORTERS_COLLECTION, reporterId);
        
        // Clean undefined values
        const cleanData: { [key: string]: any } = {};
        for (const key in reporterData) {
            if (Object.prototype.hasOwnProperty.call(reporterData, key)) {
                const value = (reporterData as any)[key];
                if (value !== undefined) {
                    cleanData[key] = value;
                }
            }
        }
        
        await updateDoc(reporterRef, cleanData);
    } catch (e) {
        console.error("Error updating document: ", e);
        throw e;
    }
};

// Delete a reporter from Firestore
export const deleteReporter = async (reporterId: string) => {
    try {
        await deleteDoc(doc(db, REPORTERS_COLLECTION, reporterId));
    } catch (e) {
        console.error("Error deleting document: ", e);
        throw e;
    }
};


// Save or update FCM token for any user in the unified fcmTokens collection
export const saveFcmToken = async (
    userId: string,
    token: string,
    platform: 'android' | 'ios' | 'desktop',
) => {
    if (!userId || !token) {
        console.error("Missing userId or token for saveFcmToken");
        return;
    }
    try {
        const tokenDocRef = doc(db, FCM_TOKENS_COLLECTION, userId);
        const digest = await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(token),
        );
        const deviceId = Array.from(new Uint8Array(digest))
            .map(byte => byte.toString(16).padStart(2, '0'))
            .join('');
        const deviceTokenRef = doc(tokenDocRef, 'devices', deviceId);

        // Keep the legacy field until all deployed Cloud Functions have been
        // upgraded, while storing every browser/device in its own document.
        await Promise.all([
            setDoc(tokenDocRef, {
                token,
                updatedAt: serverTimestamp(),
            }, { merge: true }),
            setDoc(deviceTokenRef, {
                token,
                platform,
                userAgent: navigator.userAgent,
                updatedAt: serverTimestamp(),
            }, { merge: true }),
        ]);
        console.log(`FCM token saved for user ${userId} on this device.`);
    } catch (e) {
        console.error("Error saving FCM token:", e);
        throw e;
    }
};
