
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Booking, Vehicle, Coordinates } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Car, User, MapPin, Clock, Calendar, ShieldCheck } from "lucide-react"
import { format } from "date-fns"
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

type ApprovedTripsProps = {
  approvedBookings: Booking[]
  vehicles: Vehicle[]
  onStartTrip: (booking: Booking, coordinates: Coordinates) => void
}

export function ApprovedTrips({ approvedBookings, vehicles, onStartTrip }: ApprovedTripsProps) {
  if (approvedBookings.length === 0) {
    return null // Don't render if there are no approved trips
  }

  const handleStartTrip = (booking: Booking) => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                onStartTrip(booking, { lat: latitude, lng: longitude });
                toast({ title: "Trip Started", description: `Location captured for ${booking.vehicle}.` });
            },
            (error) => {
                toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Please enable location services." });
                console.error("Geolocation error:", error);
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
            <ShieldCheck className="w-6 h-6" />
            Approved Trips
        </CardTitle>
        <CardDescription>
          A list of all confirmed bookings ready for departure.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {approvedBookings.map((booking) => {
            const vehicle = getVehicleInfo(booking.vehicleId)
            return (
              <Card key={booking.id} className="bg-white dark:bg-card shadow-lg rounded-xl overflow-hidden animate-fade-in">
                <CardHeader className="bg-secondary/50 p-4 border-b">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-semibold flex items-center gap-2">
                            <Car className="h-5 w-5" />
                            {booking.vehicle}
                        </CardTitle>
                        <Badge variant="default" className="text-xs">Approved</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{vehicle?.licensePlate || "N/A"}</p>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-sm">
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
                         <span className="font-medium">Date:</span> {format(new Date(booking.startDate), "MMM dd, yyyy")}
                    </div>
                    <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Time:</span> {booking.goingTime} – {booking.comebackTime}
                    </div>
                    <div className="border-t pt-2 mt-2">
                        <p className="text-muted-foreground"><span className="font-medium">Purpose:</span> {booking.purpose}</p>
                    </div>
                </CardContent>
                <CardDescription className="p-4 pt-0">
                  <AlertDialog>
                      <AlertDialogTrigger asChild>
                           <Button size="sm" className="w-full">
                                Start Trip
                            </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                          <AlertDialogHeader>
                              <AlertDialogTitle>Confirm Start</AlertDialogTitle>
                              <AlertDialogDescription>
                                  Are you sure you want to start this trip? This will move the booking to the "Ongoing" state and capture your current location.
                              </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                              <AlertDialogCancel>Close</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleStartTrip(booking)}>
                                  Confirm Start
                              </AlertDialogAction>
                          </AlertDialogFooter>
                      </AlertDialogContent>
                  </AlertDialog>
                </CardDescription>
              </Card>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
