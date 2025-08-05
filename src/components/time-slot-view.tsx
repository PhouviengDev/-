
"use client"

import type { Vehicle, Booking } from "@/lib/types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, parse, isAfter, set } from 'date-fns';
import { useMemo } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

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
    const todayString = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
    const now = useMemo(() => new Date(), []);

    const bookingsByVehicle: Record<string, Booking[]> = useMemo(() => {
        const result: Record<string, Booking[]> = {};
        vehicles.forEach(v => result[v.id] = []);
        bookings.forEach(b => {
            if (b.startDate === todayString && (b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting')) {
                if (result[b.vehicleId]) {
                    result[b.vehicleId].push(b);
                }
            }
        });
        return result;
    }, [bookings, vehicles, todayString]);

    const getBookingForSlot = (vehicleId: string, slot: string) => {
        const slotHour = parseInt(slot.split(':')[0]);
        const vehicleBookings = bookingsByVehicle[vehicleId] || [];

        return vehicleBookings.find(b => {
            try {
                const bookingStartHour = parse(b.goingTime, 'HH:mm', new Date()).getHours();
                const bookingEndHour = parse(b.comebackTime, 'HH:mm', new Date()).getHours();
                return slotHour >= bookingStartHour && slotHour < bookingEndHour;
            } catch {
                return false;
            }
        });
    };

    return (
        <ScrollArea className="w-full whitespace-nowrap rounded-lg border">
            <div className="relative p-4 min-w-[700px]">
                <div className="grid" style={{ gridTemplateColumns: 'minmax(120px, 1.5fr) repeat(24, minmax(60px, 1fr))' }}>
                    <div className="font-semibold text-muted-foreground sticky left-0 z-10 bg-background">Vehicle</div>
                    {timeSlots.map(slot => (
                        <div key={slot} className="text-center text-xs text-muted-foreground border-l">
                            {format(parse(slot, 'HH:mm', new Date()), 'ha')}
                        </div>
                    ))}
                </div>
                <div className="mt-2 space-y-2">
                    {vehicles.map(vehicle => (
                        <div key={vehicle.id} className="grid items-center" style={{ gridTemplateColumns: 'minmax(120px, 1.5fr) repeat(24, minmax(60px, 1fr))' }}>
                            <div className="overflow-hidden text-ellipsis whitespace-nowrap sticky left-0 z-10 bg-background h-full flex items-center border-r pr-2">
                                <div className="py-1">
                                    <div className="font-medium">{vehicle.name}</div>
                                    <div className="text-xs text-muted-foreground">{vehicle.licensePlate}</div>
                                </div>
                            </div>
                            {timeSlots.map(slot => {
                                const booking = getBookingForSlot(vehicle.id, slot);
                                const isPastSlot = isAfter(now, set(new Date(), { hours: parseInt(slot.split(':')[0]) + 1 }));

                                const isDisabled = !!booking || isPastSlot || vehicle.status === 'Maintenance';

                                return (
                                    <TooltipProvider key={slot} delayDuration={100}>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button
                                                    onClick={() => !isDisabled && onBookNow(vehicle, slot)}
                                                    disabled={isDisabled}
                                                    className={cn("h-full border-l min-h-12 w-full transition-colors",
                                                        booking && "bg-accent/80 hover:bg-accent",
                                                        isPastSlot && !booking && "bg-muted/30",
                                                        !isDisabled && "bg-green-100/60 hover:bg-green-200/80 cursor-pointer",
                                                        vehicle.status === 'Maintenance' && 'bg-destructive/10 cursor-not-allowed'
                                                    )}
                                                ></button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                {booking ? (
                                                    <div className="space-y-1 text-sm">
                                                        <p className="font-semibold">Booked for: {booking.purpose}</p>
                                                        <p>By: {booking.user}</p>
                                                        <p>Time: {booking.goingTime} - {booking.comebackTime}</p>
                                                    </div>
                                                ) : isPastSlot ? (
                                                    <p>Time slot has passed</p>
                                                ) : vehicle.status === 'Maintenance' ? (
                                                     <p>Vehicle is under maintenance</p>
                                                ) : (
                                                    <p>Click to book at {format(parse(slot, 'HH:mm', new Date()), 'h:mm a')}</p>
                                                )}
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                );
                            })}
                        </div>
                    ))}
                </div>
            </div>
            <ScrollBar orientation="horizontal" />
        </ScrollArea>
    );
}
