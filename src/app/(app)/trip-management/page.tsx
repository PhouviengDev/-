
"use client"

import { useAppContext } from "@/context/app-context";
import { ApprovedTrips } from "@/components/dashboard/approved-trips";
import { OngoingTrips } from "@/components/dashboard/ongoing-trips";

export default function TripManagementPage() {
    const { 
        vehicles, 
        drivers, 
        bookings, 
        startBooking, 
        addArrival, 
        finishBooking, 
        cancelBooking 
    } = useAppContext();
    
    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-headline text-3xl md:text-4xl">Trip Management</h1>
                <p className="mt-1 text-muted-foreground">
                    Manage all approved and ongoing trips.
                </p>
            </div>
            <ApprovedTrips 
                approvedBookings={bookings.approved}
                vehicles={vehicles}
                drivers={drivers}
                onStartTrip={startBooking}
                onCancelTrip={cancelBooking}
            />
            <OngoingTrips 
                ongoingBookings={bookings.ongoing}
                vehicles={vehicles}
                drivers={drivers}
                onAddArrival={addArrival}
                onFinishTrip={finishBooking}
            />
        </div>
    );
}
