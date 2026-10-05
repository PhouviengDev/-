
"use client"

import { useState, useEffect, useMemo, Suspense } from "react";
import { VehicleCard } from "@/components/vehicle-card";
import { BookingForm } from "@/components/booking-form";
import type { Vehicle, Booking, Driver } from "@/lib/types";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { VehicleTimeline } from "@/components/vehicle-timeline";
import { cn } from "@/lib/utils";
import { Search, Plus, Phone, Car, HelpCircle, ShieldCheck, Wrench, CheckCircle, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { UserProfile } from "@/components/layout/user-profile";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdPopup } from "@/components/ad-popup";
import { useSearchParams } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { isAfter, parseISO, format, addDays, subDays, isSameDay } from "date-fns";
import { Clock } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    getBookingDisplayStatus,
    getTimelineBookingForHour,
    getVehicleDisplayStatus,
    isVehicleDisplayStatus,
    VEHICLE_DISPLAY_STATUSES,
    VEHICLE_STATUS_META,
    type VehicleDisplayStatus,
} from "@/lib/vehicle-status";

function WhatsAppIcon() {
    return (
        <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="#25D366">
            <title>WhatsApp</title>
            <path d="M17.472 14.382c-.297-.149-.88-.436-1.017-.487-.137-.05-.282-.075-.41.025-.128.1-.217.225-.307.35-.09.125-.18.15-.33.05-.15-.1-.617-.225-1.175-.712-.428-.36-.713-.812-.803-.937-.09-.125-.013-.188.05-.25.063-.063.125-.15.188-.213.062-.062.075-.124.112-.2.038-.075.013-.15-.025-.225-.037-.075-.412-1-.562-1.375-.15-.375-.3-.325-.413-.325-.112 0-.25.0-.375.0-.125 0-.325.05-.5.25-.175.2-.65.625-.65 1.525 0 .9.675 1.775.775 1.9.1.125 1.35 2.05 3.25 2.875.45.187.8.3 1.075.375.275.075.5.062.675-.025.2-.1.881-.362 1.012-.712.132-.35.132-.65.088-.712-.05-.062-.175-.1-.325-.175z" />
        </svg>
    );
}

function DriverCard({ driver, booking }: { driver: Driver; booking?: Booking }) {
    const getDriverStatusInfo = (status: Driver['status'] | 'Ongoing' | 'Approved') => {
        switch (status) {
            case 'Available':
                return { text: 'ຫວ່າງ', icon: CheckCircle, variant: 'default' as const, className: 'bg-primary/80' };
            case 'Ongoing':
                return { text: 'ກຳລັງເດີນທາງ', icon: Car, variant: 'default' as const, className: 'bg-chart-2' };
            case 'Approved':
                 return { text: 'ມີຄິວ', icon: ShieldCheck, variant: 'default' as const, className: 'bg-chart-3' };
            case 'On trip province':
                return { text: 'ເດີນທາງຕ່າງແຂວງ', icon: Car, variant: 'default' as const, className: 'bg-chart-5' };
            case 'Take leave':
                return { text: 'ລາພັກ', icon: Wrench, variant: 'destructive' as const };
            default:
                return { text: status, icon: HelpCircle, variant: 'secondary' as const };
        }
    };

    const statusInfo = getDriverStatusInfo(driver.status as any);
    const StatusIcon = statusInfo.icon;
    const whatsappNumber = driver.mobile.replace(/[^0-9]/g, "");

    return (
        <Card className="w-full overflow-hidden rounded-xl transition-all duration-300 group">
            <div className="p-4 flex flex-row items-center gap-4">
                <div className="relative h-24 w-24 sm:h-28 sm:w-28 flex-shrink-0">
                    <Badge variant={statusInfo.variant} className={cn("absolute bottom-0 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 text-[10px] text-white shadow-md", statusInfo.className)}>
                        <StatusIcon className="h-2.5 w-2.5 mr-1" />
                        {statusInfo.text}
                    </Badge>
                    <Avatar className="h-full w-full border-4 border-primary/20 group-hover:border-primary transition-colors duration-300">
                        <AvatarImage src={driver.imageUrl} alt={driver.name} className="object-cover" />
                        <AvatarFallback className="text-4xl">{driver.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="font-headline font-semibold text-lg truncate">{driver.name}</h3>
                    <div className="mt-2 space-y-2 text-sm text-muted-foreground">
                        <a href={`tel:${driver.mobile}`} className="flex items-center gap-2 transition-colors hover:text-primary">
                           <Phone className="h-4 w-4 text-primary" />
                           <span>{driver.mobile}</span>
                        </a>
                        <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 transition-colors hover:text-primary">
                           <WhatsAppIcon />
                           <span>WhatsApp</span>
                        </a>
                        {booking && (
                             <div className="flex items-center gap-2 text-xs pt-2 border-t border-dashed">
                                <Clock className="h-3 w-3 text-primary" />
                                {(driver.status === 'On trip province' || (booking.startDate !== booking.endDate)) && booking.startDate && booking.endDate ? (
                                    <span>{format(parseISO(booking.startDate), 'dd/MM/yy')} - {format(parseISO(booking.endDate), 'dd/MM/yy')}</span>
                                ) : (
                                    <span>{booking.goingTime} - {booking.comebackTime}</span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    );
}

function DriverList({ drivers, bookings }: { drivers: Driver[]; bookings: Booking[] }) {
    if (drivers.length === 0) {
        return (
            <div className="col-span-full flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                <h3 className="text-xl font-medium">No Drivers Found</h3>
                <p className="text-sm text-muted-foreground">There are no drivers in the system yet.</p>
            </div>
        );
    }
    
    const findDriverBooking = (driver: Driver): Booking | undefined => {
        const now = new Date();

        // 1. Find the current ongoing booking
        const ongoingBooking = bookings.find(b => b.driver === driver.name && b.status === 'Ongoing');
        if (ongoingBooking) {
            return ongoingBooking;
        }
        
        // 2. If no ongoing, find the next approved booking that hasn't ended yet
        const upcomingApprovedBookings = bookings
            .filter(b => {
                if (b.driver !== driver.name || b.status !== 'Approved') return false;
                try {
                    return isAfter(parseISO(`${b.endDate}T${b.comebackTime}`), now);
                } catch {
                    return false;
                }
            })
            .sort((a, b) => {
                try {
                    return parseISO(`${a.startDate}T${a.goingTime}`).getTime() - parseISO(`${b.startDate}T${b.goingTime}`).getTime();
                } catch {
                    return 0;
                }
            });
            
        return upcomingApprovedBookings[0];
    };

    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {drivers.map(driver => (
                <DriverCard key={driver.id} driver={driver} booking={findDriverBooking(driver)} />
            ))}
        </div>
    );
}

function VehicleDisplay() {
    const { vehicles, bookings, addBooking, loadingVehicles, user, isAttendee, isApprover, announcement, drivers, loadingDrivers, allBookings } = useAppContext();
    const { toast } = useToast();
    const searchParams = useSearchParams();
    const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [selectedBookingDate, setSelectedBookingDate] = useState<Date | null>(null);
    const [activeTab, setActiveTab] = useState<'vehicles' | 'motorcycles' | 'drivers' | 'timeline'>('vehicles');
    const [timelineStatusFilter, setTimelineStatusFilter] = useState<VehicleDisplayStatus | null>(null);
    const [timelineDate, setTimelineDate] = useState<Date>(() => new Date());
    const [isTimelineDatePickerOpen, setIsTimelineDatePickerOpen] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<VehicleDisplayStatus | "all">("all");
    const [isAdPopupOpen, setIsAdPopupOpen] = useState(false);

    const branchFilteredVehicles = vehicles;
    const branchFilteredDrivers = drivers;

    useEffect(() => {
        const adShown = sessionStorage.getItem('adPopupShown');
        if (!adShown && announcement?.enabled) {
            setIsAdPopupOpen(true);
            sessionStorage.setItem('adPopupShown', 'true');
        }
    }, [announcement]);
    
    useEffect(() => {
        const status = searchParams.get('status');
        if (status && isVehicleDisplayStatus(status)) {
            setStatusFilter(status);
            setTimelineStatusFilter(status);
        }
    }, [searchParams]);

    const canSubmitRequest = isAttendee || isApprover;
    const timelineDateString = useMemo(() => format(timelineDate, 'yyyy-MM-dd'), [timelineDate]);
    const activeBookings = useMemo(() => [
        ...bookings.requesting,
        ...bookings.approved,
        ...bookings.ongoing,
    ], [bookings.requesting, bookings.approved, bookings.ongoing]);

    const filteredVehicles = useMemo(() => {
        return branchFilteredVehicles
            .filter(vehicle => {
                if (vehicle.type === 'ລົດຈັກ') {
                    return false;
                }
                const matchesSearch = searchTerm === "" ||
                    vehicle.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    vehicle.licensePlate.toLowerCase().includes(searchTerm.toLowerCase());

                const currentStatus = getVehicleDisplayStatus(vehicle);
                const matchesStatus = statusFilter === "all" || currentStatus === statusFilter;

                return matchesSearch && matchesStatus;
            })
            .sort((a, b) => {
                return VEHICLE_STATUS_META[getVehicleDisplayStatus(a)].order
                    - VEHICLE_STATUS_META[getVehicleDisplayStatus(b)].order;
            });
    }, [branchFilteredVehicles, searchTerm, statusFilter]);

    const filteredMotorcycles = useMemo(() => {
        return branchFilteredVehicles
            .filter(vehicle => {
                if (vehicle.type !== 'ລົດຈັກ') {
                    return false;
                }
                const matchesSearch = searchTerm === "" ||
                    vehicle.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    vehicle.licensePlate.toLowerCase().includes(searchTerm.toLowerCase());

                const currentStatus = getVehicleDisplayStatus(vehicle);
                const matchesStatus = statusFilter === "all" || currentStatus === statusFilter;

                return matchesSearch && matchesStatus;
            })
            .sort((a, b) => {
                return VEHICLE_STATUS_META[getVehicleDisplayStatus(a)].order
                    - VEHICLE_STATUS_META[getVehicleDisplayStatus(b)].order;
            });
    }, [branchFilteredVehicles, searchTerm, statusFilter]);

    const timelineVehicles = useMemo(() => {
        if (!timelineStatusFilter) {
            return branchFilteredVehicles.filter(v => v.type !== 'ລົດຈັກ');
        }

        return branchFilteredVehicles.filter(vehicle => {
            if (vehicle.type === 'ລົດຈັກ') return false;

            if (timelineStatusFilter === 'Maintenance') {
                return vehicle.status === 'Maintenance';
            }
            if (vehicle.status === 'Maintenance') return false;

            const visibleBookings = activeBookings.filter(booking => (
                booking.vehicleId === vehicle.id
                && booking.startDate <= timelineDateString
                && booking.endDate >= timelineDateString
            ));

            if (timelineStatusFilter === 'Available') {
                return visibleBookings.length === 0;
            }

            return Array.from({ length: 24 }, (_, hour) => hour).some(hour => {
                const displayedBooking = getTimelineBookingForHour(
                    visibleBookings,
                    timelineDateString,
                    hour,
                    timelineStatusFilter
                );
                return displayedBooking
                    ? getBookingDisplayStatus(displayedBooking) === timelineStatusFilter
                    : false;
            });
        });
    }, [activeBookings, branchFilteredVehicles, timelineStatusFilter, timelineDateString]);

    const handleBookVehicle = (vehicle: Vehicle, time?: string, date?: Date) => {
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
        setSelectedBookingDate(date || null);
        setIsBookingFormOpen(true);
    };

    const handleQuickBook = () => {
        let availableVehicles;
        let vehicleType = 'Vehicle';

        if (activeTab === 'motorcycles') {
            availableVehicles = filteredMotorcycles.filter(v => v.status === 'Available');
            vehicleType = 'Motorcycle';
        } else {
            // Default to vehicles, including timeline view
            availableVehicles = filteredVehicles.filter(v => v.status === 'Available');
            vehicleType = 'Vehicle';
        }

        if (availableVehicles.length === 0) {
            toast({
                variant: "destructive",
                title: `No Available ${vehicleType}s`,
                description: `There are currently no ${vehicleType.toLowerCase()}s available for booking.`,
            });
            return;
        }
        // Select a random available vehicle from the filtered list
        const randomVehicle = availableVehicles[Math.floor(Math.random() * availableVehicles.length)];
        handleBookVehicle(randomVehicle, undefined, activeTab === 'timeline' ? timelineDate : undefined);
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
        setSelectedBookingDate(null);
        setIsBookingFormOpen(true);
    };

    const handleBookingCreated = (booking: any) => {
        addBooking({
            vehicle: booking.vehicle.name,
            vehicleId: booking.vehicle.id,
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
            user: user?.displayName || "N/A",
            email: user?.email || "",
        });
    };

    const timelineLegendItems = VEHICLE_DISPLAY_STATUSES.map(status => ({
        status,
        label: VEHICLE_STATUS_META[status].label,
        colorClass: VEHICLE_STATUS_META[status].legendClass,
    }));
    
    const handleTimelineFilterClick = (status: VehicleDisplayStatus | null) => {
        if (timelineStatusFilter === status) {
            setTimelineStatusFilter(null);
        } else {
            setTimelineStatusFilter(status);
        }
    };


    return (
        <div>
            <div className="glass-panel flex items-center rounded-full border p-1">
                <button
                    onClick={() => setActiveTab('vehicles')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-1 sm:gap-2",
                        activeTab === 'vehicles'
                            ? 'bg-primary/15 text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.3),0_0_18px_hsl(var(--primary)/0.14)]'
                            : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    )}
                >
                    ລົດໃຫ່ຍ
                    <Badge variant={activeTab === 'vehicles' ? "secondary" : "default"} className="h-5 min-w-5 justify-center rounded-full px-1.5 py-0 text-[10px] leading-none tabular-nums">{filteredVehicles.length}</Badge>
                </button>
                <button
                    onClick={() => setActiveTab('motorcycles')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-1 sm:gap-2",
                        activeTab === 'motorcycles'
                        ? 'bg-primary/15 text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.3),0_0_18px_hsl(var(--primary)/0.14)]'
                        : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    )}
                >
                    ລົດຈັກ
                    <Badge variant={activeTab === 'motorcycles' ? "secondary" : "default"} className="h-5 min-w-5 justify-center rounded-full px-1.5 py-0 text-[10px] leading-none tabular-nums">{filteredMotorcycles.length}</Badge>
                </button>
                 <button
                    onClick={() => setActiveTab('drivers')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-1 sm:gap-2",
                        activeTab === 'drivers'
                        ? 'bg-primary/15 text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.3),0_0_18px_hsl(var(--primary)/0.14)]'
                        : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    )}
                >
                    ໂຊເຟີ
                    <Badge variant={activeTab === 'drivers' ? "secondary" : "default"} className="h-5 min-w-5 justify-center rounded-full px-1.5 py-0 text-[10px] leading-none tabular-nums">{branchFilteredDrivers.length}</Badge>
                </button>
                <button
                    onClick={() => setActiveTab('timeline')}
                    className={cn(
                        "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full",
                        activeTab === 'timeline'
                        ? 'bg-primary/15 text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.3),0_0_18px_hsl(var(--primary)/0.14)]'
                        : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    )}
                >
                    ຊ່ວງເວລາ
                </button>
            </div>

            <div className="pt-3 md:pt-4">
                {(activeTab === 'vehicles' || activeTab === 'motorcycles') && (
                    <div className="space-y-3 md:space-y-4">
                        <div className="glass-panel flex items-center gap-0 rounded-full border p-1">
                            <div className="relative flex-grow">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາລົດ..."
                                    className="h-9 pl-11 pr-4 w-full bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="h-5 w-px bg-border mx-1 self-center"></div>
                            <div className="pr-2">
                                <Select
                                    value={statusFilter}
                                    onValueChange={value => {
                                        if (value === 'all' || isVehicleDisplayStatus(value)) setStatusFilter(value);
                                    }}
                                >
                                    <SelectTrigger className="h-9 w-full sm:w-auto bg-transparent border-0 focus:ring-0 focus:ring-offset-0">
                                        <SelectValue placeholder="ທຸກສະຖານະ" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">ທຸກສະຖານະ</SelectItem>
                                        {VEHICLE_DISPLAY_STATUSES.map(status => (
                                            <SelectItem key={status} value={status}>{VEHICLE_STATUS_META[status].label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                         <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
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
                 {activeTab === 'drivers' && (
                    <div className="space-y-4">
                        {loadingDrivers ? (
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="p-4 border rounded-lg"><Skeleton className="h-28 w-full" /></div>
                                ))}
                            </div>
                        ) : (
                            <DriverList drivers={branchFilteredDrivers} bookings={allBookings} />
                        )}
                    </div>
                )}
                {activeTab === 'timeline' && (
                    <div className="space-y-4">
                        <div className="glass-panel flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1.5 rounded-2xl border p-2 text-sm text-[#c5d5ed]">
                            <div className="flex w-full items-center justify-center gap-1 border-b border-white/[0.1] pb-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 rounded-full text-muted-foreground hover:bg-white/[0.08] hover:text-foreground"
                                    onClick={() => setTimelineDate(current => subDays(current, 1))}
                                    aria-label="View previous date"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Popover open={isTimelineDatePickerOpen} onOpenChange={setIsTimelineDatePickerOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-8 min-w-40 rounded-full border-cyan-200/25 bg-cyan-300/10 px-3 text-xs font-medium text-cyan-100 hover:bg-cyan-300/15 sm:text-sm"
                                        >
                                            <CalendarDays className="mr-2 h-4 w-4" />
                                            {isSameDay(timelineDate, new Date())
                                                ? `ມື້ນີ້ · ${format(timelineDate, 'dd/MM/yyyy')}`
                                                : format(timelineDate, 'dd/MM/yyyy')}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="center">
                                        <Calendar
                                            mode="single"
                                            selected={timelineDate}
                                            onSelect={(date) => {
                                                if (!date) return;
                                                setTimelineDate(date);
                                                setIsTimelineDatePickerOpen(false);
                                            }}
                                            initialFocus
                                        />
                                        <div className="border-t p-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                className="w-full"
                                                onClick={() => {
                                                    setTimelineDate(new Date());
                                                    setIsTimelineDatePickerOpen(false);
                                                }}
                                            >
                                                ກັບຄືນຫາມື້ນີ້
                                            </Button>
                                        </div>
                                    </PopoverContent>
                                </Popover>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 rounded-full text-muted-foreground hover:bg-white/[0.08] hover:text-foreground"
                                    onClick={() => setTimelineDate(current => addDays(current, 1))}
                                    aria-label="View next date"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                            <button onClick={() => handleTimelineFilterClick(null)} className={cn("flex items-center gap-2 rounded-full border border-transparent px-3 py-1.5 text-xs transition-all sm:text-sm", !timelineStatusFilter ? 'border-cyan-200/30 bg-cyan-300/15 text-cyan-100 shadow-[0_0_12px_rgba(103,232,249,0.12)]' : 'hover:bg-white/[0.06]')}>
                                <span>ທັງໝົດ</span>
                            </button>
                            {timelineLegendItems.map(item => (
                                <button key={item.status} onClick={() => handleTimelineFilterClick(item.status)} className={cn("flex items-center gap-2 rounded-full border border-transparent px-3 py-1.5 text-xs transition-all sm:text-sm", timelineStatusFilter === item.status ? 'border-cyan-200/30 bg-white/[0.1] text-white shadow-[0_0_12px_rgba(103,232,249,0.1)]' : 'hover:bg-white/[0.06]')}>
                                    <div className={cn("h-3.5 w-3.5 rounded-full border border-white/40", item.colorClass)}></div>
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>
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
                                vehicles={timelineVehicles} 
                                bookings={activeBookings} 
                                selectedDate={timelineDate}
                                onBookNow={handleBookVehicle} 
                                onEditBooking={handleEditBooking} 
                                canBook={canSubmitRequest}
                                user={user}
                                statusFilter={timelineStatusFilter}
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
                    initialDate={selectedBookingDate}
                    bookings={activeBookings}
                    activeTab={activeTab === 'drivers' ? 'vehicles' : activeTab}
                />
            )}
             {announcement?.enabled && <AdPopup isOpen={isAdPopupOpen} onOpenChange={setIsAdPopupOpen} />}
             {canSubmitRequest && (
                <Button
                    onClick={handleQuickBook}
                    className="fixed bottom-24 right-5 h-12 w-12 rounded-full border border-primary/35 shadow-[0_0_24px_hsl(var(--primary)/0.32)] md:bottom-8 md:right-6"
                    size="icon"
                >
                    <Plus className="h-6 w-6" />
                    <span className="sr-only">Book a Vehicle</span>
                </Button>
            )}
        </div>
    );
}

function HomePageContent() {
    const { homeHeader, user } = useAppContext();
    const signedInName = user?.displayName?.trim() || user?.email?.split('@')[0] || homeHeader.subtitle;

    return (
      <div>
          <div className="app-hero relative mb-3 flex min-h-24 items-center justify-center overflow-hidden rounded-xl border p-2 text-foreground md:mb-6 md:min-h-28">
              <Image
                  src="/images/cse-energy-banner.png"
                  alt=""
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 1200px"
                  className="absolute inset-0 object-cover object-center opacity-65"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,19,34,0.68)_0%,rgba(7,24,39,0.38)_30%,rgba(7,24,39,0.46)_68%,rgba(5,18,33,0.7)_100%)]" />
              <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(90,178,255,0.06),rgba(4,15,27,0.32))]" />

              <Link href="https://community.cselao.la" target="_blank" rel="noopener noreferrer" className="absolute left-3 top-1/2 z-20 flex h-14 w-14 -translate-y-1/2 items-center justify-center md:hidden">
                  <Image src="/icons/logo-transparent.png" alt="CSE logo" width={64} height={64} priority className="h-14 w-14 object-contain drop-shadow-[0_0_10px_hsl(var(--primary)/0.28)]" />
              </Link>
              
              <div className="relative z-10 px-20 text-center md:px-24">
                  <h1 className="font-headline text-xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] md:text-2xl">{homeHeader.title}</h1>
                  <p className="mt-1 text-sm text-blue-50/85 drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)]">
                      {signedInName}
                  </p>
              </div>
  
              <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 md:hidden">
                  <UserProfile />
              </div>
          </div>
        <VehicleDisplay />
      </div>
    );
}

export default function HomePage() {
  return (
    <Suspense>
        <HomePageContent/>
    </Suspense>
  );
}

    

    
