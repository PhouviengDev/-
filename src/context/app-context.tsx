
"use client"

import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo, useRef, useCallback } from 'react';
import type { Vehicle, Booking, Driver, Coordinates, ArrivalPoint, Attendee, Approver, User, Reporter, Announcement, HomeHeaderSettings } from '@/lib/types';
import { updateVehicle as updateVehicleFs, deleteVehicle as deleteVehicleFs, addBooking as addBookingFs, updateBooking as fbUpdateBooking, transferBookingDriver as transferBookingDriverFs, addVehicle as addVehicleFs, addDriver as addDriverFs, updateDriver as updateDriverFs, deleteDriver as deleteDriverFs, addAttendee as addAttendeeFs, updateAttendee as updateAttendeeFs, deleteAttendee as deleteAttendeeFs, addApprover as addApproverFs, updateApprover as updateApproverFs, deleteApprover as deleteApproverFs, addReporter as addReporterFs, updateReporter as updateReporterFs, deleteReporter as deleteReporterFs } from '@/lib/firestore';
import { collection, onSnapshot, query, deleteField, doc, setDoc } from 'firebase/firestore';
import { cloudFunctions, db } from '@/lib/firebase';
import { httpsCallable } from 'firebase/functions';
import { toast } from '@/hooks/use-toast';
import { parse } from 'date-fns';
import { checkOverlap } from '@/lib/utils';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, signInWithPopup, signInWithCredential, GoogleAuthProvider, signOut as firebaseSignOut, type OAuthCredential, type User as FirebaseAuthUser } from 'firebase/auth';
import { syncExistingPushToken } from '@/lib/firebase-messaging';
import {
    clearStoredAuthBridgeSession,
    createAuthBridgeSession,
    decryptEncodedUrlPayload,
    deleteFirestoreHandoff,
    fetchFirestoreHandoffCredential,
    inspectAuthBridgeReturnUrl,
    readStoredAuthBridgeSession,
    shouldFallbackToAuthBridge,
    shouldUseAuthBridge,
    subscribeToFirestoreHandoff,
    type AuthBridgeSession,
} from '@/lib/auth-bridge';

interface AppContextType {
    user: User | null;
    loadingAuth: boolean;
    signingIn: boolean;
    authBridgeOverlayDone: boolean;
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

const AUTH_ERROR_DESCRIPTIONS: Record<string, string> = {
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Please allow pop-ups for this app and try again.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before sign-in finished. Please try again.',
    'auth/cancelled-popup-request': 'Another sign-in request was already open. Please try again once.',
    'auth/network-request-failed': 'The network connection was interrupted. Please check your internet connection and try again.',
    'auth/web-storage-unsupported': 'This browser is blocking sign-in storage. Please turn off private browsing or allow website storage and try again.',
    'auth/unauthorized-domain': 'This app address is not authorized for Google sign-in. Please contact the administrator.',
    'auth/operation-not-supported-in-this-environment': 'Google sign-in is not supported inside this browser. Please open the app in Chrome, Safari, or Edge.',
};

const getAuthErrorDescription = (error: unknown) => {
    const code = typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';
    return AUTH_ERROR_DESCRIPTIONS[code] || 'Google sign-in could not be completed. Please try again.';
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

const getBookingDateTime = (date: string, time: string) => {
    const value = parse(`${date} ${time}`, 'yyyy-MM-dd HH:mm', new Date()).getTime();
    return Number.isNaN(value) ? null : value;
};

const selectVehicleCardBooking = (bookings: Booking[], now: number) => {
    const withTimes = bookings.map(booking => ({
        booking,
        start: getBookingDateTime(booking.startDate, booking.goingTime),
        end: getBookingDateTime(booking.endDate, booking.comebackTime),
    }));

    const ongoing = withTimes
        .filter(item => item.booking.status === 'Ongoing')
        .sort((a, b) => (b.start ?? 0) - (a.start ?? 0))[0];
    if (ongoing) return ongoing.booking;

    const current = withTimes
        .filter(item => item.start !== null && item.end !== null && item.start <= now && item.end >= now)
        .sort((a, b) => {
            const statusPriority = (booking: Booking) => booking.status === 'Approved' ? 0 : 1;
            return statusPriority(a.booking) - statusPriority(b.booking) || (a.start! - b.start!);
        })[0];
    if (current) return current.booking;

    const upcoming = withTimes
        .filter(item => item.start !== null && item.start > now)
        .sort((a, b) => (a.start! - b.start!))[0];
    if (upcoming) return upcoming.booking;

    const mostRecentlyExpired = withTimes
        .filter(item => item.end !== null)
        .sort((a, b) => (b.end! - a.end!))[0];

    return mostRecentlyExpired?.booking || bookings[0];
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [signingIn, setSigningIn] = useState(false);
    const [authBridgeOverlayDone, setAuthBridgeOverlayDone] = useState(false);
    const completingBridgeRef = useRef(false);
    const activeBridgeCleanupRef = useRef<(() => void) | null>(null);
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

    const commitSignedInUser = useCallback((signedInUser: FirebaseAuthUser) => {
        document.cookie = `__session=1; path=/; max-age=31536000; SameSite=Lax${window.location.protocol === 'https:' ? '; Secure' : ''}`;
        setUser({
            uid: signedInUser.uid,
            displayName: signedInUser.displayName,
            email: signedInUser.email,
            photoURL: signedInUser.photoURL,
        });
    }, []);

    const completeBridgeSignIn = useCallback(async (sessionId: string, credential: OAuthCredential) => {
        if (completingBridgeRef.current) return;
        completingBridgeRef.current = true;
        setSigningIn(true);

        try {
            const result = await signInWithCredential(auth, credential);
            activeBridgeCleanupRef.current?.();
            activeBridgeCleanupRef.current = null;
            clearStoredAuthBridgeSession();
            await deleteFirestoreHandoff(sessionId);
            commitSignedInUser(result.user);
            window.location.replace('/home');
        } catch (error) {
            console.error("Error completing auth bridge sign-in:", error);
            completingBridgeRef.current = false;
            clearStoredAuthBridgeSession();
            setSigningIn(false);
            setLoadingAuth(false);
            toast({
                variant: "destructive",
                title: "Sign-in Failed",
                description: getAuthErrorDescription(error),
            });
        }
    }, [commitSignedInUser]);

    const attachBridgeSessionWatcher = useCallback((session: AuthBridgeSession) => {
        activeBridgeCleanupRef.current?.();

        let disposed = false;
        let cancelResetTimer: number | null = null;

        const clearCancelTimer = () => {
            if (cancelResetTimer !== null) {
                window.clearTimeout(cancelResetTimer);
                cancelResetTimer = null;
            }
        };

        const checkHandoffOnResume = async () => {
            if (disposed || completingBridgeRef.current) return;
            if (document.visibilityState === 'hidden') return;

            clearCancelTimer();
            try {
                const immediateCred = await fetchFirestoreHandoffCredential(
                    session.sessionId,
                    session.secretKey
                );
                if (immediateCred && !disposed) {
                    await completeBridgeSignIn(session.sessionId, immediateCred);
                    return;
                }
            } catch (error) {
                console.warn("Auth bridge resume check failed:", error);
            }

            // If the user dismissed the in-app browser sheet without finishing sign-in,
            // do one short follow-up check in case the Firestore write was still in flight,
            // then re-enable the Sign In button.
            cancelResetTimer = window.setTimeout(async () => {
                if (disposed || completingBridgeRef.current) return;
                try {
                    const delayedCred = await fetchFirestoreHandoffCredential(
                        session.sessionId,
                        session.secretKey
                    );
                    if (delayedCred && !disposed) {
                        await completeBridgeSignIn(session.sessionId, delayedCred);
                        return;
                    }
                } catch {}

                if (!disposed && !completingBridgeRef.current) {
                    setSigningIn(false);
                }
            }, 1200);
        };

        const unsubscribeSnapshot = subscribeToFirestoreHandoff(
            session.sessionId,
            session.secretKey,
            (credential) => {
                if (disposed) return;
                clearCancelTimer();
                void completeBridgeSignIn(session.sessionId, credential);
            }
        );

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void checkHandoffOnResume();
            }
        };
        const handleWindowFocus = () => {
            void checkHandoffOnResume();
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleWindowFocus);
        window.addEventListener('pageshow', handleWindowFocus);

        const cleanup = () => {
            disposed = true;
            clearCancelTimer();
            unsubscribeSnapshot();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleWindowFocus);
            window.removeEventListener('pageshow', handleWindowFocus);
        };

        activeBridgeCleanupRef.current = cleanup;
        return cleanup;
    }, [completeBridgeSignIn]);

    useEffect(() => {
        let isMounted = true;
        const bridgeInspection = inspectAuthBridgeReturnUrl();
        const awaitingBridgeExchange = bridgeInspection.type === 'returned-matching-session';

        if (bridgeInspection.type === 'returned-isolated-overlay') {
            setAuthBridgeOverlayDone(true);
            setSigningIn(false);
            try {
                window.close();
            } catch {}
        } else if (bridgeInspection.type === 'returned-matching-session') {
            setSigningIn(true);
            void (async () => {
                const { session, encodedPayload } = bridgeInspection;
                let credential: OAuthCredential | null = null;

                if (encodedPayload) {
                    try {
                        credential = await decryptEncodedUrlPayload(encodedPayload, session.secretKey);
                    } catch (err) {
                        console.warn("Unable to decrypt URL auth payload, checking Firestore handoff:", err);
                    }
                }

                if (!credential) {
                    try {
                        credential = await fetchFirestoreHandoffCredential(
                            session.sessionId,
                            session.secretKey
                        );
                    } catch (err) {
                        console.warn("Unable to fetch Firestore auth handoff:", err);
                    }
                }

                if (!isMounted) return;

                if (credential) {
                    await completeBridgeSignIn(session.sessionId, credential);
                } else {
                    attachBridgeSessionWatcher(session);
                    setSigningIn(false);
                    setLoadingAuth(false);
                }
            })();
        } else if (bridgeInspection.type === 'none') {
            const pendingSession = readStoredAuthBridgeSession();
            if (pendingSession) {
                attachBridgeSessionWatcher(pendingSession);
                void fetchFirestoreHandoffCredential(
                    pendingSession.sessionId,
                    pendingSession.secretKey
                ).then((credential) => {
                    if (credential && isMounted) {
                        void completeBridgeSignIn(pendingSession.sessionId, credential);
                    }
                }).catch(() => {});
            }
        }

        const unsubscribe = onAuthStateChanged(
            auth,
            (currentUser) => {
                if (currentUser) {
                    activeBridgeCleanupRef.current?.();
                    activeBridgeCleanupRef.current = null;
                    clearStoredAuthBridgeSession();
                    commitSignedInUser(currentUser);
                    setLoadingAuth(false);
                } else {
                    document.cookie = "__session=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                    setUser(null);
                    setUserBranch("HQ");
                    setIsApprover(false);
                    setIsAttendee(false);
                    setIsDriver(false);
                    setIsReporter(false);
                    if (!awaitingBridgeExchange || !completingBridgeRef.current) {
                        if (!awaitingBridgeExchange) {
                            setLoadingAuth(false);
                        }
                    }
                }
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

        return () => {
            isMounted = false;
            unsubscribe();
            activeBridgeCleanupRef.current?.();
            activeBridgeCleanupRef.current = null;
        };
    }, [attachBridgeSessionWatcher, commitSignedInUser, completeBridgeSignIn]);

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
            
            const booking = selectVehicleCardBooking(vehicleBookings, Date.now());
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
        setAuthBridgeOverlayDone(false);

        const startBridgeFlow = () => {
            const session = createAuthBridgeSession();
            attachBridgeSessionWatcher(session);
            window.location.assign(session.bridgeUrl);
        };

        // On iPhone/iPad (especially installed Home Screen standalone PWAs where iOS opens
        // an isolated SFSafariViewController sheet with window.opener === null and partitioned
        // storage) and embedded mobile browsers, authenticate via the same-origin auth bridge
        // on vehicle-booking-defa7.firebaseapp.com and exchange the encrypted credential locally.
        if (shouldUseAuthBridge()) {
            try {
                startBridgeFlow();
                return;
            } catch (error) {
                console.error("Error starting auth bridge sign-in: ", error);
                setSigningIn(false);
                toast({
                    variant: "destructive",
                    title: "Sign-in Failed",
                    description: getAuthErrorDescription(error),
                });
                return;
            }
        }

        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        try {
            const result = await signInWithPopup(auth, provider);
            commitSignedInUser(result.user);

            // Do not rely solely on the asynchronous auth observer for navigation.
            // A full navigation also lets middleware read the newly-created session cookie.
            window.location.replace('/home');
        } catch (error) {
            if (shouldFallbackToAuthBridge(error)) {
                try {
                    startBridgeFlow();
                    return;
                } catch (bridgeError) {
                    console.error("Error falling back to auth bridge: ", bridgeError);
                }
            }
            console.error("Error during sign-in: ", error);
            setSigningIn(false);
            toast({
                variant: "destructive",
                title: "Sign-in Failed",
                description: getAuthErrorDescription(error),
            });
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
            'extendReason', 'transferHistory'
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
        if (booking.driver === newDriver) return;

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

        const transferredAt = new Date().toISOString();
        await transferBookingDriverFs(booking.id, newDriver, {
            fromDriver: booking.driver,
            toDriver: newDriver,
            transferredAt,
            ...(user?.displayName ? { transferredBy: user.displayName } : {}),
            ...(user?.email ? { transferredByEmail: user.email } : {}),
        });
        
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
        authBridgeOverlayDone,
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
