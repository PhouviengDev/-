
"use client"

import type { Vehicle, Booking } from "@/lib/types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, parse, isAfter, set, getHours } from 'date-fns';
import { useMemo } from "react";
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

// Generate time slots for the whole day
const timeSlots = Array.from({ length: 24 }, (_, i) => {
  const hour = i.toString().padStart(2, '0');
  return `${hour}:00`;
});

export function VehicleTimeline({ vehicles, bookings, onBookNow, onEditBooking }: VehicleTimelineProps) {
    const todayString = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
    const now = useMemo(() => new Date(), []);
  
    const getBookingForSlot = (vehicleId: string, slot: string) => {
      const slotHour = parseInt(slot.split(':')[0]);
  
      return bookings.find(b => {
        if (b.vehicleId !== vehicleId) return false;
        
        const isToday = b.startDate === todayString;
        if (!isToday) return false;
  
        try {
          const bookingStartHour = getHours(parse(b.goingTime, 'HH:mm', new Date()));
          const bookingEndHour = getHours(parse(b.comebackTime, 'HH:mm', new Date()));
          const isBooked = b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting';
  
          return isBooked && slotHour >= bookingStartHour && slotHour < bookingEndHour;
        } catch (error) {
          console.error("Error parsing booking time", error);
          return false;
        }
      });
    };

    const getSlotClass = (booking: Booking | undefined, isPastSlot: boolean, vehicleStatus: Vehicle['status'], firestoreStatus: Vehicle['firestoreStatus']) => {
        if(isPastSlot && !booking) return "bg-muted/30 cursor-not-allowed";
        if(firestoreStatus === 'Maintenance' && !booking) return "bg-destructive/10 cursor-not-allowed";

        if(booking) {
            switch(booking.status) {
                case 'Approved': return 'cursor-pointer bg-blue-300 hover:bg-blue-400';
                case 'Ongoing': return 'cursor-pointer bg-orange-300 hover:bg-orange-400';
                case 'Requesting': return 'cursor-pointer bg-yellow-300 hover:bg-yellow-400';
                default: return 'bg-accent hover:bg-accent/80';
            }
        }
        return 'cursor-pointer bg-green-100 hover:bg-green-200';
    }
  
    const gridTemplateColumns = `minmax(120px, 1.5fr) repeat(${timeSlots.length}, minmax(40px, 1fr))`;
  
    return (
      <ScrollArea className="w-full whitespace-nowrap rounded-lg border">
          <div className="relative p-2 sm:p-4 min-w-[800px]">
          <div className="grid" style={{ gridTemplateColumns }}>
              <div className="font-semibold text-muted-foreground sticky left-0 z-10 bg-background text-xs sm:text-sm pr-2">Vehicle</div>
              {timeSlots.map(slot => (
              <div key={slot} className="text-center text-xs text-muted-foreground border-l">
                  {format(parse(slot, 'HH:mm', new Date()), 'ha')}
              </div>
              ))}
          </div>
          <div className="mt-2 space-y-2">
              {vehicles.map(vehicle => (
              <div key={vehicle.id} className="grid items-center" style={{ gridTemplateColumns }}>
                  <div className="overflow-hidden text-ellipsis sticky left-0 z-10 bg-background h-full flex items-center border-r pr-2">
                      <div className="py-1">
                          <div className="font-medium text-xs sm:text-sm whitespace-normal">{vehicle.name}</div>
                          <div className="text-xs text-muted-foreground">{vehicle.licensePlate}</div>
                      </div>
                  </div>
                  {timeSlots.map(slot => {
                    const booking = getBookingForSlot(vehicle.id, slot);
                    const isPastSlot = isAfter(now, set(now, { hours: getHours(parse(slot, 'HH:mm', new Date())) + 1 }));
                    const isDisabled = !!booking || isPastSlot || vehicle.firestoreStatus === 'Maintenance';
                    
                    return (
                        <TooltipProvider key={slot} delayDuration={100}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                            <button
                                onClick={() => {
                                  if (booking) {
                                    onEditBooking(booking, vehicle)
                                  } else if(!isDisabled) {
                                    onBookNow(vehicle, slot)
                                  }
                                }}
                                disabled={isPastSlot && !booking}
                                className={cn("h-full border-l border-r border-dashed min-h-8 w-full transition-colors",
                                  getSlotClass(booking, isPastSlot, vehicle.status, vehicle.firestoreStatus)
                                )}
                            ></button>
                            </TooltipTrigger>
                            <TooltipContent>
                            {booking ? (
                                <div className="space-y-1 text-sm">
                                    <p className="font-semibold">{booking.status}: {booking.purpose}</p>
                                    <p>User: {booking.user}</p>
                                    <p>Destination: {booking.toDestination}</p>
                                    <p>Time: {booking.goingTime} - {booking.comebackTime}</p>
                                    <Button size="xs" variant="outline" className="mt-2 w-full" onClick={() => onEditBooking(booking, vehicle)}>
                                        <Edit className="h-3 w-3 mr-1" />
                                        Edit Booking
                                    </Button>
                                </div>
                            ) : isPastSlot ? (
                                <p>Time slot has passed</p>
                            ) : vehicle.firestoreStatus === 'Maintenance' ? (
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
  
