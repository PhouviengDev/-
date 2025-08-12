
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
import { useAppContext } from "@/context/app-context"
import { toast } from "@/hooks/use-toast"
import { format, parseISO } from 'date-fns';
import Image from "next/image"
import { MapPin, ArrowRight, Pencil, Users, Calendar, Check, ChevronsUpDown } from "lucide-react";
import { useMemo, useState } from "react"
import { checkOverlap } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { cn } from "@/lib/utils"

type ApproveRequestListProps = {
    onEdit: (booking: Booking) => void;
}

export function ApproveRequestList({ onEdit }: ApproveRequestListProps) {
    const { bookings, approveBooking, cancelBooking, updateBooking, vehicles, allBookings } = useAppContext();
    const { requesting } = bookings;

    const handleApprove = (booking: Booking) => {
        approveBooking(booking);
        toast({ title: "Booking Approved", description: `The booking for ${booking.vehicle} has been approved.`});
    };
    
    const handleCancel = (booking: Booking) => {
        cancelBooking(booking);
        toast({ title: "Booking Cancelled", description: `The booking request for ${booking.vehicle} has been cancelled.`});
    };

    const handleVehicleChange = (booking: Booking, newVehicleId: string) => {
        const newVehicle = vehicles.find(v => v.id === newVehicleId);
        if (newVehicle) {
            updateBooking(booking.id, {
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
    };
    
    const getAvailableVehiclesForBooking = (booking: Booking): Vehicle[] => {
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
    };


    if (requesting.length === 0) {
        return null; // Don't show the card if there are no requests
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-2xl">ລາຍການຂໍອະນຸມັດ</CardTitle>
                <CardDescription>ກວດສອບ ແລະ ອະນຸມັດຄຳຂໍຈອງທີ່ຍັງຄ້າງຢູ່.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {requesting.map((booking) => {
                        const availableVehicles = getAvailableVehiclesForBooking(booking);
                        const [popoverOpen, setPopoverOpen] = useState(false);
                        
                        return (
                        <div key={booking.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg border bg-card shadow-sm gap-4">
                            <div className="flex items-start gap-4 flex-1">
                                <Image 
                                    src={booking.imageUrl} 
                                    alt={booking.vehicle} 
                                    width={80}
                                    height={80}
                                    className="rounded-md object-cover hidden sm:block" 
                                    style={{ width: '80px', height: '80px' }}
                                />
                                <div className="space-y-1.5 flex-1">
                                    <div className="flex items-center gap-2">
                                        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                variant="outline"
                                                role="combobox"
                                                aria-expanded={popoverOpen}
                                                className="w-[200px] justify-between"
                                                >
                                                <span className="truncate">{booking.vehicle}</span>
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[200px] p-0">
                                                <Command>
                                                <CommandInput placeholder="Search vehicle..." />
                                                <CommandList>
                                                    <CommandEmpty>No vehicles found.</CommandEmpty>
                                                    <CommandGroup>
                                                        {availableVehicles.map((vehicle) => (
                                                            <CommandItem
                                                            key={vehicle.id}
                                                            value={vehicle.name}
                                                            onSelect={() => {
                                                                handleVehicleChange(booking, vehicle.id);
                                                                setPopoverOpen(false);
                                                            }}
                                                            >
                                                            <Check
                                                                className={cn(
                                                                "mr-2 h-4 w-4",
                                                                booking.vehicleId === vehicle.id ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            {vehicle.name}
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Calendar className="h-4 w-4" />
                                        <span>
                                            {format(parseISO(booking.startDate), "LLL dd, yyyy")} at {booking.goingTime}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <MapPin className="h-4 w-4" />
                                        <span className="font-medium">{booking.fromDestination}</span>
                                        <ArrowRight className="h-4 w-4" />
                                        <span className="font-medium">{booking.toDestination}</span>
                                   </div>
                                   {booking.attendees && booking.attendees.length > 0 && (
                                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                                        <Users className="h-4 w-4 mt-0.5" />
                                        <span className="font-medium truncate">{booking.attendees.join(', ')}</span>
                                    </div>
                                   )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 self-end md:self-center">
                                <Button variant="outline" size="sm" onClick={() => onEdit(booking)}>
                                    <Pencil className="h-3 w-3 mr-1" />
                                    ແກ້ໄຂ
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button size="sm" variant="destructive">ຍົກເລີກ</Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                        This will cancel the booking request.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>ປິດ</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleCancel(booking)}>
                                        ຢືນຢັນການຍົກເລີກ
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button size="sm">ອະນຸມັດ</Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Confirm Approval</AlertDialogTitle>
                                        <AlertDialogDescription>
                                        Are you sure you want to approve this booking for the {booking.vehicle}?
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Close</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleApprove(booking)}>
                                        Confirm Approval
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                    )})}
                </div>
            </CardContent>
        </Card>
    )
}
