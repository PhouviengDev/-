
"use client"

import { useState } from "react";
import { useAppContext } from "@/context/app-context";
import { ApprovedTrips } from "@/components/dashboard/approved-trips";
import { OngoingTrips } from "@/components/dashboard/ongoing-trips";
import { cn } from "@/lib/utils";
import { DrivingBoard } from "@/components/dashboard/driving-board";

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

    const [activeTab, setActiveTab] = useState<'view1' | 'view2' | 'drivingList'>('view1');
    
    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-headline text-3xl md:text-4xl">Driving</h1>
                <p className="mt-1 text-muted-foreground">
                    Manage all approved and ongoing trips.
                </p>
            </div>

            <div className="border-b">
                <div className="grid grid-cols-3">
                    <button
                        onClick={() => setActiveTab('view1')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'view1'
                            ? 'border-b-2 border-primary text-primary'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        View 01
                    </button>
                    <button
                        onClick={() => setActiveTab('view2')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'view2'
                            ? 'border-b-2 border-primary text-primary'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        View 02
                    </button>
                    <button
                        onClick={() => setActiveTab('drivingList')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'drivingList'
                            ? 'border-b-2 border-primary text-primary'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        Driving List
                    </button>
                </div>
            </div>

            <div className="pt-2">
                {activeTab === 'view1' && (
                    <div className="space-y-6">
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
                )}
                 {activeTab === 'view2' && (
                    <DrivingBoard drivers={drivers} bookings={bookings.approved.concat(bookings.ongoing)} />
                )}
                 {activeTab === 'drivingList' && (
                     <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                        <h3 className="text-xl font-medium">Driving List</h3>
                        <p className="text-sm text-muted-foreground">Content for the driving list will be added here.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
