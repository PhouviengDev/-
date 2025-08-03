
"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type { Booking } from "@/lib/types";
import Image from "next/image";
import { useAppContext } from "@/context/app-context";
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
import { useState } from "react";
import { format } from 'date-fns';
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";


export default function ActivityPage() {
    const { bookings, approveBooking, startBooking, finishBooking, cancelBooking } = useAppContext();
    const { requesting, approved, ongoing, completed } = bookings;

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
                    <ScrollArea className="w-full whitespace-nowrap">
                        <TabsList className="inline-flex w-max">
                            <TabsTrigger value="requesting">Requesting</TabsTrigger>
                            <TabsTrigger value="approved">Approved</TabsTrigger>
                            <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
                            <TabsTrigger value="completed">History</TabsTrigger>
                        </TabsList>
                        <ScrollBar orientation="horizontal" className="invisible" />
                    </ScrollArea>
                    <div className="pt-8">
                        <TabsContent value="requesting">
                            <BookingList bookings={requesting} showCancel showApprove onApprove={approveBooking} onCancel={cancelBooking}/>
                        </TabsContent>
                        <TabsContent value="approved">
                            <BookingList bookings={approved} showStart onStart={startBooking} showCancel onCancel={cancelBooking} />
                        </TabsContent>
                        <TabsContent value="ongoing">
                            <BookingList bookings={ongoing} showFinish onFinish={finishBooking} />
                        </TabsContent>
                        <TabsContent value="completed">
                            <BookingList bookings={completed} />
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
  onCancel?: (booking: Booking) => void;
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
  onCancel?: (booking: Booking) => void;
};


function BookingCard({ booking, showCancel = false, showApprove = false, showStart = false, showFinish = false, onApprove, onStart, onFinish, onCancel }: BookingCardProps) {
  const [isCancelAlertOpen, setIsCancelAlertOpen] = useState(false);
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

  const getDisplayDate = () => {
    if (booking.status === 'Cancelled' && booking.updatedAt) {
      return `Cancelled on ${format(new Date(booking.updatedAt), "LLL dd, yyyy 'at' hh:mm a")}`;
    }
    return booking.startDate;
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex gap-4">
        <div className="relative h-28 w-28 flex-shrink-0">
          <Image src={booking.imageUrl} alt={booking.vehicle} fill className="object-cover" data-ai-hint={booking.dataAiHint} />
        </div>
        <div className="flex-1 p-4 pr-0">
          <div className="flex justify-between items-start">
            <div>
              <p className="font-semibold">{booking.vehicle}</p>
              <p className="text-sm text-muted-foreground">{getDisplayDate()}</p>
              <p className="text-xs text-muted-foreground">{booking.goingTime}</p>
            </div>
            <Badge variant={getBadgeVariant(booking.status)} className="mr-4">{booking.status}</Badge>
          </div>
          <div className="mt-2 flex gap-2">
            {showApprove && booking.status === 'Requesting' && onApprove && (
                <Button variant="default" size="sm" onClick={() => onApprove(booking)}>Approve</Button>
            )}
            {showCancel && (booking.status === 'Requesting' || booking.status === 'Approved') && onCancel && (
              <AlertDialog open={isCancelAlertOpen} onOpenChange={setIsCancelAlertOpen}>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">Cancel</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently cancel the booking
                      and release the vehicle.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Close</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onCancel(booking)}>
                      Confirm Cancel
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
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
    </div>
  )
}
