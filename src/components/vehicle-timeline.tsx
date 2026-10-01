
"use client";

import type { Vehicle, Booking, User } from "@/lib/types";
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
  parseISO,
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
  user: User | null;
};

const timeSlots = Array.from({ length: 24 }, (_, i) =>
  `${i.toString().padStart(2, "0")}:00`
);

export function VehicleTimeline({ vehicles, bookings, onBookNow, onEditBooking, canBook, user }: VehicleTimelineProps) {
  const todayString = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);
  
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
    canBookSlot: boolean
  ) => {
    const baseClass = "h-full border-l border-r border-dashed min-h-8 w-full transition-colors";

    if (booking) {
        let bookingClass = "cursor-pointer";
        switch (booking.status) {
            case "Approved": bookingClass += " border-chart-3/25 bg-chart-3/15 text-chart-3 hover:bg-chart-3/20"; break;
            case "Ongoing": bookingClass += " border-chart-2/25 bg-chart-2/15 text-chart-2 hover:bg-chart-2/20"; break;
            case "Requesting": bookingClass += " border-chart-4/25 bg-chart-4/15 text-chart-4 hover:bg-chart-4/20"; break;
            default: bookingClass += " border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"; break;
        }
        return cn(baseClass, bookingClass);
    }
    
    if (isPastSlot || vehicleStatus === "Maintenance" || !canBookSlot) {
        let disabledClass = "cursor-not-allowed";
        if (isPastSlot) disabledClass += " bg-muted/30";
        else if (vehicleStatus === "Maintenance") disabledClass += " bg-destructive/10";
        else disabledClass += " bg-muted/50";
        return cn(baseClass, disabledClass);
    }

    return cn(baseClass, "cursor-pointer bg-primary/10 hover:bg-primary/20");
  };
  
  const gridTemplateColumns = `minmax(120px, 1.5fr) repeat(${timeSlots.length}, minmax(40px, 1fr))`;

  return (
    <>
      <ScrollArea className="glass-card w-full whitespace-nowrap rounded-xl border">
        <div className="relative p-2 sm:p-4 min-w-[800px]">
          <div className="grid" style={{ gridTemplateColumns }}>
            <div className="sticky left-0 z-10 bg-[#101c33]/95 pr-2 text-xs font-semibold text-muted-foreground backdrop-blur-lg sm:text-sm">
              ລົດ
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
                <div className="sticky left-0 z-10 flex h-full items-center overflow-hidden text-ellipsis border-r bg-[#101c33]/95 pr-2 backdrop-blur-lg">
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
                  const now = new Date();
                  const isPastSlot =
                    isClient &&
                    isAfter(now, set(now, { hours: slotHour + 1, minutes: 0 }));
                  const isOwner = user && booking && user.displayName === booking.user;
                  const canEdit = booking && isOwner;

                  const isDisabled =
                    (!!booking && !canEdit) ||
                    isPastSlot ||
                    vehicle.status === "Maintenance" ||
                    (!canBook && !canEdit);

                  return (
                    <TooltipProvider key={slot} delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                           onClick={() => {
                                if (canEdit) {
                                    onEditBooking(booking, vehicle);
                                } else if (!isDisabled) {
                                    onBookNow(vehicle, slot);
                                }
                           }}
                           disabled={isDisabled}
                            className={getSlotClass(
                                booking,
                                isPastSlot,
                                vehicle.status,
                                canBook && !isDisabled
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
                              <p>ວັນທີໄປ: {format(parseISO(booking.startDate), "dd/MM/yyyy")}</p>
                              <p>ວັນທີກັບ: {format(parseISO(booking.endDate), "dd/MM/yyyy")}</p>
                              {!isOwner && <p className="text-destructive font-bold">You can't edit this booking.</p>}
                            </div>
                          ) : isPastSlot ? (
                            <p>Time slot has passed</p>
                          ) : vehicle.status === "Maintenance" ? (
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
