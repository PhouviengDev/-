
import { db } from './firebase';
import { collection, addDoc, getDocs, doc, setDoc } from 'firebase/firestore';
import type { Vehicle } from './types';

const VEHICLES_COLLECTION = 'vehicles';

// Add a new vehicle to Firestore
export const addVehicle = async (vehicleData: Omit<Vehicle, 'id' | 'dataAiHint'>): Promise<string> => {
    try {
        const docRef = await addDoc(collection(db, VEHICLES_COLLECTION), {
            ...vehicleData,
            dataAiHint: `${vehicleData.type.toLowerCase()} car`,
        });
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
