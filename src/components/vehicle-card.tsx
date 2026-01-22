
import Image from "next/image";
import { Users, Car, UserCheck, ShieldCheck, Clock, MapPin, Wrench, ArrowRight, AlertTriangle, HelpCircle, Hourglass, CheckCircle } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { parse, isWithinInterval, format, differenceInMinutes, isBefore, isAfter, parseISO, differenceInDays } from "date-fns";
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
  const { user, drivers, attendees } = useAppContext();
  const [approvedState, setApprovedState] = useState<ApprovedState>("none");

  useEffect(() => {
    if (vehicle.bookingStatus === 'Approved' && vehicle.goingTime && vehicle.comebackTime && vehicle.startDate) {
      const now = new Date();
      try {
        const todayString = format(now, 'yyyy-MM-dd');
        if(vehicle.startDate === todayString) {
          const startTime = parse(vehicle.goingTime, 'HH:mm', new Date());
          const endTime = parse(vehicle.comebackTime, 'HH:mm', new Date());

          if (isAfter(now, endTime)) {
            setApprovedState("none");
          } else if (isWithinInterval(now, { start: startTime, end: endTime })) {
            setApprovedState("in_use");
          } else if (isBefore(now, startTime)) {
            const diff = differenceInMinutes(startTime, now);
            if (diff <= 15) {
              setApprovedState("departing_soon");
            } else {
              setApprovedState("in_use_soon");
            }
          } else {
            setApprovedState("none");
          }
        } else {
          setApprovedState("none");
        }
      } catch (error) {
        console.error("Error parsing date/time for interval check", error);
        setApprovedState("none");
      }
    } else {
      setApprovedState("none");
    }
  }, [vehicle.bookingStatus, vehicle.goingTime, vehicle.comebackTime, vehicle.startDate]);

  const isOngoing = vehicle.bookingStatus === 'Ongoing';
  const isRequesting = vehicle.bookingStatus === 'Requesting';
  const isMaintenance = vehicle.status === 'Maintenance';
  const isUnavailable = isOngoing || isMaintenance || approvedState === 'in_use' || approvedState === 'departing_soon' || isRequesting;

  const getStatusInfo = () => {
    if (isMaintenance) return { text: 'ກຳລັງສ້ອມແປງ', icon: Wrench, variant: 'destructive' as const, className: '' };
    if (isOngoing) {
        const isMultiDay = vehicle.startDate && vehicle.endDate && vehicle.startDate !== vehicle.endDate;
        const text = isMultiDay ? 'ກຳລັງເດີນທາງ ຕ່າງແຂວງ' : 'ກຳລັງເດີນທາງ';
        return { text, icon: Clock, variant: 'default' as const, className: 'bg-yellow-500 hover:bg-yellow-600' };
    }
    if (isRequesting) return { text: 'ລໍຖ້າອະນຸມັດ', icon: Hourglass, variant: 'default' as const, className: 'bg-black/20 text-foreground hover:bg-black/30' };
    if (approvedState === 'in_use') return { text: 'ກຳລັງໃຊ້ງານ', icon: Clock, variant: 'destructive' as const, className: 'bg-destructive/30 text-destructive-foreground hover:bg-destructive/40' };
    if (approvedState === 'departing_soon') return { text: 'ກຽມອອກເດີນທາງ', icon: AlertTriangle, variant: 'default' as const, className: 'bg-blue-500 hover:bg-blue-600 text-white' };
    if (approvedState === 'in_use_soon') return { text: 'ຈະຖືກໃຊ້ງານໃນໄວໆນີ້', icon: ShieldCheck, variant: 'default' as const, className: 'bg-blue-500 hover:bg-blue-600 text-white' };
    return { text: 'ຫວ່າງ', icon: CheckCircle, variant: 'default' as const, className: '' };
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;
  const driver = isOngoing && vehicle.driver ? drivers.find(d => d.name === vehicle.driver) : null;

  const selfDriveAttendee = useMemo(() => {
    if (isOngoing && vehicle.driver === 'ຂໍຂັບເອງ') {
      if (vehicle.bookedByEmail) {
          return attendees.find(a => a.email === vehicle.bookedByEmail);
      }
      if (vehicle.bookedBy) {
        return attendees.find(a => a.name === vehicle.bookedBy);
      }
    }
    return null;
  }, [isOngoing, vehicle.driver, vehicle.bookedBy, vehicle.bookedByEmail, attendees]);

  const maintenanceDuration = useMemo(() => {
    if (isMaintenance && vehicle.maintenanceSince) {
        try {
            const since = parseISO(vehicle.maintenanceSince);
            const days = differenceInDays(new Date(), since);
            if (days < 1) return "(ມື້ນີ້)";
            if (days === 1) return `(1 ມື້ແລ້ວ)`;
            return `(${days} ມື້ແລ້ວ)`;
        } catch (e) {
            console.error("Could not parse maintenanceSince date", e);
            return null;
        }
    }
    return null;
  }, [isMaintenance, vehicle.maintenanceSince]);


  const displayDateInfo = () => {
    if (isRequesting && vehicle.startDate && vehicle.goingTime) {
        try {
            const start = parseISO(vehicle.startDate);
            return `${format(start, 'dd/MM')} @ ${vehicle.goingTime}`;
        } catch {
             return `${vehicle.startDate} ${vehicle.goingTime}`;
        }
    }
    if (vehicle.startDate && vehicle.endDate && vehicle.goingTime && vehicle.comebackTime) {
      if (vehicle.startDate === vehicle.endDate) {
        return vehicle.comebackTime;
      }
      try {
        const end = parseISO(vehicle.endDate);
        return format(end, 'dd/MM');
      } catch {
        return vehicle.comebackTime;
      }
    }
    return vehicle.goingTime || '';
  };

  return (
    <Card className={cn(
        "flex items-center gap-4 p-3 transition-colors",
        isUnavailable && "bg-muted/50"
    )}>
        <div className="relative h-24 w-32 flex-shrink-0">
            <Image
                src={vehicle.imageUrl}
                alt={vehicle.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="rounded-md object-cover"
                data-ai-hint={vehicle.dataAiHint}
                priority
            />
            {(isOngoing || (vehicle.bookingStatus === 'Approved' && approvedState === 'none') || isRequesting || isMaintenance) && (
                <div className={cn(
                    "absolute inset-0 flex flex-col items-center justify-center p-2 text-center text-white text-xs rounded-md",
                    (isOngoing || isMaintenance) && "bg-black/60",
                    isRequesting && "bg-gray-500/70",
                    vehicle.bookingStatus === 'Approved' && "bg-blue-900/70"
                )}>
                    {isMaintenance ? (
                         <>
                            <Wrench className="h-6 w-6 text-white" />
                            {maintenanceDuration && <p className="text-xs mt-1">{maintenanceDuration}</p>}
                        </>
                    ) : isOngoing ? (
                        driver ? (
                            <>
                                <Avatar className="h-8 w-8 border-2 border-white rounded-full">
                                    <AvatarImage src={driver.imageUrl} alt={driver.name} />
                                    <AvatarFallback>{driver.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <p className="font-bold mt-1 text-xs truncate">{driver.name}</p>
                            </>
                        ) : selfDriveAttendee ? (
                            <>
                                <Avatar className="h-8 w-8 border-2 border-white rounded-full">
                                    {selfDriveAttendee.imageUrl && <AvatarImage src={selfDriveAttendee.imageUrl} alt={selfDriveAttendee.name} />}
                                    <AvatarFallback>{selfDriveAttendee.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <p className="font-bold mt-1 text-xs truncate">{selfDriveAttendee.name}</p>
                            </>
                        ) : vehicle.driver === 'ຂໍຂັບເອງ' && vehicle.bookedBy ? (
                            <>
                                <Avatar className="h-8 w-8 border-2 border-white rounded-full">
                                    <AvatarFallback>{vehicle.bookedBy.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <p className="font-bold mt-1 text-xs truncate">{vehicle.bookedBy}</p>
                            </>
                        ) : (
                            <Clock className="h-6 w-6 text-white" />
                        )
                    ) : (
                         <p className="font-bold">{isRequesting ? 'ລໍຖ້າອະນຸມັດ' : 'ອະນຸມັດແລ້ວ'}</p>
                    )}
                    
                    {vehicle.goingTime && !isMaintenance && (
                        <div className="mt-1 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{displayDateInfo()}</span>
                        </div>
                    )}
                </div>
            )}
        </div>

        <div className="flex-1">
            <h3 className="font-headline font-semibold text-base md:text-lg">{vehicle.name}</h3>
            <p className="text-xs text-muted-foreground">{vehicle.licensePlate}</p>
            <div className="mt-1 flex items-center space-x-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                    <Car className="h-3 w-3 text-accent-foreground" />
                    <span>{vehicle.type}</span>
                </div>
                <div className="flex items-center gap-1">
                    <Users className="h-3 w-3 text-accent-foreground" />
                    <span>{vehicle.seats} ບ່ອນນັ່ງ</span>
                </div>
            </div>
             <div className="mt-2">
                {isUnavailable ? (
                    <Badge variant={statusInfo.variant} className={cn("text-xs", statusInfo.className)}>
                        <StatusIcon className="h-3 w-3 mr-1.5" />
                        {statusInfo.text}
                    </Badge>
                ) : (
                     <Button onClick={() => onBookNow(vehicle)} size="sm">
                        <CheckCircle className="h-4 w-4 mr-2" />
                        ກົດຈອງ
                    </Button>
                )}
            </div>
        </div>
    </Card>
  );
}
