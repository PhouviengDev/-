
"use client"

import { useState, useEffect, useCallback } from "react";
import { VehicleCard } from "@/components/vehicle-card";
import { BookingForm } from "@/components/booking-form";
import type { Vehicle, Booking } from "@/lib/types";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { VehicleTimeline } from "@/components/vehicle-timeline";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";

export default function HomePage() {
  const { vehicles, bookings, addBooking, loadingVehicles } = useAppContext();
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)
 
  useEffect(() => {
    if (!api) {
      return
    }
 
    setCurrent(api.selectedScrollSnap())
 
    const onSelect = () => {
      setCurrent(api.selectedScrollSnap())
    }
 
    api.on("select", onSelect)
 
    return () => {
      api.off("select", onSelect)
    }
  }, [api])

  const handleBookNow = (vehicle: Vehicle, time?: string) => {
    if (vehicle.status !== 'Available' && !time) return;
    setSelectedVehicle(vehicle);
    setSelectedTime(time || null);
    setIsBookingFormOpen(true);
  };
  
  const handleBookingCreated = (booking: Omit<Booking, 'id' | 'status'> & { vehicle: Vehicle }) => {
    addBooking({
        vehicle: booking.vehicle.name,
        vehicleId: booking.vehicle.id,
        user: booking.attendees || 'New User',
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

  const handleTabClick = useCallback((index: number) => {
    api?.scrollTo(index);
  }, [api]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-3xl md:text-4xl">Vehicle Booking</h1>
        <p className="mt-1 text-muted-foreground">
          Choose a vehicle or find an open time slot to start your booking request.
        </p>
      </div>

      <div>
        <div className="mb-4 flex justify-center gap-2 rounded-lg bg-muted p-1">
            <Button 
                onClick={() => handleTabClick(0)}
                variant={current === 0 ? "default" : "ghost"}
                className={cn("w-full transition-all", current === 0 && "shadow-md")}
            >
                Available Vehicles
            </Button>
            <Button 
                onClick={() => handleTabClick(1)}
                variant={current === 1 ? "default" : "ghost"}
                 className={cn("w-full transition-all", current === 1 && "shadow-md")}
            >
                Timeline
            </Button>
        </div>

        <Carousel setApi={setApi} className="w-full">
          <CarouselContent>
            <CarouselItem>
                <div className="pt-2">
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
                </div>
            </CarouselItem>
            <CarouselItem>
                <div className="pt-2">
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
                         <VehicleTimeline vehicles={vehicles} bookings={activeBookings} onBookNow={handleBookNow} />
                       )}
                </div>
            </CarouselItem>
          </CarouselContent>
        </Carousel>
      </div>

       {selectedVehicle && (
        <BookingForm
          vehicle={selectedVehicle}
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
