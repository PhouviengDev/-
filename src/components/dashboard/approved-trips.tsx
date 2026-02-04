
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
import { Car, User, MapPin, Clock, Calendar, ShieldCheck, Flag, AlertTriangle, ArrowRight, Users, Check, ChevronsUpDown } from "lucide-react"
import { format, parse, differenceInMilliseconds, intervalToDuration, parseISO } from "date-fns"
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
import { cn } from "@/lib/utils"
import Image from "next/image"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { useAppContext } from "@/context/app-context"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command"
import { checkOverlap } from "@/lib/utils"

type ApprovedTripsProps = {
  approvedBookings: Booking[]
  onStartTrip: (booking: Booking, startKilometers: number) => void
  onCancelTrip: (booking: Booking) => void
  onUpdateBooking: (bookingId: string, bookingData: Partial<Booking>) => void;
}

function TripCountdown({ startDate, goingTime }: { startDate: string, goingTime: string }) {
    const [countdown, setCountdown] = useState("");
    const [urgency, setUrgency] = useState<"low" | "medium" | "high">("low");

    useEffect(() => {
        const calculateCountdown = () => {
            try {
                const now = new Date();
                const departureTime = parse(`${startDate} ${goingTime}`, 'yyyy-MM-dd HH:mm', new Date());

                if (now >= departureTime) {
                    setCountdown("ກຽມອອກເດີນທາງ");
                    setUrgency("high");
                    return;
                }

                const diff = differenceInMilliseconds(departureTime, now);
                
                if (diff < 15 * 60 * 1000) { // Less than 15 minutes
                    setUrgency("high");
                } else if (diff < 60 * 60 * 1000) { // Less than 1 hour
                    setUrgency("medium");
                } else {
                    setUrgency("low");
                }

                const duration = intervalToDuration({ start: 0, end: diff });
                
                let parts = [];
                if (duration.days) parts.push(`${duration.days}d`);
                if (duration.hours) parts.push(`${duration.hours}h`);
                if (duration.minutes) parts.push(`${duration.minutes} ນາທີ`);
                if (parts.length === 0 && duration.seconds) parts.push(`${duration.seconds}s`);

                setCountdown(`ໃນ ${parts.join(' ')}`);

            } catch (error) {
                setCountdown("Invalid time");
            }
        };

        calculateCountdown();
        const intervalId = setInterval(calculateCountdown, 1000); // Update every second

        return () => clearInterval(intervalId);
    }, [startDate, goingTime]);

    const urgencyStyles = {
        low: "text-muted-foreground",
        medium: "text-chart-4",
        high: "text-destructive font-bold animate-pulse",
    };

    return (
        <div className={cn("flex items-center gap-2", urgencyStyles[urgency])}>
             <AlertTriangle className={cn("h-4 w-4", urgency === 'low' && 'text-muted-foreground')} />
            <span className="text-xs">{countdown}</span>
        </div>
    );
}

function StartTripDialog({ booking, vehicle, onStartTrip }: { booking: Booking, vehicle?: Vehicle, onStartTrip: (booking: Booking, startKilometers: number) => void }) {
    const [kilometers, setKilometers] = useState<string>("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    useEffect(() => {
        if (isDialogOpen && vehicle) {
            setKilometers(vehicle.lastKilometers?.toString() || "");
        }
    }, [isDialogOpen, vehicle]);

    const handleStartTrip = () => {
        const startKilometers = parseFloat(kilometers);
        if (isNaN(startKilometers) || startKilometers < 0) {
            toast({ variant: "destructive", title: "Invalid Input", description: "Please enter a valid kilometer value." });
            return;
        }

        onStartTrip(booking, startKilometers);
        setIsDialogOpen(false);
        toast({ title: "Trip Started", description: `Kilometers captured for ${booking.vehicle}.` });
    };

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                <Button size="xs">ເລີ່ມເດີນທາງ</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>ຢືນຢັນອອກເດີນທາງ</DialogTitle>
                    <DialogDescription>
                        ກະລຸນາໃສ່ເລກກິໂລແມັດເລີ່ມຕົ້ນກ່ອນເລີ່ມການເດີນທາງ.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                    <Label htmlFor="start-kilometers">ກິໂລແມັດເລີ່ມຕົ້ນ</Label>
                    <Input
                        id="start-kilometers"
                        type="number"
                        placeholder={`ເລີ່ມຕົ້ນ: ${vehicle?.lastKilometers || 0}`}
                        value={kilometers}
                        onChange={(e) => setKilometers(e.target.value)}
                    />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                         <Button variant="ghost">ຍົກເລີກ</Button>
                    </DialogClose>
                    <Button onClick={handleStartTrip}>ຢືນຢັນອອກເດີນທາງ</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function TransferDriverDialog({ booking }: { booking: Booking }) {
    const { availableDrivers, assignDriver } = useAppContext();
    const [isOpen, setIsOpen] = useState(false);
    const [selectedDriver, setSelectedDriver] = useState<string>('');
    const [comboboxOpen, setComboboxOpen] = useState(false);

    const otherAvailableDrivers = availableDrivers.filter(d => d.name !== booking.driver);

    const handleTransfer = () => {
        if (!selectedDriver) {
            toast({ variant: "destructive", title: "No Driver Selected", description: "Please select a driver to transfer the trip to." });
            return;
        }
        assignDriver(booking, selectedDriver);
        setIsOpen(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button size="xs" variant="outline">ໂອນຖ້ຽວ</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>ໂອນຖ້ຽວໃຫ້ໂຊເຟີຄົນອື່ນ</DialogTitle>
                    <DialogDescription>
                        ເລືອກໂຊເຟີທີ່ວ່າງເພື່ອໂອນການເດີນທາງປ່ຽນແທນ
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                    <Label>ໂຊເຟີທີ່ວ່າງ</Label>
                     <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full justify-between">
                                {selectedDriver || "ເລືອກໂຊເຟີ..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                                <CommandInput placeholder="ຄົ້ນຫາໂຊເຟີ..." />
                                <CommandList>
                                <CommandEmpty>ບໍ່ພົບໂຊເຟີທີ່ວ່າງ.</CommandEmpty>
                                <CommandGroup>
                                    {otherAvailableDrivers.map((driver) => (
                                        <CommandItem
                                            key={driver.id}
                                            value={driver.name}
                                            onSelect={(currentValue) => {
                                                setSelectedDriver(currentValue === selectedDriver ? "" : driver.name);
                                                setComboboxOpen(false);
                                            }}
                                        >
                                            <Check className={cn("mr-2 h-4 w-4", selectedDriver === driver.name ? "opacity-100" : "opacity-0")} />
                                            {driver.name}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="ghost">ຍົກເລີກ</Button>
                    </DialogClose>
                    <Button onClick={handleTransfer} disabled={!selectedDriver}>ຢືນຢັນການໂອນ</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function VehicleSelector({ booking, onUpdateBooking }: { booking: Booking; onUpdateBooking: (bookingId: string, bookingData: Partial<Booking>) => void }) {
    const { vehicles, allBookings } = useAppContext();
    const [popoverOpen, setPopoverOpen] = useState(false);
    
    const availableVehicles = useMemo(() => {
        const otherBookings = allBookings.filter(
            b => b.id !== booking.id && (b.status === 'Approved' || b.status === 'Ongoing')
        );
    
        return vehicles.filter(vehicle => {
            if (vehicle.status === 'Maintenance') {
                return false;
            }
            const vehicleBookings = otherBookings.filter(b => b.vehicleId === vehicle.id);
            return !vehicleBookings.some(b => checkOverlap(b, booking));
        });
    }, [allBookings, vehicles, booking]);

    const currentVehicle = vehicles.find(v => v.id === booking.vehicleId);

    const handleVehicleChange = (newVehicleId: string) => {
        const newVehicle = vehicles.find(v => v.id === newVehicleId);
        if (newVehicle) {
            onUpdateBooking(booking.id, {
                vehicleId: newVehicle.id,
                vehicle: newVehicle.name,
                imageUrl: newVehicle.imageUrl,
                dataAiHint: newVehicle.dataAiHint,
            });
            toast({
                title: "Vehicle Updated",
                description: `Booking reassigned to ${newVehicle.name}.`
            });
        }
        setPopoverOpen(false);
    };

    return (
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="ghost"
                    role="combobox"
                    className="w-auto h-auto p-0 font-semibold text-base"
                >
                    <span className="truncate">{currentVehicle?.name || booking.vehicle}</span>
                    <ChevronsUpDown className="ml-1 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[250px] p-0">
                <Command>
                    <CommandInput placeholder="Search vehicle..." />
                    <CommandList>
                        <CommandEmpty>No vehicles found.</CommandEmpty>
                        <CommandGroup>
                            {availableVehicles.map((vehicle) => (
                                <CommandItem
                                    key={vehicle.id}
                                    value={`${vehicle.name} ${vehicle.licensePlate}`}
                                    onSelect={() => handleVehicleChange(vehicle.id)}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            booking.vehicleId === vehicle.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {vehicle.name} ({vehicle.licensePlate})
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

export function ApprovedTrips({ approvedBookings, onStartTrip, onCancelTrip, onUpdateBooking }: ApprovedTripsProps) {
  const { user, drivers, vehicles } = useAppContext();

  const groupedBookings = useMemo(() => {
    const acc: Record<string, Booking[]> = {};
    approvedBookings.forEach(booking => {
        const date = booking.startDate;
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(booking);
    });

    // Sort bookings within each day by start time
    for (const date in acc) {
        acc[date].sort((a, b) => {
            try {
                const timeA = parse(a.goingTime, 'HH:mm', new Date());
                const timeB = parse(b.goingTime, 'HH:mm', new Date());
                return timeA.getTime() - timeB.getTime();
            } catch {
                return 0;
            }
        });
    }
    
    return acc;
  }, [approvedBookings]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedBookings).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  }, [groupedBookings]);


  if (approvedBookings.length === 0) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-lg flex items-center gap-2">
                    ລາຍການທີ່ກຽມພ້ອມອອກເດີນທາງ
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                    <h3 className="text-xl font-medium">ບໍ່ມີລາຍການເດີນທາງທີ່ໄດ້ຮັບອະນຸມັດ</h3>
                    <p className="text-sm text-muted-foreground">ລາຍການຈອງທີ່ໄດ້ຮັບອະນຸມັດຈະສະແດງຢູ່ນີ້ເມື່ອໄດ້ຮັບການຢືນຢັນແລ້ວ.</p>
                </div>
            </CardContent>
        </Card>
    )
  }

  const handleCancelTrip = (booking: Booking) => {
    onCancelTrip(booking);
    toast({
        title: "Booking Cancelled",
        description: `The booking for ${booking.vehicle} has been cancelled.`
    })
  }

  const getVehicleInfo = (vehicleId: string) => {
    return vehicles.find(v => v.id === vehicleId)
  }

  const getDriverInfo = (booking: Booking): Driver | undefined => {
    const directMatch = drivers.find(d => d.name === booking.driver);
    if (directMatch) {
      return directMatch;
    }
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
            ລາຍການທີ່ກຽມພ້ອມອອກເດີນທາງ
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {sortedDates.map((date) => (
            <div key={date}>
                <h3 className="mb-2 text-lg font-semibold">{format(parseISO(date), "EEEE, LLL dd, yyyy")}</h3>
                <div className="grid gap-4 grid-cols-1">
                    {groupedBookings[date].map((booking) => {
                        const vehicle = getVehicleInfo(booking.vehicleId);
                        const driver = getDriverInfo(booking);
                        const driverName = driver ? driver.name : booking.driver;
                        const driverImage = driver ? driver.imageUrl : undefined;
                        const otherAttendees = (booking.attendees || []).filter(name => name !== booking.user);

                        return (
                        <Card key={booking.id} className="bg-card shadow-lg rounded-xl overflow-hidden animate-fade-in flex flex-col">
                            <div className="flex flex-col flex-grow">
                                <CardHeader className="bg-secondary/50 p-3 border-b flex-row items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <VehicleSelector booking={booking} onUpdateBooking={onUpdateBooking} />
                                    </div>
                                    <Badge variant="outline">{vehicle?.licensePlate || "N/A"}</Badge>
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
                                    </div>
                                    {booking.user && (
                                        <div className="flex items-start gap-2 pt-2 border-t">
                                            <User className="h-4 w-4 text-chart-5 mt-0.5 flex-shrink-0" />
                                            <div>
                                                <p className="font-semibold">ຜູ້ຈອງ</p>
                                                <p className="text-muted-foreground">{booking.user}</p>
                                            </div>
                                        </div>
                                    )}
                                    {otherAttendees.length > 0 && (
                                        <div className="flex items-start gap-2 pt-2 border-t">
                                            <Users className="h-4 w-4 text-chart-4 mt-0.5 flex-shrink-0" />
                                            <div>
                                                <p className="font-semibold">ຜູ້ເດີນທາງ</p>
                                                <p className="text-muted-foreground">{otherAttendees.join(', ')}</p>
                                            </div>
                                        </div>
                                    )}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2 text-sm mt-4">
                                        <div className="flex items-start gap-2">
                                            <Calendar className="h-4 w-4 text-chart-1 mt-0.5 flex-shrink-0" />
                                            <div>
                                                <p className="font-semibold">ເວລາ</p>
                                                <p className="text-muted-foreground">{booking.goingTime} - {booking.comebackTime}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <MapPin className="h-4 w-4 text-chart-2 mt-0.5 flex-shrink-0" />
                                            <div>
                                                <p className="font-semibold">ປາຍທາງ</p>
                                                <div className="flex items-center gap-1 text-muted-foreground">
                                                    <span>{booking.toDestination}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <Flag className="h-4 w-4 text-chart-3 mt-0.5 flex-shrink-0" />
                                            <div>
                                                <p className="font-semibold">ຈຸດປະສົງ</p>
                                                <p className="text-muted-foreground">{booking.purpose}</p>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="p-3 border-t mt-auto">
                                <div className="flex items-center justify-between w-full">
                                    <TripCountdown startDate={booking.startDate} goingTime={booking.goingTime} />
                                    <div className="flex items-center gap-2">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="xs" variant="destructive">
                                                    ຍົກເລີກ
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>ທ່ານແນ່ໃຈບໍ່?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        ຍົກເລີກການຈອງ ແລະ ປ່ອຍລົດ ແລະ ຄົນຂັບ.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>ປິດ</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleCancelTrip(booking)}>
                                                        ຢືນຢັນການຍົກເລີກ
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                        {booking.driver !== 'ຂໍຂັບເອງ' && <TransferDriverDialog booking={booking} />}
                                        <StartTripDialog booking={booking} vehicle={vehicle as Vehicle} onStartTrip={onStartTrip} />
                                    </div>
                                </div>
                                </CardFooter>
                            </div>
                        </Card>
                        )
                    })}
                </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
