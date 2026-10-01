

"use client"

import type { Driver, Booking, Vehicle } from "@/lib/types";
import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { format, parse, setHours, setMinutes, startOfDay, endOfDay, isWithinInterval as dateFnsIsWithinInterval, parseISO, isSameDay, isBefore, isAfter } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar as CalendarIcon, Clock, MapPin, Search, Star, Car, CheckCircle, Moon, Flag, Users } from "lucide-react";

type DriverScheduleBoardProps = {
  drivers: Driver[];
  bookings: Booking[];
  vehicles: Vehicle[];
};

const timeSlots = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM to 11 PM (23:00)

const getStatusInfo = (driver: Driver, allDriverBookings: Booking[]) => {
    const now = new Date();
    const isOngoing = allDriverBookings.some(b => b.status === "Ongoing");
    const hasApproved = allDriverBookings.some(b => b.status === "Approved");

    if (isOngoing) {
        const ongoingBooking = allDriverBookings.find(b => b.status === "Ongoing");
        const isMultiDay = ongoingBooking ? ongoingBooking.startDate !== ongoingBooking.endDate : false;
        const text = isMultiDay ? "ເດີນທາງຕ່າງແຂວງ" : "ກຳລັງເດີນທາງ";
        return { text, icon: Car, color: 'text-[#F4C66B]', bg: 'border border-[#F4C66B]/20 bg-[#F4C66B]/10' };
    }
    if (driver.status === 'Take leave') return { text: "ລາພັກ", icon: Moon, color: 'text-muted-foreground', bg: 'border border-white/10 bg-white/[0.05]' };
    if (driver.status === 'On trip province') return { text: "ເດີນທາງຕ່າງແຂວງ", icon: Car, color: 'text-[#9FB8FF]', bg: 'border border-[#9FB8FF]/20 bg-[#9FB8FF]/10' };
    if (hasApproved) return { text: "ມີຄິວ", icon: Car, color: 'text-primary', bg: 'border border-primary/20 bg-primary/10' };
    
    return { text: "ຫວ່າງ", icon: CheckCircle, color: 'text-[#55D8BA]', bg: 'border border-[#55D8BA]/20 bg-[#55D8BA]/10' };
}

const getBookingColor = (status: Booking["status"]) => {
  switch (status) {
    case "Ongoing":
      return "border-[#F4C66B]/25 bg-[#8f6829]/70 text-[#fff0cb]";
    case "Approved":
      return "border-primary/25 bg-[#286f7b]/70 text-[#d5ffff]";
    default:
      return "border-white/15 bg-[#45516b]/70 text-foreground";
  }
};

const calculateBookingPosition = (booking: Booking, today: Date) => {
    try {
        const todayStart = startOfDay(today);
        const todayEnd = endOfDay(today);

        const bookingStartDateTime = parseISO(`${booking.startDate}T${booking.goingTime}`);
        const bookingEndDateTime = parseISO(`${booking.endDate}T${booking.comebackTime}`);

        // Check if the booking interval is valid at all
        if (!dateFnsIsWithinInterval(today, { start: bookingStartDateTime, end: bookingEndDateTime }) && !isSameDay(today, bookingStartDateTime)) {
            return { left: '0%', width: '0%', visible: false };
        }

        const viewStartDateTime = isBefore(bookingStartDateTime, todayStart) ? todayStart : bookingStartDateTime;
        const viewEndDateTime = isAfter(bookingEndDateTime, todayEnd) ? todayEnd : bookingEndDateTime;
        
        const startHour = viewStartDateTime.getHours() + viewStartDateTime.getMinutes() / 60;
        const endHour = viewEndDateTime.getHours() + viewEndDateTime.getMinutes() / 60;
        
        const gridStartHour = 6;
        const totalGridHours = 18; // 6 AM to midnight (24:00 - 6:00)
        
        const left = ((startHour - gridStartHour) / totalGridHours) * 100;
        const width = ((endHour - startHour) / totalGridHours) * 100;
        
        return {
            left: `${Math.max(0, left)}%`,
            width: `${Math.min(100 - Math.max(0, left), width)}%`,
            visible: true
        };
    } catch {
        return { left: '0%', width: '0%', visible: false };
    }
};


const translateBookingStatus = (status: Booking['status']) => {
    switch (status) {
        case 'Approved': return 'ອະນຸມັດແລ້ວ';
        case 'Ongoing': return 'ກຳລັງເດີນທາງ';
        case 'Requesting': return 'ລໍຖ້າອະນຸມັດ';
        default: return status;
    }
}

export function DriverScheduleBoard({ drivers, bookings, vehicles }: DriverScheduleBoardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const today = useMemo(() => new Date(), []);
  
  const filteredDrivers = useMemo(() => {
    return drivers.filter(driver => 
      driver.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [drivers, searchTerm]);

  const driverSchedules = useMemo(() => {
    const schedules = filteredDrivers.map((driver) => ({
      ...driver,
      bookings: bookings.filter((b) => b.driver === driver.name && (b.status === "Approved" || b.status === "Ongoing")),
    }));

    const statusOrder: { [key: string]: number } = {
        "ຫວ່າງ": 1,
        "ມີຄິວ": 2,
        "ກຳລັງເດີນທາງ": 3,
        "ເດີນທາງຕ່າງແຂວງ": 4,
        "ລາພັກ": 5,
    };

    schedules.sort((a, b) => {
        const statusA = getStatusInfo(a, a.bookings).text;
        const statusB = getStatusInfo(b, b.bookings).text;

        const orderA = statusOrder[statusA] || 99;
        const orderB = statusOrder[statusB] || 99;

        if (orderA !== orderB) {
            return orderA - orderB;
        }

        const aTrips = a.bookings.length;
        const bTrips = b.bookings.length;
        if (aTrips !== bTrips) {
            return bTrips - aTrips;
        }

        return a.name.localeCompare(b.name);
    });
    
    return schedules;
  }, [filteredDrivers, bookings]);

  const getVehicleForBooking = (booking: Booking) => {
    return vehicles.find(v => v.id === booking.vehicleId);
  }

  return (
    <div className="glass-panel rounded-2xl border">
      <div className="p-4 md:p-6 border-b">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                  <h1 className="text-xl font-bold font-headline">ຕາຕະລາງປະຈຳວັນ</h1>
              </div>
          </div>
      </div>
      <CardContent className="p-0">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="relative min-w-[1700px] p-4 md:p-6">
            <div className="sticky top-0 z-10 grid grid-cols-[minmax(250px,auto)_repeat(18,1fr)] bg-[#13203a]/95 pb-2 backdrop-blur-xl">
              <div className="text-sm font-semibold text-muted-foreground pl-2">ໂຊເຟີ ({filteredDrivers.length})</div>
              {timeSlots.map((hour) => (
                <div key={hour} className="text-center text-xs text-muted-foreground border-l">
                  {format(setMinutes(setHours(new Date(), hour), 0), "ha")}
                </div>
              ))}
            </div>
            
            <div className="relative mt-2">
                <div className="absolute inset-0 grid grid-cols-[minmax(250px,auto)_1fr]">
                    <div></div>
                     <div className="grid grid-cols-18 h-full">
                        {timeSlots.map((_, index) => (
                        <div key={index} className="h-full border-r border-solid border-white/[0.07]"></div>
                        ))}
                    </div>
                </div>

                <div className="relative">
                {driverSchedules.map((driver, index) => {
                    const status = getStatusInfo(driver, driver.bookings);
                    const StatusIcon = status.icon;
                    return (
                        <div key={driver.id} className="my-1 grid min-h-[50px] grid-cols-[minmax(250px,auto)_1fr] items-center border-b border-white/[0.07] py-2 last:border-b-0">
                            <div className="flex items-center gap-3 pl-2 pr-2">
                                <div className="relative flex-shrink-0">
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={driver.imageUrl} alt={driver.name} />
                                        <AvatarFallback>{driver.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className={cn("absolute -bottom-1 -right-1 rounded-full p-0.5", status.bg)}>
                                        <StatusIcon className={cn("h-3.5 w-3.5", status.color)} />
                                    </div>
                                </div>
                                <div className="overflow-hidden flex-1">
                                    <p className="font-semibold text-sm whitespace-normal">{index + 1}. {driver.name}</p>
                                    <Badge variant="outline" className={cn(status.bg, status.color, 'border-none text-xs font-normal mt-1 whitespace-normal h-auto text-left')}>
                                        {status.text}
                                        {driver.bookings.length > 0 && <span className="ml-1.5 font-semibold">({driver.bookings.length} ຖ້ຽວ)</span>}
                                    </Badge>
                                </div>
                            </div>
                            <div className="relative h-full">
                                <div className="relative h-[50px] pr-1">
                                    {driver.bookings.length > 0 ? driver.bookings.map((booking) => {
                                        const { left, width, visible } = calculateBookingPosition(booking, today);
                                        const vehicle = getVehicleForBooking(booking);
                                        if (!visible) return null;
                                        return (
                                            <TooltipProvider key={booking.id} delayDuration={100}>
                                                <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <div
                                                        className={cn(
                                                            "absolute flex h-[calc(100%-4px)] flex-col justify-center overflow-hidden rounded-lg border px-2 text-xs shadow-[0_4px_12px_rgba(0,0,0,0.22),inset_0_1px_rgba(255,255,255,0.08)]",
                                                            getBookingColor(booking.status)
                                                        )}
                                                        style={{ left, width, top: '50%', transform: 'translateY(-50%)' }}
                                                    >
                                                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                                                            <Clock className="h-3 w-3 shrink-0" />
                                                            <span className="font-medium">{booking.goingTime}-{booking.comebackTime}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <MapPin className="h-3 w-3 shrink-0" />
                                                            <span className="whitespace-normal">{booking.toDestination}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <Flag className="h-3 w-3 shrink-0" />
                                                            <span className="whitespace-normal">{booking.purpose}</span>
                                                        </div>
                                                    </div>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <div className="space-y-1">
                                                        <p className="font-bold">{translateBookingStatus(booking.status)}: {booking.purpose}</p>
                                                        <p>ລົດ: {booking.vehicle} {vehicle ? `(${vehicle.licensePlate})` : ''}</p>
                                                        {booking.attendees && <p>ຜູ້ຮ່ວມເດີນທາງ: {booking.attendees.join(', ')}</p>}
                                                        <p>ວັນທີໄປ: {format(parseISO(booking.startDate), "dd/MM/yyyy")}</p>
                                                        <p>ວັນທີກັບ: {format(parseISO(booking.endDate), "dd/MM/yyyy")}</p>
                                                    </div>
                                                </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )
                                    }) : (
                                        <div className="h-full flex items-center justify-center">
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })}
                </div>
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </div>
  );
}
