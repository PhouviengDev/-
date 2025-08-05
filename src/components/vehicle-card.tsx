
import Image from "next/image";
import { Users, Car, UserCheck, ShieldCheck, Clock, MapPin, Wrench, ArrowRight } from "lucide-react";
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

type VehicleCardProps = {
  vehicle: Vehicle;
  onBookNow: (vehicle: Vehicle) => void;
};

export function VehicleCard({ vehicle, onBookNow }: VehicleCardProps) {
  const isOngoing = vehicle.bookingStatus === 'Ongoing';
  const isApproved = vehicle.bookingStatus === 'Approved';
  const isMaintenance = vehicle.status === 'Maintenance';
  const isUnavailable = isOngoing || isMaintenance;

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
           {(isOngoing || isApproved) && (
            <div className={cn(
                "absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white",
                isOngoing && "bg-black/50",
                isApproved && "bg-blue-900/60"
            )}>
                <p className="font-bold text-lg">{vehicle.bookingStatus}</p>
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
            onClick={() => onBookNow(vehicle)}
            disabled={isUnavailable}
        >
            {isOngoing ? 'Ongoing' : isMaintenance ? 'Maintenance' : 'Book Now'}
        </Button>
      </CardFooter>
    </Card>
  );
}
