
"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vehicle, Booking, Driver } from '@/lib/types';
import { getVehicles, updateVehicle, getDrivers, getBookings, addBooking as addBookingFs, updateBooking, addVehicle as addVehicleFs, addDriver as addDriverFs } from '@/lib/firestore';
import { deleteField } from 'firebase/firestore';

interface AppContextType {
    vehicles: Vehicle[];
    loadingVehicles: boolean;
    drivers: Driver[];
    availableDrivers: Driver[];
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
    cancelBooking: (booking: Booking) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loadingVehicles, setLoadingVehicles] = useState(true);
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [availableDrivers, setAvailableDrivers] = useState<Driver[]>([]);
    const [loadingDrivers, setLoadingDrivers] = useState(true);
    
    const [requestingBookings, setRequestingBookings] = useState<Booking[]>([]);
    const [approvedBookings, setApprovedBookings] = useState<Booking[]>([]);
    const [ongoingBookings, setOngoingBookings] = useState<Booking[]>([]);
    const [completedBookings, setCompletedBookings] = useState<Booking[]>([]);
    const [allBookings, setAllBookings] = useState<Booking[]>([]);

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
            setAllBookings(bookingsFromDb);

            const activeBookings = bookingsFromDb.filter(b => b.status === 'Requesting' || b.status === 'Approved' || b.status === 'Ongoing');
            const bookedDriverNames = new Set(activeBookings.map(b => b.driver));
            const availableDriversList = driversFromDb.filter(d => !bookedDriverNames.has(d.name));
            setAvailableDrivers(availableDriversList);

            setRequestingBookings(bookingsFromDb.filter(b => b.status === 'Requesting'));
            setApprovedBookings(bookingsFromDb.filter(b => b.status === 'Approved'));
            setOngoingBookings(bookingsFromDb.filter(b => b.status === 'Ongoing'));
            setCompletedBookings(bookingsFromDb.filter(b => b.status === 'Completed' || b.status === 'Cancelled'));

            const bookedVehicleIds = new Set(activeBookings.map(b => b.vehicleId));

            const updatedVehicles = vehiclesFromDb.map(v => {
                 if (bookedVehicleIds.has(v.id)) {
                    const booking = activeBookings.find(b => b.vehicleId === v.id);
                    return { ...v, status: 'Booked' as const, bookedBy: booking?.user };
                }
                return { ...v, status: 'Available' as const, bookedBy: undefined };
            });

            setVehicles(updatedVehicles);
            setLoadingVehicles(false);
        };

        fetchData();
    }, []);

    const refreshDriversAndVehicles = (updatedBookings: Booking[], allDrivers: Driver[]) => {
        const activeBookings = updatedBookings.filter(b => b.status === 'Requesting' || b.status === 'Approved' || b.status === 'Ongoing');
        const bookedDriverNames = new Set(activeBookings.map(b => b.driver));
        const availableDriversList = allDrivers.filter(d => !bookedDriverNames.has(d.name));
        setAvailableDrivers(availableDriversList);

        const bookedVehicleIds = new Set(activeBookings.map(b => b.vehicleId));
        setVehicles(prevVehicles => prevVehicles.map(v => {
            if (bookedVehicleIds.has(v.id)) {
                const booking = activeBookings.find(b => b.vehicleId === v.id);
                return { ...v, status: 'Booked' as const, bookedBy: booking?.user };
            }
            return { ...v, status: 'Available' as const, bookedBy: undefined };
        }));
    };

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
        const newDriver = { id: newDriverId, ...driver };
        setDrivers(prev => [...prev, newDriver]);
        setAvailableDrivers(prev => [...prev, newDriver]);
    };

    const addBooking = async (booking: Omit<Booking, 'id'| 'status'>) => {
        const newBookingData = { ...booking, status: 'Requesting' as const };
        const newBookingId = await addBookingFs(newBookingData);
        const newBooking = { ...newBookingData, id: newBookingId };
        
        const updatedBookings = [...allBookings, newBooking];
        setAllBookings(updatedBookings);
        setRequestingBookings(prev => [...prev, newBooking]);
        updateVehicleStatus(booking.vehicleId, 'Booked', booking.user);
        refreshDriversAndVehicles(updatedBookings, drivers);
    };

    const moveBooking = async (bookingId: string, fromState: React.Dispatch<React.SetStateAction<Booking[]>>, toState: React.Dispatch<React.SetStateAction<Booking[]>>, newStatus: Booking['status']) => {
        let bookingToMove: Booking | undefined;
        fromState(prev => {
            bookingToMove = prev.find(b => b.id === bookingId);
            return prev.filter(b => b.id !== bookingId)
        });

        if (bookingToMove) {
            const updatedAt = new Date().toISOString();
            const updatedBooking = { ...bookingToMove, status: newStatus, updatedAt };
            toState(prev => [...prev, updatedBooking].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()));
            await updateBooking(bookingId, { status: newStatus, updatedAt });
            
            const updatedBookings = allBookings.map(b => b.id === bookingId ? updatedBooking : b);
            setAllBookings(updatedBookings);
            refreshDriversAndVehicles(updatedBookings, drivers);
            
            if (newStatus === 'Completed' || newStatus === 'Cancelled') {
                await updateVehicle(bookingToMove.vehicleId, { status: 'Available', bookedBy: deleteField() });
            }
        }
    };

    const cancelBooking = async (bookingToCancel: Booking) => {
        const fromState = bookingToCancel.status === 'Requesting' ? setRequestingBookings : setApprovedBookings;
        await moveBooking(bookingToCancel.id, fromState, setCompletedBookings, 'Cancelled');
    };

    const approveBooking = (bookingToApprove: Booking) => moveBooking(bookingToApprove.id, setRequestingBookings, setApprovedBookings, 'Approved');
    const startBooking = (bookingToStart: Booking) => moveBooking(bookingToStart.id, setApprovedBookings, setOngoingBookings, 'Ongoing');
    const finishBooking = (bookingToFinish: Booking) => moveBooking(bookingToFinish.id, setOngoingBookings, setCompletedBookings, 'Completed');

    const value = {
        vehicles,
        loadingVehicles,
        drivers,
        availableDrivers,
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
        cancelBooking,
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
