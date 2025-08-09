
import Image from "next/image";
import { Users, Car, UserCheck, ShieldCheck, Clock, MapPin, Wrench, ArrowRight, AlertTriangle, HelpCircle } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { parse, isWithinInterval, format, differenceInMinutes, isBefore, isAfter } from "date-fns";
import { useAppContext } from "@/context/app-context";
import { toast } from "@/hooks/use-toast";

type VehicleCardProps = {
  vehicle: Vehicle;
  onBookNow: (vehicle: Vehicle) => void;
};

type ApprovedState = "none" | "in_use_soon" | "departing_soon" | "in_use";

export function VehicleCard({ vehicle, onBookNow }: VehicleCardProps) {
  const { user } = useAppContext();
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

  const handleBookButtonClick = () => {
    if (!user) {
        toast({
            variant: "destructive",
            title: "Authentication Required",
            description: "You must sign in to book a vehicle.",
        });
        return;
    }
    onBookNow(vehicle);
  }

  return (
    <Card className={cn(
        "overflow-hidden shadow-lg transition-transform duration-300", 
        !isUnavailable && "hover:scale-105 hover:shadow-xl",
        isUnavailable && "bg-muted/50"
    )}>
      <CardHeader className="p-0">
        <div className="relative h-40 w-full md:h-48">
          <Image
            src={vehicle.imageUrl}
            alt={vehicle.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover"
            data-ai-hint={vehicle.dataAiHint}
            priority
          />
           {(isOngoing || (vehicle.bookingStatus === 'Approved' && approvedState === 'none') || isRequesting) && (
            <div className={cn(
                "absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white",
                isOngoing && "bg-black/50",
                isRequesting && "bg-gray-500/60",
                vehicle.bookingStatus === 'Approved' && "bg-blue-900/60"
            )}>
                <p className="font-bold text-lg">{isOngoing ? 'Ongoing' : isRequesting ? 'Requesting' : 'Approved'}</p>
                {vehicle.attendees && <p className="text-sm truncate">{vehicle.attendees}</p>}
                {vehicle.goingTime && (
                    <div className="mt-2 text-xs flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{vehicle.goingTime}</span>
                        {vehicle.comebackTime && <ArrowRight className="h-3 w-3" />}
                        {vehicle.comebackTime && <span>{vehicle.comebackTime}</span>}
                    </div>
                )}
                 {vehicle.toDestination && (
                    <div className="mt-1 text-xs flex items-center gap-2">
                        <MapPin className="h-3 w-3" />
                        <span>{vehicle.toDestination}</span>
                    </div>
                )}
            </div>
          )}
          {isMaintenance && (
             <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center p-4 text-center text-white">
                <Wrench className="h-8 w-8 mb-2" />
                <p className="font-bold text-lg">Under Maintenance</p>
            </div>
          )}
           {approvedState === 'in_use_soon' && (
             <div className="absolute inset-0 bg-blue-900/60 flex flex-col items-center justify-center p-4 text-center text-white">
                <Clock className="h-8 w-8 mb-2" />
                <p className="font-bold text-lg">In Use Soon</p>
                <p className="text-sm">({vehicle.goingTime} - {vehicle.comebackTime})</p>
            </div>
          )}
          {approvedState === 'departing_soon' && (
             <div className="absolute inset-0 bg-yellow-600/70 flex flex-col items-center justify-center p-4 text-center text-white">
                <AlertTriangle className="h-8 w-8 mb-2" />
                <p className="font-bold text-lg">Departing Soon</p>
                <p className="text-sm">({vehicle.goingTime} - {vehicle.comebackTime})</p>
            </div>
          )}
           {approvedState === 'in_use' && (
             <div className="absolute inset-0 bg-orange-700/60 flex flex-col items-center justify-center p-4 text-center text-white">
                <Car className="h-8 w-8 mb-2" />
                <p className="font-bold text-lg">In Use</p>
                <p className="text-sm">({vehicle.goingTime} - {vehicle.comebackTime})</p>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4 pb-2">
        <CardTitle className="font-headline text-lg md:text-xl">{vehicle.name}</CardTitle>
        <p className="text-sm text-muted-foreground">{vehicle.licensePlate}</p>
        <div className="mt-2 flex items-center space-x-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Car className="h-4 w-4 text-accent-foreground" />
            <span>{vehicle.type}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-accent-foreground" />
            <span>{vehicle.seats} Seats</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-2">
        <Button 
            size="sm" 
            className="w-full" 
            onClick={handleBookButtonClick}
            disabled={isUnavailable && user !== null}
        >
          { !user ? 'Sign in to book' : isOngoing ? 'Ongoing' : isMaintenance ? 'Maintenance' : isRequesting ? 'Requesting' : (approvedState === 'in_use' || approvedState === 'departing_soon') ? 'Booked' : 'Book Now'}
        </Button>
      </CardFooter>
    </Card>
  );
}
