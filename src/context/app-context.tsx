
"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo } from 'react';
import type { Vehicle, Booking, Driver, Coordinates, ArrivalPoint, Attendee, Approver, User, Reporter, Announcement, HomeHeaderSettings } from '@/lib/types';
import { updateVehicle as updateVehicleFs, deleteVehicle as deleteVehicleFs, addBooking as addBookingFs, updateBooking as fbUpdateBooking, addVehicle as addVehicleFs, addDriver as addDriverFs, updateDriver as updateDriverFs, deleteDriver as deleteDriverFs, addAttendee as addAttendeeFs, updateAttendee as updateAttendeeFs, deleteAttendee as deleteAttendeeFs, addApprover as addApproverFs, updateApprover as updateApproverFs, deleteApprover as deleteApproverFs, addReporter as addReporterFs, updateReporter as updateReporterFs, deleteReporter as deleteReporterFs } from '@/lib/firestore';
import { collection, onSnapshot, query, deleteField, doc, setDoc } from 'firebase/firestore';
import { cloudFunctions, db } from '@/lib/firebase';
import { httpsCallable } from 'firebase/functions';
import { toast } from '@/hooks/use-toast';
import { isBefore, parse } from 'date-fns';
import { checkOverlap } from '@/lib/utils';
import { auth } from '@/lib/firebase';
import { browserLocalPersistence, browserSessionPersistence, getRedirectResult, onAuthStateChanged, setPersistence, signInWithPopup, signInWithRedirect, GoogleAuthProvider, signOut as firebaseSignOut, type User as FirebaseAuthUser } from 'firebase/auth';
import { syncExistingPushToken } from '@/lib/firebase-messaging';

interface AppContextType {
    user: User | null;
    loadingAuth: boolean;
    signingIn: boolean;
    userBranch: string;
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
    homeHeader: HomeHeaderSettings;
    loadingHomeHeader: boolean;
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
    updateHomeHeader: (data: HomeHeaderSettings) => Promise<void>;
    addBooking: (booking: Omit<Booking, 'id' | 'status'>) => void;
    updateBooking: (bookingId: string, bookingData: Partial<Booking>) => void;
    approveBooking: (booking: Booking, user?: User | null, isAcceptance?: boolean) => void;
    startBooking: (booking: Booking, startKilometers: number) => void;
    finishBooking: (booking: Booking, endKilometers: number) => void;
    cancelBooking: (booking: Booking) => void;
    assignDriver: (booking: Booking, newDriver: string) => void;
    submitFeedback: (bookingId: string, rating: number, feedback: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_HOME_HEADER: HomeHeaderSettings = {
    title: 'ລະບົບຈອງລົດ',
    subtitle: 'ທ່ານສາມາດຈອງລົດໄດ້ເລີຍ',
};

const REDIRECT_SIGN_IN_KEY = 'cse-google-redirect-pending';

const AUTH_ERROR_DESCRIPTIONS: Record<string, string> = {
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Please allow pop-ups for this app and try again.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before sign-in finished. Please try again.',
    'auth/cancelled-popup-request': 'Another sign-in request was already open. Please try again once.',
    'auth/network-request-failed': 'The network connection was interrupted. Please check your internet connection and try again.',
    'auth/web-storage-unsupported': 'This browser is blocking sign-in storage. Please turn off private browsing or allow website storage and try again.',
    'auth/unauthorized-domain': 'This app address is not authorized for Google sign-in. Please contact the administrator.',
    'auth/operation-not-supported-in-this-environment': 'Google sign-in is not supported inside this browser. Please open the app in Chrome, Safari, or Edge.',
    'auth/redirect-timeout': 'Google sign-in took too long to return. Please check your connection and try again.',
};

const getAuthErrorDescription = (error: unknown) => {
    const code = typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';
    return AUTH_ERROR_DESCRIPTIONS[code] || 'Google sign-in could not be completed. Please try again.';
};

const isStandaloneApp = () => {
    if (typeof window === 'undefined') return false;

    const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
    return navigatorWithStandalone.standalone === true
        || window.matchMedia('(display-mode: standalone)').matches;
};

const shouldUseRedirectSignIn = () => {
    if (typeof window === 'undefined') return false;

    const isIOS = /iPad|iPhone|iPod/i.test(window.navigator.userAgent)
        || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

    // An iOS Home Screen app has isolated storage from Safari. Redirecting out
    // to Safari loses the OAuth result, so standalone mode must use a popup.
    return isIOS && !isStandaloneApp();
};

const sortBookings = (a: Booking, b: Booking) => {
    if (a.status === 'Requesting' && b.status === 'Requesting') {
        const dateA = new Date(`${a.startDate}T${a.goingTime}`);
        const dateB = new Date(`${b.startDate}T${b.goingTime}`);
        return dateA.getTime() - dateB.getTime();
    }
    if ((a.status === 'Completed' || a.status === 'Cancelled' || a.status === "Don't Approve") || (b.status === 'Completed' || b.status === 'Cancelled' || b.status === "Don't Approve")) {
        const dateA = a.updatedAt ? new Date(a.updatedAt) : new Date(`${a.startDate}T${a.goingTime}`);
        const dateB = b.updatedAt ? new Date(b.updatedAt) : new Date(`${b.startDate}T${b.goingTime}`);
        return dateB.getTime() - dateA.getTime();
    }
    const dateA = new Date(`${a.startDate}T${a.goingTime}`);
    const dateB = new Date(`${b.startDate}T${b.goingTime}`);
    return dateB.getTime() - dateA.getTime();
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [signingIn, setSigningIn] = useState(false);
    const [userBranch, setUserBranch] = useState<string>("HQ");
    const [isApprover, setIsApprover] = useState(false);
    const [isAttendee, setIsAttendee] = useState(false);
    const [isDriver, setIsDriver] = useState(false);
    const [isReporter, setIsReporter] = useState(false);
    
    const [rawVehicles, setRawVehicles] = useState<Vehicle[]>([]);
    const [rawDrivers, setRawDrivers] = useState<Driver[]>([]);
    const [rawBookings, setRawBookings] = useState<Booking[]>([]);
    const [rawAttendees, setRawAttendees] = useState<Attendee[]>([]);
    const [rawApprovers, setRawApprovers] = useState<Approver[]>([]);
    const [rawReporters, setRawReporters] = useState<Reporter[]>([]);
    const [announcement, setAnnouncement] = useState<Announcement | null>(null);
    const [homeHeader, setHomeHeader] = useState<HomeHeaderSettings>(DEFAULT_HOME_HEADER);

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
    const [loadingHomeHeader, setLoadingHomeHeader] = useState(true);

    const commitSignedInUser = (signedInUser: FirebaseAuthUser) => {
        document.cookie = `__session=1; path=/; max-age=31536000; SameSite=Lax${window.location.protocol === 'https:' ? '; Secure' : ''}`;
        setUser({
            uid: signedInUser.uid,
            displayName: signedInUser.displayName,
            email: signedInUser.email,
            photoURL: signedInUser.photoURL,
        });
    };

    const configureAuthPersistence = async () => {
        try {
            await setPersistence(auth, browserLocalPersistence);
        } catch (localPersistenceError) {
            console.warn("Local auth persistence is unavailable; using session persistence.", localPersistenceError);
            await setPersistence(auth, browserSessionPersistence);
        }
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(
            auth,
            (currentUser) => {
                if (currentUser) {
                    commitSignedInUser(currentUser);
                } else {
                    document.cookie = "__session=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                    setUser(null);
                    setUserBranch("HQ");
                    setIsApprover(false);
                    setIsAttendee(false);
                    setIsDriver(false);
                    setIsReporter(false);
                }
                setLoadingAuth(false);
            },
            (error) => {
                console.error("Unable to initialize authentication:", error);
                setLoadingAuth(false);
                toast({
                    variant: "destructive",
                    title: "Authentication Error",
                    description: "Unable to check your sign-in status. Please refresh and try again.",
                });
            }
        );

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        let cancelled = false;
        let redirectPending = false;

        try {
            redirectPending = window.sessionStorage.getItem(REDIRECT_SIGN_IN_KEY) === '1';
        } catch (storageError) {
            console.warn('Unable to read the redirect sign-in marker.', storageError);
        }

        // Clear markers left by the old redirect flow. Installed iOS apps now
        // use Firebase's repaired popup flow so auth stays in the same context.
        if (redirectPending && isStandaloneApp()) {
            try {
                window.sessionStorage.removeItem(REDIRECT_SIGN_IN_KEY);
            } catch {
                // The browser may restrict session storage in private mode.
            }
            redirectPending = false;
        }

        if (redirectPending) setSigningIn(true);

        const finishRedirectSignIn = async () => {
            let timeoutId: number | undefined;
            try {
                const redirectTimeout = new Promise<never>((_, reject) => {
                    timeoutId = window.setTimeout(() => {
                        reject(Object.assign(new Error('Redirect sign-in timed out.'), { code: 'auth/redirect-timeout' }));
                    }, 20000);
                });
                const result = await Promise.race([getRedirectResult(auth), redirectTimeout]);
                if (cancelled) return;

                const signedInUser = result?.user || (redirectPending ? auth.currentUser : null);
                if (signedInUser) {
                    commitSignedInUser(signedInUser);
                    window.location.replace('/home');
                    return;
                }

                if (redirectPending) {
                    toast({
                        variant: 'destructive',
                        title: 'Sign-in Failed',
                        description: 'Google sign-in did not finish. Please press Sign In and try again.',
                    });
                }
            } catch (error) {
                if (cancelled) return;
                console.error('Error completing redirect sign-in:', error);
                if (redirectPending) {
                    toast({
                        variant: 'destructive',
                        title: 'Sign-in Failed',
                        description: getAuthErrorDescription(error),
                    });
                }
            } finally {
                if (timeoutId !== undefined) window.clearTimeout(timeoutId);
                try {
                    window.sessionStorage.removeItem(REDIRECT_SIGN_IN_KEY);
                } catch {
                    // The browser may restrict session storage in private mode.
                }
                if (!cancelled) setSigningIn(false);
            }
        };

        void finishRedirectSignIn();

        return () => {
            cancelled = true;
        };
    }, []);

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
            onSnapshot(
                doc(db, 'settings', 'homeHeader'),
                (snapshot) => {
                    if (snapshot.exists()) {
                        setHomeHeader({ ...DEFAULT_HOME_HEADER, ...snapshot.data() } as HomeHeaderSettings);
                    } else {
                        setHomeHeader(DEFAULT_HOME_HEADER);
                    }
                    setLoadingHomeHeader(false);
                },
                (error) => {
                    console.error("Unable to load home header settings", error);
                    setHomeHeader(DEFAULT_HOME_HEADER);
                    setLoadingHomeHeader(false);
                }
            ),
        ];

        return () => unsubscribers.forEach(unsub => unsub());
    }, []);

    useEffect(() => {
        const setupUserAndNotifications = async () => {
            if (!user) return;

            const userEmail = user.email?.toLowerCase();
            const matchingDriver = rawDrivers.find(d => d.email?.toLowerCase() === userEmail);
            const matchingApprover = rawApprovers.find(a => a.email?.toLowerCase() === userEmail && a.status === 'Active');
            const matchingAttendee = rawAttendees.find(a => a.email?.toLowerCase() === userEmail && a.status === 'Active');
            const matchingReporter = rawReporters.find(r => r.email?.toLowerCase() === userEmail && r.status === 'Active');

            setIsDriver(!!matchingDriver);
            setIsApprover(!!matchingApprover);
            setIsAttendee(!!matchingAttendee);
            setIsReporter(!!matchingReporter);
            
            let branch = "HQ";
            if (matchingApprover?.branch) {
                branch = matchingApprover.branch;
            } else if (matchingAttendee?.branch) {
                branch = matchingAttendee.branch;
            } else if (matchingDriver?.branch) {
                branch = matchingDriver.branch;
            } else if (matchingReporter?.branch) {
                branch = matchingReporter.branch;
            }
            setUserBranch(branch);
            
            await syncExistingPushToken(user.uid);
        };

        if (!loadingAuth && !loadingApprovers && !loadingAttendees && !loadingDrivers && !loadingReporters) {
            setupUserAndNotifications();
        }
    }, [user, loadingAuth, rawApprovers, rawAttendees, rawDrivers, rawReporters, loadingApprovers, loadingAttendees, loadingDrivers, loadingReporters]);

    useEffect(() => {
        let filteredRawBookings = [...rawBookings];
        if (userBranch !== "HQ") {
            filteredRawBookings = filteredRawBookings.filter(b => (b.branch || "HQ") === userBranch);
        }
        const sorted = filteredRawBookings.sort(sortBookings);
        setRequestingBookings(sorted.filter(b => b.status === 'Requesting'));
        setApprovedBookings(sorted.filter(b => b.status === 'Approved'));
        setOngoingBookings(sorted.filter(b => b.status === 'Ongoing'));
        setCompletedBookings(sorted.filter(b => b.status === 'Completed' || b.status === 'Cancelled' || b.status === "Don't Approve"));
    }, [rawBookings, userBranch]);
    
    useEffect(() => {
        const activeBookings = [
            ...requestingBookings, 
            ...approvedBookings, 
            ...ongoingBookings
        ];

        let filteredRawVehicles = [...rawVehicles];
        if (userBranch !== "HQ") {
            filteredRawVehicles = filteredRawVehicles.filter(v => (v.branch || "HQ") === userBranch);
        }

        const updatedVehicles = filteredRawVehicles.map(v => {
            const vehicleBookings = activeBookings
                .filter(b => b.vehicleId === v.id)
                .sort((a, b) => new Date(`${a.startDate}T${a.goingTime}`).getTime() - new Date(`${b.startDate}T${b.goingTime}`).getTime());
            
            const booking = vehicleBookings[0];
            if (booking) {
                return { 
                    ...v, 
                    bookingStatus: booking.status as any, 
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
                bookingStatus: undefined,
            };
        });
        setVehicles(updatedVehicles);

        let filteredRawDrivers = [...rawDrivers];
        if (userBranch !== "HQ") {
            filteredRawDrivers = filteredRawDrivers.filter(d => (d.branch || "HQ") === userBranch);
        }

        const updatedDrivers = filteredRawDrivers.map(driver => {
            if (driver.status === 'Take leave') {
                return { ...driver, status: 'Take leave' as const };
            }

            const ongoing = ongoingBookings.filter(b => b.driver === driver.name);
            if (ongoing.length > 0) {
                if (ongoing.some(b => b.startDate !== b.endDate)) {
                    return { ...driver, status: 'On trip province' as const };
                }
                return { ...driver, status: 'Ongoing' as const };
            }

            const approved = approvedBookings.filter(b => b.driver === driver.name);
            if (approved.length > 0) {
                if (approved.some(b => b.startDate !== b.endDate)) {
                    return { ...driver, status: 'On trip province' as const };
                }
                return { ...driver, status: 'Approved' as const };
            }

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

    }, [requestingBookings, approvedBookings, ongoingBookings, rawVehicles, rawDrivers, userBranch]);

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

    const updateHomeHeader = async (data: HomeHeaderSettings) => {
        try {
            const saveHomeHeader = httpsCallable<HomeHeaderSettings, { success: boolean }>(cloudFunctions, 'updateHomeHeader');
            await saveHomeHeader(data);
            toast({ title: "Home Header Updated" });
        } catch (error) {
            console.error("Failed to update home header", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to update the home header." });
            throw error;
        }
    };

    const signIn = async () => {
        if (signingIn) return;

        setSigningIn(true);
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        try {
            // Persistence must be selected before starting an OAuth operation.
            await configureAuthPersistence();

            // iOS browser tabs use redirect. Installed Home Screen apps keep popup auth
            // in their own storage context; Firebase 12.19 repairs the iOS pagehide issue.
            if (shouldUseRedirectSignIn()) {
                try {
                    window.sessionStorage.setItem(REDIRECT_SIGN_IN_KEY, '1');
                } catch (storageError) {
                    console.warn('Unable to save the redirect sign-in marker.', storageError);
                }
                await signInWithRedirect(auth, provider);
                return;
            }

            const result = await signInWithPopup(auth, provider);
            commitSignedInUser(result.user);

            // Do not rely solely on the asynchronous auth observer for navigation.
            // A full navigation also lets middleware read the newly-created session cookie.
            window.location.replace('/home');
        } catch (error) {
            console.error("Error during sign-in: ", error);
            try {
                window.sessionStorage.removeItem(REDIRECT_SIGN_IN_KEY);
            } catch {
                // The browser may restrict session storage in private mode.
            }
            toast({
                variant: "destructive",
                title: "Sign-in Failed",
                description: getAuthErrorDescription(error),
            });
        } finally {
            setSigningIn(false);
        }
    };

    const signOut = async () => {
        try {
            await firebaseSignOut(auth);
            // Clear session cookie immediately
            document.cookie = "__session=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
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

        const vehicle = rawVehicles.find(v => v.id === booking.vehicleId);
        const vehicleBranch = vehicle?.branch || userBranch || "HQ";

        const newBookingData = { 
            ...booking, 
            status: 'Requesting' as const, 
            arrivalPoints: [],
            user: user.displayName || 'Unknown User',
            userId: user.uid,
            email: user.email || undefined,
            branch: vehicleBranch
        };
        await addBookingFs(newBookingData);
    };

    const updateBooking = async (bookingId: string, bookingData: Partial<Booking>) => {
        const dataToUpdate: { [key: string]: any } = {};
        const allowedKeys: (keyof Booking)[] = [
            'vehicleId', 'vehicle', 'user', 'userId', 'startDate', 'endDate', 
            'goingTime', 'comebackTime', 'status', 'imageUrl', 'dataAiHint', 
            'driver', 'purpose', 'updatedAt', 'finishedAt', 'fromDestination', 
            'toDestination', 'rating', 'feedback', 'attendees', 'startKilometers',
            'endKilometers', 'arrivalPoints', 'startCoordinates', 'finishCoordinates', 'startedAt',
            'extendReason'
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
            
            const cleanUpdatedData: any = {};
            for (const key in updatedData) {
                const val = (updatedData as any)[key];
                if (val !== undefined) {
                    cleanUpdatedData[key] = val;
                }
            }

            const dataToUpdate: Partial<Booking> & { updatedAt: string } = { 
                status: newStatus, 
                updatedAt, 
                ...cleanUpdatedData 
            };
            
            await fbUpdateBooking(bookingId, dataToUpdate);
            
            if ((newStatus === 'Completed' || newStatus === 'Cancelled' || newStatus === "Don't Approve")) {
                const updateData: any = { status: 'Available' };
                
                if (cleanUpdatedData.endKilometers !== undefined) {
                    updateData.lastKilometers = cleanUpdatedData.endKilometers;
                }

                updateData.bookingStatus = deleteField();
                updateData.bookedBy = deleteField();
                updateData.bookedByEmail = deleteField();
                updateData.goingTime = deleteField();
                updateData.comebackTime = deleteField();
                updateData.toDestination = deleteField();
                updateData.attendees = deleteField();
                updateData.driver = deleteField();
                updateData.startDate = deleteField();
                updateData.endDate = deleteField();
                updateData.purpose = deleteField();
                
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

    const approveBooking = async (bookingToApprove: Booking, approverUser: User | null = user, isAcceptance: boolean = false) => {
        const activeBookings = rawBookings.filter(b => (b.status === 'Approved' || b.status === 'Ongoing') && b.id !== bookingToApprove.id);
        
        const userEmail = approverUser?.email?.toLowerCase();
        const approverAsDriver = userEmail ? rawDrivers.find(d => d.email?.toLowerCase() === userEmail) : null;
        
        let assignedDriver = bookingToApprove.driver;
    
        const findAvailableDriver = () => {
            const availableDriversForSlot = rawDrivers.filter(d => {
                if (d.status === 'Take leave' || d.status === 'Ongoing') return false;
                const driverBookings = activeBookings.filter(b => b.driver === d.name);
                return !driverBookings.some(b => checkOverlap(b, bookingToApprove));
            });
            availableDriversForSlot.sort((a, b) => a.name.localeCompare(b.name));
            return availableDriversForSlot.length > 0 ? availableDriversForSlot[0].name : null;
        }
        
        if (bookingToApprove.driver === "ຂໍຂັບເອງ") {
            assignedDriver = "ຂໍຂັບເອງ";
        } else if (isAcceptance && approverAsDriver) {
            assignedDriver = approverAsDriver.name;
        } else if (assignedDriver === "ກຳນົດໃຫ້ໂອໂຕ") {
            if (approverAsDriver) {
                assignedDriver = approverAsDriver.name;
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
        const executeStart = async (coords?: Coordinates) => {
            await moveBooking(bookingToStart.id, 'Ongoing', { 
                startKilometers, 
                startCoordinates: coords || undefined,
                startedAt: startedAt,
            });
        };

        if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    const coordinates = { lat: latitude, lng: longitude };
                    executeStart(coordinates);
                },
                (error) => {
                    console.warn("Could not get location, starting trip without coordinates.", error);
                    executeStart();
                },
                { timeout: 5000 }
            );
        } else {
            console.warn("Geolocation not available, starting trip without coordinates.");
            executeStart();
        }
    };
    
    const finishBooking = async (bookingToFinish: Booking, endKilometers: number) => {
        const finishedAt = new Date().toISOString();
        const finishTrip = async (coords?: Coordinates) => {
            await moveBooking(bookingToFinish.id, 'Completed', { 
                endKilometers,
                finishCoordinates: coords || undefined,
                finishedAt: finishedAt
            });
        };

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    await finishTrip({ lat: latitude, lng: longitude });
                },
                async (error) => {
                    console.warn("Could not get location for finishing trip. Finishing without coordinates.", error);
                    await finishTrip();
                },
                { timeout: 5000 }
            );
        } else {
             console.warn("Geolocation not supported. Finishing trip without coordinates.");
             await finishTrip();
        }
    };

    const submitFeedback = async (bookingId: string, rating: number, feedback: string) => {
        const feedbackData = { rating, feedback };
        await fbUpdateBooking(bookingId, feedbackData);
    };

    const filteredAttendees = useMemo(() => {
        if (userBranch === "HQ") return rawAttendees;
        return rawAttendees.filter(a => (a.branch || "HQ") === userBranch);
    }, [rawAttendees, userBranch]);

    const filteredApprovers = useMemo(() => {
        if (userBranch === "HQ") return rawApprovers;
        return rawApprovers.filter(a => (a.branch || "HQ") === userBranch);
    }, [rawApprovers, userBranch]);

    const filteredReporters = useMemo(() => {
        if (userBranch === "HQ") return rawReporters;
        return rawReporters.filter(r => (r.branch || "HQ") === userBranch);
    }, [rawReporters, userBranch]);

    const filteredAllBookings = useMemo(() => {
        if (userBranch === "HQ") return rawBookings;
        return rawBookings.filter(b => (b.branch || "HQ") === userBranch);
    }, [rawBookings, userBranch]);

    const value = {
        user,
        loadingAuth,
        signingIn,
        userBranch,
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
        attendees: filteredAttendees,
        loadingAttendees,
        approvers: filteredApprovers,
        loadingApprovers,
        reporters: filteredReporters,
        loadingReporters,
        announcement,
        loadingAnnouncement,
        homeHeader,
        loadingHomeHeader,
        allBookings: filteredAllBookings,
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
        updateHomeHeader,
        addBooking,
        updateBooking,
        approveBooking,
        startBooking,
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
