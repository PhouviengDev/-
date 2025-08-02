"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type { Booking } from "@/lib/types";
import Image from "next/image";
import { newBookings } from "../home/page";

const initialRequestingBookings: Booking[] = [
    { id: 'B005', vehicle: 'Volkswagen Golf', user: 'David', startDate: '2023-10-30', endDate: '2023-10-31', goingTime: '09:00', status: 'Requesting', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'compact car' },
    { id: 'B006', vehicle: 'Chevrolet Malibu', user: 'Eve', startDate: '2023-11-01', endDate: '2023-11-01', goingTime: '14:00', status: 'Requesting', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'luxury sedan' },
    { id: 'B007', vehicle: 'Tesla Model 3', user: 'Frank', startDate: '2023-11-02', endDate: '2023-11-05', goingTime: '11:30', status: 'Cancelled', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'electric car' },
];

const approvedBookings: Booking[] = [
    { id: 'B002', vehicle: 'Honda CR-V', user: 'Bob', startDate: '2023-10-28', endDate: '2023-10-29', goingTime: '10:00', status: 'Approved', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'suv car' },
];

const ongoingBookings: Booking[] = [
    { id: 'B001', vehicle: 'Toyota Camry', user: 'Alice', startDate: '2023-10-27', endDate: '2023-10-27', goingTime: '08:00', status: 'Ongoing', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'sedan car' },
];

const completedBookings: Booking[] = [
    { id: 'B003', vehicle: 'Ford Focus', user: 'Charlie', startDate: '2023-10-25', endDate: '2023-10-25', goingTime: '13:00', status: 'Completed', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'hatchback car' },
    { id: 'B004', vehicle: 'Jeep Grand Cherokee', user: 'Alice', startDate: '2023-10-20', endDate: '2023-10-22', goingTime: '16:00', status: 'Completed', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'offroad jeep' },
];

export default function ActivityPage() {
  const requestingBookings = [...initialRequestingBookings, ...newBookings];

  return (
    <div className="space-y-6">
       <div>
        <h1 className="font-headline text-3xl md:text-4xl">Booking Activity</h1>
        <p className="mt-1 text-muted-foreground">
          Track your ongoing and completed bookings.
        </p>
      </div>
      <Tabs defaultValue="requesting" className="w-full">
        <TabsList>
          <TabsTrigger value="requesting">Requesting</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
          <TabsTrigger value="completed">History</TabsTrigger>
        </TabsList>
        <TabsContent value="requesting">
          <Card>
            <CardHeader>
              <CardTitle>Requesting Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={requestingBookings} showCancel />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="approved">
          <Card>
            <CardHeader>
              <CardTitle>Approved Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={approvedBookings} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="ongoing">
          <Card>
            <CardHeader>
              <CardTitle>Ongoing & Upcoming Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={ongoingBookings} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="completed">
           <Card>
            <CardHeader>
              <CardTitle>Booking History</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={completedBookings} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function BookingTable({ bookings, showCancel = false }: { bookings: Booking[], showCancel?: boolean }) {
    const getBadgeVariant = (status: Booking['status']) => {
        switch (status) {
            case 'Completed':
                return 'secondary';
            case 'Approved':
                return 'default';
            case 'Ongoing':
                return 'default';
            case 'Requesting':
                return 'outline';
            case 'Cancelled':
                return 'destructive';
            default:
                return 'default';
        }
    }
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Dates & Time</TableHead>
                    <TableHead>Status</TableHead>
                    {showCancel && <TableHead className="text-right">Action</TableHead>}
                </TableRow>
            </TableHeader>
            <TableBody>
                {bookings.map((booking) => (
                    <TableRow key={booking.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="relative h-10 w-16 flex-shrink-0">
                              <Image src={booking.imageUrl} alt={booking.vehicle} layout="fill" className="rounded-md object-cover" data-ai-hint={booking.dataAiHint} />
                            </div>
                            <span>{booking.vehicle}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>{booking.startDate}{booking.endDate !== booking.startDate ? ` - ${booking.endDate}`: ''}</div>
                          <div className="text-sm text-muted-foreground">{booking.goingTime}</div>
                        </TableCell>
                        <TableCell>
                           <Badge variant={getBadgeVariant(booking.status)}>{booking.status}</Badge>
                        </TableCell>
                        {showCancel && (
                             <TableCell className="text-right">
                                {booking.status === 'Requesting' && (
                                    <Button variant="destructive" size="sm">Cancel</Button>
                                )}
                            </TableCell>
                        )}
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}
