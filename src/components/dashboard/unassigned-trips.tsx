
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card"
import type { Booking, Vehicle } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { useAppContext } from "@/context/app-context"
import { toast } from "@/hooks/use-toast"
import { format, parseISO } from 'date-fns';
import { MapPin, ArrowRight, Users, Calendar, Hand, ChevronsUpDown, Check, User, AlertTriangle } from "lucide-react";
import { useMemo, useState } from "react"
import { checkOverlap } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command"
import { cn } from "@/lib/utils"
import { Badge } from "../ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

function UnassignedTripItem({ booking }: { booking: Booking }) {
    const { user, approveBooking, updateBooking, vehicles, allBookings, isApprover } = useAppContext();
    const [popoverOpen, setPopoverOpen] = useState(false);
    const currentVehicle = vehicles.find(v => v.id === booking.vehicleId);
    const otherAttendees = (booking.attendees || []).filter(name => name !== booking.user);

    const otherRequests = allBookings.filter(b => 
        b.id !== booking.id &&
        b.vehicleId === booking.vehicleId &&
        b.status === 'Requesting'
    );


    const getAvailableVehiclesForBooking = (booking: Booking): Vehicle[] => {
        const otherBookings = allBookings.filter(
            b => b.id !== booking.id && (b.status === 'Approved' || b.status === 'Ongoing')
        );
    
        return vehicles.filter(vehicle => {
            if (vehicle.status === 'Maintenance' || vehicle.type === 'ລົດຈັກ') {
                return false;
            }

            const isMultiDayTrip = (vehicle.bookingStatus === 'Ongoing' || vehicle.bookingStatus === 'Approved') && vehicle.startDate && vehicle.endDate && vehicle.startDate !== vehicle.endDate;
            if (isMultiDayTrip) {
                return false;
            }

            const vehicleBookings = otherBookings.filter(b => b.vehicleId === vehicle.id);
            return !vehicleBookings.some(b => checkOverlap(b, booking));
        });
    };

    const availableVehicles = getAvailableVehiclesForBooking(booking);

    const handleVehicleChange = (newVehicleId: string) => {
        const newVehicle = vehicles.find(v => v.id === newVehicleId);
        if (newVehicle) {
            updateBooking(booking.id, {
                vehicleId: newVehicle.id,
                vehicle: newVehicle.name,
                imageUrl: newVehicle.imageUrl,
                dataAiHint: newVehicle.dataAiHint,
            });
        }
        setPopoverOpen(false);
    };

    const handleAcceptTrip = () => {
        if (!user || !user.displayName) {
            toast({ variant: "destructive", title: "Error", description: "You must be logged in to accept a trip." });
            return;
        }
        
        // This is where the conflict check should happen before approving.
        const vehicleBookings = allBookings.filter(b => b.vehicleId === booking.vehicleId && (b.status === 'Approved' || b.status === 'Ongoing'));
        const hasConflict = vehicleBookings.some(b => checkOverlap(b, booking));

        if (hasConflict) {
             toast({
                variant: "destructive",
                title: "Vehicle Conflict",
                description: `This vehicle is already booked for an overlapping time. Please choose another vehicle.`,
             });
             return;
        }

        approveBooking(booking, user);
        toast({ title: "Trip Approved", description: `You have approved the trip for ${booking.vehicle}.`});
    };

    return (
        <Card className="bg-card shadow-lg rounded-xl overflow-hidden animate-fade-in flex flex-col">
            <CardHeader className="bg-secondary/50 p-3 border-b flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={popoverOpen}
                            className="w-full sm:w-auto justify-between"
                            >
                            <span className="truncate">{currentVehicle ? `${currentVehicle.name} (${currentVehicle.licensePlate})` : booking.vehicle}</span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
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
                </div>
                <Badge variant="outline">{currentVehicle?.licensePlate || "N/A"}</Badge>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-sm flex-grow">
                {otherRequests.length > 0 && (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Badge variant="destructive" className="cursor-help">
                                    <AlertTriangle className="h-4 w-4 mr-2" />
                                    ມີຄຳຂໍອື່ນໆສຳລັບລົດຄັນນີ້ ({otherRequests.length})
                                </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="space-y-2 p-1">
                                    <p className="font-semibold text-base">Other Requests</p>
                                    {otherRequests.map(req => (
                                        <div key={req.id} className="text-xs border-t pt-2">
                                            <p><strong>User:</strong> {req.user}</p>
                                            <p><strong>Date:</strong> {format(parseISO(req.startDate), "LLL dd, yyyy")}</p>
                                            <p><strong>Time:</strong> {req.goingTime} - {req.comebackTime}</p>
                                        </div>
                                    ))}
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                 )}
                 <div className="flex items-start gap-2">
                    <Calendar className="h-4 w-4 text-chart-1 mt-0.5" />
                    <div>
                        <p className="font-semibold">ເວລາ</p>
                        <p className="text-muted-foreground">{format(parseISO(booking.startDate), "LLL dd, yyyy")} at {booking.goingTime} - {booking.comebackTime}</p>
                    </div>
                </div>
                <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-chart-2 mt-0.5" />
                    <div>
                        <p className="font-semibold">ເສັ້ນທາງ</p>
                        <div className="flex items-center gap-1 text-muted-foreground">
                            <span>{booking.fromDestination}</span>
                            <ArrowRight className="h-3 w-3" />
                            <span>{booking.toDestination}</span>
                        </div>
                    </div>
                </div>
                {booking.user && (
                     <div className="flex items-start gap-2">
                        <User className="h-4 w-4 text-chart-5 mt-0.5" />
                        <div>
                            <p className="font-semibold">ຜູ້ຈອງ</p>
                            <p className="text-muted-foreground">{booking.user}</p>
                        </div>
                    </div>
                )}
                {otherAttendees.length > 0 && (
                   <div className="flex items-start gap-2">
                        <Users className="h-4 w-4 text-chart-4 mt-0.5" />
                        <div>
                            <p className="font-semibold">ຜູ້ຮ່ວມເດີນທາງ</p>
                            <p className="text-muted-foreground">{otherAttendees.join(', ')}</p>
                        </div>
                    </div>
                )}
            </CardContent>
            <CardFooter className="p-3 border-t mt-auto">
                <div className="flex items-center justify-end w-full">
                    <Button size="sm" onClick={handleAcceptTrip}>
                        <Hand className="h-4 w-4 mr-2" />
                        {isApprover ? 'ອະນຸມັດ' : 'ຮັບຖ້ຽວນີ້'}
                    </Button>
                </div>
            </CardFooter>
        </Card>
    );
}

export function UnassignedTrips() {
    const { bookings, user, isDriver, drivers, isApprover } = useAppContext();
    const unassignedBookings = useMemo(() => {
        if (isApprover) {
            return bookings.requesting.sort((a, b) => {
                try {
                    const timeA = new Date(`${a.startDate}T${a.goingTime}`).getTime();
                    const timeB = new Date(`${b.startDate}T${b.goingTime}`).getTime();
                    return timeA - timeB;
                } catch (e) {
                    return 0;
                }
            });
        }
        
        const loggedInDriver = isDriver && user ? drivers.find(d => d.email === user.email) : null;
        
        return bookings.requesting
            .filter(b => {
                // Show trips that are for auto-assignment
                if (b.driver === 'ກຳນົດໃຫ້ໂອໂຕ') {
                    return true;
                }
                // Show trips that are specifically assigned to the logged-in driver
                if (loggedInDriver && b.driver?.trim() === loggedInDriver.name?.trim()) {
                    return true;
                }
                return false;
            })
            .sort((a, b) => {
                try {
                    const timeA = new Date(`${a.startDate}T${a.goingTime}`).getTime();
                    const timeB = new Date(`${b.startDate}T${b.goingTime}`).getTime();
                    return timeA - timeB;
                } catch (e) {
                    return 0;
                }
            });
    }, [bookings.requesting, user, isDriver, drivers, isApprover]);
    
    if (unassignedBookings.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-lg flex items-center gap-2">
                        ລາຍການຈອງລົດ
                    </CardTitle>
                    <CardDescription>
                        ສາມາດປ່ຽນລົດ ແລະ ກົດຮັບຖ້ຽວ
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                        <h3 className="text-xl font-medium">ບໍ່ມີຖ້ຽວຈອງ</h3>
                        <p className="text-sm text-muted-foreground">ບໍ່ມີລາຍການຈອງທີ່ຕ້ອງການຄົນຂັບໃນຕອນນີ້.</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-lg flex items-center gap-2">
                    ລາຍການຈອງລົດ
                </CardTitle>
                <CardDescription>
                    ສາມາດປ່ຽນລົດ ແລະ ກົດຮັບຖ້ຽວ
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {unassignedBookings.map((booking) => (
                        <UnassignedTripItem key={booking.id} booking={booking} />
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
