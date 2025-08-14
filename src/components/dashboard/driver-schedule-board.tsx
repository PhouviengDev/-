
"use client"

import type { Driver, Booking } from "@/lib/types";
import { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { format, parse } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type DriverScheduleBoardProps = {
  drivers: Driver[];
  bookings: Booking[];
};

const timeSlots = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM to 11 PM (23:00)

const getStatusColor = (status: Booking["status"]) => {
  switch (status) {
    case "Ongoing":
      return "bg-orange-400 border-orange-500";
    case "Approved":
      return "bg-blue-400 border-blue-500";
    default:
      return "bg-gray-400 border-gray-500";
  }
};

const calculateBookingPosition = (booking: Booking) => {
    try {
        const startTime = parse(booking.goingTime, "HH:mm", new Date());
        const endTime = parse(booking.comebackTime, "HH:mm", new Date());

        const startHour = startTime.getHours() + startTime.getMinutes() / 60;
        const endHour = endTime.getHours() + endTime.getMinutes() / 60;

        const gridStartHour = 6; // Timeline starts at 6 AM
        
        const left = (startHour - gridStartHour) / (timeSlots.length);
        const width = (endHour - startHour) / (timeSlots.length);
        
        return {
            left: `${left * 100}%`,
            width: `${width * 100}%`,
        };
    } catch {
        return { left: '0%', width: '0%' };
    }
};

export function DriverScheduleBoard({ drivers, bookings }: DriverScheduleBoardProps) {
  const driverSchedules = useMemo(() => {
    const todayString = format(new Date(), "yyyy-MM-dd");
    return drivers.map((driver) => ({
      ...driver,
      bookings: bookings.filter(
        (b) => b.driver === driver.name && b.startDate === todayString
      ),
    }));
  }, [drivers, bookings]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Today's Schedule</CardTitle>
        <CardDescription>Real-time schedule of all driver assignments for today.</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="relative min-w-[1200px]">
            {/* Header */}
            <div className="grid grid-cols-[150px_repeat(18,1fr)] sticky top-0 bg-background z-10 border-b pb-2">
              <div className="text-sm font-semibold text-muted-foreground pl-2">Driver</div>
              {timeSlots.map((hour) => (
                <div key={hour} className="text-center text-xs text-muted-foreground">
                  {format(new Date(0, 0, 0, hour), "ha")}
                </div>
              ))}
            </div>

            {/* Body */}
            <div className="space-y-1 mt-2">
              {driverSchedules.map((driver) => (
                <div key={driver.id} className="grid grid-cols-[150px_1fr] items-center min-h-[60px]">
                  <div className="flex items-center gap-2 pl-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={driver.imageUrl} alt={driver.name} />
                      <AvatarFallback>{driver.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium truncate">{driver.name}</span>
                  </div>
                  <div className="relative h-full border-l">
                    {/* Time slot grid lines */}
                    <div className="absolute inset-0 grid grid-cols-18">
                      {timeSlots.map((_, index) => (
                        <div key={index} className="border-r border-dashed"></div>
                      ))}
                    </div>

                    {/* Bookings */}
                    <div className="relative h-full p-1">
                        {driver.bookings.map((booking) => {
                            const { left, width } = calculateBookingPosition(booking);
                            return (
                                <TooltipProvider key={booking.id} delayDuration={100}>
                                    <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div
                                            className={cn(
                                                "absolute h-12 rounded-lg text-white text-xs flex items-center px-2 overflow-hidden border-l-4",
                                                getStatusColor(booking.status)
                                            )}
                                            style={{ left, width }}
                                        >
                                           <p className="truncate font-medium">{booking.purpose}</p>
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="font-bold">{booking.status}: {booking.purpose}</p>
                                        <p>Time: {booking.goingTime} - {booking.comebackTime}</p>
                                        <p>Vehicle: {booking.vehicle}</p>
                                        <p>Destination: {booking.toDestination}</p>
                                        {booking.attendees && <p>With: {booking.attendees.join(', ')}</p>}
                                    </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )
                        })}
                    </div>

                  </div>
                </div>
              ))}
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
