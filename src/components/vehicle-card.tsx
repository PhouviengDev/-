import Image from "next/image";
import { Users, Car } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type VehicleCardProps = {
  vehicle: Vehicle;
  onBookNow: (vehicle: Vehicle) => void;
};

export function VehicleCard({ vehicle, onBookNow }: VehicleCardProps) {
  return (
    <Card className="overflow-hidden shadow-lg transition-transform duration-300 hover:scale-105 hover:shadow-xl">
      <CardHeader className="p-0">
        <div className="relative h-40 w-full md:h-48">
          <Image
            src={vehicle.imageUrl}
            alt={vehicle.name}
            fill
            className="object-cover"
            data-ai-hint={vehicle.dataAiHint}
          />
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <CardTitle className="font-headline text-lg md:text-xl">{vehicle.name}</CardTitle>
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
      <CardFooter className="p-4 pt-0">
        <Button size="sm" className="w-full md:w-auto md:flex-grow" onClick={() => onBookNow(vehicle)}>Book Now</Button>
      </CardFooter>
    </Card>
  );
}
