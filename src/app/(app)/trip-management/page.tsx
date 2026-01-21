
"use client"

import { useState, useMemo } from "react";
import { useAppContext } from "@/context/app-context";
import { ApprovedTrips } from "@/components/dashboard/approved-trips";
import { OngoingTrips } from "@/components/dashboard/ongoing-trips";
import { cn } from "@/lib/utils";
import { UnassignedTrips } from "@/components/dashboard/unassigned-trips";
import { DriverScheduleBoard } from "@/components/dashboard/driver-schedule-board";
import { Badge } from "@/components/ui/badge";

export default function TripManagementPage() {
    const { 
        vehicles, 
        drivers, 
        bookings, 
        startBooking, 
        addArrival, 
        finishBooking, 
        cancelBooking,
        updateBooking,
        user,
        isDriver,
    } = useAppContext();

    const [activeTab, setActiveTab] = useState<'unassigned' | 'approved' | 'ongoing' | 'drivingList'>('unassigned');
    
    const unassignedBookingsCount = useMemo(() => {
        return bookings.requesting.filter(b => b.driver === 'ກຳນົດໃຫ້ໂອໂຕ').length;
    }, [bookings.requesting]);
    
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

    return (
        <div className="space-y-6">
            <div className="relative bg-gradient-to-r from-primary to-accent text-primary-foreground p-1 rounded-lg shadow-md flex justify-center items-center mb-6">
                <div className="text-center">
                    <h1 className="font-headline text-xl md:text-2xl font-bold">ການຮັບສົ່ງ</h1>
                    <p className="mt-1 text-sm text-primary-foreground/80">
                        ໜ້າຈັດການການເດີນທາງຂອງໂຊເຟີ
                    </p>
                </div>
            </div>

            <div className="border-b">
                <div className="grid grid-cols-4">
                     <button
                        onClick={() => setActiveTab('unassigned')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'unassigned'
                            ? 'border-b-2 border-primary text-primary font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        ລາຍການຈອງ
                        {unassignedBookingsCount > 0 && <Badge variant={activeTab === 'unassigned' ? "default" : "secondary"} className="rounded-full">{unassignedBookingsCount}</Badge>}
                    </button>
                    <button
                        onClick={() => setActiveTab('approved')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'approved'
                            ? 'border-b-2 border-primary text-primary font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        ກຽມເດີນທາງ
                        {driverApprovedBookings.length > 0 && <Badge variant={activeTab === 'approved' ? "default" : "secondary"} className="rounded-full">{driverApprovedBookings.length}</Badge>}
                    </button>
                    <button
                        onClick={() => setActiveTab('ongoing')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'ongoing'
                            ? 'border-b-2 border-primary text-primary font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        ກຳລັງເດີນທາງ
                        {driverOngoingBookings.length > 0 && <Badge variant={activeTab === 'ongoing' ? "default" : "secondary"} className="rounded-full">{driverOngoingBookings.length}</Badge>}
                    </button>
                    <button
                        onClick={() => setActiveTab('drivingList')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'drivingList'
                            ? 'border-b-2 border-primary text-primary font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        ທັງໝົດ
                    </button>
                </div>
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
                            vehicles={vehicles}
                            drivers={drivers}
                            onAddArrival={addArrival}
                            onFinishTrip={finishBooking}
                        />
                    </div>
                )}
                 {activeTab === 'drivingList' && (
                     <DriverScheduleBoard drivers={drivers} bookings={bookings.approved.concat(bookings.ongoing)} vehicles={vehicles} />
                )}
            </div>
        </div>
    );
}
