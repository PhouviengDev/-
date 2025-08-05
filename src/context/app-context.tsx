
"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vehicle, Booking, Driver, Coordinates } from '@/lib/types';
import { getVehicles, updateVehicle as updateVehicleFs, getDrivers, getBookings, addBooking as addBookingFs, updateBooking, addVehicle as addVehicleFs, addDriver as addDriverFs, updateDriver as updateDriverFs } from '@/lib/firestore';
import { deleteField } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';
import { isBefore, parse } from 'date-fns';
import { checkOverlap, haversineDistance } from '@/lib/utils';

interface AppContextType {
    vehicles: Vehicle[];
    loadingVehicles: boolean;
    drivers: Driver[];
    availableDrivers: Driver[];
    loadingDrivers: boolean;
    allBookings: Booking[];
    bookings: {
        requesting: Booking[];
        approved: Booking[];
        ongoing: Booking[];
        completed: Booking[];
    };
    addVehicle: (vehicle: Omit<Vehicle, 'id' | 'dataAiHint'>) => void;
    updateVehicle: (vehicle: Vehicle) => void;
    addDriver: (driver: Omit<Driver, 'id'>) => void;
    updateDriver: (driver: Driver) => void;
    addBooking: (booking: Omit<Booking, 'id' | 'status'>) => void;
    approveBooking: (booking: Booking) => void;
    startBooking: (booking: Booking, coordinates: Coordinates) => void;
    addArrival: (booking: Booking, coordinates: Coordinates) => void;
    finishBooking: (booking: Booking, coordinates: Coordinates) => void;
    cancelBooking: (booking: Booking) => void;
    assignDriver: (booking: Booking, newDriver: string) => void;
    submitFeedback: (bookingId: string, rating: number, feedback: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const sortBookings = (a: Booking, b: Booking) => {
    // For Requesting, sort by goingTime ascending (queue order)
    if (a.status === 'Requesting' && b.status === 'Requesting') {
        const dateA = new Date(`${a.startDate}T${a.goingTime}`);
        const dateB = new Date(`${b.startDate}T${b.goingTime}`);
        return dateA.getTime() - dateB.getTime();
    }
    // For completed/cancelled, sort by updatedAt if available, otherwise by start date desc
    if (a.status === 'Completed' || a.status === 'Cancelled' || b.status === 'Completed' || b.status === 'Cancelled') {
        const dateA = a.updatedAt ? new Date(a.updatedAt) : new Date(`${a.startDate}T${a.goingTime}`);
        const dateB = b.updatedAt ? new Date(b.updatedAt) : new Date(`${b.startDate}T${b.goingTime}`);
        return dateB.getTime() - dateA.getTime();
    }
    // For other statuses, sort by start date and time desc
    const dateA = new Date(`${a.startDate}T${a.goingTime}`);
    const dateB = new Date(`${b.startDate}T${b.goingTime}`);
    return dateB.getTime() - dateA.getTime();
};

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
            
            const driversWithStatus = driversFromDb.map(d => ({ ...d, status: d.status || 'Available' }));
            setDrivers(driversWithStatus);
            setLoadingDrivers(false);
            
            const sortedBookings = bookingsFromDb.sort(sortBookings);
            setAllBookings(sortedBookings);

            const activeBookings = sortedBookings.filter(b => b.status === 'Approved' || b.status === 'Ongoing');
            const bookedDriverNames = new Set(activeBookings.map(b => b.driver));
            
            const availableDriversList = driversWithStatus.filter(d => d.status === 'Available');
            setAvailableDrivers(availableDriversList);

            setRequestingBookings(sortedBookings.filter(b => b.status === 'Requesting').sort(sortBookings));
            setApprovedBookings(sortedBookings.filter(b => b.status === 'Approved').sort(sortBookings));
            setOngoingBookings(sortedBookings.filter(b => b.status === 'Ongoing').sort(sortBookings));
            setCompletedBookings(sortedBookings.filter(b => b.status === 'Completed' || b.status === 'Cancelled').sort(sortBookings));

            const allActiveBookings = sortedBookings.filter(b => b.status === 'Requesting' || b.status === 'Approved' || b.status === 'Ongoing');
            const bookedVehicleIds = new Set(allActiveBookings.map(b => b.vehicleId));

            const updatedVehicles = vehiclesFromDb.map(v => {
                 if (bookedVehicleIds.has(v.id)) {
                    const booking = allActiveBookings.find(b => b.vehicleId === v.id);
                    return { ...v, status: 'Booked' as const, bookedBy: booking?.user, goingTime: booking?.goingTime, toDestination: booking?.toDestination, attendees: booking?.attendees };
                }
                // If not booked, maintain its existing status from DB ('Available' or 'Maintenance')
                return { ...v, bookedBy: undefined, goingTime: undefined, toDestination: undefined, status: v.status, attendees: undefined };
            });

            setVehicles(updatedVehicles);
            setLoadingVehicles(false);
        };

        fetchData();
    }, []);

    const refreshDriversAndVehicles = (updatedBookings: Booking[], allDrivers: Driver[]) => {
        const availableDriversList = allDrivers.filter(d => d.status === 'Available');
        setAvailableDrivers(availableDriversList);

        const allActiveBookings = updatedBookings.filter(b => b.status === 'Requesting' || b.status === 'Approved' || b.status === 'Ongoing');
        const bookedVehicleIds = new Set(allActiveBookings.map(b => b.vehicleId));
        setVehicles(prevVehicles => prevVehicles.map(v => {
            if (bookedVehicleIds.has(v.id)) {
                const booking = allActiveBookings.find(b => b.vehicleId === v.id);
                return { ...v, status: 'Booked' as const, bookedBy: booking?.user, goingTime: booking?.goingTime, toDestination: booking?.toDestination, attendees: booking?.attendees };
            }
            // If not booked, return to its base status from DB ('Available' or 'Maintenance')
            return { ...v, status: v.status, bookedBy: undefined, goingTime: undefined, toDestination: undefined, attendees: undefined };
        }));
    };

    const updateVehicleStatus = async (vehicleId: string, status: 'Booked', bookedBy?: string, goingTime?: string, toDestination?: string, attendees?: string) => {
        setVehicles(prev => prev.map(v => v.id === vehicleId ? { ...v, status, bookedBy, goingTime, toDestination, attendees } : v));
    };

    const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'dataAiHint'>) => {
        const newVehicleData = {
            ...vehicle,
            dataAiHint: `${vehicle.type.toLowerCase()} car`,
        }
        const newVehicleId = await addVehicleFs(newVehicleData);
        setVehicles(prev => [...prev, { id: newVehicleId, ...newVehicleData }]);
    };
    
    const updateVehicle = async (vehicle: Vehicle) => {
        setVehicles(prev => prev.map(v => v.id === vehicle.id ? vehicle : v));
        const { id, ...vehicleData } = vehicle as Vehicle;
        
        const cleanVehicleData = Object.fromEntries(
            Object.entries(vehicleData).filter(([_, v]) => v !== undefined)
        );
        
        await updateVehicleFs(id, cleanVehicleData);
    };

    const addDriver = async (driver: Omit<Driver, 'id'>) => {
        const newDriverId = await addDriverFs(driver);
        const newDriver = { id: newDriverId, ...driver };
        const allDrivers = [...drivers, newDriver];
        setDrivers(allDrivers);
        refreshDriversAndVehicles(allBookings, allDrivers);
    };
    
    const updateDriver = async (driver: Driver) => {
        const allDrivers = drivers.map(d => d.id === driver.id ? driver : d)
        setDrivers(allDrivers);
        const { id, ...driverData } = driver;
        await updateDriverFs(id, driverData);
        refreshDriversAndVehicles(allBookings, allDrivers);
    };

    const addBooking = async (booking: Omit<Booking, 'id'| 'status'>) => {
        const newBookingData = { ...booking, status: 'Requesting' as const, arrivalCoordinates: [] };
        const newBookingId = await addBookingFs(newBookingData);
        const newBooking = { ...newBookingData, id: newBookingId };
        
        const updatedBookings = [...allBookings, newBooking].sort(sortBookings);
        setAllBookings(updatedBookings);
        setRequestingBookings(prev => [...prev, newBooking].sort(sortBookings));
        updateVehicleStatus(booking.vehicleId, 'Booked', booking.user, booking.goingTime, booking.toDestination, booking.attendees);
        refreshDriversAndVehicles(updatedBookings, drivers);
    };

    const moveBooking = async (bookingId: string, fromState: React.Dispatch<React.SetStateAction<Booking[]>>, toState: React.Dispatch<React.SetStateAction<Booking[]>>, newStatus: Booking['status'], updatedData: Partial<Booking> = {}) => {
        let bookingToMove: Booking | undefined;
        fromState(prev => {
            bookingToMove = prev.find(b => b.id === bookingId);
            return prev.filter(b => b.id !== bookingId)
        });

        if (bookingToMove) {
            const updatedAt = new Date().toISOString();
            const updatedBooking = { ...bookingToMove, status: newStatus, updatedAt, ...updatedData };
            toState(prev => [...prev, updatedBooking].sort(sortBookings));
            
            const dataToUpdate: Partial<Booking> & { updatedAt: string } = { status: newStatus, updatedAt, ...updatedData };
            await updateBooking(bookingId, dataToUpdate);
            
            const updatedAllBookings = allBookings.map(b => b.id === bookingId ? updatedBooking : b).sort(sortBookings);
            setAllBookings(updatedAllBookings);
            
            if (newStatus === 'Completed' || newStatus === 'Cancelled') {
                const vehicleId = bookingToMove.vehicleId;
                setVehicles(prev => prev.map(v => 
                    v.id === vehicleId ? { ...v, status: 'Available', bookedBy: undefined, goingTime: undefined, toDestination: undefined, attendees: undefined } : v
                ));
            }

            refreshDriversAndVehicles(updatedAllBookings, drivers);
        }
    };
    
    const assignDriver = async (booking: Booking, newDriver: string) => {
        if (booking.status !== 'Requesting' && booking.status !== 'Approved') return;

        // Conflict check for the new driver
        const activeDriverBookings = [...approvedBookings, ...ongoingBookings].filter(b => b.driver === newDriver && b.id !== booking.id);
        const hasConflict = activeDriverBookings.some(b => checkOverlap(b, booking));

        if (hasConflict) {
            toast({
                variant: "destructive",
                title: "Scheduling Conflict",
                description: `${newDriver} is already scheduled for an overlapping trip.`,
            });
            return;
        }

        const updatedBooking = { ...booking, driver: newDriver };
        
        const stateSetter = booking.status === 'Requesting' ? setRequestingBookings : setApprovedBookings;
        
        stateSetter(prev =>
            prev.map(b => (b.id === booking.id ? updatedBooking : b)).sort(sortBookings)
        );

        const updatedAllBookings = allBookings.map(b => (b.id === booking.id ? updatedBooking : b));
        setAllBookings(updatedAllBookings);

        await updateBooking(booking.id, { driver: newDriver });

        toast({
            title: "Driver Reassigned",
            description: `${newDriver} has been assigned to the booking for ${booking.vehicle}.`,
        });
        
        refreshDriversAndVehicles(updatedAllBookings, drivers);
    };

    const cancelBooking = async (bookingToCancel: Booking) => {
        const fromState = bookingToCancel.status === 'Requesting' ? setRequestingBookings : setApprovedBookings;
        await moveBooking(bookingToCancel.id, fromState, setCompletedBookings, 'Cancelled');
    };

    const approveBooking = async (bookingToApprove: Booking) => {
        const activeDriverBookings = [...approvedBookings, ...ongoingBookings];
        let assignedDriver = bookingToApprove.driver;

        // Auto-assign logic
        if (assignedDriver === "Auto-assign") {
            const availableDriversForAutoAssign = drivers.filter(d => {
                if (d.status !== 'Available') return false;
                const driverBookings = activeDriverBookings.filter(b => b.driver === d.name);
                return !driverBookings.some(b => checkOverlap(b, bookingToApprove));
            });

            if (availableDriversForAutoAssign.length > 0) {
                assignedDriver = availableDriversForAutoAssign[0].name;
            } else {
                toast({
                    variant: "destructive",
                    title: "Auto-Assign Failed",
                    description: "No available drivers for the selected time slot.",
                });
                return;
            }
        } else {
            // Manual assignment conflict check
            const driverBookings = activeDriverBookings.filter(b => b.driver === assignedDriver);
            const hasConflict = driverBookings.some(b => checkOverlap(b, bookingToApprove));

            if (hasConflict) {
                toast({
                    variant: "destructive",
                    title: "Booking Conflict",
                    description: `${assignedDriver} is already scheduled for an overlapping trip.`,
                });
                return;
            }
        }
        
        await moveBooking(bookingToApprove.id, setRequestingBookings, setApprovedBookings, 'Approved', { driver: assignedDriver });
    };

    const startBooking = (bookingToStart: Booking, coordinates: Coordinates) => {
        moveBooking(bookingToStart.id, setApprovedBookings, setOngoingBookings, 'Ongoing', { startCoordinates: coordinates });
    };

    const addArrival = async (booking: Booking, coordinates: Coordinates) => {
        const currentArrivals = booking.arrivalCoordinates || [];
        const newArrivals = [...currentArrivals, coordinates];
        const updatedBooking = { ...booking, arrivalCoordinates: newArrivals };
    
        setOngoingBookings(prev =>
          prev.map(b => (b.id === booking.id ? updatedBooking : b))
        );
    
        const updatedAllBookings = allBookings.map(b => (b.id === booking.id ? updatedBooking : b));
        setAllBookings(updatedAllBookings);
    
        await updateBooking(booking.id, { arrivalCoordinates: newArrivals });
    
        toast({
          title: "Arrival Logged",
          description: `Arrival location #${newArrivals.length} has been saved.`,
        });
      };
    
    const finishBooking = (bookingToFinish: Booking, coordinates: Coordinates) => {
        const finishedAt = new Date().toISOString();
        moveBooking(bookingToFinish.id, setOngoingBookings, setCompletedBookings, 'Completed', { 
            finishedAt, 
            finishCoordinates: coordinates 
        });
    };

    const submitFeedback = async (bookingId: string, rating: number, feedback: string) => {
        const feedbackData = { rating, feedback };
        setCompletedBookings(prev => prev.map(b => b.id === bookingId ? { ...b, ...feedbackData } : b));
        setAllBookings(prev => prev.map(b => b.id === bookingId ? { ...b, ...feedbackData } : b));
        await updateBooking(bookingId, feedbackData);
    };

    const value = {
        vehicles,
        loadingVehicles,
        drivers,
        availableDrivers,
        loadingDrivers,
        allBookings,
        bookings: {
            requesting: requestingBookings,
            approved: approvedBookings,
            ongoing: ongoingBookings,
            completed: completedBookings,
        },
        addVehicle,
        updateVehicle,
        addDriver,
        updateDriver,
        addBooking,
        approveBooking,
        startBooking,
        addArrival,
        finishBooking,
        cancelBooking,
        assignDriver,
        submitFeedback,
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
