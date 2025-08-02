
"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vehicle, Booking, Driver } from '@/lib/types';
import { getVehicles, updateVehicle, getDrivers, getBookings, addBooking as addBookingFs, updateBooking, addVehicle as addVehicleFs, addDriver as addDriverFs } from '@/lib/firestore';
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
    addVehicle: (vehicle: Omit<Vehicle, 'id' | 'dataAiHint'>) => void;
    addDriver: (driver: Omit<Driver, 'id'>) => void;
    addBooking: (booking: Omit<Booking, 'id' | 'status'>) => void;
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
        const fetchData = async () => {
            setLoadingVehicles(true);
            setLoadingDrivers(true);
            const [vehiclesFromDb, driversFromDb, bookingsFromDb] = await Promise.all([
                getVehicles(),
                getDrivers(),
                getBookings()
            ]);
            
            setDrivers(driversFromDb);
            setLoadingDrivers(false);

            setRequestingBookings(bookingsFromDb.filter(b => b.status === 'Requesting'));
            setApprovedBookings(bookingsFromDb.filter(b => b.status === 'Approved'));
            setOngoingBookings(bookingsFromDb.filter(b => b.status === 'Ongoing'));
            setCompletedBookings(bookingsFromDb.filter(b => b.status === 'Completed'));

            const allBookings = bookingsFromDb.filter(b => b.status !== 'Completed' && b.status !== 'Cancelled');
            const bookedVehicleIds = new Set(allBookings.map(b => b.vehicleId));

            const updatedVehicles = vehiclesFromDb.map(v => {
                 if (bookedVehicleIds.has(v.id)) {
                    const booking = allBookings.find(b => b.vehicleId === v.id);
                    return { ...v, status: 'Booked' as const, bookedBy: booking?.user };
                }
                return v;
            });

            setVehicles(updatedVehicles);
            setLoadingVehicles(false);
        };

        fetchData();
    }, []);


    const updateVehicleStatus = async (vehicleId: string, status: Vehicle['status'], bookedBy?: string) => {
        setVehicles(prev => prev.map(v => v.id === vehicleId ? { ...v, status, bookedBy } : v));

        const firestoreUpdate: Partial<Vehicle> & { bookedBy?: any } = { status };
        if (bookedBy) {
            firestoreUpdate.bookedBy = bookedBy;
        } else {
            firestoreUpdate.bookedBy = deleteField();
        }
        await updateVehicle(vehicleId, firestoreUpdate);
    };

    const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'dataAiHint'>) => {
        const newVehicleData = {
            ...vehicle,
            dataAiHint: `${vehicle.type.toLowerCase()} car`,
        }
        const newVehicleId = await addVehicleFs(newVehicleData);
        setVehicles(prev => [...prev, { id: newVehicleId, ...newVehicleData }]);
    };
    
    const addDriver = async (driver: Omit<Driver, 'id'>) => {
        const newDriverId = await addDriverFs(driver);
        setDrivers(prev => [...prev, { id: newDriverId, ...driver }]);
    };

    const addBooking = async (booking: Omit<Booking, 'id'| 'status'>) => {
        const newBookingData = { ...booking, status: 'Requesting' as const };
        const newBookingId = await addBookingFs(newBookingData);
        const newBooking = { ...newBookingData, id: newBookingId };

        setRequestingBookings(prev => [...prev, newBooking]);
        updateVehicleStatus(booking.vehicleId, 'Booked', booking.user);
    };

    const approveBooking = async (bookingToApprove: Booking) => {
        setRequestingBookings(prev => prev.filter(b => b.id !== bookingToApprove.id));
        const updatedBooking = { ...bookingToApprove, status: 'Approved' as const };
        setApprovedBookings(prev => [...prev, updatedBooking]);
        await updateBooking(bookingToApprove.id, { status: 'Approved' });
    };

    const startBooking = async (bookingToStart: Booking) => {
        setApprovedBookings(prev => prev.filter(b => b.id !== bookingToStart.id));
        const updatedBooking = { ...bookingToStart, status: 'Ongoing' as const };
        setOngoingBookings(prev => [...prev, updatedBooking]);
        await updateBooking(bookingToStart.id, { status: 'Ongoing' });
    };

    const finishBooking = async (bookingToFinish: Booking) => {
        setOngoingBookings(prev => prev.filter(b => b.id !== bookingToFinish.id));
        const updatedBooking = { ...bookingToFinish, status: 'Completed' as const };
        setCompletedBookings(prev => [...prev, updatedBooking]);
        await updateVehicleStatus(bookingToFinish.vehicleId, 'Available');
        await updateBooking(bookingToFinish.id, { status: 'Completed' });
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
        addVehicle,
        addDriver,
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
