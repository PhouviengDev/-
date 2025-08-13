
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
import { Car, User, MapPin, Clock, Calendar, Flag, Pin, ArrowRight, Users, Gauge } from "lucide-react"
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from "@/components/ui/dialog"
import { useEffect, useState, useMemo } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAppContext } from "@/context/app-context"

type OngoingTripsProps = {
  ongoingBookings: Booking[]
  vehicles: Vehicle[]
  drivers: Driver[]
  onAddArrival: (booking: Booking, coordinates: Coordinates) => void
  onFinishTrip: (booking: Booking, coordinates: Coordinates, endKilometers: number) => void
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
                    setDuration(`${diffMinutes} ນາທີກ່ອນ`);
                } else {
                    const hours = Math.floor(diffMinutes / 60);
                    const minutes = diffMinutes % 60;
                    setDuration(`${hours} ຊົ່ວໂມງ ${minutes} ນາທີກ່ອນ`);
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
            <span>ເລີ່ມ {duration}</span>
        </div>
    );
}

function FinishTripDialog({ booking, onFinishTrip }: { booking: Booking, onFinishTrip: (booking: Booking, coordinates: Coordinates, endKilometers: number) => void }) {
    const [kilometers, setKilometers] = useState<string>("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleFinishTrip = () => {
        const endKilometers = parseFloat(kilometers);
        if (isNaN(endKilometers) || endKilometers <= (booking.startKilometers || 0)) {
            toast({ variant: "destructive", title: "Invalid Input", description: `Please enter a valid kilometer value greater than the start (${booking.startKilometers || 0} km).` });
            return;
        }

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    onFinishTrip(booking, { lat: latitude, lng: longitude }, endKilometers);
                    setIsDialogOpen(false);
                },
                (error) => {
                    toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Please enable location services." });
                }
            );
        } else {
            toast({ variant: "destructive", title: "Location Error", description: "Geolocation is not supported by your browser." });
        }
    };

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                    ສິ້ນສຸດການເດີນທາງ
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>ຢືນຢັນການສິ້ນສຸດ</DialogTitle>
                    <DialogDescription>
                        ກະລຸນາໃສ່ເລກກິໂລແມັດສຸດທ້າຍກ່ອນສິ້ນສຸດການເດີນທາງ.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                    <Label htmlFor="kilometers">ກິໂລແມັດ</Label>
                    <Input
                        id="kilometers"
                        type="number"
                        placeholder={`e.g. > ${booking.startKilometers || 15000}`}
                        value={kilometers}
                        onChange={(e) => setKilometers(e.target.value)}
                    />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                         <Button variant="ghost">ຍົກເລີກ</Button>
                    </DialogClose>
                    <Button onClick={handleFinishTrip}>ຢືນຢັນການສິ້ນສຸດ</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


function OngoingTripCard({ booking, vehicle, driver, onAddArrival, onFinishTrip }: {
    booking: Booking;
    vehicle?: Vehicle;
    driver?: Driver;
    onAddArrival: (booking: Booking, coordinates: Coordinates) => void;
    onFinishTrip: (booking: Booking, coordinates: Coordinates, endKilometers: number) => void;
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

    const driverName = driver ? driver.name : booking.driver;
    const driverImage = driver ? driver.imageUrl : undefined;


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
                                {driverImage && <AvatarImage src={driverImage} alt={driverName} />}
                                <AvatarFallback>{driverName ? driverName.charAt(0) : 'D'}</AvatarFallback>
                            </Avatar>
                            <div>
                                <p className="font-semibold">{driverName}</p>
                                <p className="text-xs text-muted-foreground">ໂຊເຟີ</p>
                            </div>
                        </div>
                        <Badge variant="default">ກຳລັງເດີນທາງ</Badge>
                    </div>
                    
                     {booking.attendees && booking.attendees.length > 0 && (
                        <div className="flex items-start gap-2 pt-2 border-t">
                            <Users className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-semibold">ຜູ້ເດີນທາງ</p>
                                <p className="text-muted-foreground">{booking.attendees.join(', ')}</p>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2 text-sm mt-4">
                        <div className="flex items-start gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-semibold">ເວລາ</p>
                                <p className="text-muted-foreground">{booking.goingTime} - {booking.comebackTime}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-semibold">ເສັ້ນທາງ</p>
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
                                <p className="font-semibold">ຈຸດປະສົງ</p>
                                <p className="text-muted-foreground">{booking.purpose}</p>
                            </div>
                        </div>
                    </div>
                     {booking.startKilometers !== undefined && (
                        <div className="flex items-start gap-2 pt-2 border-t text-sm">
                            <Gauge className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                             <div>
                                <p className="font-semibold">ເລກກິໂລແມັດເລີ່ມຕົ້ນ</p>
                                <p className="text-muted-foreground">{booking.startKilometers} km</p>
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="p-4 pt-0 border-t mt-auto">
                <div className="flex items-center justify-between w-full">
                    <TripDuration updatedAt={booking.updatedAt} />
                    <div className="flex items-center gap-2">
                        <AlertDialog open={isArrivalAlertOpen} onOpenChange={setIsArrivalAlertOpen}>
                            <AlertDialogTrigger asChild>
                                <Button size="sm" variant="secondary">
                                    <Pin className="h-4 w-4 mr-2" />
                                    ມາຮອດ
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>ບັນທຶກການມາຮອດ</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການບັນທຶກການມາຮອດສະຖານທີ່ປັດຈຸບັນຂອງທ່ານ? ຈຸດມາຮອດໃໝ່ຈະຖືກບັນທຶກ.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>ຍົກເລີກ</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleAddArrival}>
                                        ຢືນຢັນການມາຮອດ
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>

                        <FinishTripDialog booking={booking} onFinishTrip={onFinishTrip} />

                    </div>
                </div>
                </CardFooter>
            </div>
        </Card>
    )
}

export function OngoingTrips({ ongoingBookings, vehicles, drivers, onAddArrival, onFinishTrip }: OngoingTripsProps) {
  const { user } = useAppContext();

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
                <CardTitle className="font-headline text-lg flex items-center gap-2">
                    <Clock className="w-6 h-6" />
                    ລາຍການທີ່ກຳລັງເດີນທາງ
                </CardTitle>
                <CardDescription>
                ລາຍການການເດີນທາງທັງໝົດທີ່ກຳລັງດຳເນີນໃນເວລາຈິງ.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                    <h3 className="text-xl font-medium">ບໍ່ມີລາຍການທີ່ກຳລັງເດີນທາງ</h3>
                    <p className="text-sm text-muted-foreground">ລາຍການເດີນທາງຈະປາກົດຢູ່ບ່ອນນີ້ເມື່ອເລີ່ມຕົ້ນແລ້ວ.</p>
                </div>
            </CardContent>
        </Card>
    )
  }

  const getVehicleInfo = (vehicleId: string) => {
    return vehicles.find(v => v.id === vehicleId)
  }

  const getDriverInfo = (booking: Booking): Driver | undefined => {
    // First, try to find a driver by exact name match.
    const directMatch = drivers.find(d => d.name === booking.driver);
    if (directMatch) {
      return directMatch;
    }
    
    // If no direct match, and booking user exists, try to find driver by user's email.
    if (user && booking.user === user.displayName) {
      const emailMatch = drivers.find(d => d.email === user.email);
      if (emailMatch) {
        return emailMatch;
      }
    }
    
    return undefined;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-lg flex items-center gap-2">
            <Clock className="w-6 h-6" />
            ລາຍການທີ່ກຳລັງເດີນທາງ
        </CardTitle>
        <CardDescription>
          ລາຍການການເດີນທາງທັງໝົດທີ່ກຳລັງດຳເນີນໃນເວລາຈິງ.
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
                        driver={getDriverInfo(booking)}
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
