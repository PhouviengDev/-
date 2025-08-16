
"use client"

import { useState, useEffect, useMemo } from "react";
import { VehicleCard } from "@/components/vehicle-card";
import { BookingForm } from "@/components/booking-form";
import type { Vehicle, Booking } from "@/lib/types";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { VehicleTimeline } from "@/components/vehicle-timeline";
import { cn } from "@/lib/utils";
import { Car, GanttChartSquare, Search, Plus, Bike } from "lucide-react";
import { TimeSlotView } from "@/components/time-slot-view";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { UserProfile } from "@/components/layout/user-profile";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function VehicleDisplay() {
    const { vehicles, bookings, addBooking, loadingVehicles, user, isAttendee, isApprover } = useAppContext();
    const { toast } = useToast();
    const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'vehicles' | 'motorcycles' | 'timeline'>('vehicles');

    const [searchTerm, setSearchTerm] = useState("");
    const [seatFilter, setSeatFilter] = useState<string>("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    
    const canSubmitRequest = isAttendee || isApprover;

    const filteredVehicles = useMemo(() => {
        return vehicles.filter(vehicle => {
            if (vehicle.type === 'ລົດຈັກ') {
                return false;
            }
            const matchesSearch = searchTerm === "" ||
                vehicle.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                vehicle.licensePlate.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesSeats = seatFilter === "" || vehicle.seats >= parseInt(seatFilter);

            const currentStatus = vehicle.bookingStatus || vehicle.status;
            const matchesStatus = statusFilter === "all" || currentStatus === statusFilter;

            return matchesSearch && matchesSeats && matchesStatus;
        });
    }, [vehicles, searchTerm, seatFilter, statusFilter]);

    const filteredMotorcycles = useMemo(() => {
        return vehicles.filter(vehicle => {
            if (vehicle.type !== 'ລົດຈັກ') {
                return false;
            }
            const matchesSearch = searchTerm === "" ||
                vehicle.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                vehicle.licensePlate.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesSeats = seatFilter === "" || vehicle.seats >= parseInt(seatFilter);
            
            const currentStatus = vehicle.bookingStatus || vehicle.status;
            const matchesStatus = statusFilter === "all" || currentStatus === statusFilter;

            return matchesSearch && matchesSeats && matchesStatus;
        });
    }, [vehicles, searchTerm, seatFilter, statusFilter]);

    const handleBookVehicle = (vehicle: Vehicle, time?: string) => {
        if (!user) {
            toast({
                variant: "destructive",
                title: "Authentication Required",
                description: "You must be signed in to book a vehicle.",
            });
            return;
        }
        if (!canSubmitRequest) {
            toast({
                variant: "destructive",
                title: "Permission Denied",
                description: "You do not have permission to book a vehicle.",
            });
            return;
        }
        setSelectedVehicle(vehicle);
        setSelectedBooking(null);
        setSelectedTime(time || null);
        setIsBookingFormOpen(true);
    };

    const handleQuickBook = () => {
        const availableVehicles = vehicles.filter(v => v.status === 'Available');
        if (availableVehicles.length === 0) {
            toast({
                variant: "destructive",
                title: "No Available Vehicles",
                description: "There are currently no vehicles available for booking.",
            });
            return;
        }
        // Select a random available vehicle
        const randomVehicle = availableVehicles[Math.floor(Math.random() * availableVehicles.length)];
        handleBookVehicle(randomVehicle);
    };

    const handleEditBooking = (booking: Booking, vehicle: Vehicle) => {
        if (!canSubmitRequest) {
            toast({
                variant: "destructive",
                title: "Permission Denied",
                description: "You do not have permission to edit bookings.",
            });
            return;
        }
        setSelectedBooking(booking);
        setSelectedVehicle(vehicle);
        setIsBookingFormOpen(true);
    };

    const handleBookingCreated = (booking: Omit<Booking, 'id' | 'status'> & { vehicle: Vehicle }) => {
        addBooking({
            vehicle: booking.vehicle.name,
            vehicleId: booking.vehicle.id,
            user: booking.attendees?.[0] || 'New User',
            startDate: booking.startDate,
            endDate: booking.endDate,
            goingTime: booking.goingTime,
            comebackTime: booking.comebackTime,
            imageUrl: booking.vehicle.imageUrl,
            dataAiHint: booking.vehicle.dataAiHint,
            driver: booking.driver,
            purpose: booking.purpose,
            fromDestination: booking.fromDestination,
            toDestination: booking.toDestination,
            attendees: booking.attendees,
        });
    };

    const activeBookings = [
        ...bookings.requesting,
        ...bookings.approved,
        ...bookings.ongoing
    ];


    return (
        <div>
            <div className="border-b">
                <div className="grid grid-cols-3">
                    <button
                        onClick={() => setActiveTab('vehicles')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'vehicles'
                                ? 'border-b-2 border-primary text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <Car className="h-4 w-4" />
                        ລົດໃຫ່ຍ
                        <Badge variant={activeTab === 'vehicles' ? "default" : "secondary"} className="rounded-full">{filteredVehicles.length}</Badge>
                    </button>
                    <button
                        onClick={() => setActiveTab('motorcycles')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'motorcycles'
                                ? 'border-b-2 border-primary text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <Bike className="h-4 w-4" />
                        ລົດຈັກ
                        <Badge variant={activeTab === 'motorcycles' ? "default" : "secondary"} className="rounded-full">{filteredMotorcycles.length}</Badge>
                    </button>
                    <button
                        onClick={() => setActiveTab('timeline')}
                        className={cn(
                            "flex items-center justify-center gap-2 px-2 sm:px-4 py-3 text-sm font-medium transition-colors text-center",
                            activeTab === 'timeline'
                                ? 'border-b-2 border-primary text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <GanttChartSquare className="h-4 w-4" />
                        ຈອງຕາມຊ່ວງເວລາ
                    </button>
                </div>
            </div>

            <div className="pt-4">
                {(activeTab === 'vehicles' || activeTab === 'motorcycles') && (
                    <div className="space-y-4">
                        <Card>
                            <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
                                <div className="relative flex-grow">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="ຄົ້ນຫາຕາມຍີ່ຫໍ້ລົດ ຫຼື ປ້າຍລົດ ..."
                                        className="pl-10"
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                <div className="grid grid-cols-2 sm:flex sm:flex-row gap-4">
                                    <Input
                                        type="number"
                                        placeholder="ບ່ອນນັ່ງ"
                                        value={seatFilter}
                                        onChange={e => setSeatFilter(e.target.value)}
                                        min="1"
                                        className="w-full sm:w-24"
                                    />
                                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                                        <SelectTrigger className="w-full sm:w-40">
                                            <SelectValue placeholder="ທຸກສະຖານະ" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">ທຸກສະຖານະ</SelectItem>
                                            <SelectItem value="Available">Available</SelectItem>
                                            <SelectItem value="Requesting">ລໍຖ້າອະນຸມັດ</SelectItem>
                                            <SelectItem value="Approved">Approved</SelectItem>
                                            <SelectItem value="Ongoing">Ongoing</SelectItem>
                                            <SelectItem value="Maintenance">Maintenance</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </CardContent>
                        </Card>
                         <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {loadingVehicles ? (
                                Array.from({ length: 8 }).map((_, i) => (
                                    <div key={i} className="space-y-2">
                                        <Skeleton className="h-48 w-full rounded-lg" />
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-4 w-1/2" />
                                        <Skeleton className="h-9 w-full rounded-md" />
                                    </div>
                                ))
                            ) : (activeTab === 'vehicles' ? filteredVehicles : filteredMotorcycles).length > 0 ? (
                                (activeTab === 'vehicles' ? filteredVehicles : filteredMotorcycles).map((vehicle) => (
                                    <VehicleCard key={vehicle.id} vehicle={vehicle} onBookNow={() => handleBookVehicle(vehicle)} />
                                ))
                            ) : (
                                <div className="col-span-full flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                                    <h3 className="text-xl font-medium">No {activeTab === 'vehicles' ? 'Vehicles' : 'Motorcycles'} Found</h3>
                                    <p className="text-sm text-muted-foreground">Try adjusting your search or filter criteria.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                {activeTab === 'timeline' && (
                    <div>
                        {loadingVehicles ? (
                            <div className="space-y-4">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i}>
                                        <Skeleton className="h-8 w-48 mb-2" />
                                        <Skeleton className="h-12 w-full rounded-lg" />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <VehicleTimeline 
                                vehicles={vehicles} 
                                bookings={activeBookings} 
                                onBookNow={handleBookVehicle} 
                                onEditBooking={handleEditBooking} 
                                canBook={canSubmitRequest}
                            />
                        )}
                    </div>
                )}
            </div>
            {selectedVehicle && (
                <BookingForm
                    vehicle={selectedVehicle}
                    booking={selectedBooking}
                    isOpen={isBookingFormOpen}
                    onOpenChange={setIsBookingFormOpen}
                    onBookingCreated={handleBookingCreated}
                    initialTime={selectedTime}
                    bookings={activeBookings}
                />
            )}
             {canSubmitRequest && (
                <Button
                    onClick={handleQuickBook}
                    className="fixed bottom-20 right-6 h-12 w-12 rounded-full shadow-lg md:bottom-8"
                    size="icon"
                >
                    <Plus className="h-6 w-6" />
                    <span className="sr-only">Book a Vehicle</span>
                </Button>
            )}
        </div>
    );
}

export default function HomePage() {
  return (
    <div>
        <div className="relative bg-gradient-to-r from-primary to-accent text-primary-foreground p-6 rounded-lg shadow-md flex justify-center items-center">
            <Link href="https://community.cselao.la" target="_blank" rel="noopener noreferrer" className="md:hidden absolute left-4 top-1/2 -translate-y-1/2">
                <Image src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg" alt="Logo" width={32} height={32} className="rounded-full" />
            </Link>
            
            <div className="text-center">
                <h1 className="font-headline text-xl md:text-2xl font-bold">ລະບົບຈອງລົດ</h1>
                <p className="mt-1 text-sm text-primary-foreground/80">
                    ທ່ານສາມາດເລືອກຈອງລົດໄດ້ເລີຍ
                </p>
            </div>

            <div className="md:hidden absolute right-4 top-1/2 -translate-y-1/2">
                <UserProfile />
            </div>
        </div>
      <VehicleDisplay />
    </div>
  );
}

    