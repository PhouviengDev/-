
"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Booking, Driver, Coordinates } from "@/lib/types";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useState, useEffect } from "react";
import { format, parseISO } from 'date-fns';
import { Star, MapPin, ArrowRight, UserPlus, Pencil, History, ShieldCheck, Clock, CheckCircle, Hourglass, Shield, ListVideo, Pin } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { BookingForm } from "@/components/booking-form";

type TabKey = "requesting" | "approved" | "ongoing" | "history";

export default function ActivityPage() {
    const { vehicles, bookings, approveBooking, startBooking, finishBooking, cancelBooking, submitFeedback, assignDriver, availableDrivers, updateBooking: contextUpdateBooking } = useAppContext();
    const { requesting, approved, ongoing, completed } = bookings;
    const [activeTab, setActiveTab] = useState<TabKey>("requesting");
    
    const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [selectedVehicle, setSelectedVehicle] = useState<Booking['vehicle'] | null>(null);

    const tabItems: { key: TabKey, label: string, data: Booking[], icon: React.ElementType }[] = [
        { key: "requesting", label: "Requesting", data: requesting, icon: Hourglass },
        { key: "approved", label: "Approved", data: approved, icon: Shield },
        { key: "ongoing", label: "Ongoing", data: ongoing, icon: Clock },
        { key: "history", label: "History", data: completed, icon: ListVideo },
    ];

    const handleEditBooking = (booking: Booking) => {
      const vehicle = vehicles.find(v => v.id === booking.vehicleId);
      if(vehicle) {
        setSelectedBooking(booking);
        setSelectedVehicle(vehicle);
        setIsBookingFormOpen(true);
      } else {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not find the associated vehicle for this booking.",
        });
      }
    };
    
    const handleUpdateBooking = (updatedBooking: Booking) => {
        contextUpdateBooking(updatedBooking.id, updatedBooking);
    };

    const handleStartTrip = (booking: Booking) => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    startBooking(booking, { lat: latitude, lng: longitude });
                    toast({ title: "Trip Started", description: `Location captured for ${booking.vehicle}.` });
                },
                (error) => {
                    toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Please enable location services." });
                    console.error("Geolocation error:", error);
                }
            );
        } else {
            toast({ variant: "destructive", title: "Location Error", description: "Geolocation is not supported by your browser." });
        }
    };

    const handleFinishTrip = (booking: Booking) => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    finishBooking(booking, { lat: latitude, lng: longitude });
                    toast({ title: "Trip Finished", description: `Final location captured for ${booking.vehicle}.` });
                },
                (error) => {
                    toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Please enable location services." });
                }
            );
        } else {
            toast({ variant: "destructive", title: "Location Error", description: "Geolocation is not supported by your browser." });
        }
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
                <div className="border-b">
                    <div className="grid grid-cols-4">
                        {tabItems.map((item) => (
                            <button
                                key={item.key}
                                onClick={() => setActiveTab(item.key)}
                                className={cn(
                                    "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                                    activeTab === item.key
                                    ? 'border-b-2 border-primary text-primary'
                                    : 'text-muted-foreground hover:text-foreground'
                                )}
                            >
                                <item.icon className="h-4 w-4" />
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="pt-2">
                    {activeTab === "requesting" && (
                         <BookingList 
                            bookings={requesting} 
                            showCancel 
                            showApprove 
                            showAssign
                            onApprove={approveBooking} 
                            onCancel={cancelBooking}
                            onAssign={assignDriver}
                            onEdit={handleEditBooking}
                            availableDrivers={availableDrivers}
                        />
                    )}
                     {activeTab === "approved" && (
                        <BookingList 
                            bookings={approved} 
                            showStart 
                            onStart={handleStartTrip} 
                            showCancel 
                            onCancel={cancelBooking}
                            showAssign
                            onAssign={assignDriver}
                            availableDrivers={availableDrivers}
                        />
                    )}
                     {activeTab === "ongoing" && (
                        <BookingList bookings={ongoing} showFinish onFinish={handleFinishTrip} />
                    )}
                     {activeTab === "history" && (
                         <BookingList bookings={completed} showFeedback onSubmitFeedback={submitFeedback} />
                    )}
                </div>
            </div>
            {selectedVehicle && selectedBooking && (
                <BookingForm
                  vehicle={selectedVehicle}
                  booking={selectedBooking}
                  isOpen={isBookingFormOpen}
                  onOpenChange={setIsBookingFormOpen}
                  onBookingCreated={(bookingData) => {
                    if (selectedBooking) {
                        handleUpdateBooking({ ...selectedBooking, ...bookingData, startDate: format(bookingData.date, 'yyyy-MM-dd'), endDate: format(bookingData.date, 'yyyy-MM-dd') });
                    }
                  }}
                  bookings={bookings.requesting.concat(bookings.approved, bookings.ongoing)}
                />
            )}
        </div>
    );
}

type BookingListProps = {
  bookings: Booking[];
  showCancel?: boolean;
  showApprove?: boolean;
  showStart?: boolean;
  showFinish?: boolean;
  showFeedback?: boolean;
  showAssign?: boolean;
  availableDrivers?: Driver[];
  onApprove?: (booking: Booking) => void;
  onStart?: (booking: Booking) => void;
  onFinish?: (booking: Booking) => void;
  onCancel?: (booking: Booking) => void;
  onAssign?: (booking: Booking, newDriver: string) => void;
  onEdit?: (booking: Booking) => void;
  onSubmitFeedback?: (bookingId: string, rating: number, feedback: string) => void;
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
  showFeedback?: boolean;
  showAssign?: boolean;
  availableDrivers?: Driver[];
  onApprove?: (booking: Booking) => void;
  onStart?: (booking: Booking) => void;
  onFinish?: (booking: Booking) => void;
  onCancel?: (booking: Booking) => void;
  onAssign?: (booking: Booking, newDriver: string) => void;
  onEdit?: (booking: Booking) => void;
  onSubmitFeedback?: (bookingId: string, rating: number, feedback: string) => void;
};


function BookingCard({ booking, showCancel = false, showApprove = false, showStart = false, showFinish = false, showFeedback = false, showAssign = false, onApprove, onStart, onFinish, onCancel, onAssign, onEdit, onSubmitFeedback, availableDrivers = [] }: BookingCardProps) {
  const [isCancelAlertOpen, setIsCancelAlertOpen] = useState(false);
  const [isApproveAlertOpen, setIsApproveAlertOpen] = useState(false);
  const [isStartAlertOpen, setIsStartAlertOpen] = useState(false);
  const [isFinishAlertOpen, setIsFinishAlertOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<string>("");

  const [rating, setRating] = useState(booking.rating || 0);
  const [feedbackText, setFeedbackText] = useState(booking.feedback || "");

  const hasSubmittedFeedback = !!booking.rating;
  const arrivalPoints = booking.arrivalPoints || [];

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
          case "Don't Approve":
              return 'destructive';
          default:
              return 'default';
      }
  }

  const getDisplayDate = () => {
    if ((booking.status === 'Cancelled' || booking.status === "Don't Approve") && booking.updatedAt) {
      return `${booking.status} on ${format(new Date(booking.updatedAt), "LLL dd, yyyy 'at' hh:mm a")}`;
    }
    if (booking.status === 'Completed' && booking.finishedAt) {
        return `Finished on ${format(new Date(booking.finishedAt), "LLL dd, yyyy 'at' hh:mm a")}`;
    }
    try {
        return `${format(parseISO(booking.startDate), "LLL dd, yyyy")} at ${booking.goingTime}`;
    } catch {
        return "Invalid date"
    }
  }

  const handleFeedbackSubmit = () => {
    if (onSubmitFeedback && rating > 0) {
        onSubmitFeedback(booking.id, rating, feedbackText);
        toast({
            title: "Feedback Submitted",
            description: "Thank you for your feedback!",
        });
    } else {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Please provide a rating before submitting.",
        });
    }
  }

  const handleAssignDriver = () => {
    if (onAssign && selectedDriver) {
      onAssign(booking, selectedDriver);
      setIsAssignDialogOpen(false);
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select a driver to assign.",
      });
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col md:flex-row items-start gap-4 p-4">
        <div className="relative h-24 w-24 flex-shrink-0">
          <Image 
            src={booking.imageUrl} 
            alt={booking.vehicle} 
            fill 
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="rounded-lg object-cover" 
            data-ai-hint={booking.dataAiHint} 
          />
        </div>
        <div className="flex-1">
          <div className="flex justify-between items-start">
            <div>
              <p className="font-semibold">{booking.vehicle}</p>
              <p className="text-sm text-muted-foreground">{getDisplayDate()}</p>
              <p className="text-sm text-muted-foreground">Driver: {booking.driver}</p>
               <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                    <MapPin className="h-4 w-4 flex-shrink-0" />
                    <span className="font-medium">{booking.fromDestination}</span>
                    <ArrowRight className="h-4 w-4" />
                    {arrivalPoints.map((point, index) => (
                        <span key={index} className="font-medium flex items-center gap-2">
                           {point.name}
                          <ArrowRight className="h-4 w-4" />
                        </span>
                    ))}
                    <span className="font-medium">{booking.toDestination}</span>
               </div>
            </div>
            <Badge variant={getBadgeVariant(booking.status)}>{booking.status}</Badge>
          </div>

          {(arrivalPoints.length > 0 && booking.status === 'Completed') && (
            <div className="mt-4">
              <p className="text-sm font-medium">Trip Stops:</p>
              <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1 mt-1">
                {arrivalPoints.map((point, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <Pin className="h-3 w-3 text-primary" /> {point.name}
                  </li>
                ))}
              </ol>
            </div>
          )}
          
          <div className="mt-4 flex flex-wrap gap-2">
            {showApprove && booking.status === 'Requesting' && onApprove && (
                <AlertDialog open={isApproveAlertOpen} onOpenChange={setIsApproveAlertOpen}>
                    <AlertDialogTrigger asChild>
                        <Button variant="default" size="xs">Approve</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Confirm Approval</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to approve this booking for the {booking.vehicle}?
                                This will confirm the schedule for the driver and vehicle.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Close</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onApprove(booking)}>
                                Confirm Approval
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
             {showAssign && booking.status === 'Requesting' && onEdit && (
                 <Button variant="outline" size="xs" onClick={() => onEdit(booking)}>
                    <Pencil className="h-3 w-3 mr-1" />
                    Edit
                </Button>
            )}
            {showAssign && (booking.status === 'Approved') && onAssign && (
              <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
                <DialogTrigger asChild>
                   <Button variant="outline" size="xs">
                      <Pencil className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Assign New Driver</DialogTitle>
                    <DialogDescription>
                      Re-assign this booking to a different available driver.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4">
                    <p className="mb-2 text-sm">Booking for: <span className="font-semibold">{booking.vehicle}</span></p>
                    <p className="mb-4 text-sm">Current Driver: <span className="font-semibold">{booking.driver}</span></p>
                    <Select onValueChange={setSelectedDriver} value={selectedDriver}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an available driver" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableDrivers.map(driver => (
                          <SelectItem key={driver.id} value={driver.name}>
                            {driver.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" variant="ghost">Cancel</Button>
                    </DialogClose>
                    <Button onClick={handleAssignDriver}>Confirm Assignment</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {showCancel && (booking.status === 'Requesting' || booking.status === 'Approved') && onCancel && (
              <AlertDialog open={isCancelAlertOpen} onOpenChange={setIsCancelAlertOpen}>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="xs">Cancel</Button>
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
                <AlertDialog open={isStartAlertOpen} onOpenChange={setIsStartAlertOpen}>
                    <AlertDialogTrigger asChild>
                        <Button variant="default" size="xs">Start Trip</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Confirm Start</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to start this trip? This will move the booking to the "Ongoing" state and capture your current location.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Close</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onStart(booking)}>
                                Confirm Start
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            {showFinish && booking.status === 'Ongoing' && onFinish && (
                <AlertDialog open={isFinishAlertOpen} onOpenChange={setIsFinishAlertOpen}>
                    <AlertDialogTrigger asChild>
                        <Button variant="outline" size="xs">Finish</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Confirm Finish</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to finish this trip? This will move the booking to the "History" state and capture your final location.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Close</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onFinish(booking)}>
                                Confirm Finish
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
          </div>
           {showFeedback && booking.status === 'Completed' && (
            <div className="mt-4 space-y-2">
                <p className="text-sm font-medium">Driver Feedback</p>
                <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={`h-5 w-5 ${rating >= star ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'} ${!hasSubmittedFeedback ? 'cursor-pointer' : 'cursor-default'}`}
                            onClick={() => !hasSubmittedFeedback && setRating(star)}
                        />
                    ))}
                </div>
                {hasSubmittedFeedback ? (
                    <p className="text-sm text-muted-foreground italic">
                        {booking.feedback || "No comment provided."}
                    </p>
                ) : (
                    <>
                        <Textarea 
                            placeholder="Leave a comment..."
                            value={feedbackText}
                            onChange={(e) => setFeedbackText(e.target.value)}
                            className="text-sm"
                        />
                        <Button size="sm" onClick={handleFeedbackSubmit}>Submit Feedback</Button>
                    </>
                )}
            </div>
           )}
        </div>
      </div>
    </div>
  )
}
