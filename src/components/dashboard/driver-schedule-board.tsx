

"use client"

import type { Driver, Booking } from "@/lib/types";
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
import { format, parse, setHours, setMinutes } from "date-fns";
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
};

const timeSlots = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM to 11 PM (23:00)

const getStatusInfo = (driver: Driver, bookingsForDriverToday: Booking[]) => {
    const ongoingBooking = bookingsForDriverToday.find(b => b.status === "Ongoing");
    const hasApproved = bookingsForDriverToday.some(b => b.status === "Approved");

    if (ongoingBooking) {
        const isMultiDay = ongoingBooking.startDate !== ongoingBooking.endDate;
        const text = isMultiDay ? "ກຳລັງເດີນທາງ ຕ່າງແຂວງ" : "ກຳລັງເດີນທາງ";
        return { text, icon: Car, color: 'text-white', bg: 'bg-orange-500' };
    }
    if (driver.status === 'Take leave') return { text: "ລາພັກ", icon: Moon, color: 'text-gray-500', bg: 'bg-gray-100' };
    if (hasApproved) return { text: "ມີຄິວ", icon: Car, color: 'text-white', bg: 'bg-blue-500' };
    return { text: "ຫວ່າງ", icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' };
}

const getBookingColor = (status: Booking["status"]) => {
  switch (status) {
    case "Ongoing":
      return "bg-orange-500 border-orange-600 text-white";
    case "Approved":
      return "bg-blue-500 border-blue-600 text-white";
    default:
      return "bg-gray-500 border-gray-600 text-white";
  }
};

const calculateBookingPosition = (booking: Booking) => {
    try {
        const startTime = parse(booking.goingTime, "HH:mm", new Date());
        const endTime = parse(booking.comebackTime, "HH:mm", new Date());

        const startHour = startTime.getHours() + startTime.getMinutes() / 60;
        const endHour = endTime.getHours() + endTime.getMinutes() / 60;

        const gridStartHour = 6;
        const totalGridHours = 18;
        
        const left = ((startHour - gridStartHour) / totalGridHours) * 100;
        const width = ((endHour - startHour) / totalGridHours) * 100;
        
        return {
            left: `${Math.max(0, left)}%`,
            width: `${Math.min(100 - left, width)}%`,
        };
    } catch {
        return { left: '0%', width: '0%' };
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

export function DriverScheduleBoard({ drivers, bookings }: DriverScheduleBoardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const todayString = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  const filteredDrivers = useMemo(() => {
    return drivers.filter(driver => 
      driver.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [drivers, searchTerm]);

  const driverSchedules = useMemo(() => {
    return filteredDrivers.map((driver) => ({
      ...driver,
      bookings: bookings.filter(
        (b) => b.driver === driver.name && b.startDate === todayString
      ),
    }));
  }, [filteredDrivers, bookings, todayString]);

  return (
    <div className="bg-card rounded-xl border shadow-sm">
      <div className="p-4 md:p-6 border-b">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                  <h1 className="text-2xl font-bold font-headline">ຕາຕະລາງປະຈຳວັນ</h1>
                  <p className="text-muted-foreground">ການມອບໝາຍວຽກ ແລະ ການຈັດການຖ້ຽວ</p>
              </div>
          </div>
          <div className="mt-4 flex flex-col md:flex-row md:items-center gap-4">
              <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                      placeholder="ຄົ້ນຫາໂຊເຟີ..." 
                      className="pl-10"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </div>
          </div>
      </div>
      <CardContent className="p-0">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="relative min-w-[2400px] p-4 md:p-6">
            <div className="grid grid-cols-[200px_repeat(18,1fr)] sticky top-0 bg-card z-10 pb-2">
              <div className="text-sm font-semibold text-muted-foreground pl-2">ໂຊເຟີ ({filteredDrivers.length})</div>
              {timeSlots.map((hour) => (
                <div key={hour} className="text-center text-xs text-muted-foreground border-l">
                  {format(setMinutes(setHours(new Date(), hour), 0), "ha")}
                </div>
              ))}
            </div>
            
            <div className="relative mt-2">
                <div className="absolute inset-0 grid grid-cols-[200px_1fr]">
                    <div></div>
                     <div className="grid grid-cols-18 h-full">
                        {timeSlots.map((_, index) => (
                        <div key={index} className="border-r h-full border-solid border-gray-200 dark:border-gray-700"></div>
                        ))}
                    </div>
                </div>

                <div className="space-y-0.5 relative">
                {driverSchedules.map((driver, index) => {
                    const status = getStatusInfo(driver, driver.bookings);
                    const StatusIcon = status.icon;
                    return (
                        <div key={driver.id} className="grid grid-cols-[200px_1fr] items-center min-h-[60px] border-t first:border-t-0">
                            <div className="flex items-center gap-3 pl-2">
                                <div className="relative flex-shrink-0">
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={driver.imageUrl} alt={driver.name} />
                                        <AvatarFallback>{driver.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className={cn("absolute -bottom-1 -right-1 rounded-full p-0.5", status.bg)}>
                                        <StatusIcon className={cn("h-3.5 w-3.5", status.color)} />
                                    </div>
                                </div>
                                <div className="overflow-hidden">
                                    <p className="font-semibold text-sm">{index + 1}. {driver.name}</p>
                                    <Badge variant="outline" className={cn(status.bg, status.color, 'border-none text-xs font-normal mt-1 whitespace-normal h-auto text-left')}>
                                        {status.text}
                                        {driver.bookings.length > 0 && status.text !== "ກຳລັງເດີນທາງ ຕ່າງແຂວງ" && <span className="ml-1.5 font-semibold">({driver.bookings.length} ຖ້ຽວ)</span>}
                                    </Badge>
                                </div>
                            </div>
                            <div className="relative h-full">
                                <div className="relative h-[60px] pr-1">
                                    {driver.bookings.length > 0 ? driver.bookings.map((booking) => {
                                        const { left, width } = calculateBookingPosition(booking);
                                        return (
                                            <TooltipProvider key={booking.id} delayDuration={100}>
                                                <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <div
                                                        className={cn(
                                                            "absolute rounded-lg text-white text-xs flex flex-col justify-center px-2 overflow-hidden shadow-md h-[calc(100%-4px)]",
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
                                                            <span className="truncate">{booking.toDestination}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <Flag className="h-3 w-3 shrink-0" />
                                                            <span className="truncate">{booking.purpose}</span>
                                                        </div>
                                                    </div>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p className="font-bold">{translateBookingStatus(booking.status)}: {booking.purpose}</p>
                                                    <p>ລົດ: {booking.vehicle}</p>
                                                    {booking.attendees && <p>ຜູ້ຮ່ວມເດີນທາງ: {booking.attendees.join(', ')}</p>}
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
