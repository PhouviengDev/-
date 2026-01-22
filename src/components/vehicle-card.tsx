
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
        const text = isMultiDay ? 'ເດີນທາງຕ່າງແຂວງ' : 'ກຳລັງເດີນທາງ';
        return { text, icon: Car, variant: 'default' as const, className: 'bg-chart-2 hover:bg-chart-2/90' };
    }
    if (isRequesting) return { text: 'ລໍຖ້າອະນຸມັດ', icon: Hourglass, variant: 'secondary' as const, className: 'text-foreground border-2 border-white/50' };
    if (isApproved) {
        if (approvedState === 'in_use') return { text: 'ກຳລັງໃຊ້ງານ', icon: Clock, variant: 'default' as const, className: 'bg-destructive text-destructive-foreground' };
        if (approvedState === 'departing_soon') return { text: 'ກຽມອອກເດີນທາງ', icon: AlertTriangle, variant: 'default' as const, className: 'bg-chart-3 hover:bg-chart-3/90 text-white animate-pulse' };
        return { text: 'ອະນຸມັດແລ້ວ', icon: ShieldCheck, variant: 'default' as const, className: 'bg-chart-3 hover:bg-chart-3/90 text-white' };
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
        "w-full transition-all duration-300 group hover:shadow-xl overflow-hidden",
        isUnavailable ? "bg-card" : "bg-card"
    )}>
        <div className="p-4 flex flex-row items-center gap-4">
            <div className="relative h-24 w-24 sm:h-32 sm:w-32 flex-shrink-0">
                {!isMaintenance && !isOngoing && !isApproved && (
                    <Badge variant={statusInfo.variant} className={cn("absolute -top-2 left-1/2 -translate-x-1/2 z-10 text-[10px] shadow-md px-1.5 py-0.5 whitespace-nowrap", statusInfo.className)}>
                        <StatusIcon className="h-2.5 w-2.5 mr-1" />
                        {statusInfo.text}
                    </Badge>
                )}
                <Image
                    src={vehicle.imageUrl}
                    alt={vehicle.name}
                    fill
                    className={cn(
                        "rounded-full object-cover transition-transform duration-300 border-4",
                        isUnavailable ? "border-muted grayscale-[50%]" : "border-primary/20 group-hover:scale-105"
                    )}
                    data-ai-hint={vehicle.dataAiHint}
                    sizes="(max-width: 640px) 96px, 128px"
                />
                
                {isMaintenance && (
                    <div className="absolute inset-0 bg-red-500/10 backdrop-blur-sm rounded-full flex flex-col items-center justify-center p-2 text-center">
                        <Wrench className="h-6 w-6 text-white drop-shadow-lg" />
                        {maintenanceDuration && <span className="text-xs font-semibold text-white drop-shadow-lg mt-1">({maintenanceDuration})</span>}
                    </div>
                )}
                 {isOngoing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                        <span className="absolute h-full w-full animate-ping rounded-full bg-chart-2 opacity-75"></span>
                        <div className="absolute inset-0 rounded-full bg-chart-2/80"></div>
                        <div className="relative z-10 text-primary-foreground">
                            <StatusIcon className="h-5 w-5 mx-auto" />
                            <p className="mt-1 text-xs font-semibold">{statusInfo.text}</p>
                        </div>
                    </div>
                )}
                {isApproved && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center">
                        {approvedState === 'departing_soon' && <span className="absolute h-full w-full animate-ping rounded-full bg-chart-3 opacity-75"></span>}
                        <div className={cn(
                            "absolute inset-0 rounded-full",
                            approvedState === 'in_use' ? 'bg-destructive/80' : 'bg-chart-3/80'
                        )}></div>
                        <div className="relative z-10 text-primary-foreground">
                            <StatusIcon className="h-5 w-5 mx-auto" />
                            <p className="mt-1 text-xs font-semibold">{statusInfo.text}</p>
                        </div>
                    </div>
                )}
            </div>
            
            <div className="flex-1 min-w-0">
                <h3 className="font-headline font-semibold text-lg truncate">{vehicle.name}</h3>
                <p className="text-sm text-muted-foreground truncate">{vehicle.licensePlate}</p>
                
                <div className="mt-2 space-y-1 text-xs text-muted-foreground h-12">
                    {(isOngoing || isApproved) && (driver || selfDriveAttendee) ? (
                        <div className="flex flex-col items-start gap-1">
                            <div className="flex items-center gap-2">
                                <Avatar className="h-5 w-5 border-white/80 flex-shrink-0">
                                    <AvatarImage src={driver?.imageUrl || selfDriveAttendee?.imageUrl} />
                                    <AvatarFallback className="text-[10px]">{(driver?.name || selfDriveAttendee?.name)?.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <p className="font-semibold truncate text-foreground">{driver?.name || selfDriveAttendee?.name}</p>
                            </div>
                            <p className="flex items-center gap-1">
                                <MapPin className="h-3 w-3"/>
                                <span className="truncate">ເຖິງ: {vehicle.toDestination}</span>
                            </p>
                        </div>
                    ) : (isRequesting || isApproved) && bookedByUserName ? (
                        <div className="min-w-0">
                           <p><span className="font-semibold">ຈອງໂດຍ:</span> {bookedByUserName}</p>
                           <p className="flex items-center gap-1"><Clock className="h-3 w-3"/> {displayDateInfo()}</p>
                        </div>
                    ) : (
                        <div className="flex items-start gap-4">
                            <div className="flex items-center gap-1.5">
                                <Car className="h-3 w-3 text-primary" />
                                <span>{vehicle.type}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Users className="h-3 w-3 text-primary" />
                                <span>{vehicle.seats} ບ່ອນນັ່ງ</span>
                            </div>
                        </div>
                    )}
                </div>
                 <div className="mt-4 w-full">
                    <Button onClick={() => onBookNow(vehicle)} size="sm" className="w-full sm:w-auto" disabled={isUnavailable}>
                        {isUnavailable ? "ບໍ່ສາມາດຈອງໄດ້" : "ຈອງລົດ"}
                    </Button>
                </div>
            </div>
        </div>
    </Card>
  );
}
