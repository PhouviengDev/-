
"use client"

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { Vehicle, Booking } from '@/lib/types';

// Initial Data
const initialVehicles: Vehicle[] = [
    { id: "1", name: "Toyota Camry", type: "Sedan", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "sedan car", licensePlate: "ABC-123", status: "Available" },
    { id: "2", name: "Honda CR-V", type: "SUV", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "suv car", licensePlate: "DEF-456", status: "Available" },
    { id: "3", name: "Ford Focus", type: "Hatchback", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "hatchback car", licensePlate: "GHI-789", status: "Available" },
    { id: "4", name: "Chevrolet Malibu", type: "Sedan", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "luxury sedan", licensePlate: "JKL-101", status: "Available" },
    { id: "5", name: "Jeep Grand Cherokee", type: "SUV", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "offroad jeep", licensePlate: "MNO-212", status: "Available" },
    { id: "6", name: "Volkswagen Golf", type: "Hatchback", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "compact car", licensePlate: "PQR-343", status: "Available" },
];

const initialRequestingBookings: Booking[] = [
    { id: 'B005', vehicleId: '6', vehicle: 'Volkswagen Golf', user: 'David', startDate: '2023-10-30', endDate: '2023-10-31', goingTime: '09:00', status: 'Requesting', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'compact car' },
    { id: 'B006', vehicleId: '4', vehicle: 'Chevrolet Malibu', user: 'Eve', startDate: '2023-11-01', endDate: '2023-11-01', goingTime: '14:00', status: 'Requesting', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'luxury sedan' },
    { id: 'B007', vehicleId: '3', vehicle: 'Tesla Model 3', user: 'Frank', startDate: '2023-11-02', endDate: '2023-11-05', goingTime: '11:30', status: 'Cancelled', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'electric car' },
];

const initialApprovedBookings: Booking[] = [
    { id: 'B002', vehicleId: '2', vehicle: 'Honda CR-V', user: 'Bob', startDate: '2023-10-28', endDate: '2023-10-29', goingTime: '10:00', status: 'Approved', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'suv car' },
];

const initialOngoingBookings: Booking[] = [
    { id: 'B001', vehicleId: '1', vehicle: 'Toyota Camry', user: 'Alice', startDate: '2023-10-27', endDate: '2023-10-27', goingTime: '08:00', status: 'Ongoing', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'sedan car' },
];

const initialCompletedBookings: Booking[] = [
    { id: 'B003', vehicleId: '3', vehicle: 'Ford Focus', user: 'Charlie', startDate: '2023-10-25', endDate: '2023-10-25', goingTime: '13:00', status: 'Completed', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'hatchback car' },
    { id: 'B004', vehicleId: '5', vehicle: 'Jeep Grand Cherokee', user: 'Alice', startDate: '2023-10-20', endDate: '2023-10-22', goingTime: '16:00', status: 'Completed', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'offroad jeep' },
];

interface AppContextType {
    vehicles: Vehicle[];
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
    const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
        // Set initial vehicle statuses based on bookings
        const bookedVehicleIds = new Set([
            ...initialRequestingBookings.map(b => b.vehicleId),
            ...initialApprovedBookings.map(b => b.vehicleId),
            ...initialOngoingBookings.map(b => b.vehicleId),
        ]);

        const allBookings = [...initialRequestingBookings, ...initialApprovedBookings, ...initialOngoingBookings];

        return initialVehicles.map(v => {
            if (bookedVehicleIds.has(v.id)) {
                const booking = allBookings.find(b => b.vehicleId === v.id);
                return { ...v, status: 'Booked', bookedBy: booking?.user };
            }
            return v;
        });
    });
    
    const [requestingBookings, setRequestingBookings] = useState(initialRequestingBookings);
    const [approvedBookings, setApprovedBookings] = useState(initialApprovedBookings);
    const [ongoingBookings, setOngoingBookings] = useState(initialOngoingBookings);
    const [completedBookings, setCompletedBookings] = useState(initialCompletedBookings);

    const updateVehicleStatus = (vehicleId: string, status: Vehicle['status'], bookedBy?: string) => {
        setVehicles(prev => prev.map(v => v.id === vehicleId ? { ...v, status, bookedBy } : v));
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
