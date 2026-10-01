
"use client"

import { useState, useMemo } from "react";
import { useAppContext } from "@/context/app-context";
import { ApprovedTrips } from "@/components/dashboard/approved-trips";
import { OngoingTrips } from "@/components/dashboard/ongoing-trips";
import { cn } from "@/lib/utils";
import { UnassignedTrips } from "@/components/dashboard/unassigned-trips";
import { DriverScheduleBoard } from "@/components/dashboard/driver-schedule-board";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import type { Booking, Vehicle } from "@/lib/types";
import { BookingForm } from "@/components/booking-form";
import { format } from "date-fns";

export default function TripManagementPage() {
    const { 
        vehicles, 
        drivers, 
        bookings, 
        startBooking, 
        finishBooking, 
        cancelBooking,
        updateBooking,
        user,
        isDriver,
        isApprover,
    } = useAppContext();

    const [activeTab, setActiveTab] = useState<'unassigned' | 'approved' | 'ongoing' | 'drivingList'>('unassigned');
    const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
    
    const unassignedBookingsCount = useMemo(() => {
        if (isApprover) {
            return bookings.requesting.length;
        }
        const loggedInDriver = isDriver && user ? drivers.find(d => d.email === user.email) : null;
        return bookings.requesting.filter(b => {
            if (b.driver === 'ກຳນົດໃຫ້ໂອໂຕ') {
                return true;
            }
            if (loggedInDriver && b.driver?.trim() === loggedInDriver.name?.trim()) {
                return true;
            }
            return false;
        }).length;
    }, [bookings.requesting, user, isDriver, isApprover, drivers]);
    
    const driverApprovedBookings = useMemo(() => {
        if (isDriver && user && user.email) {
            const driverDetails = drivers.find(d => d.email === user.email);
            if (driverDetails) {
                 return bookings.approved.filter(b => b.driver === driverDetails.name);
            }
        }
        return bookings.approved;
    }, [bookings.approved, isDriver, user, drivers]);

    const driverOngoingBookings = useMemo(() => {
        if (isDriver && user && user.email) {
            const driverDetails = drivers.find(d => d.email === user.email);
             if (driverDetails) {
                return bookings.ongoing.filter(b => b.driver === driverDetails.name);
            }
        }
        return bookings.ongoing;
    }, [bookings.ongoing, isDriver, user, drivers]);

    const handleEditBooking = (booking: Booking) => {
        const vehicle = vehicles.find(v => v.id === booking.vehicleId);
        if (vehicle) {
            setSelectedBooking(booking);
            setSelectedVehicle(vehicle);
            setIsBookingFormOpen(true);
        } else {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Could not find the associated vehicle for this booking.",
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="app-hero relative mb-4 flex min-h-16 items-center justify-center rounded-2xl border p-2 text-foreground md:mb-6">
                <div className="text-center">
                    <h1 className="font-headline text-xl md:text-2xl font-bold">ການຮັບສົ່ງ</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ໜ້າຈັດການການເດີນທາງຂອງໂຊເຟີ
                    </p>
                </div>
            </div>

            <div className="glass-panel flex items-center rounded-2xl border p-1">
                 <button
                    onClick={() => setActiveTab('unassigned')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                        activeTab === 'unassigned'
                        ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                        : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                    )}
                >
                    ລາຍການຈອງ
                    {unassignedBookingsCount > 0 && <Badge variant={activeTab === 'unassigned' ? "secondary" : "default"} className="rounded-full">{unassignedBookingsCount}</Badge>}
                </button>
                <button
                    onClick={() => setActiveTab('approved')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                        activeTab === 'approved'
                        ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                        : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                    )}
                >
                    ກຽມເດີນທາງ
                    {driverApprovedBookings.length > 0 && <Badge variant={activeTab === 'approved' ? "secondary" : "default"} className="rounded-full">{driverApprovedBookings.length}</Badge>}
                </button>
                <button
                    onClick={() => setActiveTab('ongoing')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                        activeTab === 'ongoing'
                        ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                        : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                    )}
                >
                    ກຳລັງເດີນທາງ
                    {driverOngoingBookings.length > 0 && <Badge variant={activeTab === 'ongoing' ? "secondary" : "default"} className="rounded-full">{driverOngoingBookings.length}</Badge>}
                </button>
                <button
                    onClick={() => setActiveTab('drivingList')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                        activeTab === 'drivingList'
                        ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                        : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                    )}
                >
                    ທັງໝົດ
                </button>
            </div>

            <div className="pt-2">
                {activeTab === 'unassigned' && (
                    <UnassignedTrips />
                )}
                {activeTab === 'approved' && (
                    <div className="space-y-6">
                        <ApprovedTrips 
                            approvedBookings={driverApprovedBookings}
                            onStartTrip={startBooking}
                            onCancelTrip={cancelBooking}
                            onUpdateBooking={updateBooking}
                        />
                    </div>
                )}
                 {activeTab === 'ongoing' && (
                     <div className="space-y-6">
                        <OngoingTrips 
                            ongoingBookings={driverOngoingBookings}
                            onFinishTrip={finishBooking}
                            onEditTrip={handleEditBooking}
                        />
                    </div>
                )}
                 {activeTab === 'drivingList' && (
                     <DriverScheduleBoard drivers={drivers} bookings={bookings.approved.concat(bookings.ongoing)} vehicles={vehicles} />
                 )}
            </div>
            {selectedVehicle && (
                <BookingForm
                    vehicle={selectedVehicle}
                    booking={selectedBooking}
                    isOpen={isBookingFormOpen}
                    onOpenChange={setIsBookingFormOpen}
                    onBookingCreated={() => {
                        // This form is only opened for editing in this context,
                        // so onBookingCreated (for new bookings) will not be called.
                    }}
                    bookings={bookings.requesting.concat(bookings.approved, bookings.ongoing)}
                />
            )}
        </div>
    );
}
