

"use client"

import { useState, useEffect } from "react";
import { VehicleCard } from "@/components/vehicle-card";
import { BookingForm } from "@/components/booking-form";
import type { Vehicle, Booking } from "@/lib/types";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { VehicleTimeline } from "@/components/vehicle-timeline";
import { cn } from "@/lib/utils";
import { Car, GanttChartSquare, Clock } from "lucide-react";
import { TimeSlotView } from "@/components/time-slot-view";

export default function HomePage() {
  const { vehicles, bookings, addBooking, loadingVehicles } = useAppContext();
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'vehicles' | 'timeline' | 'timeslot'>('vehicles');

  const handleBookNow = (vehicle: Vehicle, time?: string) => {
    if (vehicle.status !== 'Available' && !time) return;
    setSelectedVehicle(vehicle);
    setSelectedBooking(null);
    setSelectedTime(time || null);
    setIsBookingFormOpen(true);
  };

  const handleEditBooking = (booking: Booking, vehicle: Vehicle) => {
    setSelectedBooking(booking);
    setSelectedVehicle(vehicle);
    setIsBookingFormOpen(true);
  };
  
  const handleBookingCreated = (booking: Omit<Booking, 'id' | 'status'> & { vehicle: Vehicle }) => {
    addBooking({
        vehicle: booking.vehicle.name,
        vehicleId: booking.vehicle.id,
        user: booking.attendees?.[0] || 'New User',
        startDate: booking.startDate,
        endDate: booking.endDate,
        goingTime: booking.goingTime,
        comebackTime: booking.comebackTime,
        imageUrl: booking.vehicle.imageUrl,
        dataAiHint: booking.vehicle.dataAiHint,
        driver: booking.driver,
        purpose: booking.purpose,
        fromDestination: booking.fromDestination,
        toDestination: booking.toDestination,
        attendees: booking.attendees,
    });
  };

  const activeBookings = [
    ...bookings.requesting,
    ...bookings.approved,
    ...bookings.ongoing
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-3xl md:text-4xl">Vehicle Booking</h1>
        <p className="mt-1 text-muted-foreground">
          Choose a vehicle or find an open time slot to start your booking request.
        </p>
      </div>

      <div>
        <div className="border-b">
          <div className="grid grid-cols-3">
            <button
              onClick={() => setActiveTab('vehicles')}
              className={cn(
                "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                activeTab === 'vehicles'
                  ? 'border-b-2 border-primary text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Car className="h-4 w-4" />
              Available Vehicles
            </button>
            <button
              onClick={() => setActiveTab('timeline')}
              className={cn(
                "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                activeTab === 'timeline'
                  ? 'border-b-2 border-primary text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <GanttChartSquare className="h-4 w-4" />
              Timeline
            </button>
             <button
              onClick={() => setActiveTab('timeslot')}
              className={cn(
                "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                activeTab === 'timeslot'
                  ? 'border-b-2 border-primary text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Clock className="h-4 w-4" />
              Time Slot
            </button>
          </div>
        </div>

        <div className="pt-6">
            {activeTab === 'vehicles' && (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {loadingVehicles ? (
                        Array.from({ length: 8 }).map((_, i) => (
                            <div key={i} className="space-y-2">
                                <Skeleton className="h-48 w-full rounded-lg" />
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-4 w-1/2" />
                                <Skeleton className="h-9 w-full rounded-md" />
                            </div>
                        ))
                    ) : (
                        vehicles.map((vehicle) => (
                          <VehicleCard key={vehicle.id} vehicle={vehicle} onBookNow={handleBookNow} />
                        ))
                    )}
                </div>
            )}
            {activeTab === 'timeline' && (
                <div>
                     {loadingVehicles ? (
                         <div className="space-y-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                              <div key={i}>
                                <Skeleton className="h-8 w-48 mb-2" />
                                <Skeleton className="h-12 w-full rounded-lg" />
                              </div>
                            ))}
                         </div>
                       ) : (
                         <VehicleTimeline vehicles={vehicles} bookings={activeBookings} onBookNow={handleBookNow} onEditBooking={handleEditBooking} />
                       )}
                </div>
            )}
             {activeTab === 'timeslot' && (
                <div>
                     {loadingVehicles ? (
                         <div className="space-y-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                              <div key={i}>
                                <Skeleton className="h-8 w-48 mb-2" />
                                <Skeleton className="h-12 w-full rounded-lg" />
                              </div>
                            ))}
                         </div>
                       ) : (
                         <TimeSlotView vehicles={vehicles} bookings={activeBookings} onBookNow={handleBookNow} />
                       )}
                </div>
            )}
        </div>
      </div>

       {selectedVehicle && (
        <BookingForm
          vehicle={selectedVehicle}
          booking={selectedBooking}
          isOpen={isBookingFormOpen}
          onOpenChange={setIsBookingFormOpen}
          onBookingCreated={handleBookingCreated}
          initialTime={selectedTime}
          bookings={activeBookings}
        />
      )}
    </div>
  );
}
