
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Booking, Vehicle } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { useAppContext } from "@/context/app-context"
import { toast } from "@/hooks/use-toast"
import { format, parseISO } from 'date-fns';
import { MapPin, ArrowRight, Users, Calendar, Hand, ChevronsUpDown, Check, User } from "lucide-react";
import { useState } from "react"
import { checkOverlap } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command"
import { cn } from "@/lib/utils"

function UnassignedTripItem({ booking }: { booking: Booking }) {
    const { user, approveBooking, updateBooking, vehicles, allBookings } = useAppContext();
    const [popoverOpen, setPopoverOpen] = useState(false);
    const currentVehicle = vehicles.find(v => v.id === booking.vehicleId);
    const otherAttendees = (booking.attendees || []).filter(name => name !== booking.user);


    const getAvailableVehiclesForBooking = (booking: Booking): Vehicle[] => {
        const otherBookings = allBookings.filter(
            b => b.id !== booking.id && (b.status === 'Approved' || b.status === 'Ongoing')
        );
    
        return vehicles.filter(vehicle => {
            if (vehicle.firestoreStatus === 'Maintenance') {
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
        
        approveBooking(booking, user);
        toast({ title: "Trip Approved", description: `You have approved the trip for ${booking.vehicle}.`});
    };

    return (
        <div key={booking.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg border bg-card shadow-sm gap-4">
            <div className="space-y-1.5 flex-1">
                 <div className="flex items-center gap-2">
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={popoverOpen}
                            className="w-[250px] justify-between"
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
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4 text-chart-1" />
                    <span>
                        {format(parseISO(booking.startDate), "LLL dd, yyyy")} at <strong>{booking.goingTime} - {booking.comebackTime}</strong>
                    </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 text-chart-2" />
                    <span className="font-medium">{booking.fromDestination}</span>
                    <ArrowRight className="h-4 w-4 text-chart-3" />
                    <span className="font-medium">{booking.toDestination}</span>
                </div>
                {booking.user && (
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4 mt-0.5 text-chart-5" />
                        <p className="min-w-0">
                            <span className="font-semibold">ຜູ້ຈອງ: </span>
                            {booking.user}
                        </p>
                    </div>
                )}
                {otherAttendees.length > 0 && (
                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4 mt-0.5 text-chart-4" />
                    <p className="min-w-0 whitespace-normal">
                        <span className="font-semibold">ຜູ້ຮ່ວມເດີນທາງ: </span>
                        {otherAttendees.join(', ')}
                    </p>
                </div>
                )}
            </div>
            <Button size="sm" onClick={handleAcceptTrip}>
                <Hand className="h-4 w-4 mr-2" />
                ຮັບຖ້ຽວນີ້
            </Button>
        </div>
    );
}

export function UnassignedTrips() {
    const { bookings, approveBooking } = useAppContext();
    const unassignedBookings = bookings.requesting.filter(b => b.driver === 'ກຳນົດໃຫ້ໂອໂຕ');
    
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
