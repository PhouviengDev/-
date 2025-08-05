
"use client"

import type { Vehicle, Booking } from "@/lib/types";
import { format, parse, set } from 'date-fns';
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Car, Users, ArrowRight, Clock } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Image from "next/image";
import { cn } from "@/lib/utils";

type TimeSlotViewProps = {
  vehicles: Vehicle[];
  bookings: Booking[];
  onBookNow: (vehicle: Vehicle, time: string) => void;
};

const timeSlots = Array.from({ length: 24 }, (_, i) => {
  const hour = i.toString().padStart(2, '0');
  return `${hour}:00`;
});

export function TimeSlotView({ vehicles, bookings, onBookNow }: TimeSlotViewProps) {
    const availableSlots = useMemo(() => {
        const slots: Record<string, Vehicle[]> = {};
        const todayString = format(new Date(), 'yyyy-MM-dd');

        const now = new Date();
        const currentHour = now.getHours();

        timeSlots.forEach(slot => {
            const slotHour = parseInt(slot.split(':')[0]);
            if (slotHour < currentHour) return;

            const availableVehiclesForSlot: Vehicle[] = [];

            vehicles.forEach(vehicle => {
                const isVehicleBookedInSlot = bookings.some(b => {
                    if (b.vehicleId !== vehicle.id || b.startDate !== todayString) {
                        return false;
                    }
                    try {
                        const bookingStartHour = parse(b.goingTime, 'HH:mm', new Date()).getHours();
                        const bookingEndHour = parse(b.comebackTime, 'HH:mm', new Date()).getHours();
                        const isBooked = b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting';
                        return isBooked && slotHour >= bookingStartHour && slotHour < bookingEndHour;
                    } catch {
                        return false;
                    }
                });
                
                if (!isVehicleBookedInSlot && vehicle.status !== 'Maintenance') {
                    availableVehiclesForSlot.push(vehicle);
                }
            });

            if (availableVehiclesForSlot.length > 0) {
                slots[slot] = availableVehiclesForSlot;
            }
        });
        return slots;
    }, [vehicles, bookings]);
  
    return (
        <div className="space-y-6">
            {Object.keys(availableSlots).length > 0 ? (
                Object.entries(availableSlots).map(([time, availableVehicles]) => (
                    <div key={time}>
                        <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                           <Clock className="w-5 h-5 text-primary" /> 
                           {format(parse(time, 'HH:mm', new Date()), 'h:mm a')}
                        </h2>
                        <Carousel
                            opts={{
                                align: "start",
                                dragFree: true,
                            }}
                            className="w-full"
                        >
                            <CarouselContent>
                                {availableVehicles.map((vehicle) => (
                                <CarouselItem key={vehicle.id} className="basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5">
                                   <Card className="overflow-hidden shadow-sm h-full flex flex-col">
                                        <CardHeader className="p-0">
                                            <div className="relative h-32 w-full">
                                                <Image
                                                    src={vehicle.imageUrl}
                                                    alt={vehicle.name}
                                                    fill
                                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                                    className="object-cover"
                                                />
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-3 flex-grow">
                                            <p className="font-semibold text-base truncate">{vehicle.name}</p>
                                            <p className="text-xs text-muted-foreground">{vehicle.licensePlate}</p>
                                            <div className="mt-2 flex items-center space-x-3 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-1">
                                                    <Car className="h-3 w-3" />
                                                    <span>{vehicle.type}</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Users className="h-3 w-3" />
                                                    <span>{vehicle.seats} Seats</span>
                                                </div>
                                            </div>
                                        </CardContent>
                                        <CardFooter className="p-3 pt-0">
                                            <Button 
                                                size="sm" 
                                                className="w-full"
                                                onClick={() => onBookNow(vehicle, time)}
                                            >
                                                Book Now <ArrowRight className="h-4 w-4 ml-2" />
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                </CarouselItem>
                                ))}
                            </CarouselContent>
                            <CarouselPrevious className="absolute left-2 top-1/2 -translate-y-1/2" />
                            <CarouselNext className="absolute right-2 top-1/2 -translate-y-1/2" />
                        </Carousel>
                    </div>
                ))
            ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center mt-8">
                    <h3 className="text-xl font-medium">No Available Slots Today</h3>
                    <p className="text-sm text-muted-foreground">All vehicles are booked for the remainder of the day, or there are no upcoming slots.</p>
                </div>
            )}
        </div>
    );
}
