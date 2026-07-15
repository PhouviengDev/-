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
import { MapPin, ArrowRight, Pencil, Users, Calendar, Check, ChevronsUpDown, AlertTriangle } from "lucide-react";
import { useMemo, useState } from "react"
import { checkOverlap } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"

type ApproveRequestItemProps = {
    booking: Booking;
    onEdit: (booking: Booking) => void;
    onApprove: (booking: Booking) => void;
    onCancel: (booking: Booking) => void;
    onVehicleChange: (booking: Booking, newVehicleId: string) => void;
    getAvailableVehiclesForBooking: (booking: Booking) => Vehicle[];
}

function ApproveRequestItem({ booking, onEdit, onApprove, onCancel, onVehicleChange, getAvailableVehiclesForBooking }: ApproveRequestItemProps) {
    const [vehiclePopoverOpen, setVehiclePopoverOpen] = useState(false);
    const availableVehicles = getAvailableVehiclesForBooking(booking);
    const { vehicles, allBookings } = useAppContext();
    const currentVehicle = vehicles.find(v => v.id === booking.vehicleId);

    const otherRequestsForVehicle = allBookings.filter(b => 
        b.id !== booking.id && 
        b.vehicleId === booking.vehicleId && 
        b.status === 'Requesting'
    );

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
                    {otherRequestsForVehicle.length > 0 && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Badge variant="destructive" className="cursor-help">
                                        <AlertTriangle className="h-4 w-4 mr-2" />
                                        ມີຄຳຂໍອື່ນໆສຳລັບລົດຄັນນີ້ ({otherRequestsForVehicle.length})
                                    </Badge>
                                </TooltipTrigger>
                                <TooltipContent>
                                <div className="space-y-2 p-1">
                                    <p className="font-semibold text-base">Other Requests</p>
                                    {otherRequestsForVehicle.map(req => (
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
                    <div className="flex items-center gap-2 mt-2">
                        <Popover open={vehiclePopoverOpen} onOpenChange={setVehiclePopoverOpen}>
                            <PopoverTrigger asChild>
                                <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={vehiclePopoverOpen}
                                className="w-full sm:w-[250px] justify-between"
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
                                            onSelect={() => {
                                                onVehicleChange(booking, vehicle.id);
                                                setVehiclePopoverOpen(false);
                                            }}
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
                        <p className="min-w-0">
                            <span className="font-semibold">ຜູ້ຮ່ວມເດີນທາງ: </span>
                            {booking.attendees.join(', ')}
                        </p>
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
                        <AlertDialogAction onClick={() => onCancel(booking)}>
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
                        <AlertDialogTitle>ຢືນຢັນການອະນຸມັດ</AlertDialogTitle>
                        <AlertDialogDescription>
                        ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການອະນຸມັດການຈອງລົດ {booking.vehicle} ຄັນນີ້?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>ປິດ</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onApprove(booking)}>
                        ຢືນຢັນການອະນຸມັດ
                        </AlertDialogAction>
                    </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    );
}


type ApproveRequestListProps = {
    onEdit: (booking: Booking) => void;
    selectedBranchFilter?: string;
}

export function ApproveRequestList({ onEdit, selectedBranchFilter = "all" }: ApproveRequestListProps) {
    const { bookings, approveBooking, cancelBooking, updateBooking, vehicles, allBookings } = useAppContext();
    const { requesting } = bookings;

    const filteredRequesting = useMemo(() => {
        return requesting.filter(b => selectedBranchFilter === "all" || (b.branch || "HQ") === selectedBranchFilter);
    }, [requesting, selectedBranchFilter]);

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
            if (vehicle.status === 'Maintenance' || vehicle.bookingStatus === 'Ongoing') {
                return false;
            }
    
            const vehicleBookings = otherBookings.filter(b => b.vehicleId === vehicle.id);
            const hasOverlap = vehicleBookings.some(b => checkOverlap(b, booking));
    
            return !hasOverlap;
        });
    };


    if (filteredRequesting.length === 0) {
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
                    {filteredRequesting.map((booking) => (
                        <ApproveRequestItem
                            key={booking.id}
                            booking={booking}
                            onEdit={onEdit}
                            onApprove={handleApprove}
                            onCancel={handleCancel}
                            onVehicleChange={handleVehicleChange}
                            getAvailableVehiclesForBooking={getAvailableVehiclesForBooking}
                        />
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
