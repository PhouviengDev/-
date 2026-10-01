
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
import { format, parseISO, isSameDay } from 'date-fns';
import { Star, MapPin, ArrowRight, User, UserPlus, Pencil, History, ShieldCheck, Clock, CheckCircle, Hourglass, Shield, ListVideo, Pin, Users, Gauge, Calendar } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { BookingForm } from "@/components/booking-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Card } from "@/components/ui/card";

type TabKey = "requesting" | "approved" | "ongoing" | "history";

function StartSelfTripDialog({ booking, vehicle, onStartTrip }: { booking: Booking, vehicle?: Vehicle, onStartTrip: (booking: Booking, startKilometers: number) => void }) {
    const [kilometers, setKilometers] = useState<string>("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    useEffect(() => {
        if (isDialogOpen && vehicle) {
            setKilometers(vehicle.lastKilometers?.toString() || "");
        }
    }, [isDialogOpen, vehicle]);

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
                        placeholder={`ເລີ່ມຕົ້ນ: ${vehicle?.lastKilometers || 0}`}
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
                        placeholder={`ເລີ່ມຕົ້ນ: ${booking.startKilometers || 0}`}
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
    const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

    const filteredBookings = useMemo(() => {
        if (!user) return { requesting: [], approved: [], ongoing: [], completed: [] };

        const userEmail = user.email?.toLowerCase();

        const isUserInvolved = (b: Booking) => {
            if (!user) return false;

            if (b.userId === user.uid) return true;
            
            const userAsDriver = drivers.find(d => d.email?.toLowerCase() === userEmail);
            if (userAsDriver && b.driver === userAsDriver.name) return true;
            
            if (b.driver === user.displayName) return true;

            const userAsAttendee = attendees.find(a => a.email?.toLowerCase() === userEmail);
            if (userAsAttendee && b.attendees?.includes(userAsAttendee.name)) {
                return true;
            }

            if (user.displayName && b.attendees?.includes(user.displayName)) {
                return true;
            }

            return false;
        };

        if (isAttendee) {
            return {
                requesting: requesting.filter(isUserInvolved),
                approved: approved.filter(isUserInvolved),
                ongoing: ongoing.filter(isUserInvolved),
                completed: completed.filter(isUserInvolved),
            };
        }
        
        return { 
            requesting: [], 
            approved: approved.filter(b => b.driver === user.displayName || (userEmail && drivers.find(d => d.email?.toLowerCase() === userEmail)?.name === b.driver)),
            ongoing: ongoing.filter(b => b.driver === user.displayName || (userEmail && drivers.find(d => d.email?.toLowerCase() === userEmail)?.name === b.driver)),
            completed: completed.filter(b => b.driver === user.displayName || (userEmail && drivers.find(d => d.email?.toLowerCase() === userEmail)?.name === b.driver)),
        };
    }, [isAttendee, user, requesting, approved, ongoing, completed, attendees, drivers]);

    const tabItems: { key: TabKey; label: string; count: number }[] = [
        { key: "requesting", label: "ລໍຖ້າອະນຸມັດ", count: filteredBookings.requesting.length },
        { key: "approved", label: "ອະນຸມັດແລ້ວ", count: filteredBookings.approved.length },
        { key: "ongoing", label: "ກຳລັງເດີນທາງ", count: filteredBookings.ongoing.length },
        { key: "history", label: "ປະຫວັດ", count: filteredBookings.completed.length },
    ];

    const currentBookingStatus = useMemo(() => {
        const ongoingCount = filteredBookings.ongoing.length;
        if (ongoingCount > 0) {
            return {
                label: "ກຳລັງເດີນທາງ",
                detail: `ມີ ${ongoingCount} ລາຍການທີ່ກຳລັງເດີນທາງ`,
                count: ongoingCount,
                icon: Gauge,
                tone: "border-chart-2/40 bg-chart-2/15 text-chart-2",
            };
        }

        const approvedCount = filteredBookings.approved.length;
        if (approvedCount > 0) {
            return {
                label: "ອະນຸມັດແລ້ວ",
                detail: `ມີ ${approvedCount} ລາຍການທີ່ພ້ອມເດີນທາງ`,
                count: approvedCount,
                icon: ShieldCheck,
                tone: "border-chart-3/40 bg-chart-3/15 text-chart-3",
            };
        }

        const requestingCount = filteredBookings.requesting.length;
        if (requestingCount > 0) {
            return {
                label: "ລໍຖ້າອະນຸມັດ",
                detail: `ມີ ${requestingCount} ລາຍການທີ່ກຳລັງລໍຖ້າອະນຸມັດ`,
                count: requestingCount,
                icon: Hourglass,
                tone: "border-chart-4/40 bg-chart-4/15 text-chart-4",
            };
        }

        return {
            label: "ບໍ່ມີການຈອງປັດຈຸບັນ",
            detail: "ທ່ານຍັງບໍ່ມີລາຍການຈອງທີ່ກຳລັງດຳເນີນຢູ່",
            count: 0,
            icon: CheckCircle,
            tone: "border-primary/35 bg-primary/10 text-primary",
        };
    }, [filteredBookings.approved.length, filteredBookings.ongoing.length, filteredBookings.requesting.length]);

    const CurrentStatusIcon = currentBookingStatus.icon;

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
    
    return (
        <div>
            <div className="app-hero relative mb-4 flex min-h-20 items-center rounded-2xl border px-4 py-3 text-foreground md:mb-6">
                <div className="flex w-full items-center gap-3">
                    <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl border", currentBookingStatus.tone)}>
                        <CurrentStatusIcon className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-muted-foreground">ສະຖານະການຈອງປັດຈຸບັນ</p>
                        <h1 className="truncate font-headline text-lg font-bold md:text-xl">{currentBookingStatus.label}</h1>
                        <p className="truncate text-xs text-muted-foreground sm:text-sm">{currentBookingStatus.detail}</p>
                    </div>
                    {currentBookingStatus.count > 0 && (
                        <Badge className={cn("shrink-0 rounded-full border px-2.5 py-1 text-sm", currentBookingStatus.tone)}>
                            {currentBookingStatus.count}
                        </Badge>
                    )}
                </div>
            </div>
            <div className="space-y-4">
                <div className="glass-panel flex items-center rounded-2xl border p-1">
                    {tabItems.map((item) => (
                        <button
                            key={item.key}
                            onClick={() => setActiveTab(item.key)}
                            className={cn(
                                "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                                activeTab === item.key
                                ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                                : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                            )}
                        >
                            {item.label}
                            {item.count > 0 && <Badge variant={activeTab === item.key ? 'secondary' : 'default'} className="rounded-full">{item.count}</Badge>}
                        </button>
                    ))}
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
                  onBookingCreated={() => {}}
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
  
  const [rating, setRating] = useState(booking.rating || 0);
  const [feedbackText, setFeedbackText] = useState(booking.feedback || "");
  
  const bookerAttendee = booking.email ? attendees.find(a => a.email?.toLowerCase() === booking.email?.toLowerCase()) : null;
  const bookerName = bookerAttendee?.name || booking.user;

  const vehicle = vehicles.find(v => v.id === booking.vehicleId);

  const hasSubmittedFeedback = !!booking.rating;
  const arrivalPoints = booking.arrivalPoints || [];
  
  const isSelfDriveBooking = booking.driver === 'ຂໍຂັບເອງ';
  const isOwner = user?.uid === booking.userId;

  const isUserAnAttendee = useMemo(() => {
    if (!user) return false;
    const userEmail = user.email?.toLowerCase();
    const userDriverProfile = drivers.find(d => d.uid === user.uid || (userEmail && d.email?.toLowerCase() === userEmail));
    if (userDriverProfile && booking.attendees?.includes(userDriverProfile.name)) {
        return true;
    }
    return booking.attendees?.includes(user.displayName || '') || false;
  }, [user, booking.attendees, drivers]);

  const isSelfDrive = isSelfDriveBooking && (isOwner || isUserAnAttendee);

  const otherAttendees = (booking.attendees || []).filter(name => name !== booking.user && name !== bookerName);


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
        const startDate = parseISO(booking.startDate);
        const endDate = parseISO(booking.endDate);
        if (isSameDay(startDate, endDate)) {
          return `${format(startDate, "LLL dd, yyyy")} ເວລາ ${booking.goingTime} - ${booking.comebackTime}`;
        }
        return `${format(startDate, "dd/MM/yy")} @ ${booking.goingTime} - ${format(endDate, "dd/MM/yy")} @ ${booking.comebackTime}`;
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

  const imageUrl = booking.imageUrl || "https://placehold.co/600x400.png";

  return (
    <Card className="rounded-xl shadow-lg overflow-hidden transition-all hover:shadow-2xl bg-card">
        <div className="p-4">
            <div className="flex items-start gap-4">
                <div className="relative h-16 w-16 flex-shrink-0">
                    <Image
                        src={imageUrl}
                        alt={booking.vehicle || "Vehicle image"}
                        fill
                        className="rounded-full object-cover border-2 border-primary/20"
                        data-ai-hint={booking.dataAiHint}
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                        <p className="font-headline text-lg font-bold truncate pr-2">{booking.vehicle}{vehicle && ` (${vehicle.licensePlate})`}</p>
                        <Badge variant={getBadgeVariant(booking.status)} className="ml-2 flex-shrink-0">{getStatusDisplay(booking.status)}</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <Calendar className="h-4 w-4 flex-shrink-0" />
                        <span className="whitespace-normal">{getDisplayDate()}</span>
                    </div>
                </div>
            </div>
            <div className="mt-4 pt-4 border-t space-y-3 text-sm">
                <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-chart-2 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="font-semibold text-card-foreground">ເສັ້ນທາງ</p>
                        <p className="text-muted-foreground flex flex-wrap items-center gap-1">
                            <span>{typeof booking.fromDestination === "string" ? booking.fromDestination : 'Location'}</span>
                            <ArrowRight className="h-3 w-3" />
                            {arrivalPoints.map((point, index) => (
                            <span key={index} className="flex items-center gap-1">
                                {point.name || `Point ${index + 1}`}
                                <ArrowRight className="h-3 w-3" />
                            </span>
                            ))}
                            <span>{typeof booking.toDestination === "string" ? booking.toDestination : 'Location'}</span>
                        </p>
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                        <UserPlus className="h-5 w-5 text-chart-4 mt-0.5 flex-shrink-0" />
                        <div>
                            <p className="font-semibold text-card-foreground">ໂຊເຟີ</p>
                            <p className="text-muted-foreground">{booking.driver === 'ຂໍຂັບເອງ' ? bookerName : booking.driver}</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <Users className="h-5 w-5 text-chart-1 mt-0.5 flex-shrink-0" />
                        <div>
                            <p className="font-semibold text-card-foreground">ຜູ້ໂດຍສານ</p>
                            <p className="text-muted-foreground truncate" title={`${bookerName}${otherAttendees.length > 0 ? ', ' + otherAttendees.join(', ') : ''}`}>
                                <span className="font-medium">{bookerName} (ຜູ້ຈອງ)</span>
                                {otherAttendees.length > 0 && <span>, {otherAttendees.join(', ')}</span>}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {(showCancel || showAssign || showStart || showFinish) && (
            <div className="bg-muted/50 p-3 flex items-center justify-end gap-2">
                {showAssign && (booking.status === "Requesting" || booking.status === "Approved") && onEdit && isOwner && (
                    <Button variant="outline" size="xs" onClick={() => onEdit(booking)}>
                        <Pencil className="h-3 w-3 mr-1 text-chart-3" />
                        ແກ້ໄຂ
                    </Button>
                )}
                {showCancel && (booking.status === "Requesting" || booking.status === "Approved") && onCancel && (
                    <AlertDialog open={isCancelAlertOpen} onOpenChange={setIsCancelAlertOpen}>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="xs">
                                ຍົກເລີກ
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>ທ່ານແນ່ໃຈບໍ່?</AlertDialogTitle>
                                <AlertDialogDescription>ຍົກເລີກການຈອງ ແລະ ປ່ອຍລົດ ແລະ ຄົນຂັບ.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>ປິດ</AlertDialogCancel>
                                <AlertDialogAction onClick={() => onCancel(booking)}>ຢືນຢັນການຍົກເລີກ</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
                {showStart && isSelfDrive && booking.status === "Approved" && onStart && (
                    <StartSelfTripDialog booking={booking} vehicle={vehicle as Vehicle} onStartTrip={onStart} />
                )}
                {showFinish && isSelfDrive && booking.status === "Ongoing" && onFinish && (
                    <FinishSelfTripDialog booking={booking} onFinishTrip={onFinish} />
                )}
            </div>
        )}

        {showFeedback && booking.status === "Completed" && !isSelfDrive && (
            <div className="p-4 border-t">
                <p className="text-sm font-medium">ຄຳຕິຊົມຂອງໂຊເຟີ</p>
                <div className="flex items-center gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={`h-5 w-5 ${rating >= star ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"} ${!hasSubmittedFeedback ? "cursor-pointer" : "cursor-default"}`}
                            onClick={() => !hasSubmittedFeedback && setRating(star)}
                        />
                    ))}
                </div>
                {hasSubmittedFeedback ? (
                    <p className="text-sm text-muted-foreground italic mt-2">{booking.feedback || "No comment provided."}</p>
                ) : (
                    <div className="mt-2 space-y-2">
                        <Textarea
                            placeholder="ຂຽນຄຳເຫັນ..."
                            value={feedbackText}
                            onChange={(e) => setFeedbackText(e.target.value)}
                            className="text-sm"
                        />
                        <Button size="sm" onClick={handleFeedbackSubmit}>ສົ່ງຄຳຕິຊົມ</Button>
                    </div>
                )}
            </div>
        )}
    </Card>
  );
}
