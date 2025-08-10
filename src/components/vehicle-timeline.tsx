
"use client"

import type { Vehicle, Booking } from "@/lib/types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, parse } from 'date-fns';
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Edit } from "lucide-react";
import { Button } from "./ui/button";

type VehicleTimelineProps = {
  vehicles: Vehicle[];
  bookings: Booking[];
  onBookNow: (vehicle: Vehicle, time: string) => void;
  onEditBooking: (booking: Booking, vehicle: Vehicle) => void;
};

// Generate time slots from 08:00 to 18:00
const timeSlots = Array.from({ length: 11 }, (_, i) => {
  const hour = (i + 8).toString().padStart(2, '0');
  return `${hour}:00`;
});

export function VehicleTimeline({ vehicles, bookings, onBookNow, onEditBooking }: VehicleTimelineProps) {
  
  const getBookingForSlot = (vehicleId: string, slot: string) => {
    const slotHour = parseInt(slot.split(':')[0]);
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayString = format(today, 'yyyy-MM-dd');

    return bookings.find(b => {
      if (b.vehicleId !== vehicleId) return false;
      
      const isToday = b.startDate === todayString;
      if (!isToday) return false;

      try {
        const bookingStartHour = parse(b.goingTime, 'HH:mm', new Date()).getHours();
        const bookingEndHour = parse(b.comebackTime, 'HH:mm', new Date()).getHours();
        const isBooked = b.status === 'Approved' || b.status === 'Ongoing';

        return isBooked && slotHour >= bookingStartHour && slotHour < bookingEndHour;
      } catch (error) {
        console.error("Error parsing booking time", error);
        return false;
      }
    });
  };

  const gridTemplateColumns = `minmax(100px, 1.5fr) repeat(${timeSlots.length}, minmax(40px, 1fr))`;

  return (
    <ScrollArea className="w-full whitespace-nowrap rounded-lg border">
        <div className="relative p-2 sm:p-4">
        <div className="grid" style={{ gridTemplateColumns }}>
            <div className="font-semibold text-muted-foreground sticky left-0 z-10 bg-background text-xs sm:text-sm">Vehicle</div>
            {timeSlots.map(slot => (
            <div key={slot} className="text-center text-xs text-muted-foreground">
                {slot.split(':')[0]}
            </div>
            ))}
        </div>
        <div className="mt-2 space-y-2">
            {vehicles.map(vehicle => (
            <div key={vehicle.id} className="grid items-center" style={{ gridTemplateColumns }}>
                <div className="overflow-hidden text-ellipsis whitespace-nowrap sticky left-0 z-10 bg-background h-full flex items-center border-r pr-2">
                    <div className="py-1">
                        <div className="font-medium text-xs sm:text-sm">{vehicle.name}</div>
                        <div className="text-xs text-muted-foreground">{vehicle.licensePlate}</div>
                    </div>
                </div>
                {timeSlots.map(slot => {
                const booking = getBookingForSlot(vehicle.id, slot);
                return (
                    <TooltipProvider key={slot} delayDuration={100}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                        <div
                            onClick={() => {
                              if (booking) {
                                onEditBooking(booking, vehicle)
                              } else {
                                onBookNow(vehicle, slot)
                              }
                            }}
                            className={cn("h-full border-l border-r border-dashed min-h-8",
                              booking ? 'cursor-pointer bg-accent hover:bg-accent/80' : 'cursor-pointer bg-green-100 hover:bg-green-200'
                            )}
                        ></div>
                        </TooltipTrigger>
                        <TooltipContent>
                        {booking ? (
                            <div className="space-y-1">
                                <p className="font-semibold">Booked by {booking.user}</p>
                                <p>Purpose: {booking.purpose}</p>
                                <p>Time: {booking.goingTime} - {booking.comebackTime}</p>
                                <Button size="xs" variant="outline" className="mt-2 w-full" onClick={() => onEditBooking(booking, vehicle)}>
                                    <Edit className="h-3 w-3 mr-1" />
                                    Edit Booking
                                </Button>
                            </div>
                        ) : (
                            <p>Click to book at {slot}</p>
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
