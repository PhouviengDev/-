"use client"

import { useState } from "react";
import { VehicleCard } from "@/components/vehicle-card";
import { BookingForm } from "@/components/booking-form";
import type { Vehicle, Booking } from "@/lib/types";

const initialVehicles: Vehicle[] = [
  { id: "1", name: "Toyota Camry", type: "Sedan", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "sedan car", licensePlate: "ABC-123", status: "Available" },
  { id: "2", name: "Honda CR-V", type: "SUV", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "suv car", licensePlate: "DEF-456", status: "Available" },
  { id: "3", name: "Ford Focus", type: "Hatchback", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "hatchback car", licensePlate: "GHI-789", status: "Available" },
  { id: "4", name: "Chevrolet Malibu", type: "Sedan", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "luxury sedan", licensePlate: "JKL-101", status: "Available" },
  { id: "5", name: "Jeep Grand Cherokee", type: "SUV", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "offroad jeep", licensePlate: "MNO-212", status: "Available" },
  { id: "6", name: "Volkswagen Golf", type: "Hatchback", seats: 5, imageUrl: "https://placehold.co/600x400.png", dataAiHint: "compact car", licensePlate: "PQR-343", status: "Available" },
];

let newBookings: Booking[] = [];

export default function HomePage() {
  const [vehicles] = useState<Vehicle[]>(initialVehicles.filter(v => v.status === 'Available'));
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);

  const handleBookNow = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setIsBookingFormOpen(true);
  };
  
  const handleBookingCreated = (booking: Booking) => {
    newBookings.push(booking);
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
        {vehicles.map((vehicle) => (
          <VehicleCard key={vehicle.id} vehicle={vehicle} onBookNow={handleBookNow} />
        ))}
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

export { newBookings };
