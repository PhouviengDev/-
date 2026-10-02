
"use client"

import Image from "next/image";
import { Users, Car, ShieldCheck, Clock, MapPin, Wrench, ArrowRight, AlertTriangle, HelpCircle, Hourglass, CheckCircle, Flag } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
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

function PersonProfileRow({ name, imageUrl, roleLabel }: { name: string; imageUrl?: string | null; roleLabel: string }) {
  return (
    <div className="flex w-full min-w-0 items-start gap-2" aria-label={`${roleLabel}: ${name}`}>
      <Avatar className="h-8 w-8 flex-shrink-0 border-white/80">
        <AvatarImage src={imageUrl || undefined} alt={name} />
        <AvatarFallback className="text-[10px]">{name.charAt(0)}</AvatarFallback>
      </Avatar>
      <p className="line-clamp-2 min-w-0 flex-1 break-words text-left text-sm font-semibold leading-4 text-foreground" title={name}>
        {name}
      </p>
    </div>
  );
}

export function VehicleCard({ vehicle, onBookNow }: VehicleCardProps) {
  const { user, drivers, attendees, allBookings } = useAppContext();
  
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
  const statusClassName = isMaintenance
    ? "border-rose-200/70 bg-rose-600 text-white shadow-[0_4px_12px_rgba(225,29,72,0.32)]"
    : isOngoing
      ? "border-blue-200/70 bg-blue-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.3)]"
      : isRequesting
        ? "border-amber-100/75 bg-amber-600 text-white shadow-[0_4px_12px_rgba(217,119,6,0.3)]"
        : isApproved
          ? "border-emerald-100/70 bg-emerald-600 text-white shadow-[0_4px_12px_rgba(5,150,105,0.3)]"
          : "border-cyan-100/75 bg-cyan-600 text-white shadow-[0_4px_12px_rgba(8,145,178,0.3)]";
  const vehicleImageRingClassName = isMaintenance
    ? "border-rose-500/80 shadow-[inset_0_-7px_12px_rgba(244,63,94,0.1),0_0_0_1px_rgba(251,113,133,0.2),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(244,63,94,0.3)] group-hover:border-rose-400 group-hover:shadow-[inset_0_-7px_12px_rgba(244,63,94,0.12),0_0_0_1px_rgba(251,113,133,0.28),0_10px_24px_rgba(3,12,28,0.46),0_0_22px_rgba(244,63,94,0.4)]"
    : isOngoing
      ? "border-blue-500/80 shadow-[inset_0_-7px_12px_rgba(59,130,246,0.1),0_0_0_1px_rgba(96,165,250,0.2),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(59,130,246,0.3)] group-hover:border-blue-400 group-hover:shadow-[inset_0_-7px_12px_rgba(59,130,246,0.12),0_0_0_1px_rgba(96,165,250,0.28),0_10px_24px_rgba(3,12,28,0.46),0_0_22px_rgba(59,130,246,0.4)]"
      : isRequesting
        ? "border-amber-500/80 shadow-[inset_0_-7px_12px_rgba(245,158,11,0.1),0_0_0_1px_rgba(251,191,36,0.2),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(245,158,11,0.3)] group-hover:border-amber-400 group-hover:shadow-[inset_0_-7px_12px_rgba(245,158,11,0.12),0_0_0_1px_rgba(251,191,36,0.28),0_10px_24px_rgba(3,12,28,0.46),0_0_22px_rgba(245,158,11,0.4)]"
        : isApproved
          ? "border-emerald-500/80 shadow-[inset_0_-7px_12px_rgba(16,185,129,0.1),0_0_0_1px_rgba(52,211,153,0.2),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(16,185,129,0.3)] group-hover:border-emerald-400 group-hover:shadow-[inset_0_-7px_12px_rgba(16,185,129,0.12),0_0_0_1px_rgba(52,211,153,0.28),0_10px_24px_rgba(3,12,28,0.46),0_0_22px_rgba(16,185,129,0.4)]"
          : "border-cyan-500/80 shadow-[inset_0_-7px_12px_rgba(6,182,212,0.1),0_0_0_1px_rgba(34,211,238,0.2),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(6,182,212,0.3)] group-hover:border-cyan-400 group-hover:shadow-[inset_0_-7px_12px_rgba(6,182,212,0.12),0_0_0_1px_rgba(34,211,238,0.28),0_10px_24px_rgba(3,12,28,0.46),0_0_22px_rgba(6,182,212,0.4)]";
  const driver = (isOngoing || isApproved) && vehicle.driver ? drivers.find(d => d.name === vehicle.driver) : null;

  const bookedByAttendee = useMemo(() => {
    if (vehicle.bookedByEmail) {
      const bookedByEmail = vehicle.bookedByEmail.toLowerCase();
      const emailMatch = attendees.find(a => a.email?.toLowerCase() === bookedByEmail);
      if (emailMatch) return emailMatch;
    }
    if (vehicle.bookedBy) {
      const bookedByName = vehicle.bookedBy.toLowerCase();
      return attendees.find(a => a.name.toLowerCase() === bookedByName) || null;
    }
    return null;
  }, [vehicle.bookedBy, vehicle.bookedByEmail, attendees]);

  const selfDriveAttendee = useMemo(() => {
    if ((isOngoing || isApproved) && vehicle.driver === 'ຂໍຂັບເອງ') {
      return bookedByAttendee;
    }
    return null;
  }, [isOngoing, isApproved, vehicle.driver, bookedByAttendee]);

  const maintenanceDuration = useMemo(() => {
    if (isMaintenance && vehicle.maintenanceSince) {
        try {
            const since = parseISO(vehicle.maintenanceSince);
            const days = differenceInDays(new Date(), since);
            if (days < 1) return "ສ້ອມແປງມື້ນີ້";
            return `ສ້ອມແປງໄດ້ ${days} ມື້ແລ້ວ`;
        } catch (e) {
            console.error("Could not parse maintenanceSince date", e);
            return null;
        }
    }
    return null;
  }, [isMaintenance, vehicle.maintenanceSince]);


  const displayDateInfo = () => {
    if ((isRequesting || isApproved || isOngoing) && vehicle.startDate && vehicle.goingTime && vehicle.endDate && vehicle.comebackTime) {
        try {
            const start = parseISO(vehicle.startDate);
            const end = parseISO(vehicle.endDate);

            if (isSameDay(start, end)) {
                return `${vehicle.goingTime} - ${vehicle.comebackTime} ໂມງ`;
            }
            return `${format(start, 'dd/MM')} ${vehicle.goingTime} - ${format(end, 'dd/MM')} ${vehicle.comebackTime} ໂມງ`;
        } catch {
             return `${vehicle.startDate} ${vehicle.goingTime} - ${vehicle.endDate} ${vehicle.comebackTime} ໂມງ`;
        }
    }
    return '';
  };

  const displayScheduleInfo = displayDateInfo();

  const bookedByUserName = vehicle.bookedBy;
  const bookingAttendeeNames = useMemo(
    () => Array.from(new Set((vehicle.attendees || []).map(name => name.trim()).filter(Boolean))),
    [vehicle.attendees]
  );
  const bookedByDisplayName = bookedByAttendee?.name || bookedByUserName;
  const bookedByImageUrl = bookedByAttendee?.imageUrl
    || (vehicle.bookedByEmail?.toLowerCase() === user?.email?.toLowerCase() ? user?.photoURL : undefined);
  const bookingAttendeeProfiles = useMemo(() => {
    const bookedByNames = new Set(
      [bookedByUserName, bookedByAttendee?.name]
        .filter((name): name is string => Boolean(name))
        .map(name => name.trim().toLowerCase())
    );

    return bookingAttendeeNames
      .filter(name => !bookedByNames.has(name.toLowerCase()))
      .map(name => {
        const profile = attendees.find(attendee => attendee.name.toLowerCase() === name.toLowerCase());
        return { name, imageUrl: profile?.imageUrl };
      });
  }, [attendees, bookedByAttendee?.name, bookedByUserName, bookingAttendeeNames]);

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
        "group h-full w-full overflow-hidden rounded-xl transition-all duration-300"
    )}>
        <div className="flex h-full flex-row items-center gap-4 p-4">
            <div className="relative h-24 w-24 flex-shrink-0 sm:h-32 sm:w-32">
                <Badge variant={statusInfo.variant} className={cn("absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap px-2 py-1 text-[11px] font-semibold leading-none text-white ring-1 ring-black/10", statusClassName)}>
                    <StatusIcon className="mr-1 h-3 w-3" />
                    {statusInfo.text}
                </Badge>
                <div className={cn(
                    "absolute inset-0 overflow-hidden rounded-full border-[3px] bg-[radial-gradient(circle_at_42%_32%,#ffffff_0%,#ffffff_68%,#eafcfd_100%)] transition-[border-color,box-shadow,transform] duration-300",
                    vehicleImageRingClassName
                )}>
                    <Image
                        src={vehicle.imageUrl}
                        alt={vehicle.name}
                        fill
                        className={cn(
                            "scale-100 object-contain p-1 transition-transform duration-300",
                            !(isOngoing || isMaintenance || isApproved) && "group-hover:scale-105"
                        )}
                        data-ai-hint={vehicle.dataAiHint}
                        sizes="(max-width: 640px) 96px, 128px"
                    />
                </div>
            </div>
            
            <div className="flex h-full min-w-0 flex-1 flex-col">
                <div className="my-auto min-w-0">
                    <div className="flex min-w-0 items-baseline gap-2">
                        <h3 className="min-w-0 truncate font-headline text-lg font-semibold">{vehicle.name}</h3>
                        <p className="shrink-0 whitespace-nowrap text-sm text-muted-foreground">{vehicle.licensePlate}</p>
                    </div>

                    <div className="mt-2 space-y-1">
                    {(isOngoing || isApproved) && (driver || selfDriveAttendee) ? (
                        <div className="flex flex-col items-start gap-1">
                            {isPastEndTime ? (
                                <Badge variant="destructive" className="text-xs font-normal animate-pulse">
                                    <AlertTriangle className="h-3 w-3 mr-1.5" />
                                    ເວລາສິ້ນສຸດໄດ້ຜ່ານໄປແລ້ວ
                                </Badge>
                            ) : null }
                            <PersonProfileRow
                                name={(driver?.name || selfDriveAttendee?.name) as string}
                                imageUrl={driver?.imageUrl || selfDriveAttendee?.imageUrl}
                                roleLabel="ໂຊເຟີ"
                            />
                            <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-muted-foreground">
                                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                {displayScheduleInfo ? <span className="min-w-0">{displayScheduleInfo}</span> : null}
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
                        </div>
                    ) : (isRequesting || isApproved) && (bookedByDisplayName || vehicle.goingTime) ? (
                        <div className="min-w-0 text-sm space-y-1">
                           {bookedByDisplayName && (
                                <PersonProfileRow name={bookedByDisplayName} imageUrl={bookedByImageUrl} roleLabel="ຈອງໂດຍ" />
                           )}
                           {bookingAttendeeProfiles.length > 0 && (
                                <div className="space-y-1" aria-label="ຜູ້ຮ່ວມເດີນທາງ">
                                    {bookingAttendeeProfiles.map(profile => (
                                        <PersonProfileRow
                                            key={profile.name}
                                            name={profile.name}
                                            imageUrl={profile.imageUrl}
                                            roleLabel="ຜູ້ຮ່ວມເດີນທາງ"
                                        />
                                    ))}
                                </div>
                           )}
                           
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
                                        <span className="min-w-0">{displayScheduleInfo}</span>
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
                            <span>{maintenanceDuration}</span>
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
                </div>
                <div className="mt-4 w-full shrink-0">
                    <Button onClick={() => onBookNow(vehicle)} size="sm" className="w-full shadow-[0_0_18px_hsl(var(--primary)/0.18)] sm:w-auto" disabled={isUnavailable && !isRequesting}>
                        {(isUnavailable && !isRequesting) ? "ບໍ່ສາມາດຈອງໄດ້" : "ຈອງລົດ"}
                    </Button>
                </div>
            </div>
        </div>
    </Card>
  );
}

    
