
"use client";

import type { Vehicle, Booking } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  format,
  parse,
  isAfter,
  set,
  getHours,
  isWithinInterval,
} from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type VehicleTimelineProps = {
  vehicles: Vehicle[];
  bookings: Booking[];
  onBookNow: (vehicle: Vehicle, time: string) => void;
  onEditBooking: (booking: Booking, vehicle: Vehicle) => void;
  canBook: boolean;
};

const timeSlots = Array.from({ length: 24 }, (_, i) =>
  `${i.toString().padStart(2, "0")}:00`
);

export function VehicleTimeline({ vehicles, bookings, onBookNow, onEditBooking, canBook }: VehicleTimelineProps) {
  const todayString = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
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
    const slotDate = parse(slot, "HH:mm", new Date());

    return bookings.find((b) => {
      if (b.vehicleId !== vehicleId) return false;

      try {
        const start = parse(b.goingTime, "HH:mm", new Date());
        const end = parse(b.comebackTime, "HH:mm", new Date());

        const isBooked =
          b.status === "Approved" ||
          b.status === "Ongoing" ||
          b.status === "Requesting";

        return (
          isBooked &&
          isWithinInterval(slotDate, {
            start,
            end: set(end, { minutes: end.getMinutes() - 1 }),
          })
        );
      } catch {
        return false;
      }
    });
  };

  const getSlotClass = (
    booking: Booking | undefined,
    isPastSlot: boolean,
    vehicleStatus: Vehicle["status"],
    firestoreStatus: Vehicle["firestoreStatus"],
    canBookSlot: boolean
  ) => {
    const baseClass = "h-full border-l border-r border-dashed min-h-8 w-full transition-colors";

    if (booking) {
        let bookingClass = "cursor-pointer";
        switch (booking.status) {
            case "Approved": bookingClass += " bg-blue-300 hover:bg-blue-400"; break;
            case "Ongoing": bookingClass += " bg-orange-300 hover:bg-orange-400"; break;
            case "Requesting": bookingClass += " bg-yellow-300 hover:bg-yellow-400"; break;
            default: bookingClass += " bg-accent hover:bg-accent/80"; break;
        }
        return cn(baseClass, bookingClass);
    }
    
    if (isPastSlot || firestoreStatus === "Maintenance" || !canBookSlot) {
        let disabledClass = "cursor-not-allowed";
        if (isPastSlot) disabledClass += " bg-muted/30";
        else if (firestoreStatus === "Maintenance") disabledClass += " bg-destructive/10";
        else disabledClass += " bg-muted/50";
        return cn(baseClass, disabledClass);
    }

    return cn(baseClass, "cursor-pointer bg-green-100 hover:bg-green-200");
  };
  
  const gridTemplateColumns = `minmax(120px, 1.5fr) repeat(${timeSlots.length}, minmax(40px, 1fr))`;

  return (
    <>
      <ScrollArea className="w-full whitespace-nowrap rounded-lg border">
        <div className="relative p-2 sm:p-4 min-w-[800px]">
          <div className="grid" style={{ gridTemplateColumns }}>
            <div className="font-semibold text-muted-foreground sticky left-0 z-10 bg-background text-xs sm:text-sm pr-2">
              Vehicle
            </div>
            {timeSlots.map((slot) => (
              <div
                key={slot}
                className="text-center text-xs text-muted-foreground border-l"
              >
                {format(parse(slot, "HH:mm", new Date()), "ha")}
              </div>
            ))}
          </div>

          <div className="mt-2 space-y-2">
            {vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="grid items-center"
                style={{ gridTemplateColumns }}
              >
                <div className="overflow-hidden text-ellipsis sticky left-0 z-10 bg-background h-full flex items-center border-r pr-2">
                  <div className="py-1">
                    <div className="font-medium text-xs sm:text-sm whitespace-normal">
                      {vehicle.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {vehicle.licensePlate}
                    </div>
                  </div>
                </div>

                {timeSlots.map((slot) => {
                  const booking = getBookingForSlot(vehicle.id, slot);
                  const slotHour = getHours(parse(slot, "HH:mm", new Date()));
                  const isPastSlot = isAfter(
                    now,
                    set(now, { hours: slotHour + 1, minutes: 0 })
                  );
                  const isDisabled =
                    !!booking ||
                    isPastSlot ||
                    vehicle.firestoreStatus === "Maintenance" ||
                    !canBook;

                  return (
                    <TooltipProvider key={slot} delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                           onClick={() => {
                                if (booking) {
                                    onEditBooking(booking, vehicle);
                                } else if (!isDisabled) {
                                    onBookNow(vehicle, slot);
                                }
                           }}
                           disabled={isPastSlot && !booking || !canBook && !booking}
                            className={getSlotClass(
                                booking,
                                isPastSlot,
                                vehicle.status,
                                vehicle.firestoreStatus,
                                canBook
                            )}
                          ></button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {booking ? (
                            <div className="space-y-1 text-sm">
                              <p className="font-semibold">
                                {booking.status}: {booking.purpose}
                              </p>
                              <p>User: {booking.user}</p>
                              <p>Destination: {booking.toDestination}</p>
                              <p>
                                Time: {booking.goingTime} - {booking.comebackTime}
                              </p>
                            </div>
                          ) : isPastSlot ? (
                            <p>Time slot has passed</p>
                          ) : vehicle.firestoreStatus === "Maintenance" ? (
                            <p>Vehicle is under maintenance</p>
                          ) : !canBook ? (
                            <p>You do not have permission to book</p>
                          ) : (
                            <p>
                              Click to book at{" "}
                              {format(parse(slot, "HH:mm", new Date()), "h:mm a")}
                            </p>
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
    </>
  );
}
