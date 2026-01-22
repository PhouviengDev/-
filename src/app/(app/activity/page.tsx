"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Booking, Driver, Coordinates, Vehicle } from "@/lib/types";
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
import { useState, useEffect, useMemo } from "react";
import { format, parseISO } from 'date-fns';
import { Star, MapPin, ArrowRight, User, UserPlus, Pencil, History, ShieldCheck, Clock, CheckCircle, Hourglass, Shield, ListVideo, Pin, Users, Gauge, Calendar } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { BookingForm } from "@/components/booking-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type TabKey = "requesting" | "approved" | "ongoing" | "history";

function StartSelfTripDialog({ booking, onStartTrip }: { booking: Booking, onStartTrip: (booking: Booking, startKilometers: number) => void }) {
    const [kilometers, setKilometers] = useState<string>("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleStartTrip = () => {
        const startKilometers = parseFloat(kilometers);
        if (isNaN(startKilometers) || startKilometers < 0) {
            toast({ variant: "destructive", title: "Invalid Input", description: "Please enter a valid kilometer value." });
            return;
        }

        onStartTrip(booking, startKilometers);
        setIsDialogOpen(false);
        toast({ title: "Trip Started", description: `Location and kilometers captured for ${booking.vehicle}.` });
    };

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                <Button size="xs" variant="default">Start Trip</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Confirm Start Trip</DialogTitle>
                    <DialogDescription>
                        Please enter the starting kilometers before beginning your trip.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                    <Label htmlFor="start-kilometers">Starting Kilometers</Label>
                    <Input
                        id="start-kilometers"
                        type="number"
                        placeholder="e.g. 15000"
                        value={kilometers}
                        onChange={(e) => setKilometers(e.target.value)}
                    />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                         <Button variant="ghost">Cancel</Button>
                    </DialogClose>
                    <Button onClick={handleStartTrip}>Confirm Start</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function FinishSelfTripDialog({ booking, onFinishTrip }: { booking: Booking, onFinishTrip: (booking: Booking, endKilometers: number) => void }) {
    const [kilometers, setKilometers] = useState<string>("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleFinishTrip = () => {
        const endKilometers = parseFloat(kilometers);
        if (isNaN(endKilometers) || endKilometers <= (booking.startKilometers || 0)) {
            toast({ variant: "destructive", title: "Invalid Input", description: `Please enter a valid kilometer value greater than the start (${booking.startKilometers || 0} km).` });
            return;
        }

        onFinishTrip(booking, endKilometers);
        setIsDialogOpen(false);
        toast({ title: "Trip Finished", description: `Final location and kilometers captured for ${booking.vehicle}.` });
    };

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                <Button size="xs" variant="outline">End Trip</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Confirm End Trip</DialogTitle>
                    <DialogDescription>
                        Please enter the ending kilometers to finish your trip.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                    <Label htmlFor="end-kilometers">Ending Kilometers</Label>
                    <Input
                        id="end-kilometers"
                        type="number"
                        placeholder={`e.g. > ${booking.startKilometers || 'start'}`}
                        value={kilometers}
                        onChange={(e) => setKilometers(e.target.value)}
                    />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                         <Button variant="ghost">Cancel</Button>
                    </DialogClose>
                    <Button onClick={handleFinishTrip}>Confirm End</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function ActivityPage() {
    const { user, isAttendee, vehicles, bookings, approveBooking, startBooking, finishBooking, cancelBooking, submitFeedback, assignDriver, availableDrivers, updateBooking: contextUpdateBooking, attendees, drivers } = useAppContext();
    const { requesting, approved, ongoing, completed } = bookings;
    const [activeTab, setActiveTab] = useState<TabKey>("requesting");
    
    const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [selectedVehicle, setSelectedVehicle] = useState<Booking['vehicle'] | null>(null);

    const filteredBookings = useMemo(() => {
        if (!user) return { requesting: [], approved: [], ongoing: [], completed: [] };

        // A robust function to check if the current user is involved in a booking
        const isUserInvolved = (b: Booking) => {
            if (!user) return false;

            // 1. Most reliable: check if the user is the one who created the booking
            if (b.userId === user.uid) return true;
            
            // 2. Check if user is the driver
            // First try to find driver profile by email for accuracy
            const userAsDriver = drivers.find(d => d.email === user.email);
            if (userAsDriver && b.driver === userAsDriver.name) return true;
            
            // Fallback to display name for driver check
            if (b.driver === user.displayName) return true;

            // 3. Check if user is an attendee
            // First try to find attendee profile by email
            const userAsAttendee = attendees.find(a => a.email === user.email);
            if (userAsAttendee && b.attendees?.includes(userAsAttendee.name)) {
                return true;
            }

            // Fallback to display name for attendee check
            if (user.displayName && b.attendees?.includes(user.displayName)) {
                return true;
            }

            return false;
        };

        // If user has the Attendee role, they should see everything they are involved in.
        if (isAttendee) {
            return {
                requesting: requesting.filter(isUserInvolved),
                approved: approved.filter(isUserInvolved),
                ongoing: ongoing.filter(isUserInvolved),
                completed: completed.filter(isUserInvolved),
            };
        }
        
        // Fallback for users who are not "Attendees" (e.g. just a Driver)
        // They should only see trips assigned to them.
        return { 
            requesting: [], // Drivers don't see unassigned requests on this page
            approved: approved.filter(b => b.driver === user.displayName),
            ongoing: ongoing.filter(b => b.driver === user.displayName),
            completed: completed.filter(b => b.driver === user.displayName),
        };
    }, [isAttendee, user, requesting, approved, ongoing, completed, attendees, drivers]);

    const tabItems: { key: TabKey; label: string; count: number }[] = [
        { key: "requesting", label: "ລໍຖ້າອະນຸມັດ", count: filteredBookings.requesting.length },
        { key: "approved", label: "ອະນຸມັດແລ້ວ", count: filteredBookings.approved.length },
        { key: "ongoing", label: "ກຳລັງເດີນທາງ", count: filteredBookings.ongoing.length },
        { key: "history", label: "ປະຫວັດ", count: filteredBookings.completed.length },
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

    return (
        <div>
            <div className="relative bg-gradient-to-r from-primary to-accent text-primary-foreground p-1 rounded-lg shadow-md flex justify-center items-center mb-6">
                <div className="text-center">
                    <h1 className="font-headline text-xl md:text-2xl font-bold">ກິດຈະກຳການຈອງລົດ</h1>
                    <p className="mt-1 text-sm text-primary-foreground/80">
                        ຕິດຕາມສະຖານະການຈອງລົດຂອງທ່ານໄດ້ທີ່ນີ້
                    </p>
                </div>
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
                                    ? 'border-b-2 border-primary text-primary font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                                )}
                            >
                                {item.label}
                                {item.count > 0 && <Badge variant={activeTab === item.key ? 'default' : 'secondary'} className="rounded-full">{item.count}</Badge>}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="pt-2">
                    {activeTab === "requesting" && (
                         <BookingList 
                            bookings={filteredBookings.requesting} 
                            showCancel 
                            showAssign
                            onCancel={cancelBooking}
                            onAssign={assignDriver}
                            onEdit={handleEditBooking}
                            availableDrivers={availableDrivers}
                        />
                    )}
                     {activeTab === "approved" && (
                        <BookingList 
                            bookings={filteredBookings.approved}
                            showStart
                            onStart={startBooking}
                            showCancel
                            onCancel={cancelBooking}
                            onEdit={handleEditBooking}
                        />
                    )}
                     {activeTab === "ongoing" && (
                        <BookingList 
                            bookings={filteredBookings.ongoing}
                            showFinish
                            onFinish={finishBooking}
                        />
                    )}
                     {activeTab === "history" && (
                         <BookingList bookings={filteredBookings.completed} showFeedback onSubmitFeedback={submitFeedback} />
                    )}
                </div>
            </div>
            {selectedVehicle && selectedBooking && (
                <BookingForm
                  vehicle={selectedVehicle as unknown as Vehicle}
                  booking={selectedBooking}
                  isOpen={isBookingFormOpen}
                  onOpenChange={setIsBookingFormOpen}
                  onBookingCreated={(bookingData) => {
                    if (selectedBooking) {
                        handleUpdateBooking({ ...selectedBooking, ...bookingData, startDate: format(bookingData.date, 'yyyy-MM-dd'), endDate: format(bookingData.returnDate, 'yyyy-MM-dd') });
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
  onStart?: (booking: Booking, startKilometers: number) => void;
  onFinish?: (booking: Booking, endKilometers: number) => void;
  onCancel?: (booking: Booking) => void;
  onAssign?: (booking: Booking, newDriver: string) => void;
  onEdit?: (booking: Booking) => void;
  onSubmitFeedback?: (bookingId: string, rating: number, feedback: string) => void;
};

function BookingList({ bookings, ...props }: BookingListProps) {
  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
        <h3 className="text-xl font-medium">ບໍ່ພົບລາຍການຈອງ</h3>
        <p className="text-sm text-muted-foreground">ບໍ່ມີລາຍການຈອງໃນໝວດນີ້.</p>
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
  onStart?: (booking: Booking, startKilometers: number) => void;
  onFinish?: (booking: Booking, endKilometers: number) => void;
  onCancel?: (booking: Booking) => void;
  onAssign?: (booking: Booking, newDriver: string) => void;
  onEdit?: (booking: Booking) => void;
  onSubmitFeedback?: (bookingId: string, rating: number, feedback: string) => void;
};


function BookingCard({ booking, showCancel = false, showApprove = false, showStart = false, showFinish = false, showFeedback = false, showAssign = false, onApprove, onStart, onFinish, onCancel, onAssign, onEdit, onSubmitFeedback, availableDrivers = [] }: BookingCardProps) {
  const { user, drivers, vehicles, attendees } = useAppContext();
  const [isCancelAlertOpen, setIsCancelAlertOpen] = useState(false);
  const [isApproveAlertOpen, setIsApproveAlertOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<string>("");

  const [rating, setRating] = useState(booking.rating || 0);
  const [feedbackText, setFeedbackText] = useState(booking.feedback || "");
  
  const bookerAttendee = booking.email ? attendees.find(a => a.email === booking.email) : null;
  const bookerName = bookerAttendee?.name || booking.user;

  const vehicle = vehicles.find(v => v.id === booking.vehicleId);

  const hasSubmittedFeedback = !!booking.rating;
  const arrivalPoints = booking.arrivalPoints || [];
  
  const isSelfDriveBooking = booking.driver === 'ຂໍຂັບເອງ';
  const isOwner = user?.uid === booking.userId;

  const isUserAnAttendee = useMemo(() => {
    if (!user) return false;
    // Check by UID if possible
    const userDriverProfile = drivers.find(d => d.uid === user.uid);
    if (userDriverProfile && booking.attendees?.includes(userDriverProfile.name)) {
        return true;
    }
    // Fallback to display name
    return booking.attendees?.includes(user.displayName || '') || false;
  }, [user, booking.attendees, drivers]);

  const isSelfDrive = isSelfDriveBooking && (isOwner || isUserAnAttendee);


  const otherAttendees = (booking.attendees || []).filter(name => name !== booking.user);


  const getStatusDisplay = (status: Booking['status']) => {
    switch (status) {
        case 'Completed': return 'ສຳເລັດ';
        case 'Approved': return 'ອະນຸມັດແລ້ວ';
        case 'Ongoing': return 'ກຳລັງເດີນທາງ';
        case 'Requesting': return 'ລໍຖ້າອະນຸມັດ';
        case 'Cancelled': return 'ຍົກເລີກ';
        case "Don't Approve": return 'ບໍ່ອະນຸມັດ';
        default: return status;
    }
  }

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
      const statusText = booking.status === 'Cancelled' ? 'ຍົກເລີກເມື່ອ' : 'ບໍ່ອະນຸມັດເມື່ອ';
      return `${statusText} ${format(new Date(booking.updatedAt), "LLL dd, yyyy 'ເວລາ' hh:mm a")}`;
    }
    if (booking.status === 'Completed' && booking.finishedAt) {
        return `ສຳເລັດເມື່ອ ${format(new Date(booking.finishedAt), "LLL dd, yyyy 'ເວລາ' hh:mm a")}`;
    }
    try {
        const startDateStr = format(parseISO(booking.startDate), "LLL dd, yyyy");
        const endDateStr = format(parseISO(booking.endDate), "LLL dd, yyyy");
        if (startDateStr === endDateStr) {
          return `${startDateStr} ເວລາ ${booking.goingTime} - ${booking.comebackTime}`;
        }
        return `${startDateStr} - ${endDateStr}`;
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

  const imageUrl = booking.imageUrl || "https://placehold.co/600x400.png";

  return (
    <div className="flex items-center gap-4 rounded-lg border bg-card p-4 shadow-sm">
      <div className="relative h-20 w-20 flex-shrink-0">
        <Image
          src={imageUrl}
          alt={booking.vehicle || "Vehicle image"}
          fill
          className="rounded-full object-cover"
          data-ai-hint={booking.dataAiHint}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{booking.vehicle}{vehicle && ` (${vehicle.licensePlate})`}</p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4 flex-shrink-0 text-primary" />
              <span className="whitespace-normal">{getDisplayDate()}</span>
            </div>
          </div>
        </div>

        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 flex-shrink-0 text-chart-2" />
            <span className="font-medium">
              {typeof booking.fromDestination === "string"
                ? booking.fromDestination
                : `Location`}
            </span>
            <ArrowRight className="h-4 w-4 text-chart-3" />
            {arrivalPoints.map((point, index) => (
              <span
                key={index}
                className="font-medium flex items-center gap-2"
              >
                {point.name || `Point ${index + 1}`}
                <ArrowRight className="h-4 w-4 text-chart-3" />
              </span>
            ))}
            <span className="font-medium">
              {typeof booking.toDestination === "string"
                ? booking.toDestination
                : `Location`}
            </span>
          </div>
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <UserPlus className="h-4 w-4 mt-0.5 flex-shrink-0 text-chart-4" />
            <div className="min-w-0">
              <span className="font-semibold">ໂຊເຟີ: </span> 
              <span>{booking.driver === 'ຂໍຂັບເອງ' ? bookerName : booking.driver}</span>
            </div>
          </div>
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <User className="h-4 w-4 mt-0.5 flex-shrink-0 text-chart-5" />
            <div className="min-w-0">
                <span className="font-semibold">ຜູ້ຈອງ: </span>
                <span>{bookerName}</span>
            </div>
          </div>
          {otherAttendees.length > 0 && (
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4 mt-0.5 flex-shrink-0 text-chart-1" />
              <div className="min-w-0 whitespace-normal">
                <span className="font-semibold">ຜູ້ຮ່ວມເດີນທາງ: </span>
                <span>{otherAttendees.join(", ")}</span>
              </div>
            </div>
          )}
        </div>

        {arrivalPoints.length > 0 && booking.status === "Completed" && (
          <div className="mt-4">
            <p className="text-sm font-medium">ຈຸດສົ່ງ:</p>
            <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1 mt-1">
              {arrivalPoints.map((point, index) => (
                <li key={index} className="flex items-center gap-2">
                  <Pin className="h-3 w-3 text-chart-2" />{" "}
                  {point.name || `Point ${index + 1}`}
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {showApprove && booking.status === "Requesting" && onApprove && (
              <AlertDialog
                open={isApproveAlertOpen}
                onOpenChange={setIsApproveAlertOpen}
              >
                <AlertDialogTrigger asChild>
                  <Button variant="default" size="xs">
                    Approve
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirm Approval</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to approve this booking for the{" "}
                      {booking.vehicle}? This will confirm the schedule for the
                      driver and vehicle.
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
            {showAssign &&
              (booking.status === "Requesting" ||
                booking.status === "Approved") &&
              onEdit &&
              isOwner && (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => onEdit(booking)}
                >
                  <Pencil className="h-3 w-3 mr-1 text-chart-3" />
                  ແກ້ໄຂ
                </Button>
              )}
            {showCancel &&
              (booking.status === "Requesting" ||
                booking.status === "Approved") &&
              onCancel && (
                <AlertDialog
                  open={isCancelAlertOpen}
                  onOpenChange={setIsCancelAlertOpen}
                >
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="xs">
                      ຍົກເລີກ
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>ທ່ານແນ່ໃຈບໍ່?</AlertDialogTitle>
                      <AlertDialogDescription>
                        ຍົກເລີກການຈອງ ແລະ ປ່ອຍລົດ ແລະ ຄົນຂັບ.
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
              )}
            {showStart &&
              isSelfDrive &&
              booking.status === "Approved" &&
              onStart && (
                <StartSelfTripDialog booking={booking} onStartTrip={onStart} />
              )}
            {showFinish &&
              isSelfDrive &&
              booking.status === "Ongoing" &&
              onFinish && (
                <FinishSelfTripDialog
                  booking={booking}
                  onFinishTrip={onFinish}
                />
              )}
          </div>
          <Badge
            variant={getBadgeVariant(booking.status)}
          >
            {getStatusDisplay(booking.status)}
          </Badge>
        </div>
        {showFeedback &&
          booking.status === "Completed" &&
          !isSelfDrive && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium">ຄຳຕິຊົມຂອງໂຊເຟີ</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-5 w-5 ${
                      rating >= star
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-muted-foreground"
                    } ${
                      !hasSubmittedFeedback
                        ? "cursor-pointer"
                        : "cursor-default"
                    }`}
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
                    placeholder="ຂຽນຄຳເຫັນ..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="text-sm"
                  />
                  <Button size="sm" onClick={handleFeedbackSubmit}>
                    ສົ່ງຄຳຕິຊົມ
                  </Button>
                </>
              )}
            </div>
          )}
      </div>
    </div>
  );
}
