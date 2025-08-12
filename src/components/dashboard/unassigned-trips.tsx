
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Booking } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { useAppContext } from "@/context/app-context"
import { toast } from "@/hooks/use-toast"
import { format, parseISO } from 'date-fns';
import { MapPin, ArrowRight, Users, Calendar, Hand } from "lucide-react";

export function UnassignedTrips() {
    const { bookings, user, assignDriver } = useAppContext();
    const unassignedBookings = bookings.requesting.filter(b => b.driver === 'ກຳນົດໃຫ້ໂອໂຕ');

    const handleAcceptTrip = (booking: Booking) => {
        if (user && user.displayName) {
            assignDriver(booking, user.displayName);
             toast({ title: "Trip Accepted", description: `You have accepted the trip for ${booking.vehicle}.`});
        } else {
            toast({ variant: "destructive", title: "Error", description: "You must be logged in to accept a trip." });
        }
    };
    
    if (unassignedBookings.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-lg flex items-center gap-2">
                        <Hand className="w-6 h-6" />
                        ລາຍການຖ້ຽວທີ່ຍັງບໍ່ມີຄົນຂັບ
                    </CardTitle>
                    <CardDescription>
                        ລາຍການຈອງທີ່ຍັງບໍ່ທັນມີຄົນຂັບ. ກົດເພື່ອຮັບຖ້ຽວ.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                        <h3 className="text-xl font-medium">ບໍ່ມີຖ້ຽວວ່າງ</h3>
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
                    <Hand className="w-6 h-6" />
                    ລາຍການຖ້ຽວທີ່ຍັງບໍ່ມີຄົນຂັບ
                </CardTitle>
                <CardDescription>
                    ລາຍການຈອງທີ່ຍັງບໍ່ທັນມີຄົນຂັບ. ກົດເພື່ອຮັບຖ້ຽວ.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {unassignedBookings.map((booking) => (
                        <div key={booking.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg border bg-card shadow-sm gap-4">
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
                            <Button size="sm" onClick={() => handleAcceptTrip(booking)}>
                                <Hand className="h-4 w-4 mr-2" />
                                ຮັບຖ້ຽວນີ້
                            </Button>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
