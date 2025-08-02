
"use client"

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type { Booking } from "@/lib/types";
import Image from "next/image";
import { newBookings } from "../home/page";

const initialRequestingData: Booking[] = [
    { id: 'B005', vehicle: 'Volkswagen Golf', user: 'David', startDate: '2023-10-30', endDate: '2023-10-31', goingTime: '09:00', status: 'Requesting', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'compact car' },
    { id: 'B006', vehicle: 'Chevrolet Malibu', user: 'Eve', startDate: '2023-11-01', endDate: '2023-11-01', goingTime: '14:00', status: 'Requesting', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'luxury sedan' },
    { id: 'B007', vehicle: 'Tesla Model 3', user: 'Frank', startDate: '2023-11-02', endDate: '2023-11-05', goingTime: '11:30', status: 'Cancelled', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'electric car' },
];

const initialApprovedData: Booking[] = [
    { id: 'B002', vehicle: 'Honda CR-V', user: 'Bob', startDate: '2023-10-28', endDate: '2023-10-29', goingTime: '10:00', status: 'Approved', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'suv car' },
];

const initialOngoingData: Booking[] = [
    { id: 'B001', vehicle: 'Toyota Camry', user: 'Alice', startDate: '2023-10-27', endDate: '2023-10-27', goingTime: '08:00', status: 'Ongoing', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'sedan car' },
];

const initialCompletedData: Booking[] = [
    { id: 'B003', vehicle: 'Ford Focus', user: 'Charlie', startDate: '2023-10-25', endDate: '2023-10-25', goingTime: '13:00', status: 'Completed', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'hatchback car' },
    { id: 'B004', vehicle: 'Jeep Grand Cherokee', user: 'Alice', startDate: '2023-10-20', endDate: '2023-10-22', goingTime: '16:00', status: 'Completed', imageUrl: 'https://placehold.co/600x400.png', dataAiHint: 'offroad jeep' },
];

export default function ActivityPage() {
  const [requestingBookings, setRequestingBookings] = useState([...initialRequestingData, ...newBookings]);
  const [approvedBookings, setApprovedBookings] = useState(initialApprovedData);
  const [ongoingBookings, setOngoingBookings] = useState(initialOngoingData);
  const [completedBookings, setCompletedBookings] = useState(initialCompletedData);

  const handleApprove = (bookingToApprove: Booking) => {
    setRequestingBookings(prev => prev.filter(b => b.id !== bookingToApprove.id));
    setApprovedBookings(prev => [...prev, { ...bookingToApprove, status: 'Approved' }]);
  };

  const handleStart = (bookingToStart: Booking) => {
    setApprovedBookings(prev => prev.filter(b => b.id !== bookingToStart.id));
    setOngoingBookings(prev => [...prev, { ...bookingToStart, status: 'Ongoing' }]);
  };

  const handleFinish = (bookingToFinish: Booking) => {
    setOngoingBookings(prev => prev.filter(b => b.id !== bookingToFinish.id));
    setCompletedBookings(prev => [...prev, { ...bookingToFinish, status: 'Completed' }]);
  };


  return (
    <div className="space-y-6">
       <div>
        <h1 className="font-headline text-3xl md:text-4xl">Booking Activity</h1>
        <p className="mt-1 text-muted-foreground">
          Track your ongoing and completed bookings.
        </p>
      </div>
      <div className="space-y-4">
        <Tabs defaultValue="requesting" className="w-full">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="requesting">Requesting</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
            <TabsTrigger value="completed">History</TabsTrigger>
          </TabsList>
          <div className="pt-8">
              <TabsContent value="requesting">
                  <BookingList bookings={requestingBookings} showCancel showApprove onApprove={handleApprove} />
              </TabsContent>
              <TabsContent value="approved">
                  <BookingList bookings={approvedBookings} showStart onStart={handleStart} />
              </TabsContent>
              <TabsContent value="ongoing">
                  <BookingList bookings={ongoingBookings} showFinish onFinish={handleFinish} />
              </TabsContent>
              <TabsContent value="completed">
                <BookingList bookings={completedBookings} />
              </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}

type BookingListProps = {
  bookings: Booking[];
  showCancel?: boolean;
  showApprove?: boolean;
  showStart?: boolean;
  showFinish?: boolean;
  onApprove?: (booking: Booking) => void;
  onStart?: (booking: Booking) => void;
  onFinish?: (booking: Booking) => void;
};

function BookingList({ bookings, ...props }: BookingListProps) {
  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
        <h3 className="text-xl font-medium">No Bookings Found</h3>
        <p className="text-sm text-muted-foreground">There are no bookings in this category.</p>
      </div>
    )
  }
  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <BookingCard key={booking.id} booking={booking} {...props} />
      ))}
    </div>
  );
}

type BookingCardProps = {
  booking: Booking;
  showCancel?: boolean;
  showApprove?: boolean;
  showStart?: boolean;
  showFinish?: boolean;
  onApprove?: (booking: Booking) => void;
  onStart?: (booking: Booking) => void;
  onFinish?: (booking: Booking) => void;
};


function BookingCard({ booking, showCancel = false, showApprove = false, showStart = false, showFinish = false, onApprove, onStart, onFinish }: BookingCardProps) {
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
    <Card className="overflow-hidden shadow-sm">
      <div className="flex gap-4">
        <div className="relative h-28 w-28 flex-shrink-0">
          <Image src={booking.imageUrl} alt={booking.vehicle} fill className="object-cover" data-ai-hint={booking.dataAiHint} />
        </div>
        <div className="flex-1 p-4 pr-0">
          <div className="flex justify-between items-start">
            <div>
              <p className="font-semibold">{booking.vehicle}</p>
              <p className="text-sm text-muted-foreground">{booking.startDate}</p>
              <p className="text-xs text-muted-foreground">{booking.goingTime}</p>
            </div>
            <Badge variant={getBadgeVariant(booking.status)} className="mr-4">{booking.status}</Badge>
          </div>
          <div className="mt-2 flex gap-2">
            {showApprove && booking.status === 'Requesting' && onApprove && (
                <Button variant="default" size="sm" onClick={() => onApprove(booking)}>Approve</Button>
            )}
            {showCancel && booking.status === 'Requesting' && (
                <Button variant="destructive" size="sm">Cancel</Button>
            )}
            {showStart && booking.status === 'Approved' && onStart && (
                <Button variant="default" size="sm" onClick={() => onStart(booking)}>Start</Button>
            )}
            {showFinish && booking.status === 'Ongoing' && onFinish && (
                <Button variant="secondary" size="sm" onClick={() => onFinish(booking)}>Finish</Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
