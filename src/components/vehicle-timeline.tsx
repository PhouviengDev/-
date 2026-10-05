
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
  addHours,
  getHours,
  parseISO,
  isSameDay,
} from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  getBookingDisplayStatus,
  getTimelineBookingForHour,
  VEHICLE_STATUS_META,
  type VehicleDisplayStatus,
} from "@/lib/vehicle-status";

type VehicleTimelineProps = {
  vehicles: Vehicle[];
  bookings: Booking[];
  selectedDate: Date;
  onBookNow: (vehicle: Vehicle, time: string, date: Date) => void;
  onEditBooking: (booking: Booking, vehicle: Vehicle) => void;
  canBook: boolean;
  user: User | null;
  statusFilter?: VehicleDisplayStatus | null;
};

const timeSlots = Array.from({ length: 24 }, (_, i) =>
  `${i.toString().padStart(2, "0")}:00`
);

export function VehicleTimeline({ vehicles, bookings, selectedDate, onBookNow, onEditBooking, canBook, user, statusFilter }: VehicleTimelineProps) {
  const selectedDateString = useMemo(() => format(selectedDate, "yyyy-MM-dd"), [selectedDate]);
  const isSelectedDateToday = isSameDay(selectedDate, new Date());
  const [isClient, setIsClient] = useState(false);
  const [usesTouchDetails, setUsesTouchDetails] = useState(false);
  const [selectedBookingDetails, setSelectedBookingDetails] = useState<{
    booking: Booking;
    vehicle: Vehicle;
  } | null>(null);

  useEffect(() => {
    setIsClient(true);

    const touchQuery = window.matchMedia(
      "(hover: none), (pointer: coarse), (max-width: 1024px)"
    );
    const updateTouchDetails = () => setUsesTouchDetails(touchQuery.matches);

    updateTouchDetails();
    touchQuery.addEventListener?.("change", updateTouchDetails);
    return () => touchQuery.removeEventListener?.("change", updateTouchDetails);
  }, []);
  
  const bookingsByVehicle: Record<string, Booking[]> = useMemo(() => {
    const result: Record<string, Booking[]> = {};
    vehicles.forEach(v => result[v.id] = []);
    bookings.forEach(b => {
        const isActiveOnSelectedDate = b.startDate <= selectedDateString && b.endDate >= selectedDateString;
        if (isActiveOnSelectedDate && (b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting')) {
            if (result[b.vehicleId]) {
                result[b.vehicleId].push(b);
            }
        }
    });
    return result;
}, [bookings, vehicles, selectedDateString]);

  const getBookingForSlot = (vehicleId: string, slot: string) => {
    const hour = Number(slot.slice(0, 2));
    return getTimelineBookingForHour(
      bookingsByVehicle[vehicleId] ?? [],
      selectedDateString,
      hour,
      statusFilter
    );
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
        const bookingStatus = getBookingDisplayStatus(booking);
        const hasBookingStatusFilter = statusFilter
          && statusFilter !== "Available"
          && statusFilter !== "Maintenance";

        if (hasBookingStatusFilter && bookingStatus !== statusFilter) {
          return cn(
            baseClass,
            "cursor-not-allowed bg-[#17253b]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
          );
        }

        const bookingClass = "cursor-pointer shadow-[inset_0_2px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(0,0,0,0.16)] hover:brightness-110";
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
          <div className="grid rounded-md border border-white/[0.1] bg-[#162844]" style={{ gridTemplateColumns }}>
            <div className="sticky left-0 z-30 rounded-l-md border-r border-white/[0.16] bg-[#142742] px-2 py-1.5 text-xs font-semibold text-[#e4efff] shadow-[6px_0_14px_rgba(2,10,25,0.38)] sm:text-sm">
              ລົດ
            </div>
            {timeSlots.map((slot) => {
              const slotHour = getHours(parse(slot, "HH:mm", new Date()));
              const isCurrentHour = isClient && isSelectedDateToday && slotHour === new Date().getHours();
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
                  "grid items-stretch rounded-md border border-white/[0.09] shadow-[0_4px_12px_rgba(0,8,24,0.16)]",
                  vehicleIndex % 2 === 0 ? "bg-[#1b304f]" : "bg-[#172a47]"
                )}
                style={{ gridTemplateColumns }}
              >
                <div className="sticky left-0 z-20 flex h-full items-center overflow-hidden text-ellipsis rounded-l-md border-r border-cyan-100/15 bg-[#13243d] px-2 shadow-[6px_0_14px_rgba(2,10,25,0.38)]">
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
                  const now = new Date();
                  const slotEnd = addHours(
                    parse(`${selectedDateString} ${slot}`, "yyyy-MM-dd HH:mm", new Date()),
                    1
                  );
                  const isPastSlot = isClient && isAfter(now, slotEnd);
                  const isOwner = Boolean(
                    user
                    && booking
                    && (booking.userId === user.uid || user.displayName === booking.user)
                  );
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
                                if (booking && usesTouchDetails) {
                                    setSelectedBookingDetails({ booking, vehicle });
                                    return;
                                }
                                if (canEdit) {
                                    onEditBooking(booking, vehicle);
                                } else if (!isDisabled) {
                                    onBookNow(vehicle, slot, selectedDate);
                                }
                           }}
                            disabled={isDisabled && !(usesTouchDetails && booking)}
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

      <Dialog
        open={Boolean(selectedBookingDetails)}
        onOpenChange={(open) => {
          if (!open) setSelectedBookingDetails(null);
        }}
      >
        {selectedBookingDetails && (() => {
          const { booking, vehicle } = selectedBookingDetails;
          const bookingStatus = getBookingDisplayStatus(booking);
          const isOwner = Boolean(
            user && (booking.userId === user.uid || user.displayName === booking.user)
          );

          return (
            <DialogContent className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto sm:max-w-md">
              <DialogHeader className="pr-7 text-left">
                <DialogTitle className="leading-snug">
                  {vehicle.name} <span className="text-sm font-medium text-muted-foreground">{vehicle.licensePlate}</span>
                </DialogTitle>
                <DialogDescription>
                  Booking details for the selected timeslot.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 rounded-xl border border-white/[0.12] bg-[#14243d]/70 p-4 text-sm">
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.1] pb-3">
                  <span className="text-muted-foreground">Status</span>
                  <span className="text-right font-semibold text-foreground">
                    {VEHICLE_STATUS_META[bookingStatus].label}
                  </span>
                </div>
                <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5">
                  <span className="text-muted-foreground">User</span>
                  <span className="min-w-0 break-words font-medium text-foreground">{booking.user}</span>

                  <span className="text-muted-foreground">Destination</span>
                  <span className="min-w-0 break-words font-medium text-foreground">{booking.toDestination}</span>

                  <span className="text-muted-foreground">Purpose</span>
                  <span className="min-w-0 break-words font-medium text-foreground">{booking.purpose}</span>

                  <span className="text-muted-foreground">Time</span>
                  <span className="font-medium text-foreground">{booking.goingTime} - {booking.comebackTime}</span>

                  <span className="text-muted-foreground">Start date</span>
                  <span className="font-medium text-foreground">{format(parseISO(booking.startDate), "dd/MM/yyyy")}</span>

                  <span className="text-muted-foreground">Return date</span>
                  <span className="font-medium text-foreground">{format(parseISO(booking.endDate), "dd/MM/yyyy")}</span>
                </div>

                {!isOwner && (
                  <p className="border-t border-white/[0.1] pt-3 text-xs font-semibold text-destructive">
                    You can view this booking, but only its owner can edit it.
                  </p>
                )}
              </div>

              <DialogFooter className="gap-2 sm:space-x-0">
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="w-full sm:w-auto">
                    Close
                  </Button>
                </DialogClose>
                {isOwner && (
                  <Button
                    type="button"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      setSelectedBookingDetails(null);
                      onEditBooking(booking, vehicle);
                    }}
                  >
                    Edit Booking
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          );
        })()}
      </Dialog>
    </>
  );
}
