
"use client"

import { useState } from "react";
import { VehicleCard } from "@/components/vehicle-card";
import { BookingForm } from "@/components/booking-form";
import type { Vehicle, Booking } from "@/lib/types";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";

export default function HomePage() {
  const { vehicles, addBooking, loadingVehicles } = useAppContext();
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);

  const handleBookNow = (vehicle: Vehicle) => {
    if (vehicle.status !== 'Available') return;
    setSelectedVehicle(vehicle);
    setIsBookingFormOpen(true);
  };
  
  const handleBookingCreated = (booking: Omit<Booking, 'id' | 'user' | 'status' | 'imageUrl' | 'dataAiHint'> & { vehicle: Vehicle }) => {
    const newBooking: Booking = {
        id: `B${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
        vehicle: booking.vehicle.name,
        vehicleId: booking.vehicle.id,
        user: 'New User', // Replace with actual user
        startDate: booking.startDate,
        endDate: booking.endDate,
        goingTime: booking.goingTime,
        status: 'Requesting',
        imageUrl: booking.vehicle.imageUrl,
        dataAiHint: booking.vehicle.dataAiHint,
    }
    addBooking(newBooking);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-3xl md:text-4xl">Available Vehicles</h1>
        <p className="mt-1 text-muted-foreground">
          Choose a vehicle to start your booking request.
        </p>
      </div>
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
       {selectedVehicle && (
        <BookingForm
          vehicle={selectedVehicle}
          isOpen={isBookingFormOpen}
          onOpenChange={setIsBookingFormOpen}
          onBookingCreated={handleBookingCreated}
        />
      )}
    </div>
  );
}
