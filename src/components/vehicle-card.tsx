
"use client"

import Image from "next/image";
import { Users, Car, ShieldCheck, Clock, CalendarDays, MapPin, Wrench, ArrowRight, AlertTriangle, HelpCircle, Hourglass, CheckCircle, Flag } from "lucide-react";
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
import { getVehicleDisplayStatus, VEHICLE_STATUS_META } from "@/lib/vehicle-status";

type VehicleCardProps = {
  vehicle: Vehicle;
  onBookNow: (vehicle: Vehicle) => void;
};

type ApprovedState = "none" | "in_use_soon" | "departing_soon" | "in_use";

function PersonProfileRow({ name, imageUrl, roleLabel, hidden = false }: { name: string; imageUrl?: string | null; roleLabel: string; hidden?: boolean }) {
  if (hidden) return null;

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

function normalizePersonName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

function BookingPersonRow({ name, role, imageUrl }: { name: string; role: 'booker' | 'traveller'; imageUrl?: string | null }) {
  const roleLabel = role === 'booker' ? 'ຜູ້ຈອງ' : 'ຜູ້ຮ່ວມເດີນທາງ';

  return (
    <div
      className="flex w-full min-w-0 items-start gap-2"
      aria-label={`${roleLabel}: ${name}`}
    >
      <Avatar className={cn(
        "h-8 w-8 shrink-0 border-2 bg-[#dfeaf3] shadow-[0_2px_8px_rgba(2,10,25,0.4)]",
        role === 'booker' ? "border-primary/60" : "border-[#9FB8FF]/70"
      )}>
        <AvatarImage src={imageUrl || undefined} alt={name} className="object-cover" />
        <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">
          {name.trim().charAt(0)}
        </AvatarFallback>
      </Avatar>
      <span className="line-clamp-2 min-w-0 flex-1 break-words text-left text-sm font-semibold leading-4 text-foreground" title={name}>
        {name}
      </span>
    </div>
  );
}

function BookingScheduleRows({ dateInfo, timeInfo }: { dateInfo: string; timeInfo: string }) {
  return (
    <div className="space-y-1">
      {dateInfo ? (
        <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-muted-foreground">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span className="min-w-0">{dateInfo}</span>
        </div>
      ) : null}
      <div className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-5 text-muted-foreground">
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span className="min-w-0">{timeInfo}</span>
      </div>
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
  const isUnavailable = isOngoing || isMaintenance;
  const showBookingButton = !(isUnavailable && !isRequesting);
  const displayStatus = getVehicleDisplayStatus(vehicle);
  const showTravellerProfiles = displayStatus === 'Approved'
    || displayStatus === 'Ongoing'
    || displayStatus === 'On trip province';
  const statusMeta = VEHICLE_STATUS_META[displayStatus];
  const StatusIcon = displayStatus === 'Maintenance'
    ? Wrench
    : displayStatus === 'Requesting'
      ? Hourglass
      : displayStatus === 'Approved'
        ? ShieldCheck
        : displayStatus === 'Available'
          ? CheckCircle
          : Car;
  const driver = (isOngoing || isApproved) && vehicle.driver ? drivers.find(d => d.name === vehicle.driver) : null;

  const bookedByAttendee = useMemo(() => {
    if (vehicle.bookedByEmail) {
      const bookedByEmail = vehicle.bookedByEmail.toLowerCase();
      const emailMatch = attendees.find(a => a.email?.toLowerCase() === bookedByEmail);
      if (emailMatch) return emailMatch;
    }
    if (vehicle.bookedBy) {
      const bookedByName = normalizePersonName(vehicle.bookedBy);
      return attendees.find(a => normalizePersonName(a.name) === bookedByName) || null;
    }
    return null;
  }, [vehicle.bookedBy, vehicle.bookedByEmail, attendees]);

  const selfDriveAttendee = useMemo(() => {
    if ((isOngoing || isApproved) && vehicle.driver === 'ຂໍຂັບເອງ') {
      return bookedByAttendee;
    }
    return null;
  }, [isOngoing, isApproved, vehicle.driver, bookedByAttendee]);
  const activeDriverName = driver?.name || selfDriveAttendee?.name;
  const activeDriverImageUrl = driver?.imageUrl || selfDriveAttendee?.imageUrl;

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


  const getDisplayScheduleInfo = () => {
    if ((isRequesting || isApproved || isOngoing) && vehicle.startDate && vehicle.goingTime && vehicle.endDate && vehicle.comebackTime) {
      const timeInfo = `${vehicle.goingTime} - ${vehicle.comebackTime} ໂມງ`;

      try {
        const start = parseISO(vehicle.startDate);
        const end = parseISO(vehicle.endDate);
        const isTodayOnly = isSameDay(start, new Date()) && isSameDay(start, end);

        if (isTodayOnly) {
          return { dateInfo: '', timeInfo };
        }

        const dateInfo = isSameDay(start, end)
          ? format(start, 'dd/MM/yyyy')
          : `${format(start, 'dd/MM/yyyy')} - ${format(end, 'dd/MM/yyyy')}`;

        return { dateInfo, timeInfo };
      } catch {
        const today = format(new Date(), 'yyyy-MM-dd');
        const isTodayOnly = vehicle.startDate === today && vehicle.startDate === vehicle.endDate;
        const dateInfo = isTodayOnly
          ? ''
          : vehicle.startDate === vehicle.endDate
            ? vehicle.startDate
            : `${vehicle.startDate} - ${vehicle.endDate}`;

        return { dateInfo, timeInfo };
      }
    }
    return { dateInfo: '', timeInfo: '' };
  };

  const { dateInfo: displayBookingDateInfo, timeInfo: displayScheduleInfo } = getDisplayScheduleInfo();

  const bookedByUserName = vehicle.bookedBy;
  const bookingAttendeeNames = useMemo(
    () => Array.from(new Set((vehicle.attendees || []).map(name => name.trim()).filter(Boolean))),
    [vehicle.attendees]
  );
  const bookedByDisplayName = bookedByAttendee?.name || bookedByUserName;
  const bookedByImageUrl = bookedByAttendee?.imageUrl
    || (vehicle.bookedByEmail?.toLowerCase() === user?.email?.toLowerCase() ? user?.photoURL : undefined);
  const bookingAttendeeProfiles = useMemo(() => {
    const isSelfDriveBooking = normalizePersonName(vehicle.driver || '') === normalizePersonName('ຂໍຂັບເອງ');
    const driverNames = new Set(
      [
        vehicle.driver,
        activeDriverName,
        ...(isSelfDriveBooking ? [bookedByUserName, bookedByAttendee?.name] : []),
      ]
        .filter((name): name is string => Boolean(name))
        .map(normalizePersonName)
    );

    return bookingAttendeeNames
      .map(name => {
        const normalizedName = normalizePersonName(name);
        const attendee = attendees.find(item => normalizePersonName(item.name) === normalizedName);
        return { name, imageUrl: attendee?.imageUrl, normalizedName };
      })
      .filter(profile => !driverNames.has(profile.normalizedName))
      .map(({ name, imageUrl }) => ({ name, imageUrl }));
  }, [activeDriverName, attendees, bookedByAttendee?.name, bookedByUserName, bookingAttendeeNames, vehicle.driver]);
  const additionalBookingAttendeeProfiles = useMemo(() => {
    const bookedByNames = new Set(
      [bookedByUserName, bookedByAttendee?.name]
        .filter((name): name is string => Boolean(name))
        .map(normalizePersonName)
    );

    return bookingAttendeeProfiles.filter(profile => !bookedByNames.has(normalizePersonName(profile.name)));
  }, [bookedByAttendee?.name, bookedByUserName, bookingAttendeeProfiles]);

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
                <Badge className={cn("absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap px-2 py-1 text-[11px] font-semibold leading-none ring-1 ring-black/10", statusMeta.badgeClass)}>
                    <StatusIcon className="mr-1 h-3 w-3" />
                    {statusMeta.label}
                </Badge>
                <div className={cn(
                    "absolute inset-0 overflow-hidden rounded-full border-[3px] bg-[radial-gradient(circle_at_42%_32%,#ffffff_0%,#ffffff_68%,#eafcfd_100%)] transition-[border-color,box-shadow,transform] duration-300",
                    statusMeta.ringClass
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
                    {(isOngoing || isApproved) && activeDriverName && (
                        <Avatar
                            className="absolute left-1/2 top-1/2 z-10 h-9 w-9 -translate-x-1/2 -translate-y-1/2 border-2 border-white bg-[#dfeaf3] shadow-[0_3px_12px_rgba(2,10,25,0.55),0_0_0_2px_rgba(110,148,255,0.55)] sm:h-10 sm:w-10"
                            aria-label={`Driver: ${activeDriverName}`}
                        >
                            <AvatarImage src={activeDriverImageUrl || undefined} alt={activeDriverName} />
                            <AvatarFallback className="text-xs font-semibold text-[#17304d]">
                                {activeDriverName.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                    )}
                </div>
            </div>
            
            <div className="flex h-full min-w-0 flex-1 flex-col">
                <div className="my-auto min-w-0">
                    <div className="flex min-w-0 items-baseline gap-2">
                        <h3 className="min-w-0 truncate font-headline text-lg font-semibold">{vehicle.name}</h3>
                        <p className="shrink-0 whitespace-nowrap text-sm text-muted-foreground">{vehicle.licensePlate}</p>
                    </div>

                    <div className="mt-2 space-y-1">
                    {(isOngoing || (isApproved && Boolean(driver || selfDriveAttendee))) ? (
                        <div className="flex flex-col items-start gap-1">
                            {isPastEndTime ? (
                                <Badge variant="destructive" className="text-xs font-normal animate-pulse">
                                    <AlertTriangle className="h-3 w-3 mr-1.5" />
                                    ເວລາສິ້ນສຸດໄດ້ຜ່ານໄປແລ້ວ
                                </Badge>
                            ) : null }
                            {activeDriverName && (
                                <PersonProfileRow
                                    name={activeDriverName}
                                    imageUrl={activeDriverImageUrl}
                                    hidden={isOngoing || isApproved}
                                    roleLabel="ໂຊເຟີ"
                                />
                            )}
                            {showTravellerProfiles && bookingAttendeeProfiles.length > 0 && (
                              <div className="w-full space-y-1" aria-label="ຜູ້ຮ່ວມເດີນທາງ">
                                {bookingAttendeeProfiles.map(profile => (
                                  <BookingPersonRow
                                    key={profile.name}
                                    name={profile.name}
                                    role="traveller"
                                    imageUrl={profile.imageUrl}
                                  />
                                ))}
                              </div>
                            )}
                            {displayScheduleInfo ? (
                              <BookingScheduleRows dateInfo={displayBookingDateInfo} timeInfo={displayScheduleInfo} />
                            ) : null}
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
                                <BookingPersonRow name={bookedByDisplayName} role="booker" imageUrl={bookedByImageUrl} />
                           )}
                           {showTravellerProfiles && additionalBookingAttendeeProfiles.length > 0 && (
                                <div className="space-y-1" aria-label="ຜູ້ຮ່ວມເດີນທາງ">
                                    {additionalBookingAttendeeProfiles.map(profile => (
                                        <BookingPersonRow
                                          key={profile.name}
                                          name={profile.name}
                                          role="traveller"
                                          imageUrl={profile.imageUrl}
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
                                    <BookingScheduleRows dateInfo={displayBookingDateInfo} timeInfo={displayScheduleInfo} />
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
                {showBookingButton && (
                    <div className="mt-4 w-full shrink-0">
                        <Button onClick={() => onBookNow(vehicle)} size="sm" className="h-9 w-full px-3 shadow-[0_0_18px_hsl(var(--primary)/0.18)]">
                            ຈອງລົດ
                        </Button>
                    </div>
                )}
            </div>
        </div>
    </Card>
  );
}

    
