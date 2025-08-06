
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card"
import type { Booking, Vehicle, Coordinates, Driver, ArrivalPoint } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Car, User, MapPin, Clock, Calendar, Flag, Pin, ArrowRight, Users } from "lucide-react"
import { format, parseISO, differenceInMinutes, parse } from "date-fns"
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
import { useEffect, useState, useMemo } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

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

function OngoingTripCard({ booking, vehicle, driver, onAddArrival, onFinishTrip }: {
    booking: Booking;
    vehicle?: Vehicle;
    driver?: Driver;
    onAddArrival: (booking: Booking, coordinates: Coordinates) => void;
    onFinishTrip: (booking: Booking, coordinates: Coordinates) => void;
}) {
    const [isArrivalAlertOpen, setIsArrivalAlertOpen] = useState(false);

    const handleAddArrival = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    onAddArrival(booking, { lat: latitude, lng: longitude });
                    setIsArrivalAlertOpen(false);
                },
                (error) => {
                    toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Please enable location services." });
                }
            );
        } else {
            toast({ variant: "destructive", title: "Location Error", description: "Geolocation is not supported by your browser." });
        }
    };

    const handleFinishTrip = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    onFinishTrip(booking, { lat: latitude, lng: longitude });
                },
                (error) => {
                    toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Please enable location services." });
                }
            );
        } else {
            toast({ variant: "destructive", title: "Location Error", description: "Geolocation is not supported by your browser." });
        }
    }

    return (
        <Card key={booking.id} className="bg-card shadow-lg rounded-xl overflow-hidden animate-fade-in flex flex-col">
            <div className="flex flex-col flex-grow">
                <CardHeader className="bg-secondary/50 p-3 border-b flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        {vehicle && (
                             <Avatar className="h-8 w-8">
                                <AvatarImage src={vehicle.imageUrl} alt={vehicle.name} />
                                <AvatarFallback>{vehicle.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                        )}
                        <CardTitle className="text-base font-semibold">{booking.vehicle}</CardTitle>
                    </div>
                    <Badge variant="outline">{vehicle?.licensePlate || 'N/A'}</Badge>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-sm flex-grow">
                     <div className="flex items-center justify-between">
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
                        <Badge variant="default">Ongoing</Badge>
                    </div>
                    
                     {booking.attendees && booking.attendees.length > 0 && (
                        <div className="flex items-start gap-2 pt-2 border-t">
                            <Users className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-semibold">Attendees</p>
                                <p className="text-muted-foreground">{booking.attendees.join(', ')}</p>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2 text-sm mt-4">
                        <div className="flex items-start gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-semibold">Time</p>
                                <p className="text-muted-foreground">{booking.goingTime} - {booking.comebackTime}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-semibold">Route</p>
                                <div className="flex items-center gap-1 text-muted-foreground">
                                    <span>{booking.fromDestination}</span>
                                    <ArrowRight className="h-3 w-3"/>
                                    <span>{booking.toDestination}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <Flag className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-semibold">Purpose</p>
                                <p className="text-muted-foreground">{booking.purpose}</p>
                            </div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="p-4 pt-0 border-t mt-auto">
                <div className="flex items-center justify-between w-full">
                    <TripDuration updatedAt={booking.updatedAt} />
                    <div className="flex items-center gap-2">
                        <AlertDialog open={isArrivalAlertOpen} onOpenChange={setIsArrivalAlertOpen}>
                            <AlertDialogTrigger asChild>
                                <Button size="sm" variant="secondary">
                                    <Pin className="h-4 w-4 mr-2" />
                                    Arrive
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Log Arrival</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Are you sure you want to log an arrival at your current location? A new arrival point will be saved.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleAddArrival}>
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
                                    <AlertDialogAction onClick={handleFinishTrip}>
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
}

export function OngoingTrips({ ongoingBookings, vehicles, drivers, onAddArrival, onFinishTrip }: OngoingTripsProps) {
  const groupedBookings = useMemo(() => {
    return ongoingBookings.reduce((acc, booking) => {
        const date = booking.startDate;
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(booking);
        return acc;
    }, {} as Record<string, Booking[]>);
  }, [ongoingBookings]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedBookings).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  }, [groupedBookings]);
    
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
         <div className="space-y-6">
          {sortedDates.map((date) => (
            <div key={date}>
                <h3 className="mb-2 text-lg font-semibold">{format(parseISO(date), "EEEE, LLL dd, yyyy")}</h3>
                <div className="grid gap-4 grid-cols-1">
                {groupedBookings[date].map((booking) => (
                    <OngoingTripCard 
                        key={booking.id}
                        booking={booking}
                        vehicle={getVehicleInfo(booking.vehicleId)}
                        driver={getDriverInfo(booking.driver)}
                        onAddArrival={onAddArrival}
                        onFinishTrip={onFinishTrip}
                    />
                ))}
                </div>
            </div>
           ))}
        </div>
      </CardContent>
    </Card>
  )
}
