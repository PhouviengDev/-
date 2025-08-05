
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card"
import type { Booking, Vehicle, Coordinates, Driver } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Car, User, MapPin, Clock, Calendar, Flag, Pin } from "lucide-react"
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
import Image from "next/image"

type OngoingTripsProps = {
  ongoingBookings: Booking[]
  vehicles: Vehicle[]
  drivers: Driver[]
  onAddArrival: (booking: Booking, coordinates: Coordinates) => void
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


export function OngoingTrips({ ongoingBookings, vehicles, drivers, onAddArrival, onFinishTrip }: OngoingTripsProps) {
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

  const handleActionWithLocation = (
    action: (booking: Booking, coords: Coordinates) => void, 
    booking: Booking,
    successTitle: string,
    successDescription: string
  ) => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                action(booking, { lat: latitude, lng: longitude });
                toast({ title: successTitle, description: successDescription });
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

  const getDriverInfo = (driverName: string) => {
    return drivers.find(d => d.name === driverName);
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
        <div className="grid gap-4 grid-cols-1">
          {ongoingBookings.map((booking) => {
            const vehicle = getVehicleInfo(booking.vehicleId);
            const driver = getDriverInfo(booking.driver);
            return (
              <Card key={booking.id} className="bg-card shadow-lg rounded-xl overflow-hidden animate-fade-in flex flex-col">
                <div className="flex flex-col flex-grow">
                    <CardHeader className="bg-secondary/50 p-4 border-b">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                {vehicle && (
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={vehicle.imageUrl} alt={vehicle.name} />
                                        <AvatarFallback>{vehicle.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                )}
                                <CardTitle className="text-lg font-semibold">{booking.vehicle}</CardTitle>
                            </div>
                            <Badge variant="default">Ongoing</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 space-y-3 text-sm flex-grow">
                    <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                                <AvatarImage src={driver?.imageUrl} alt={driver?.name} />
                                <AvatarFallback>{driver?.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                                <p className="font-semibold">{driver?.name}</p>
                                <p className="text-xs text-muted-foreground">Assigned Driver</p>
                            </div>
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
                        <div className="flex items-center gap-2">
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button size="sm" variant="secondary">
                                        <Pin className="h-4 w-4 mr-2" />
                                        Arrive
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Confirm Arrival</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will log the current location as an arrival point for this trip. Are you sure?
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleActionWithLocation(
                                            onAddArrival,
                                            booking,
                                            'Arrival Logged',
                                            'A new arrival location has been saved.'
                                        )}>
                                            Confirm Arrival
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>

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
                                        <AlertDialogAction onClick={() => handleActionWithLocation(
                                            onFinishTrip,
                                            booking,
                                            'Trip Finished',
                                            `Final location captured for ${booking.vehicle}.`
                                        )}>
                                            Confirm Finish
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </div>
                    </CardFooter>
                </div>
              </Card>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
