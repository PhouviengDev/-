

"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vehicle, Booking, Driver, Coordinates, ArrivalPoint, Attendee, Approver, User, Reporter } from '@/lib/types';
import { getVehicles, updateVehicle as updateVehicleFs, getDrivers, getBookings, addBooking as addBookingFs, updateBooking as fbUpdateBooking, addVehicle as addVehicleFs, addDriver as addDriverFs, updateDriver as updateDriverFs, getAttendees, addAttendee as addAttendeeFs, updateAttendee as updateAttendeeFs, getApprovers, addApprover as addApproverFs, updateApprover as updateApproverFs, getReporters, addReporter as addReporterFs, updateReporter as updateReporterFs } from '@/lib/firestore';
import { deleteField } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';
import { isBefore, parse } from 'date-fns';
import { checkOverlap, haversineDistance } from '@/lib/utils';
import { reverseGeocode } from '@/ai/flows/reverse-geocode-flow';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut as firebaseSignOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';

interface AppContextType {
    user: User | null;
    loadingAuth: boolean;
    isApprover: boolean;
    isAttendee: boolean;
    isDriver: boolean;
    isReporter: boolean;
    signIn: () => Promise<void>;
    signOut: () => Promise<void>;
    vehicles: Vehicle[];
    loadingVehicles: boolean;
    drivers: Driver[];
    availableDrivers: Driver[];
    loadingDrivers: boolean;
    attendees: Attendee[];
    loadingAttendees: boolean;
    approvers: Approver[];
    loadingApprovers: boolean;
    reporters: Reporter[];
    loadingReporters: boolean;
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
    addAttendee: (attendee: Omit<Attendee, 'id' | 'status'>) => void;
    updateAttendee: (attendee: Attendee) => void;
    addApprover: (approver: Omit<Approver, 'id'>) => void;
    updateApprover: (approver: Approver) => void;
    addReporter: (reporter: Omit<Reporter, 'id'>) => void;
    updateReporter: (reporter: Reporter) => void;
    addBooking: (booking: Omit<Booking, 'id' | 'status'>) => void;
    updateBooking: (bookingId: string, bookingData: Partial<Booking>) => void;
    approveBooking: (booking: Booking, user?: User | null) => void;
    startBooking: (booking: Booking, coordinates: Coordinates, startKilometers: number) => void;
    addArrival: (booking: Booking, coordinates: Coordinates) => void;
    finishBooking: (booking: Booking, coordinates: Coordinates, endKilometers: number) => void;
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
    if ((a.status === 'Completed' || a.status === 'Cancelled' || a.status === "Don't Approve") || (b.status === 'Completed' || b.status === 'Cancelled' || b.status === "Don't Approve")) {
        const dateA = a.updatedAt ? new Date(a.updatedAt) : new Date(`${a.startDate}T${a.goingTime}`);
        const dateB = b.updatedAt ? new Date(b.updatedAt) : new Date(`${b.startDate}T${b.goingTime}`);
        return dateB.getTime() - dateA.getTime();
    }
    // For other statuses, sort by start date and time desc
    const dateA = new Date(`${a.startDate}T${a.goingTime}`);
    const dateB = new Date(`${b.startDate}T${b.goingTime}`);
    return dateB.getTime() - dateA.getTime();
};

const updateAppState = (
    allBookings: Booking[],
    allVehicles: Vehicle[],
    allDrivers: Driver[],
    setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>,
    setDrivers: React.Dispatch<React.SetStateAction<Driver[]>>,
    setAvailableDrivers: React.Dispatch<React.SetStateAction<Driver[]>>
) => {
    const activeBookings = allBookings.filter(b => b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting');

    const updatedVehicles = allVehicles.map(v => {
        const vehicleBookings = activeBookings
            .filter(b => b.vehicleId === v.id)
            .sort((a, b) => {
                const dateA = new Date(`${a.startDate}T${a.goingTime}`);
                const dateB = new Date(`${b.startDate}T${b.goingTime}`);
                return dateA.getTime() - dateB.getTime();
            });

        const booking = vehicleBookings[0];

        if (booking) {
            return { 
                ...v, 
                status: 'Booked' as const, 
                bookingStatus: booking.status, 
                bookedBy: booking.user, 
                goingTime: booking.goingTime, 
                comebackTime: booking.comebackTime, 
                toDestination: booking.toDestination, 
                attendees: booking.attendees,
                driver: booking.driver,
                startDate: booking.startDate // Pass start date
            };
        }
        // Use the status from the DB if not booked
        return { 
            ...v, 
            status: v.firestoreStatus, // Use the original firestore status
            bookingStatus: undefined, 
            bookedBy: undefined, 
            goingTime: undefined, 
            comebackTime: undefined, 
            toDestination: undefined, 
            attendees: undefined,
            driver: undefined,
            startDate: undefined
        };
    });
    setVehicles(updatedVehicles);

    const updatedDrivers = allDrivers.map(driver => {
        if (driver.status === 'Take leave') {
            return driver;
        }
        const now = new Date();
        const ongoingBooking = allBookings.find(b => {
            if (b.driver !== driver.name || b.status !== 'Ongoing') return false;
            try {
                const start = parse(`${b.startDate} ${b.goingTime}`, 'yyyy-MM-dd HH:mm', new Date());
                const end = parse(`${b.endDate} ${b.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
                return isBefore(start, now) && isBefore(now, end);
            } catch { return false; }
        });
        if (ongoingBooking) {
            return { ...driver, status: 'Ongoing' as const };
        }
        const approvedBooking = allBookings.find(b => b.driver === driver.name && b.status === 'Approved');
        if (approvedBooking) {
            return { ...driver, status: 'Approved' as const };
        }
        return { ...driver, status: 'Available' as const };
    });
    setDrivers(updatedDrivers);

    const availableDriversList = updatedDrivers.filter(d => d.status === 'Available' || d.status === 'Approved');
    setAvailableDrivers(availableDriversList);
};


export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [isApprover, setIsApprover] = useState(false);
    const [isAttendee, setIsAttendee] = useState(false);
    const [isDriver, setIsDriver] = useState(false);
    const [isReporter, setIsReporter] = useState(false);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loadingVehicles, setLoadingVehicles] = useState(true);
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [availableDrivers, setAvailableDrivers] = useState<Driver[]>([]);
    const [loadingDrivers, setLoadingDrivers] = useState(true);
    const [attendees, setAttendees] = useState<Attendee[]>([]);
    const [loadingAttendees, setLoadingAttendees] = useState(true);
    const [approvers, setApprovers] = useState<Approver[]>([]);
    const [loadingApprovers, setLoadingApprovers] = useState(true);
    const [reporters, setReporters] = useState<Reporter[]>([]);
    const [loadingReporters, setLoadingReporters] = useState(true);
    
    const [requestingBookings, setRequestingBookings] = useState<Booking[]>([]);
    const [approvedBookings, setApprovedBookings] = useState<Booking[]>([]);
    const [ongoingBookings, setOngoingBookings] = useState<Booking[]>([]);
    const [completedBookings, setCompletedBookings] = useState<Booking[]>([]);
    const [allBookings, setAllBookings] = useState<Booking[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser({
                    uid: currentUser.uid,
                    displayName: currentUser.displayName,
                    email: currentUser.email,
                    photoURL: currentUser.photoURL,
                });
            } else {
                setUser(null);
                // Reset roles on sign out
                setIsApprover(false);
                setIsAttendee(false);
                setIsDriver(false);
                setIsReporter(false);
            }
            setLoadingAuth(false);
        });

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (!user || loadingApprovers || loadingAttendees || loadingDrivers || loadingReporters) {
            // If there's no user or data is still loading, we can't determine roles yet.
            if (!user) { // Clear roles if user logs out
                setIsApprover(false);
                setIsAttendee(false);
                setIsDriver(false);
                setIsReporter(false);
            }
            return;
        }
    
        // Check for Approver role
        const matchingApprover = approvers.find(approver => approver.email === user.email && approver.status === 'Active');
        setIsApprover(!!matchingApprover);
    
        // Check for Attendee role
        const matchingAttendee = attendees.find(attendee => attendee.email === user.email && attendee.status === 'Active');
        setIsAttendee(!!matchingAttendee);
    
        // Check for Driver role
        const activeDriverStatuses: Driver['status'][] = ['Available', 'Ongoing', 'Approved'];
        const matchingDriver = drivers.find(driver => driver.email === user.email && activeDriverStatuses.includes(driver.status));
        setIsDriver(!!matchingDriver);
    
        // Check for Reporter role
        const matchingReporter = reporters.find(reporter => reporter.email === user.email && reporter.status === 'Active');
        setIsReporter(!!matchingReporter);
    
    }, [user, approvers, attendees, drivers, reporters, loadingApprovers, loadingAttendees, loadingDrivers, loadingReporters]);

    useEffect(() => {
        const fetchData = async () => {
            setLoadingVehicles(true);
            setLoadingDrivers(true);
            setLoadingAttendees(true);
            setLoadingApprovers(true);
            setLoadingReporters(true);
            const [vehiclesFromDb, driversFromDb, bookingsFromDb, attendeesFromDb, approversFromDb, reportersFromDb] = await Promise.all([
                getVehicles(),
                getDrivers(),
                getBookings(),
                getAttendees(),
                getApprovers(),
                getReporters()
            ]);

            setAttendees(attendeesFromDb);
            setLoadingAttendees(false);

            setApprovers(approversFromDb);
            setLoadingApprovers(false);
            
            setReporters(reportersFromDb);
            setLoadingReporters(false);

            const now = new Date();
            const updatedBookingsPromises = bookingsFromDb.map(booking => {
                if (booking.status === 'Requesting') {
                    try {
                        const comebackTime = parse(`${booking.endDate} ${booking.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
                        if (isBefore(comebackTime, now)) {
                            const updatedData = { status: "Don't Approve" as const, updatedAt: now.toISOString() };
                            fbUpdateBooking(booking.id, updatedData);
                            return { ...booking, ...updatedData };
                        }
                    } catch (error) {
                        console.error("Error parsing date for booking", booking.id, error);
                    }
                }
                if (booking.status === 'Approved') {
                    try {
                        const comebackTime = parse(`${booking.endDate} ${booking.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
                        if (isBefore(comebackTime, now)) {
                            const updatedData = { status: "Completed" as const, updatedAt: now.toISOString() };
                            fbUpdateBooking(booking.id, updatedData);
                            updateVehicleFs(booking.vehicleId, {status: 'Available'});
                            return { ...booking, ...updatedData };
                        }
                    } catch (error) {
                        console.error("Error parsing date for approved booking", booking.id, error);
                    }
                }
                return booking;
            });

            const bookingsWithUpdates = await Promise.all(updatedBookingsPromises.map(p => p instanceof Promise ? p : Promise.resolve(p)));
            
            setAllBookings(bookingsWithUpdates.sort(sortBookings));
            setRequestingBookings(bookingsWithUpdates.filter(b => b.status === 'Requesting').sort(sortBookings));
            setApprovedBookings(bookingsWithUpdates.filter(b => b.status === 'Approved').sort(sortBookings));
            setOngoingBookings(bookingsWithUpdates.filter(b => b.status === 'Ongoing').sort(sortBookings));
            setCompletedBookings(bookingsWithUpdates.filter(b => b.status === 'Completed' || b.status === 'Cancelled' || b.status === "Don't Approve").sort(sortBookings));
            
            const driversWithExperience = driversFromDb.map(d => ({ ...d, experience: d.experience || Math.floor(Math.random() * 10) + 1 }));
            const vehiclesAfterAutoUpdate = await getVehicles();
            updateAppState(bookingsWithUpdates, vehiclesAfterAutoUpdate, driversWithExperience, setVehicles, setDrivers, setAvailableDrivers);

            setLoadingVehicles(false);
            setLoadingDrivers(false);
        };

        fetchData();
    }, []);

    const signIn = async () => {
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
        } catch (error: any) {
            if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
                console.log("Sign-in popup closed by user.");
                return;
            }
            console.error("Error signing in with Google: ", error);
            toast({
                variant: "destructive",
                title: "Sign-in Failed",
                description: `Could not sign in with Google. ${error.message}`,
            });
        }
    };

    const signOut = async () => {
        try {
            await firebaseSignOut(auth);
            router.push('/welcome');
        } catch (error) {
            console.error("Error signing out: ", error);
            toast({
                variant: "destructive",
                title: "Sign-out Failed",
                description: "Could not sign out. Please try again.",
            });
        }
    };

    const refreshAppState = (updatedBookings: Booking[], updatedDrivers: Driver[], updatedVehicles: Vehicle[], updatedAttendees: Attendee[], updatedApprovers: Approver[], updatedReporters: Reporter[]) => {
        setAllBookings(updatedBookings.sort(sortBookings));
        setAttendees(updatedAttendees);
        setApprovers(updatedApprovers);
        setReporters(updatedReporters);
        setRequestingBookings(updatedBookings.filter(b => b.status === 'Requesting').sort(sortBookings));
        setApprovedBookings(updatedBookings.filter(b => b.status === 'Approved').sort(sortBookings));
        setOngoingBookings(updatedBookings.filter(b => b.status === 'Ongoing').sort(sortBookings));
        setCompletedBookings(updatedBookings.filter(b => b.status === 'Completed' || b.status === 'Cancelled' || b.status === "Don't Approve").sort(sortBookings));
        
        updateAppState(updatedBookings, updatedVehicles, updatedDrivers, setVehicles, setDrivers, setAvailableDrivers);
    };


    const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'dataAiHint'>) => {
        const newVehicleData = {
            ...vehicle,
            dataAiHint: `${vehicle.type.toLowerCase()} car`,
        }
        const newVehicleId = await addVehicleFs(newVehicleData);
        const newVehicles = [...vehicles, { id: newVehicleId, ...newVehicleData, firestoreStatus: newVehicleData.status }];
        refreshAppState(allBookings, drivers, newVehicles, attendees, approvers, reporters);
    };
    
    const updateVehicle = async (vehicle: Vehicle) => {
        const newVehicles = vehicles.map(v => v.id === vehicle.id ? vehicle : v);
        setVehicles(newVehicles);
        const { id, ...vehicleData } = vehicle as Vehicle;
        
        const cleanVehicleData = Object.fromEntries(
            Object.entries(vehicleData).filter(([key, v]) => v !== undefined && !['bookingStatus', 'bookedBy', 'goingTime', 'comebackTime', 'toDestination', 'attendees', 'startDate', 'firestoreStatus'].includes(key))
        );
        
        await updateVehicleFs(id, cleanVehicleData);
        const updatedVehiclesFromDb = await getVehicles();
        refreshAppState(allBookings, drivers, updatedVehiclesFromDb, attendees, approvers, reporters);
    };

    const addDriver = async (driver: Omit<Driver, 'id'>) => {
        const newDriverId = await addDriverFs(driver);
        const newDriver = { id: newDriverId, ...driver };
        const allDrivers = [...drivers, newDriver];
        refreshAppState(allBookings, allDrivers, vehicles, attendees, approvers, reporters);
    };
    
    const updateDriver = async (driver: Driver) => {
        const allDrivers = drivers.map(d => d.id === driver.id ? driver : d)
        setDrivers(allDrivers);
        const { id, ...driverData } = driver;
        await updateDriverFs(id, driverData);
        refreshAppState(allBookings, allDrivers, vehicles, attendees, approvers, reporters);
    };

    const addAttendee = async (attendee: Omit<Attendee, 'id' | 'status'>) => {
        const newAttendeeId = await addAttendeeFs(attendee);
        const newAttendee = { id: newAttendeeId, ...attendee, status: "Active" as const };
        const allAttendees = [...attendees, newAttendee];
        refreshAppState(allBookings, drivers, vehicles, allAttendees, approvers, reporters);
    };

    const updateAttendee = async (attendee: Attendee) => {
        const allAttendees = attendees.map(a => a.id === attendee.id ? attendee : a);
        setAttendees(allAttendees);
        const { id, ...attendeeData } = attendee;
        await updateAttendeeFs(id, attendeeData);
        refreshAppState(allBookings, drivers, vehicles, allAttendees, approvers, reporters);
    };

    const addApprover = async (approver: Omit<Approver, 'id'>) => {
        const newApproverId = await addApproverFs(approver);
        const newApprover = { id: newApproverId, ...approver };
        const allApprovers = [...approvers, newApprover];
        refreshAppState(allBookings, drivers, vehicles, attendees, allApprovers, reporters);
    };
    
    const updateApprover = async (approver: Approver) => {
        const allApprovers = approvers.map(a => a.id === approver.id ? approver : a);
        setApprovers(allApprovers);
        const { id, ...approverData } = approver;
        await updateApproverFs(id, approverData);
        refreshAppState(allBookings, drivers, vehicles, attendees, allApprovers, reporters);
    };

    const addReporter = async (reporter: Omit<Reporter, 'id'>) => {
        const newReporterId = await addReporterFs(reporter);
        const newReporter = { id: newReporterId, ...reporter };
        const allReporters = [...reporters, newReporter];
        refreshAppState(allBookings, drivers, vehicles, attendees, approvers, allReporters);
    };
    
    const updateReporter = async (reporter: Reporter) => {
        const allReporters = reporters.map(r => r.id === reporter.id ? reporter : r);
        setReporters(allReporters);
        const { id, ...reporterData } = reporter;
        await updateReporterFs(id, reporterData);
        refreshAppState(allBookings, drivers, vehicles, attendees, approvers, allReporters);
    };

    const addBooking = async (booking: Omit<Booking, 'id'| 'status'>) => {
        if (!user) {
            toast({
                variant: "destructive",
                title: "Authentication Required",
                description: "You must be signed in to request a booking.",
            });
            signIn();
            return;
        }

        const newBookingData = { 
            ...booking, 
            status: 'Requesting' as const, 
            arrivalPoints: [],
            user: user.displayName || 'Unknown User'
        };
        const newBookingId = await addBookingFs(newBookingData);
        const newBooking = { ...newBookingData, id: newBookingId };
        
        const updatedBookings = [...allBookings, newBooking];
        refreshAppState(updatedBookings, drivers, vehicles, attendees, approvers, reporters);
    };

    const updateBooking = async (bookingId: string, bookingData: Partial<Booking>) => {
        await fbUpdateBooking(bookingId, bookingData);
        const updatedBookings = allBookings.map(b => b.id === bookingId ? { ...b, ...bookingData } : b);
        refreshAppState(updatedBookings, drivers, vehicles, attendees, approvers, reporters);
    }

    const moveBooking = async (bookingId: string, newStatus: Booking['status'], updatedData: Partial<Booking> = {}) => {
        const bookingToMove = allBookings.find(b => b.id === bookingId);
        
        if (bookingToMove) {
            const updatedAt = new Date().toISOString();
            const updatedBooking = { ...bookingToMove, status: newStatus, updatedAt, ...updatedData };
            
            const dataToUpdate: Partial<Booking> & { updatedAt: string } = { status: newStatus, updatedAt, ...updatedData };
            await fbUpdateBooking(bookingId, dataToUpdate);
            
            const updatedAllBookings = allBookings.map(b => b.id === bookingId ? updatedBooking : b);
            
            const vehicleToUpdate = vehicles.find(v => v.id === bookingToMove.vehicleId);

            if (vehicleToUpdate && (newStatus === 'Completed' || newStatus === 'Cancelled' || newStatus === "Don't Approve")) {
                await updateVehicleFs(vehicleToUpdate.id, {status: 'Available'});
            }

            const updatedVehiclesFromDb = await getVehicles();
            refreshAppState(updatedAllBookings, drivers, updatedVehiclesFromDb, attendees, approvers, reporters);
        }
    };
    
    const assignDriver = async (booking: Booking, newDriver: string) => {
        if (booking.status !== 'Requesting' && booking.status !== 'Approved') return;

        const activeDriverBookings = allBookings.filter(b => (b.status === 'Approved' || b.status === 'Ongoing') && b.driver === newDriver && b.id !== booking.id);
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
        const updatedAllBookings = allBookings.map(b => (b.id === booking.id ? updatedBooking : b));
        
        await fbUpdateBooking(booking.id, { driver: newDriver });
        
        toast({
            title: "Driver Reassigned",
            description: `${newDriver} has been assigned to the booking for ${booking.vehicle}.`,
        });

        refreshAppState(updatedAllBookings, drivers, vehicles, attendees, approvers, reporters);
    };

    const cancelBooking = async (bookingToCancel: Booking) => {
        await moveBooking(bookingToCancel.id, 'Cancelled');
        await updateVehicleFs(bookingToCancel.vehicleId, {status: 'Available'});
    };

    const approveBooking = async (bookingToApprove: Booking, approverUser: User | null = user) => {
        const activeBookings = allBookings.filter(b => (b.status === 'Approved' || b.status === 'Ongoing') && b.id !== bookingToApprove.id);
        let assignedDriver = bookingToApprove.driver;
    
        const findAvailableDriver = () => {
            const availableDriversForSlot = drivers.filter(d => {
                if (d.status === 'Take leave' || d.status === 'Ongoing') return false;
                const driverBookings = activeBookings.filter(b => b.driver === d.name);
                return !driverBookings.some(b => checkOverlap(b, bookingToApprove));
            });
            return availableDriversForSlot.length > 0 ? availableDriversForSlot[0].name : null;
        }
    
        if (assignedDriver === "ກຳນົດໃຫ້ໂອໂຕ") {
            const driverInfo = drivers.find(d => d.email === approverUser?.email);
            if (driverInfo) {
                assignedDriver = driverInfo.name;
            } else {
                 const autoAssignedDriver = findAvailableDriver();
                if (autoAssignedDriver) {
                    assignedDriver = autoAssignedDriver;
                } else {
                    toast({
                        variant: "destructive",
                        title: "Auto-Assign Failed",
                        description: "No available drivers for the selected time slot.",
                    });
                    return;
                }
            }
        } else if (assignedDriver === "ຂໍຂັບເອງ") {
            assignedDriver = bookingToApprove.user;
        } else {
            // This case handles when an approver manually assigns a driver
            const driverBookings = activeBookings.filter(b => b.driver === assignedDriver);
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
        
        await moveBooking(bookingToApprove.id, 'Approved', { driver: assignedDriver });
    };

    const startBooking = (bookingToStart: Booking, coordinates: Coordinates, startKilometers: number) => {
        moveBooking(bookingToStart.id, 'Ongoing', { 
            startCoordinates: coordinates,
            startKilometers: startKilometers
        });
    };

    const addArrival = async (booking: Booking, coordinates: Coordinates) => {
        let arrivalName = `Arrival Point ${(booking.arrivalPoints?.length || 0) + 1}`;
        try {
            const geocodeResult = await reverseGeocode(coordinates);
            arrivalName = geocodeResult.locationName;
        } catch (error) {
            console.error("Reverse geocoding failed, falling back to default name", error);
            toast({
                variant: "destructive",
                title: "Location Name Error",
                description: "Could not fetch location name. Using a default name.",
            });
        }

        const arrivalPoint: ArrivalPoint = { name: arrivalName, coordinates };
        const currentArrivals = booking.arrivalPoints || [];
        const newArrivals = [...currentArrivals, arrivalPoint];
        const updatedBooking = { ...booking, arrivalPoints: newArrivals };
    
        const updatedAllBookings = allBookings.map(b => (b.id === booking.id ? updatedBooking : b));
        const updatedVehiclesFromDb = await getVehicles();
        refreshAppState(updatedAllBookings, drivers, updatedVehiclesFromDb, attendees, approvers, reporters);
    
        await fbUpdateBooking(booking.id, { arrivalPoints: newArrivals });
    
        toast({
          title: "Arrival Logged",
          description: `Arrival at "${arrivalPoint.name}" has been saved.`,
        });
      };
    
    const finishBooking = (bookingToFinish: Booking, coordinates: Coordinates, endKilometers: number) => {
        moveBooking(bookingToFinish.id, 'Completed', { 
            finishCoordinates: coordinates,
            endKilometers: endKilometers,
        });
    };

    const submitFeedback = async (bookingId: string, rating: number, feedback: string) => {
        const feedbackData = { rating, feedback };
        
        await fbUpdateBooking(bookingId, feedbackData);
        
        const updatedBookings = allBookings.map(b => b.id === bookingId ? { ...b, ...feedbackData } : b)
        const updatedVehiclesFromDb = await getVehicles();
        refreshAppState(updatedBookings, drivers, updatedVehiclesFromDb, attendees, approvers, reporters);
    };

    const value = {
        user,
        loadingAuth,
        isApprover,
        isAttendee,
        isDriver,
        isReporter,
        signIn,
        signOut,
        vehicles,
        loadingVehicles,
        drivers,
        availableDrivers,
        loadingDrivers,
        attendees,
        loadingAttendees,
        approvers,
        loadingApprovers,
        reporters,
        loadingReporters,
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
        addAttendee,
        updateAttendee,
        addApprover,
        updateApprover,
        addReporter,
        updateReporter,
        addBooking,
        updateBooking,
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

    



