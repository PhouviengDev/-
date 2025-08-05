
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card"
import type { Booking, Vehicle, Coordinates } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Car, User, MapPin, Clock, Calendar, ShieldCheck, Flag, AlertTriangle } from "lucide-react"
import { format, parseISO, differenceInMinutes } from "date-fns"
import { toast } from "@/hooks/use-toast"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@/components/ui/alert-dialog"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

type OngoingTripsProps = {
  ongoingBookings: Booking[]
  vehicles: Vehicle[]
  onFinishTrip: (booking: Booking, coordinates: Coordinates) => void
}

function TripDuration({ updatedAt }: { updatedAt?: string }) {
    const [duration, setDuration] = useState("Calculating...");

    useEffect(() => {
        if (!updatedAt) return;

        const calculateDuration = () => {
            try {
                const now = new Date();
                const startTime = parseISO(updatedAt);
                const diffMinutes = differenceInMinutes(now, startTime);

                if (diffMinutes < 60) {
                    setDuration(`${diffMinutes}m ago`);
                } else {
                    const hours = Math.floor(diffMinutes / 60);
                    const minutes = diffMinutes % 60;
                    setDuration(`${hours}h ${minutes}m ago`);
                }
            } catch (error) {
                setDuration("Invalid start time");
            }
        };

        calculateDuration();
        const intervalId = setInterval(calculateDuration, 60000); // Update every minute

        return () => clearInterval(intervalId);
    }, [updatedAt]);

    return (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
             <Clock className="h-4 w-4" />
            <span>Started {duration}</span>
        </div>
    );
}


export function OngoingTrips({ ongoingBookings, vehicles, onFinishTrip }: OngoingTripsProps) {
  if (ongoingBookings.length === 0) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-2xl flex items-center gap-2">
                    <Clock className="w-6 h-6" />
                    Ongoing Trips
                </CardTitle>
                <CardDescription>
                A real-time list of all trips currently in progress.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                    <h3 className="text-xl font-medium">No Ongoing Trips</h3>
                    <p className="text-sm text-muted-foreground">Trips will appear here once they are started.</p>
                </div>
            </CardContent>
        </Card>
    )
  }

  const handleFinishTrip = (booking: Booking) => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                onFinishTrip(booking, { lat: latitude, lng: longitude });
                toast({ title: "Trip Finished", description: `Final location captured for ${booking.vehicle}.` });
            },
            (error) => {
                toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Please enable location services." });
            }
        );
    } else {
        toast({ variant: "destructive", title: "Location Error", description: "Geolocation is not supported by your browser." });
    }
  };

  const getVehicleInfo = (vehicleId: string) => {
    return vehicles.find(v => v.id === vehicleId)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl flex items-center gap-2">
            <Clock className="w-6 h-6" />
            Ongoing Trips
        </CardTitle>
        <CardDescription>
          A real-time list of all trips currently in progress.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ongoingBookings.map((booking) => {
            const vehicle = getVehicleInfo(booking.vehicleId)
            return (
              <Card key={booking.id} className="bg-card shadow-lg rounded-xl overflow-hidden animate-fade-in flex flex-col">
                <CardHeader className="bg-secondary/50 p-4 border-b">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Car className="h-5 w-5 text-primary" />
                            <CardTitle className="text-lg font-semibold">{booking.vehicle}</CardTitle>
                        </div>
                        <Badge variant="default">Ongoing</Badge>
                    </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-sm flex-grow">
                   <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Driver:</span> {booking.driver}
                    </div>
                     <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Destination:</span> {booking.toDestination}
                    </div>
                    <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                         <span className="font-medium">Time:</span> 
                         {format(new Date(booking.startDate), "MMM d")}, {booking.goingTime} – {booking.comebackTime}
                    </div>
                    <div className="flex items-start gap-2">
                        <Flag className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div>
                            <span className="font-medium">Purpose: </span> 
                            {booking.purpose}
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="p-4 pt-0 border-t mt-auto">
                  <div className="flex items-center justify-between w-full">
                    <TripDuration updatedAt={booking.updatedAt} />
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button size="sm" variant="outline">
                                Finish Trip
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Confirm Finish</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to finish this trip? This will move the booking to the "History" state and capture your final location.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Close</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleFinishTrip(booking)}>
                                    Confirm Finish
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

    