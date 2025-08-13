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
};

const timeSlots = Array.from({ length: 24 }, (_, i) =>
  `${i.toString().padStart(2, "0")}:00`
);

export function VehicleTimeline({ vehicles }: VehicleTimelineProps) {
  const todayString = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const now = useMemo(() => new Date(), []);

  const [bookings, setBookings] = useState<Booking[]>([]);

  // Dialog state
  const [open, setOpen] = useState(false);
  const [formVehicle, setFormVehicle] = useState<Vehicle | null>(null);
  const [formStartTime, setFormStartTime] = useState("");
  const [formEndTime, setFormEndTime] = useState("");
  const [formDestination, setFormDestination] = useState("");
  const [formPurpose, setFormPurpose] = useState("");

  // Real-time listener
  useEffect(() => {
    const q = query(
      collection(db, "bookings"),
      where("startDate", "==", todayString)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: Booking[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Booking[];
      setBookings(data);
    });
    return unsubscribe;
  }, [todayString]);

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
    firestoreStatus: Vehicle["firestoreStatus"]
  ) => {
    if (isPastSlot && !booking) return "bg-muted/30 cursor-not-allowed";
    if (firestoreStatus === "Maintenance" && !booking)
      return "bg-destructive/10 cursor-not-allowed";

    if (booking) {
      switch (booking.status) {
        case "Approved":
          return "cursor-pointer bg-blue-300 hover:bg-blue-400";
        case "Ongoing":
          return "cursor-pointer bg-orange-300 hover:bg-orange-400";
        case "Requesting":
          return "cursor-pointer bg-yellow-300 hover:bg-yellow-400";
        default:
          return "bg-accent hover:bg-accent/80";
      }
    }
    return "cursor-pointer bg-green-100 hover:bg-green-200";
  };

  const handleOpenBookingForm = (vehicle: Vehicle, slot: string) => {
    setFormVehicle(vehicle);
    setFormStartTime(slot);
    setFormEndTime(
      `${(parseInt(slot) + 1).toString().padStart(2, "0")}:00`
    );
    setFormDestination("");
    setFormPurpose("");
    setOpen(true);
  };

  const handleSubmitBooking = async () => {
    if (!formVehicle) return;

    const newBooking: Omit<Booking, "id"> = {
      vehicleId: formVehicle.id,
      startDate: todayString,
      goingTime: formStartTime,
      comebackTime: formEndTime,
      status: "Requesting",
      purpose: formPurpose || "New booking",
      user: "Current User", // Replace with actual signed-in user
      toDestination: formDestination,
      createdAt: Timestamp.now(),
    };

    await addDoc(collection(db, "bookings"), newBooking);

    setOpen(false);
  };

  const gridTemplateColumns = `minmax(120px, 1.5fr) repeat(${timeSlots.length}, minmax(40px, 1fr))`;

  return (
    <>
      {/* Booking Form Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book Vehicle</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Vehicle</Label>
              <Input value={formVehicle?.name || ""} disabled />
            </div>
            <div>
              <Label>Start Time</Label>
              <Input
                type="time"
                value={formStartTime}
                onChange={(e) => setFormStartTime(e.target.value)}
              />
            </div>
            <div>
              <Label>End Time</Label>
              <Input
                type="time"
                value={formEndTime}
                onChange={(e) => setFormEndTime(e.target.value)}
              />
            </div>
            <div>
              <Label>Destination</Label>
              <Input
                value={formDestination}
                onChange={(e) => setFormDestination(e.target.value)}
              />
            </div>
            <div>
              <Label>Purpose</Label>
              <Input
                value={formPurpose}
                onChange={(e) => setFormPurpose(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSubmitBooking}>Submit Booking</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Timeline */}
      <ScrollArea className="w-full whitespace-nowrap rounded-lg border">
        <div className="relative p-2 sm:p-4 min-w-[800px]">
          {/* Time header row */}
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

          {/* Vehicles rows */}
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
                    vehicle.firestoreStatus === "Maintenance";

                  return (
                    <TooltipProvider key={slot} delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() =>
                              booking
                                ? console.log("Edit booking here")
                                : !isDisabled &&
                                  handleOpenBookingForm(vehicle, slot)
                            }
                            disabled={isPastSlot && !booking}
                            className={cn(
                              "h-full border-l border-r border-dashed min-h-8 w-full transition-colors",
                              getSlotClass(
                                booking,
                                isPastSlot,
                                vehicle.status,
                                vehicle.firestoreStatus
                              )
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
