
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
import { getBookingDisplayStatus, VEHICLE_STATUS_META } from "@/lib/vehicle-status";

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
        const isActiveToday = b.startDate <= todayString && b.endDate >= todayString;
        if (isActiveToday && (b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting')) {
            if (result[b.vehicleId]) {
                result[b.vehicleId].push(b);
            }
        }
    });
    return result;
}, [bookings, vehicles, todayString]);

  const getBookingForSlot = (vehicleId: string, slot: string) => {
    const slotDate = parse(slot, "HH:mm", new Date());

    return bookingsByVehicle[vehicleId]?.find((b) => {
      if (b.startDate < todayString && b.endDate > todayString) return true;

      try {
        const start = parse(b.goingTime, "HH:mm", new Date());
        const end = parse(b.comebackTime, "HH:mm", new Date());
        const adjustedEnd = set(end, { minutes: end.getMinutes() - 1 });

        if (b.startDate < todayString) return !isAfter(slotDate, adjustedEnd);
        if (b.endDate > todayString) return !isAfter(start, slotDate);

        return isWithinInterval(slotDate, { start, end: adjustedEnd });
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
    const baseClass = "h-full min-h-9 w-full border-r border-white/[0.16] transition-[background-color,box-shadow,filter] duration-150";

    if (vehicleStatus === "Maintenance" && !isPastSlot) {
        return cn(
          baseClass,
          "cursor-not-allowed shadow-[inset_0_2px_0_rgba(255,255,255,0.16),inset_0_-2px_0_rgba(0,0,0,0.16)]",
          VEHICLE_STATUS_META.Maintenance.timelineClass
        );
    }

    if (booking) {
        let bookingClass = "cursor-pointer shadow-[inset_0_2px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(0,0,0,0.16)] hover:brightness-110";
        const bookingStatus = getBookingDisplayStatus(booking);
        return cn(baseClass, bookingClass, VEHICLE_STATUS_META[bookingStatus].timelineClass);
    }
    
    if (isPastSlot || vehicleStatus === "Maintenance" || !canBookSlot) {
        let disabledClass = "cursor-not-allowed";
        if (isPastSlot) disabledClass += " bg-[#091426]/65";
        else disabledClass += " bg-[#40506c]";
        return cn(baseClass, disabledClass);
    }

    return cn(
      baseClass,
      "cursor-pointer shadow-[inset_0_1px_0_rgba(130,235,249,0.16)] hover:brightness-110 hover:shadow-[inset_0_0_0_1px_rgba(148,240,249,0.5)]",
      VEHICLE_STATUS_META.Available.timelineClass
    );
  };
  
  const gridTemplateColumns = `minmax(120px, 1.5fr) repeat(${timeSlots.length}, minmax(40px, 1fr))`;

  return (
    <>
      <ScrollArea className="w-full whitespace-nowrap rounded-xl border border-cyan-100/20 bg-[#0b192c]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_14px_34px_rgba(0,8,22,0.28)]">
        <div className="relative min-w-[800px] p-2 sm:p-4">
          <div className="grid overflow-hidden rounded-md border border-white/[0.1] bg-[#162844]" style={{ gridTemplateColumns }}>
            <div className="sticky left-0 z-20 border-r border-white/[0.16] bg-[#142742] px-2 py-1.5 text-xs font-semibold text-[#e4efff] shadow-[6px_0_14px_rgba(2,10,25,0.28)] backdrop-blur-lg sm:text-sm">
              ລົດ
            </div>
            {timeSlots.map((slot) => {
              const slotHour = getHours(parse(slot, "HH:mm", new Date()));
              const isCurrentHour = isClient && slotHour === new Date().getHours();
              return (
              <div
                key={slot}
                className={cn(
                  "border-l border-white/[0.1] px-1 py-1.5 text-center text-xs font-medium text-[#aebfda] odd:bg-white/[0.025]",
                  isCurrentHour && "bg-cyan-300/20 text-cyan-100 shadow-[inset_0_-2px_0_rgba(103,232,249,0.75)]"
                )}
              >
                {format(parse(slot, "HH:mm", new Date()), "ha")}
              </div>
              );
            })}
          </div>

          <div className="mt-1.5 space-y-1.5">
            {vehicles.map((vehicle, vehicleIndex) => (
              <div
                key={vehicle.id}
                className={cn(
                  "grid items-stretch overflow-hidden rounded-md border border-white/[0.09] shadow-[0_4px_12px_rgba(0,8,24,0.16)]",
                  vehicleIndex % 2 === 0 ? "bg-[#1b304f]" : "bg-[#172a47]"
                )}
                style={{ gridTemplateColumns }}
              >
                <div className="sticky left-0 z-10 flex h-full items-center overflow-hidden text-ellipsis border-r border-cyan-100/15 bg-[#13243d]/95 px-2 shadow-[6px_0_14px_rgba(2,10,25,0.25)] backdrop-blur-lg">
                  <div className="py-1.5">
                    <div className="whitespace-normal text-xs font-semibold text-[#f1f6ff] sm:text-sm">
                      {vehicle.name}
                    </div>
                    <div className="text-[11px] text-[#9fb4d3] sm:text-xs">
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
                  const bookingDisplayStatus = booking ? getBookingDisplayStatus(booking) : null;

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
                            aria-label={booking
                              ? `${vehicle.name}: ${VEHICLE_STATUS_META[bookingDisplayStatus!].label}, ${booking.goingTime} - ${booking.comebackTime}`
                              : `${vehicle.name}: ${format(parse(slot, "HH:mm", new Date()), "h:mm a")}`}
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
                                {VEHICLE_STATUS_META[bookingDisplayStatus!].label}: {booking.purpose}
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
