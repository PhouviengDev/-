
import { db } from './firebase';
import { collection, addDoc, getDocs, doc, setDoc } from 'firebase/firestore';
import type { Vehicle, Driver } from './types';

const VEHICLES_COLLECTION = 'vehicles';
const DRIVERS_COLLECTION = 'drivers';

// Add a new vehicle to Firestore
export const addVehicle = async (vehicleData: Omit<Vehicle, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, VEHICLES_COLLECTION), vehicleData);
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        throw new Error("Could not add vehicle");
    }
};

// Get all vehicles from Firestore
export const getVehicles = async (): Promise<Vehicle[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, VEHICLES_COLLECTION));
        const vehicles: Vehicle[] = [];
        querySnapshot.forEach((doc) => {
            vehicles.push({ id: doc.id, ...doc.data() } as Vehicle);
        });
        return vehicles;
    } catch (e) {
        console.error("Error getting documents: ", e);
        return [];
    }
};

// Update a vehicle in Firestore
export const updateVehicle = async (vehicleId: string, vehicleData: Partial<Vehicle>) => {
    try {
        const vehicleRef = doc(db, VEHICLES_COLLECTION, vehicleId);
        await setDoc(vehicleRef, vehicleData, { merge: true });
    } catch (e) {
        console.error("Error updating document: ", e);
        throw new Error("Could not update vehicle");
    }
}

// Add a new driver to Firestore
export const addDriver = async (driverData: Omit<Driver, 'id'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, DRIVERS_COLLECTION), driverData);
        return docRef.id;
    } catch (e) {
        console.error("Error adding document: ", e);
        throw new Error("Could not add driver");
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
