
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Booking, Driver } from "@/lib/types"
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
import { MapPin, ArrowRight, UserPlus, Pencil, ShieldCheck, Clock, CheckCircle, Hourglass, Shield, ListVideo, Pin, Users, Calendar } from "lucide-react";

type ApproveRequestListProps = {
    onEdit: (booking: Booking) => void;
}

export function ApproveRequestList({ onEdit }: ApproveRequestListProps) {
    const { bookings, approveBooking, cancelBooking, assignDriver, availableDrivers } = useAppContext();
    const { requesting } = bookings;

    const handleApprove = (booking: Booking) => {
        approveBooking(booking);
        toast({ title: "Booking Approved", description: `The booking for ${booking.vehicle} has been approved.`});
    };
    
    const handleCancel = (booking: Booking) => {
        cancelBooking(booking);
        toast({ title: "Booking Cancelled", description: `The booking request for ${booking.vehicle} has been cancelled.`});
    };

    if (requesting.length === 0) {
        return null; // Don't show the card if there are no requests
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-2xl">Approve Requests</CardTitle>
                <CardDescription>Review and approve pending booking requests.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {requesting.map((booking) => (
                        <div key={booking.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg border bg-card shadow-sm gap-4">
                            <div className="flex items-start gap-4 flex-1">
                                <Image 
                                    src={booking.imageUrl} 
                                    alt={booking.vehicle} 
                                    width={80}
                                    height={80}
                                    className="rounded-md object-cover hidden sm:block" 
                                    style={{ width: 'auto' }}
                                />
                                <div className="space-y-1.5 flex-1">
                                    <p className="font-semibold">{booking.vehicle}</p>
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
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
