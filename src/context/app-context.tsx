
"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vehicle, Booking, Driver } from '@/lib/types';
import { getVehicles, updateVehicle, getDrivers } from '@/lib/firestore';
import { deleteField } from 'firebase/firestore';

interface AppContextType {
    vehicles: Vehicle[];
    loadingVehicles: boolean;
    drivers: Driver[];
    loadingDrivers: boolean;
    bookings: {
        requesting: Booking[];
        approved: Booking[];
        ongoing: Booking[];
        completed: Booking[];
    };
    addBooking: (booking: Booking) => void;
    approveBooking: (booking: Booking) => void;
    startBooking: (booking: Booking) => void;
    finishBooking: (booking: Booking) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loadingVehicles, setLoadingVehicles] = useState(true);
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [loadingDrivers, setLoadingDrivers] = useState(true);
    
    const [requestingBookings, setRequestingBookings] = useState<Booking[]>([]);
    const [approvedBookings, setApprovedBookings] = useState<Booking[]>([]);
    const [ongoingBookings, setOngoingBookings] = useState<Booking[]>([]);
    const [completedBookings, setCompletedBookings] = useState<Booking[]>([]);

    useEffect(() => {
        const fetchVehiclesAndDrivers = async () => {
            setLoadingVehicles(true);
            setLoadingDrivers(true);
            const vehiclesFromDb = await getVehicles();
            const driversFromDb = await getDrivers();
            setDrivers(driversFromDb);
            setLoadingDrivers(false);

            const allBookings = [...requestingBookings, ...approvedBookings, ...ongoingBookings];
            const bookedVehicleIds = new Set(allBookings.map(b => b.vehicleId));

            const updatedVehicles = vehiclesFromDb.map(v => {
                 if (bookedVehicleIds.has(v.id)) {
                    const booking = allBookings.find(b => b.vehicleId === v.id);
                    return { ...v, status: 'Booked' as const, bookedBy: booking?.user };
                }
                // Check if it was booked before and now it's not
                const completedBooking = completedBookings.find(b => b.vehicleId === v.id);
                if(v.status === 'Booked' && !bookedVehicleIds.has(v.id) && completedBooking) {
                    return { ...v, status: 'Available' as const, bookedBy: undefined };
                }
                return v;
            });

            setVehicles(updatedVehicles);
            setLoadingVehicles(false);
        };

        fetchVehiclesAndDrivers();
    }, [requestingBookings, approvedBookings, ongoingBookings, completedBookings]);


    const updateVehicleStatus = async (vehicleId: string, status: Vehicle['status'], bookedBy?: string) => {
        const localUpdate = { ...vehicles.find(v => v.id === vehicleId), status, bookedBy };
        setVehicles(prev => prev.map(v => v.id === vehicleId ? { ...v, status, bookedBy } : v));

        const firestoreUpdate: Partial<Vehicle> & { bookedBy?: any } = { status };
        if (bookedBy) {
            firestoreUpdate.bookedBy = bookedBy;
        } else {
            firestoreUpdate.bookedBy = deleteField();
        }
        await updateVehicle(vehicleId, firestoreUpdate);
    };

    const addBooking = (booking: Booking) => {
        setRequestingBookings(prev => [...prev, booking]);
        updateVehicleStatus(booking.vehicleId, 'Booked', booking.user);
    };

    const approveBooking = (bookingToApprove: Booking) => {
        setRequestingBookings(prev => prev.filter(b => b.id !== bookingToApprove.id));
        setApprovedBookings(prev => [...prev, { ...bookingToApprove, status: 'Approved' }]);
    };

    const startBooking = (bookingToStart: Booking) => {
        setApprovedBookings(prev => prev.filter(b => b.id !== bookingToStart.id));
        setOngoingBookings(prev => [...prev, { ...bookingToStart, status: 'Ongoing' }]);
    };

    const finishBooking = (bookingToFinish: Booking) => {
        setOngoingBookings(prev => prev.filter(b => b.id !== bookingToFinish.id));
        setCompletedBookings(prev => [...prev, { ...bookingToFinish, status: 'Completed' }]);
        updateVehicleStatus(bookingToFinish.vehicleId, 'Available', undefined);
    };

    const value = {
        vehicles,
        loadingVehicles,
        drivers,
        loadingDrivers,
        bookings: {
            requesting: requestingBookings,
            approved: approvedBookings,
            ongoing: ongoingBookings,
            completed: completedBookings,
        },
        addBooking,
        approveBooking,
        startBooking,
        finishBooking,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useAppContext must be used within an AppProvider');
    }
    return context;
};
