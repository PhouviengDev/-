
"use client"

import Image from "next/image";
import { Users, Car, UserCheck, ShieldCheck, Clock, MapPin, Wrench, ArrowRight, AlertTriangle, HelpCircle, Hourglass, CheckCircle, Flag } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useEffect, useId, useMemo, useState } from "react";
import { parse, isWithinInterval, format, differenceInMinutes, isBefore, isAfter, parseISO, differenceInDays, isSameDay } from "date-fns";
import { useAppContext } from "@/context/app-context";
import { toast } from "@/hooks/use-toast";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

type VehicleCardProps = {
  vehicle: Vehicle;
  onBookNow: (vehicle: Vehicle) => void;
};

type ApprovedState = "none" | "in_use_soon" | "departing_soon" | "in_use";

export function VehicleCard({ vehicle, onBookNow }: VehicleCardProps) {
  const { user, drivers, attendees, allBookings } = useAppContext();
  const vehicleFilterId = `vehicle-cutout-${useId().replace(/:/g, "")}`;
  
  const requestingBookingsCount = useMemo(() => {
    if (!allBookings || !vehicle) return 0;
    return allBookings.filter(b => b.vehicleId === vehicle.id && b.status === 'Requesting').length;
  }, [allBookings, vehicle.id]);
  
  const isOngoing = vehicle.bookingStatus === 'Ongoing';
  const isRequesting = vehicle.bookingStatus === 'Requesting';
  const isApproved = vehicle.bookingStatus === 'Approved';
  const isMaintenance = vehicle.status === 'Maintenance';

  const isMultiDayOngoing = useMemo(() => {
    return (isOngoing || isApproved) && vehicle.startDate && vehicle.endDate && vehicle.startDate !== vehicle.endDate;
  }, [isOngoing, isApproved, vehicle.startDate, vehicle.endDate]);
  
  const isUnavailable = isOngoing || isMaintenance;

  const getStatusInfo = () => {
    if (isMaintenance) return { text: 'ກຳລັງສ້ອມແປງ', icon: Wrench, variant: 'destructive' as const };
    
    if (isOngoing) {
        const text = isMultiDayOngoing ? 'ເດີນທາງຕ່າງແຂວງ' : 'ກຳລັງເດີນທາງ';
        return { text, icon: Car, variant: 'default' as const, className: 'bg-chart-2' };
    }

    if (isRequesting) return { text: 'ລໍຖ້າອະນຸມັດ', icon: Hourglass, variant: 'default' as const, className: 'bg-chart-4' };
    if (isApproved) {
        return { text: 'ອະນຸມັດແລ້ວ', icon: ShieldCheck, variant: 'default' as const, className: 'bg-chart-3' };
    }
    return { text: 'ຫວ່າງ', icon: CheckCircle, variant: 'default' as const, className: 'bg-primary/80' };
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;
  const driver = (isOngoing || isApproved) && vehicle.driver ? drivers.find(d => d.name === vehicle.driver) : null;

  const selfDriveAttendee = useMemo(() => {
    if ((isOngoing || isApproved) && vehicle.driver === 'ຂໍຂັບເອງ') {
      if (vehicle.bookedByEmail) {
          return attendees.find(a => a.email === vehicle.bookedByEmail);
      }
      if (vehicle.bookedBy) {
        return attendees.find(a => a.name === vehicle.bookedBy);
      }
    }
    return null;
  }, [isOngoing, isApproved, vehicle.driver, vehicle.bookedBy, vehicle.bookedByEmail, attendees]);

  const maintenanceDuration = useMemo(() => {
    if (isMaintenance && vehicle.maintenanceSince) {
        try {
            const since = parseISO(vehicle.maintenanceSince);
            const days = differenceInDays(new Date(), since);
            if (days < 1) return "ມື້ນີ້";
            if (days === 1) return `1 ມື້`;
            return `${days} ມື້`;
        } catch (e) {
            console.error("Could not parse maintenanceSince date", e);
            return null;
        }
    }
    return null;
  }, [isMaintenance, vehicle.maintenanceSince]);


  const displayDateInfo = () => {
    if ((isRequesting || isApproved) && vehicle.startDate && vehicle.goingTime && vehicle.endDate && vehicle.comebackTime) {
        try {
            const start = parseISO(vehicle.startDate);
            const end = parseISO(vehicle.endDate);

            if (isSameDay(start, end)) {
                return `${format(start, 'dd/MM')} @ ${vehicle.goingTime} - ${vehicle.comebackTime}`;
            }
            return `${format(start, 'dd/MM')} @ ${vehicle.goingTime} - ${format(end, 'dd/MM')} @ ${vehicle.comebackTime}`;
        } catch {
             return `${vehicle.startDate} ${vehicle.goingTime} - ${vehicle.endDate} ${vehicle.comebackTime}`;
        }
    }
    return '';
  };

  const bookedByUserName = vehicle.bookedBy;

  const isPastStartTime = useMemo(() => {
    if (!vehicle.startDate || !vehicle.goingTime) return false;
    if (vehicle.bookingStatus !== 'Requesting' && vehicle.bookingStatus !== 'Approved') return false;
    try {
      const startDateTime = parse(`${vehicle.startDate} ${vehicle.goingTime}`, 'yyyy-MM-dd HH:mm', new Date());
      return isBefore(startDateTime, new Date());
    } catch {
      return false;
    }
  }, [vehicle.startDate, vehicle.goingTime, vehicle.bookingStatus]);

  const isPastEndTime = useMemo(() => {
    if (!vehicle.endDate || !vehicle.comebackTime) return false;
    if (vehicle.bookingStatus !== 'Ongoing' && vehicle.bookingStatus !== 'Requesting' && vehicle.bookingStatus !== 'Approved') return false;
    try {
      const endDateTime = parse(`${vehicle.endDate} ${vehicle.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
      return isBefore(endDateTime, new Date());
    } catch {
      return false;
    }
  }, [vehicle.endDate, vehicle.comebackTime, vehicle.bookingStatus]);

  return (
    <Card className={cn(
        "w-full overflow-hidden rounded-xl transition-all duration-300 group"
    )}>
        <div className="p-4 flex flex-row items-center gap-4">
            <div className="relative h-24 w-24 flex-shrink-0 sm:h-32 sm:w-32">
                <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-1 top-2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.24)_0%,rgba(92,224,232,0.14)_45%,transparent_74%)] blur-[3px]"
                />
                <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
                    <filter
                        id={vehicleFilterId}
                        x="-25%"
                        y="-25%"
                        width="150%"
                        height="165%"
                        colorInterpolationFilters="sRGB"
                    >
                        <feColorMatrix
                            in="SourceGraphic"
                            type="matrix"
                            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -3.4 -3.4 -3.4 0 10.1"
                            result="whiteKey"
                        />
                        <feComposite in="SourceGraphic" in2="whiteKey" operator="in" result="vehicleCutout" />
                        <feDropShadow
                            in="vehicleCutout"
                            dx="0"
                            dy="5"
                            stdDeviation="4"
                            floodColor="#07101f"
                            floodOpacity="0.42"
                            result="vehicleShadow"
                        />
                        <feMerge>
                            <feMergeNode in="vehicleShadow" />
                            <feMergeNode in="vehicleCutout" />
                        </feMerge>
                    </filter>
                </svg>
                <Badge variant={statusInfo.variant} className={cn("absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 text-[10px] text-white shadow-md", 'className' in statusInfo && statusInfo.className)}>
                    <StatusIcon className="h-2.5 w-2.5 mr-1" />
                    {statusInfo.text}
                </Badge>
                <Image
                    src={vehicle.imageUrl}
                    alt={vehicle.name}
                    fill
                    style={{ filter: `url(#${vehicleFilterId})` }}
                    className={cn(
                        "z-[1] object-contain transition-transform duration-300",
                        !(isOngoing || isMaintenance || isApproved) && "group-hover:scale-105"
                    )}
                    data-ai-hint={vehicle.dataAiHint}
                    sizes="(max-width: 640px) 96px, 128px"
                />
            </div>
            
            <div className="flex-1 min-w-0">
                <h3 className="font-headline font-semibold text-lg truncate">{vehicle.name}</h3>
                <p className="text-sm text-muted-foreground truncate">{vehicle.licensePlate}</p>
                
                <div className="mt-2 space-y-1">
                    {(isOngoing || isApproved) && (driver || selfDriveAttendee) ? (
                        <div className="flex flex-col items-start gap-1">
                            {isPastEndTime ? (
                                <Badge variant="destructive" className="text-xs font-normal animate-pulse">
                                    <AlertTriangle className="h-3 w-3 mr-1.5" />
                                    ເວລາສິ້ນສຸດໄດ້ຜ່ານໄປແລ້ວ
                                </Badge>
                            ) : null }
                            <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8 border-white/80 flex-shrink-0">
                                    <AvatarImage src={driver?.imageUrl || selfDriveAttendee?.imageUrl} />
                                    <AvatarFallback className="text-[10px]">{(driver?.name || selfDriveAttendee?.name)?.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <p className="font-semibold text-sm truncate text-foreground">{driver?.name || selfDriveAttendee?.name}</p>
                            </div>
                           <div className="mt-1.5 space-y-1.5">
                                <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-foreground">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                    <span className="min-w-0 break-words">
                                        <span>{vehicle.toDestination}</span>
                                    </span>
                                </div>
                                <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-foreground">
                                    <Flag className="mt-0.5 h-4 w-4 shrink-0 text-primary"/>
                                    <span className="min-w-0 break-words">
                                        {vehicle.purpose}
                                    </span>
                                </div>
                            </div>
                            <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-muted-foreground">
                                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                {isMultiDayOngoing && vehicle.startDate && vehicle.endDate ? (
                                    <span className="min-w-0">
                                        
                                        <span>({format(parseISO(vehicle.startDate), 'dd/MM')} - {format(parseISO(vehicle.endDate!), 'dd/MM')})</span>
                                    </span>
                                ) : vehicle.goingTime && vehicle.comebackTime ? (
                                    <span className="min-w-0">
                                        <span>{vehicle.goingTime} - {vehicle.comebackTime}</span>
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    ) : (isRequesting || isApproved) && (bookedByUserName || vehicle.goingTime) ? (
                        <div className="min-w-0 text-sm space-y-1">
                           {bookedByUserName && <p className="text-muted-foreground"><span className="font-semibold">ຈອງໂດຍ:</span> {bookedByUserName}</p>}
                           
                           {requestingBookingsCount > 1 && vehicle.bookingStatus === 'Requesting' && (
                                <Badge variant="destructive" className="text-xs font-normal">
                                    <AlertTriangle className="h-3 w-3 mr-1.5" />
                                    ມີ {requestingBookingsCount - 1} ຄຳຂໍອື່ນໆ
                                </Badge>
                           )}

                           {(isRequesting || isApproved) && vehicle.startDate && vehicle.goingTime && vehicle.endDate && vehicle.comebackTime ? (
                                <div className="space-y-1">
                                    {isPastEndTime ? (
                                      <Badge variant="destructive" className="text-xs font-normal animate-pulse">
                                          <AlertTriangle className="h-3 w-3 mr-1.5" />
                                          ເວລາສິ້ນສຸດໄດ້ຜ່ານໄປແລ້ວ
                                      </Badge>
                                    ) : isPastStartTime && (
                                        <Badge variant="destructive" className="text-xs font-normal animate-pulse">
                                            <AlertTriangle className="h-3 w-3 mr-1.5" />
                                            ເວລາເລີ່ມຕົ້ນຜ່ານໄປແລ້ວ
                                        </Badge>
                                    )}
                                    <p className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-muted-foreground">
                                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                        <span className="min-w-0">{displayDateInfo()}</span>
                                    </p>
                                     <div className="mt-1.5 space-y-1.5">
                                        <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-foreground">
                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                            <span className="min-w-0 break-words">
                                                <span>{vehicle.toDestination}</span>
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-foreground">
                                            <Flag className="mt-0.5 h-4 w-4 shrink-0 text-primary"/>
                                            <span className="min-w-0 break-words">
                                                {vehicle.purpose}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    ) : isMaintenance && maintenanceDuration ? (
                        <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-muted-foreground">
                            <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                            <span>ສ້ອມແປງມາໄດ້ {maintenanceDuration}</span>
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm leading-5 text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Car className="h-4 w-4 shrink-0 text-primary" />
                                <span>{vehicle.type}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 shrink-0 text-primary" />
                                <span>{vehicle.seats} ບ່ອນນັ່ງ</span>
                            </div>
                        </div>
                    )}
                </div>
                 <div className="mt-4 w-full">
                    <Button onClick={() => onBookNow(vehicle)} size="sm" className="w-full shadow-[0_0_18px_hsl(var(--primary)/0.18)] sm:w-auto" disabled={isUnavailable && !isRequesting}>
                        {(isUnavailable && !isRequesting) ? "ບໍ່ສາມາດຈອງໄດ້" : "ຈອງລົດ"}
                    </Button>
                </div>
            </div>
        </div>
    </Card>
  );
}

    
