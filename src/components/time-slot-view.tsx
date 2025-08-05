
"use client"

import type { Vehicle, Booking } from "@/lib/types";
import { format, parse, set } from 'date-fns';
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Car } from "lucide-react";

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

        timeSlots.forEach(slot => {
            const availableVehiclesForSlot: Vehicle[] = [];

            vehicles.forEach(vehicle => {
                const isVehicleBookedInSlot = bookings.some(b => {
                    if (b.vehicleId !== vehicle.id || b.startDate !== todayString) {
                        return false;
                    }
                    try {
                        const bookingStartHour = parse(b.goingTime, 'HH:mm', new Date()).getHours();
                        const bookingEndHour = parse(b.comebackTime, 'HH:mm', new Date()).getHours();
                        const slotHour = parseInt(slot.split(':')[0]);
                        const isBooked = b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting';
                        return isBooked && slotHour >= bookingStartHour && slotHour < bookingEndHour;
                    } catch {
                        return false;
                    }
                });
                
                if (!isVehicleBookedInSlot) {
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
        <div className="space-y-4">
            {Object.keys(availableSlots).length > 0 ? (
                Object.entries(availableSlots).map(([time, availableVehicles]) => (
                    <Card key={time}>
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold">{format(parse(time, 'HH:mm', new Date()), 'h:mm a')}</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {availableVehicles.map(vehicle => (
                                <Button 
                                    key={vehicle.id} 
                                    variant="outline" 
                                    className="h-auto flex flex-col items-start p-3 space-y-1"
                                    onClick={() => onBookNow(vehicle, time)}
                                >
                                    <div className="flex items-center gap-2">
                                        <Car className="h-4 w-4" />
                                        <p className="font-semibold">{vehicle.name}</p>
                                    </div>
                                    <p className="text-sm text-muted-foreground">{vehicle.licensePlate}</p>
                                    <p className="text-xs text-muted-foreground">{vehicle.type} - {vehicle.seats} seats</p>
                                </Button>
                            ))}
                        </CardContent>
                    </Card>
                ))
            ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                    <h3 className="text-xl font-medium">No Available Slots</h3>
                    <p className="text-sm text-muted-foreground">There are no available time slots for today.</p>
                </div>
            )}
        </div>
    );
}
