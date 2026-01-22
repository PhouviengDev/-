import Image from "next/image";
import { Users, Car, UserCheck, ShieldCheck, Clock, MapPin, Wrench, ArrowRight, AlertTriangle, HelpCircle, Hourglass, CheckCircle } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
        } else if (isBefore(now, parseISO(vehicle.startDate))) {
          // Booking is for a future date
          setApprovedState("in_use_soon");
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
  const isApproved = vehicle.bookingStatus === 'Approved';
  const isMaintenance = vehicle.status === 'Maintenance';
  const isUnavailable = isOngoing || isMaintenance || isRequesting || isApproved;

  const getStatusInfo = () => {
    if (isMaintenance) return { text: 'ກຳລັງສ້ອມແປງ', icon: Wrench, variant: 'destructive' as const, className: 'border-2 border-white/50' };
    if (isOngoing) {
        const isMultiDay = vehicle.startDate && vehicle.endDate && vehicle.startDate !== vehicle.endDate;
        const text = isMultiDay ? 'ຕິດຖ້ຽວ ຕ່າງແຂວງ' : 'ກຳລັງເດີນທາງ';
        return { text, icon: Car, variant: 'default' as const, className: 'bg-orange-500 hover:bg-orange-600 border-2 border-white/50' };
    }
    if (isRequesting) return { text: 'ລໍຖ້າອະນຸມັດ', icon: Hourglass, variant: 'secondary' as const, className: 'text-foreground border-2 border-white/50' };
    if (isApproved) {
        if (approvedState === 'in_use') return { text: 'ກຳລັງໃຊ້ງານ', icon: Clock, variant: 'default' as const, className: 'bg-destructive text-destructive-foreground border-2 border-white/50' };
        if (approvedState === 'departing_soon') return { text: 'ກຽມອອກເດີນທາງ', icon: AlertTriangle, variant: 'default' as const, className: 'bg-blue-500 hover:bg-blue-600 text-white border-2 border-white/50 animate-pulse' };
        return { text: 'ອະນຸມັດແລ້ວ', icon: ShieldCheck, variant: 'default' as const, className: 'bg-blue-500 hover:bg-blue-600 text-white border-2 border-white/50' };
    }
    return { text: 'ຫວ່າງ', icon: CheckCircle, variant: 'default' as const, className: 'bg-primary/80 border-2 border-white/50' };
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
    if ((isRequesting || isApproved) && vehicle.startDate && vehicle.goingTime) {
        try {
            const start = parseISO(vehicle.startDate);
            const today = new Date();
            if (format(start, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')) {
                return `ມື້ນີ້ @ ${vehicle.goingTime}`;
            }
            return `${format(start, 'dd/MM')} @ ${vehicle.goingTime}`;
        } catch {
             return `${vehicle.startDate} ${vehicle.goingTime}`;
        }
    }
    return '';
  };

  const bookedByUserName = vehicle.bookedBy;

  return (
    <Card className={cn(
        "overflow-hidden transition-all duration-300 group hover:shadow-xl w-full",
        isUnavailable ? "bg-card" : "bg-card"
    )}>
        <div className="relative">
            <Image
                src={vehicle.imageUrl}
                alt={vehicle.name}
                width={400}
                height={300}
                className={cn(
                    "object-cover w-full aspect-[4/3] group-hover:scale-105 transition-transform duration-300",
                    isUnavailable && "grayscale-[50%] opacity-70"
                )}
                data-ai-hint={vehicle.dataAiHint}
                priority
            />
            
            <Badge variant={statusInfo.variant} className={cn("absolute top-2 right-2 text-xs shadow-lg", statusInfo.className)}>
                <StatusIcon className="h-3 w-3 mr-1.5" />
                {statusInfo.text}
            </Badge>
            
            {(isOngoing || isApproved || isRequesting) && (
                <div className="absolute bottom-0 left-0 right-0 h-2/3 bg-gradient-to-t from-black/80 to-transparent p-3 flex flex-col justify-end">
                    {(isOngoing || isApproved) && (driver || selfDriveAttendee) ? (
                        <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8 border-2 border-white/80 flex-shrink-0">
                                <AvatarImage src={driver?.imageUrl || selfDriveAttendee?.imageUrl} />
                                <AvatarFallback>{(driver?.name || selfDriveAttendee?.name)?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                                <p className="text-white font-bold text-sm truncate">{driver?.name || selfDriveAttendee?.name}</p>
                                <p className="text-white/80 text-xs flex items-center gap-1">
                                    <MapPin className="h-3 w-3"/>
                                    <span className="truncate">ເຖິງ: {vehicle.toDestination}</span>
                                </p>
                            </div>
                        </div>
                    ) : (isRequesting || isApproved) && bookedByUserName ? (
                        <div className="min-w-0">
                           <p className="text-white font-bold text-sm truncate">ຈອງໂດຍ: {bookedByUserName}</p>
                           <p className="text-white/80 text-xs flex items-center gap-1"><Clock className="h-3 w-3"/> {displayDateInfo()}</p>
                        </div>
                    ) : null}
                </div>
            )}
             {isMaintenance && (
                 <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white p-4">
                    <Wrench className="h-8 w-8" />
                    <p className="mt-2 font-semibold">ກຳລັງສ້ອມແປງ</p>
                    {maintenanceDuration && <p className="text-xs mt-1">({maintenanceDuration})</p>}
                 </div>
             )}
        </div>
        <div className="p-4">
            <h3 className="font-headline font-semibold text-base md:text-lg truncate">{vehicle.name}</h3>
            <p className="text-sm text-muted-foreground">{vehicle.licensePlate}</p>
            <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <Car className="h-4 w-4 text-primary" />
                    <span>{vehicle.type}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-primary" />
                    <span>{vehicle.seats} ບ່ອນນັ່ງ</span>
                </div>
            </div>
        </div>
        <div className="p-4 pt-0">
            <Button onClick={() => onBookNow(vehicle)} size="sm" className="w-full" disabled={isUnavailable}>
                 {isUnavailable ? "ບໍ່ສາມາດຈອງໄດ້" : "ຈອງລົດ"}
            </Button>
        </div>
    </Card>
  );
}
