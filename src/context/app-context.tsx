

"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vehicle, Booking, Driver, Coordinates, ArrivalPoint, Attendee, Approver, User, Reporter, Announcement } from '@/lib/types';
import { getVehicles, updateVehicle as updateVehicleFs, deleteVehicle as deleteVehicleFs, getDrivers, getBookings, addBooking as addBookingFs, updateBooking as fbUpdateBooking, addVehicle as addVehicleFs, addDriver as addDriverFs, updateDriver as updateDriverFs, deleteDriver as deleteDriverFs, getAttendees, addAttendee as addAttendeeFs, updateAttendee as updateAttendeeFs, deleteAttendee as deleteAttendeeFs, getApprovers, addApprover as addApproverFs, updateApprover as updateApproverFs, deleteApprover as deleteApproverFs, getReporters, addReporter as addReporterFs, updateReporter as updateReporterFs, deleteReporter as deleteReporterFs, saveFcmToken, getDriverByEmail } from '@/lib/firestore';
import { collection, onSnapshot, query, deleteField, doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from '@/hooks/use-toast';
import { isBefore, parse } from 'date-fns';
import { checkOverlap, haversineDistance } from '@/lib/utils';
import { auth, messaging } from '@/lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut as firebaseSignOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { requestAndSaveToken, onForegroundMessage } from '@/lib/firebase-messaging';
import { getToken } from 'firebase/messaging';
import { reverseGeocode } from '@/ai/flows/reverse-geocode-flow';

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
    announcement: Announcement | null;
    loadingAnnouncement: boolean;
    allBookings: Booking[];
    bookings: {
        requesting: Booking[];
        approved: Booking[];
        ongoing: Booking[];
        completed: Booking[];
    };
    addVehicle: (vehicle: Omit<Vehicle, 'id' | 'dataAiHint' | 'bookingStatus' | 'bookedBy' | 'goingTime' | 'comebackTime' | 'toDestination' | 'attendees' | 'driver' | 'startDate'>) => void;
    updateVehicle: (vehicle: Vehicle) => void;
    deleteVehicle: (vehicleId: string) => void;
    addDriver: (driver: Omit<Driver, 'id' | 'uid'>) => Promise<void>;
    updateDriver: (driver: Driver) => void;
    deleteDriver: (driverId: string) => void;
    addAttendee: (attendee: Omit<Attendee, 'id'>) => void;
    updateAttendee: (attendee: Attendee) => void;
    deleteAttendee: (attendeeId: string) => void;
    addApprover: (approver: Omit<Approver, 'id'>) => void;
    updateApprover: (approver: Approver) => void;
    deleteApprover: (approverId: string) => void;
    addReporter: (reporter: Omit<Reporter, 'id'>) => void;
    updateReporter: (reporter: Reporter) => void;
    deleteReporter: (reporterId: string) => void;
    updateAnnouncement: (data: Partial<Announcement>) => Promise<void>;
    addBooking: (booking: Omit<Booking, 'id' | 'status'>) => void;
    updateBooking: (bookingId: string, bookingData: Partial<Booking>) => void;
    approveBooking: (booking: Booking, user?: User | null) => void;
    startBooking: (booking: Booking, startKilometers: number) => void;
    addArrival: (booking: Booking) => void;
    finishBooking: (booking: Booking, endKilometers: number) => void;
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

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [isApprover, setIsApprover] = useState(false);
    const [isAttendee, setIsAttendee] = useState(false);
    const [isDriver, setIsDriver] = useState(false);
    const [isReporter, setIsReporter] = useState(false);
    
    // Raw data from Firestore
    const [rawVehicles, setRawVehicles] = useState<Vehicle[]>([]);
    const [rawDrivers, setRawDrivers] = useState<Driver[]>([]);
    const [rawBookings, setRawBookings] = useState<Booking[]>([]);
    const [rawAttendees, setRawAttendees] = useState<Attendee[]>([]);
    const [rawApprovers, setRawApprovers] = useState<Approver[]>([]);
    const [rawReporters, setRawReporters] = useState<Reporter[]>([]);
    const [announcement, setAnnouncement] = useState<Announcement | null>(null);

    
    // Processed and derived state
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [availableDrivers, setAvailableDrivers] = useState<Driver[]>([]);
    
    const [requestingBookings, setRequestingBookings] = useState<Booking[]>([]);
    const [approvedBookings, setApprovedBookings] = useState<Booking[]>([]);
    const [ongoingBookings, setOngoingBookings] = useState<Booking[]>([]);
    const [completedBookings, setCompletedBookings] = useState<Booking[]>([]);

    const [loadingVehicles, setLoadingVehicles] = useState(true);
    const [loadingDrivers, setLoadingDrivers] = useState(true);
    const [loadingAttendees, setLoadingAttendees] = useState(true);
    const [loadingApprovers, setLoadingApprovers] = useState(true);
    const [loadingReporters, setLoadingReporters] = useState(true);
    const [loadingAnnouncement, setLoadingAnnouncement] = useState(true);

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

    // Listen to all raw data collections from Firestore
    useEffect(() => {
        const unsubscribers = [
            onSnapshot(query(collection(db, 'vehicles')), (snapshot) => {
                const vehiclesFromDb = snapshot.docs.map(doc => ({ 
                    id: doc.id, 
                    ...doc.data(),
                } as Vehicle));
                setRawVehicles(vehiclesFromDb);
                setLoadingVehicles(false);
            }),
            onSnapshot(query(collection(db, 'drivers')), (snapshot) => {
                const driversFromDb = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Driver));
                setRawDrivers(driversFromDb);
                setLoadingDrivers(false);
            }),
            onSnapshot(query(collection(db, 'bookings')), (snapshot) => {
                const bookingsFromDb = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
                setRawBookings(bookingsFromDb);
            }),
            onSnapshot(query(collection(db, 'attendees')), (snapshot) => {
                const attendeesFromDb = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendee));
                setRawAttendees(attendeesFromDb);
                setLoadingAttendees(false);
            }),
            onSnapshot(query(collection(db, 'approvers')), (snapshot) => {
                const approversFromDb = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Approver));
                setRawApprovers(approversFromDb);
                setLoadingApprovers(false);
            }),
            onSnapshot(query(collection(db, 'reporters')), (snapshot) => {
                const reportersFromDb = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Reporter));
                setRawReporters(reportersFromDb);
                setLoadingReporters(false);
            }),
            onSnapshot(doc(db, 'announcements', 'special'), (doc) => {
                if (doc.exists()) {
                    const data = doc.data();
                    // Backward compatibility for old single imageUrl
                    if (data.imageUrl && !data.imageUrls) {
                        data.imageUrls = [data.imageUrl];
                    }
                    setAnnouncement(data as Announcement);
                } else {
                    setAnnouncement({
                        title: "Special Announcement",
                        description: "Check out our latest news and offers!",
                        imageUrls: ["https://placehold.co/600x400/87CEEB/F0F8FF?text=Promo+1"],
                        enabled: true
                    });
                }
                setLoadingAnnouncement(false);
            }),
        ];

        return () => unsubscribers.forEach(unsub => unsub());
    }, []);

     // Effect to set up user roles and FCM token
    useEffect(() => {
        const setupUserAndNotifications = async () => {
            if (!user) {
                setIsApprover(false);
                setIsAttendee(false);
                setIsDriver(false);
                setIsReporter(false);
                return;
            }

            // Determine roles
            const userIsDriver = rawDrivers.some(d => d.email === user.email);
            setIsDriver(userIsDriver);
            setIsApprover(rawApprovers.some(a => a.email === user.email && a.status === 'Active'));
            setIsAttendee(rawAttendees.some(a => a.email === user.email && a.status === 'Active'));
            setIsReporter(rawReporters.some(r => r.email === user.email && r.status === 'Active'));
            
            // Request permission and save token
            await requestAndSaveToken(user.uid);
        };

        if (!loadingAuth && !loadingApprovers && !loadingAttendees && !loadingDrivers && !loadingReporters) {
            setupUserAndNotifications();
        }
    }, [user, loadingAuth, rawApprovers, rawAttendees, rawDrivers, rawReporters, loadingApprovers, loadingAttendees, loadingDrivers, loadingReporters]);


    // Effect to process and categorize bookings
    useEffect(() => {
        const now = new Date();
        const updatedBookings = rawBookings.map(booking => {
            if (booking.status === 'Requesting' || booking.status === 'Approved') {
                try {
                    const comebackTime = parse(`${booking.endDate} ${booking.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
                    if (isBefore(comebackTime, now)) {
                        const newStatus = booking.status === 'Requesting' ? "Don't Approve" as const : "Completed" as const;
                        const updatedData = { status: newStatus, updatedAt: now.toISOString() };
                        fbUpdateBooking(booking.id, updatedData);
                        if (newStatus === "Completed") {
                           updateVehicleFs(booking.vehicleId, {status: 'Available'});
                        }
                        return { ...booking, ...updatedData };
                    }
                } catch (error) {
                     console.error("Error parsing date for booking", booking.id, error);
                }
            }
            return booking;
        });

        const sorted = updatedBookings.sort(sortBookings);
        setRequestingBookings(sorted.filter(b => b.status === 'Requesting'));
        setApprovedBookings(sorted.filter(b => b.status === 'Approved'));
        setOngoingBookings(sorted.filter(b => b.status === 'Ongoing'));
        setCompletedBookings(sorted.filter(b => b.status === 'Completed' || b.status === 'Cancelled' || b.status === "Don't Approve"));
    }, [rawBookings]);
    
    // Effect to calculate derived vehicle and driver statuses
    useEffect(() => {
        const activeBookings = [
            ...requestingBookings, 
            ...approvedBookings, 
            ...ongoingBookings
        ];

        const updatedVehicles = rawVehicles.map(v => {
            const vehicleBookings = activeBookings
                .filter(b => b.vehicleId === v.id)
                .sort((a, b) => new Date(`${a.startDate}T${a.goingTime}`).getTime() - new Date(`${b.startDate}T${b.goingTime}`).getTime());
            
            const booking = vehicleBookings[0];
            if (booking) {
                return { 
                    ...v, 
                    bookingStatus: booking.status, 
                    bookedBy: booking.user,
                    bookedByEmail: booking.email, 
                    goingTime: booking.goingTime, 
                    comebackTime: booking.comebackTime, 
                    toDestination: booking.toDestination,
                    purpose: booking.purpose,
                    attendees: booking.attendees,
                    driver: booking.driver,
                    startDate: booking.startDate,
                    endDate: booking.endDate,
                };
            }
            return { 
                ...v, 
                bookingStatus: null,
            };
        });
        setVehicles(updatedVehicles);

        const updatedDrivers = rawDrivers.map(driver => {
            // Highest priority: manual leave status
            if (driver.status === 'Take leave') {
                return { ...driver, status: 'Take leave' as const };
            }

            const ongoing = ongoingBookings.filter(b => b.driver === driver.name);
            if (ongoing.length > 0) {
                // If any ongoing booking is multi-day, show 'On trip province'
                if (ongoing.some(b => b.startDate !== b.endDate)) {
                    return { ...driver, status: 'On trip province' as const };
                }
                return { ...driver, status: 'Ongoing' as const };
            }

            const approved = approvedBookings.filter(b => b.driver === driver.name);
            if (approved.length > 0) {
                 // If any approved booking is multi-day, show 'On trip province'
                if (approved.some(b => b.startDate !== b.endDate)) {
                    return { ...driver, status: 'On trip province' as const };
                }
                return { ...driver, status: 'Approved' as const };
            }

            // Fallback to manual 'On trip province' if there are no active bookings
            if (driver.status === 'On trip province') {
                return { ...driver, status: 'On trip province' as const };
            }

            return { ...driver, status: 'Available' as const };
        });

        const statusOrder: { [key: string]: number } = {
            'Available': 1,
            'Approved': 2,
            'Ongoing': 3,
            'On trip province': 4,
            'Take leave': 5,
        };

        updatedDrivers.sort((a, b) => {
            const orderA = statusOrder[a.status] || 99;
            const orderB = statusOrder[b.status] || 99;
            if (orderA !== orderB) {
                return orderA - orderB;
            }
            return a.name.localeCompare(b.name);
        });

        setDrivers(updatedDrivers);
        setAvailableDrivers(updatedDrivers.filter(d => d.status === 'Available' || d.status === 'Approved'));

    }, [requestingBookings, approvedBookings, ongoingBookings, rawVehicles, rawDrivers]);

    const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'dataAiHint' | 'bookingStatus' | 'bookedBy' | 'goingTime' | 'comebackTime' | 'toDestination' | 'attendees' | 'driver' | 'startDate'>) => {
        const newVehicleData = {
            ...vehicle,
            dataAiHint: `${vehicle.type.toLowerCase()} car`,
        }
        await addVehicleFs(newVehicleData);
    };
    
    const updateVehicle = async (vehicle: Vehicle) => {
        const { id, ...vehicleData } = vehicle;
        await updateVehicleFs(id, vehicleData);
    };

    const deleteVehicle = async (vehicleId: string) => {
        try {
            await deleteVehicleFs(vehicleId);
        } catch (error) {
            console.error("Error deleting vehicle:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to delete vehicle." });
        }
    };

    const addDriver = async (driver: Omit<Driver, 'id' | 'uid'>) => {
        if (!user || !user.uid) {
            toast({
                variant: "destructive",
                title: "Authentication Error",
                description: "You must be logged in to add a driver.",
            });
            return;
        }
        const driverWithUid = { ...driver, uid: user.uid };
        await addDriverFs(driverWithUid);
    };
    
    const updateDriver = async (driver: Driver) => {
        const { id, ...driverData } = driver;
        await updateDriverFs(id, driverData);
    };

    const deleteDriver = async (driverId: string) => {
        try {
            await deleteDriverFs(driverId);
        } catch (error) {
            console.error("Error deleting driver:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to delete driver." });
        }
    };

    const addAttendee = async (attendee: Omit<Attendee, 'id'>) => {
        await addAttendeeFs(attendee);
    };

    const updateAttendee = async (attendee: Attendee) => {
        const { id, ...attendeeData } = attendee;
        await updateAttendeeFs(id, attendeeData);
    };

    const deleteAttendee = async (attendeeId: string) => {
        try {
            await deleteAttendeeFs(attendeeId);
        } catch (error) {
            console.error("Error deleting attendee:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to delete attendee." });
        }
    };

    const addApprover = async (approver: Omit<Approver, 'id'>) => {
        await addApproverFs(approver);
    };
    
    const updateApprover = async (approver: Approver) => {
        const { id, ...approverData } = approver;
        await updateApproverFs(id, approverData);
    };

    const deleteApprover = async (approverId: string) => {
        try {
            await deleteApproverFs(approverId);
        } catch (error) {
            console.error("Error deleting approver:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to delete approver." });
        }
    };

    const addReporter = async (reporter: Omit<Reporter, 'id'>) => {
        await addReporterFs(reporter);
    };
    
    const updateReporter = async (reporter: Reporter) => {
        const { id, ...reporterData } = reporter;
        await updateReporterFs(id, reporterData);
    };

    const deleteReporter = async (reporterId: string) => {
        try {
            await deleteReporterFs(reporterId);
        } catch (error) {
            console.error("Error deleting reporter:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to delete reporter." });
        }
    };

    const updateAnnouncement = async (data: Partial<Announcement>) => {
        try {
            await setDoc(doc(db, 'announcements', 'special'), data, { merge: true });
            toast({ title: "Announcement Updated" });
        } catch (error) {
            console.error("Failed to update announcement", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to update announcement." });
            throw error;
        }
    };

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
            user: user.displayName || 'Unknown User',
            userId: user.uid,
            email: user.email || undefined
        };
        await addBookingFs(newBookingData);
    };

    const updateBooking = async (bookingId: string, bookingData: Partial<Booking>) => {
        // Create a new object with only the fields that are safe to update.
        // This prevents sending nested objects or client-side only fields to Firestore.
        const dataToUpdate: { [key: string]: any } = {};
        const allowedKeys: (keyof Booking)[] = [
            'vehicleId', 'vehicle', 'user', 'userId', 'startDate', 'endDate', 
            'goingTime', 'comebackTime', 'status', 'imageUrl', 'dataAiHint', 
            'driver', 'purpose', 'updatedAt', 'finishedAt', 'fromDestination', 
            'toDestination', 'rating', 'feedback', 'attendees', 'startKilometers',
            'endKilometers', 'arrivalPoints', 'startCoordinates', 'finishCoordinates', 'startedAt'
        ];

        for (const key of allowedKeys) {
            if (key in bookingData) {
                dataToUpdate[key] = bookingData[key];
            }
        }
        
        await fbUpdateBooking(bookingId, dataToUpdate);
    }

    const moveBooking = async (bookingId: string, newStatus: Booking['status'], updatedData: Partial<Booking> = {}) => {
        const bookingToMove = rawBookings.find(b => b.id === bookingId);
        
        if (bookingToMove) {
            const updatedAt = new Date().toISOString();
            const dataToUpdate: Partial<Booking> & { updatedAt: string } = { status: newStatus, updatedAt, ...updatedData };
            await fbUpdateBooking(bookingId, dataToUpdate);
            
            if ((newStatus === 'Completed' || newStatus === 'Cancelled' || newStatus === "Don't Approve")) {
                const updateData: any = { status: 'Available' };
                // Use deleteField to remove booking-related fields
                updateData.bookingStatus = deleteField();
                updateData.bookedBy = deleteField();
                updateData.goingTime = deleteField();
                updateData.comebackTime = deleteField();
                updateData.toDestination = deleteField();
                updateData.attendees = deleteField();
                updateData.driver = deleteField();
                updateData.startDate = deleteField();
                
                await updateVehicleFs(bookingToMove.vehicleId, updateData);
            }
        }
    };
    
    const assignDriver = async (booking: Booking, newDriver: string) => {
        if (booking.status !== 'Requesting' && booking.status !== 'Approved') return;

        const activeDriverBookings = rawBookings.filter(b => (b.status === 'Approved' || b.status === 'Ongoing') && b.driver === newDriver && b.id !== booking.id);
        const hasConflict = activeDriverBookings.some(b => checkOverlap(b, booking));

        if (hasConflict) {
            toast({
                variant: "destructive",
                title: "Scheduling Conflict",
                description: `${newDriver} is already scheduled for an overlapping trip.`,
            });
            return;
        }

        await fbUpdateBooking(booking.id, { driver: newDriver });
        
        toast({
            title: "Driver Reassigned",
            description: `${newDriver} has been assigned to the booking for ${booking.vehicle}.`,
        });
    };

    const cancelBooking = async (bookingToCancel: Booking) => {
        await moveBooking(bookingToCancel.id, 'Cancelled');
    };

    const approveBooking = async (bookingToApprove: Booking, approverUser: User | null = user) => {
        const activeBookings = rawBookings.filter(b => (b.status === 'Approved' || b.status === 'Ongoing') && b.id !== bookingToApprove.id);
        let assignedDriver = bookingToApprove.driver;
    
        const findAvailableDriver = () => {
            const availableDriversForSlot = rawDrivers.filter(d => {
                if (d.status === 'Take leave' || d.status === 'Ongoing') return false;
                const driverBookings = activeBookings.filter(b => b.driver === d.name);
                return !driverBookings.some(b => checkOverlap(b, bookingToApprove));
            });
            return availableDriversForSlot.length > 0 ? availableDriversForSlot[0].name : null;
        }
        
        if (bookingToApprove.driver === "ຂໍຂັບເອງ") {
            assignedDriver = "ຂໍຂັບເອງ";
        } else if (assignedDriver === "ກຳນົດໃຫ້ໂອໂຕ") {
            const driverInfo = rawDrivers.find(d => d.email === approverUser?.email);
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
        } else {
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
        
        // Vehicle conflict check
        const vehicleBookings = activeBookings.filter(b => b.vehicleId === bookingToApprove.vehicleId);
        const vehicleHasConflict = vehicleBookings.some(b => checkOverlap(b, bookingToApprove));

        if (vehicleHasConflict) {
             toast({
                variant: "destructive",
                title: "Vehicle Conflict",
                description: `This vehicle is already booked for an overlapping time.`,
             });
             return;
        }

        await moveBooking(bookingToApprove.id, 'Approved', { driver: assignedDriver });
    };

    const startBooking = async (bookingToStart: Booking, startKilometers: number) => {
        const startedAt = new Date().toISOString();
        if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    const coordinates = { lat: latitude, lng: longitude };
                    moveBooking(bookingToStart.id, 'Ongoing', { 
                        startKilometers, 
                        startCoordinates: coordinates,
                        startedAt: startedAt,
                    });
                },
                (error) => {
                    console.warn("Could not get location, starting trip without coordinates.", error);
                    moveBooking(bookingToStart.id, 'Ongoing', { 
                        startKilometers,
                        startedAt: startedAt,
                    });
                }
            );
        } else {
            console.warn("Geolocation not available, starting trip without coordinates.");
            moveBooking(bookingToStart.id, 'Ongoing', { 
                startKilometers,
                startedAt: startedAt,
            });
        }
    };
    

    const addArrival = async (booking: Booking) => {
        if (!navigator.geolocation) {
          toast({
            variant: 'destructive',
            title: 'Geolocation Not Supported',
            description: 'Your browser does not support geolocation.',
          });
          return;
        }
      
        const getPosition = () =>
          new Promise<Coordinates>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
              reject
            );
          });
      
        try {
            const coordinates = await getPosition();
            let locationName = `Arrival Point ${(booking.arrivalPoints?.length || 0) + 1}`;
            
            try {
                const geocodeResult = await reverseGeocode(coordinates);
                if (geocodeResult && geocodeResult.locationName) {
                    locationName = geocodeResult.locationName;
                }
            } catch (geocodeError) {
                console.warn("Could not reverse geocode coordinates, using default name.", geocodeError);
            }
        
            const arrivalPoint: ArrivalPoint = { name: locationName, coordinates };
            const currentArrivals = booking.arrivalPoints || [];
            const newArrivals = [...currentArrivals, arrivalPoint];
        
            await fbUpdateBooking(booking.id, { arrivalPoints: newArrivals });
        
            toast({
                title: 'Arrival Logged',
                description: `Arrival at "${arrivalPoint.name}" has been saved.`,
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Location Error',
                description: 'Could not get location. Please enable location services.',
            });
        }
      };
    
    const finishBooking = (bookingToFinish: Booking, endKilometers: number) => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                     moveBooking(bookingToFinish.id, 'Completed', { 
                        endKilometers,
                        finishCoordinates: { lat: latitude, lng: longitude },
                        finishedAt: new Date().toISOString()
                    });
                },
                (error) => {
                    console.warn("Could not get location for finishing trip. Finishing without coordinates.", error);
                    moveBooking(bookingToFinish.id, 'Completed', { 
                        endKilometers,
                        finishedAt: new Date().toISOString()
                    });
                }
            );
        } else {
             console.warn("Geolocation not supported. Finishing trip without coordinates.");
             moveBooking(bookingToFinish.id, 'Completed', { 
                endKilometers,
                finishedAt: new Date().toISOString()
            });
        }
    };

    const submitFeedback = async (bookingId: string, rating: number, feedback: string) => {
        const feedbackData = { rating, feedback };
        
        await fbUpdateBooking(bookingId, feedbackData);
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
        attendees: rawAttendees,
        loadingAttendees,
        approvers: rawApprovers,
        loadingApprovers,
        reporters: rawReporters,
        loadingReporters,
        announcement,
        loadingAnnouncement,
        allBookings: rawBookings,
        bookings: {
            requesting: requestingBookings,
            approved: approvedBookings,
            ongoing: ongoingBookings,
            completed: completedBookings,
        },
        addVehicle,
        updateVehicle,
        deleteVehicle,
        addDriver,
        updateDriver,
        deleteDriver,
        addAttendee,
        updateAttendee,
        deleteAttendee,
        addApprover,
        updateApprover,
        deleteApprover,
        addReporter,
        updateReporter,
        deleteReporter,
        updateAnnouncement,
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

    

    






