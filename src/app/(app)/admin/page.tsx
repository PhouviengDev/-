
"use client"

import { useState, useMemo } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Vehicle, Driver, Attendee, Approver, Booking, Reporter } from "@/lib/types";
import { AddVehicleForm } from "@/components/add-vehicle-form";
import { AddDriverForm } from "@/components/add-driver-form";
import { AddAttendeeForm } from "@/components/add-attendee-form";
import { AddApproverForm } from "@/components/add-approver-form";
import { AddReporterForm } from "@/components/add-reporter-form";
import { BookingForm } from "@/components/booking-form";
import { PlusCircle, Pencil, FileDown, Shield, Users, FileBarChart, Search, Trash2, SlidersHorizontal, CarFront, MapPin, Phone, Mail, Building2, UserRound, UsersRound } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppContext } from "@/context/app-context";
import { ApproveRequestList } from "@/components/dashboard/approve-request-list";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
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
} from "@/components/ui/alert-dialog";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu";

export default function AdminPage() {
    const { 
        vehicles, loadingVehicles, 
        drivers, loadingDrivers, 
        attendees, loadingAttendees,
        approvers, loadingApprovers,
        reporters, loadingReporters,
        addVehicle: addVehicleToContext,
        updateVehicle: updateVehicleInContext,
        deleteVehicle,
        addDriver: addDriverToContext,
        updateDriver: updateDriverInContext,
        deleteDriver,
        addAttendee: addAttendeeToContext,
        updateAttendee: updateAttendeeInContext,
        deleteAttendee,
        addApprover: addApproverToContext,
        updateApprover: updateApproverInContext,
        deleteApprover,
        addReporter: addReporterToContext,
        updateReporter: updateReporterInContext,
        deleteReporter,
        updateBooking: contextUpdateBooking,
        bookings,
    } = useAppContext();

    const [activeTab, setActiveTab] = useState<'approve' | 'manage' | 'administrator'>('approve');
    const [managementTab, setManagementTab] = useState<'vehicles' | 'drivers' | 'attendees'>('vehicles');
    const [administratorTab, setAdministratorTab] = useState<'approvers' | 'reporters'>('approvers');

    const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

    const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);
    const [editingDriver, setEditingDriver] = useState<Driver | null>(null);

    const [isAddAttendeeOpen, setIsAddAttendeeOpen] = useState(false);
    const [editingAttendee, setEditingAttendee] = useState<Attendee | null>(null);
    
    const [isAddApproverOpen, setIsAddApproverOpen] = useState(false);
    const [editingApprover, setEditingApprover] = useState<Approver | null>(null);
    
    const [isAddReporterOpen, setIsAddReporterOpen] = useState(false);
    const [editingReporter, setEditingReporter] = useState<Reporter | null>(null);

    const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [selectedVehicle, setSelectedVehicle] = useState<Booking['vehicle'] | null>(null);
    
    const [attendeeNameFilter, setAttendeeNameFilter] = useState("");
    const [attendeeEmailFilter, setAttendeeEmailFilter] = useState("");
    const [driverNameFilter, setDriverNameFilter] = useState("");
    const [driverEmailFilter, setDriverEmailFilter] = useState("");
    const [vehiclePlateFilter, setVehiclePlateFilter] = useState("");

    const [approverColumns, setApproverColumns] = useState({
        name: true,
        mobile: true,
        email: true,
        status: true,
        actions: true,
    });

    const [reporterColumns, setReporterColumns] = useState({
        name: true,
        email: true,
        status: true,
        actions: true,
    });

    const [vehicleColumns, setVehicleColumns] = useState({
        image: true,
        name: true,
        licensePlate: true,
        seats: true,
        type: true,
        status: true,
        actions: true,
    });

    const [driverColumns, setDriverColumns] = useState({
        image: true,
        name: true,
        mobile: true,
        email: true,
        status: true,
        actions: true,
    });

    const [attendeeColumns, setAttendeeColumns] = useState({
        image: true,
        name: true,
        mobile: true,
        department: true,
        email: true,
        status: true,
        actions: true,
    });

    const filteredAttendees = useMemo(() => {
        return attendees.filter(attendee => {
            const nameMatch = attendee.name.toLowerCase().includes(attendeeNameFilter.toLowerCase());
            const emailMatch = attendee.email ? attendee.email.toLowerCase().includes(attendeeEmailFilter.toLowerCase()) : attendeeEmailFilter === "";
            return nameMatch && emailMatch;
        });
    }, [attendees, attendeeNameFilter, attendeeEmailFilter]);

    const filteredDrivers = useMemo(() => {
        return drivers.filter(driver => {
            const nameMatch = driver.name.toLowerCase().includes(driverNameFilter.toLowerCase());
            const emailMatch = driver.email ? driver.email.toLowerCase().includes(driverEmailFilter.toLowerCase()) : driverEmailFilter === "";
            return nameMatch && emailMatch;
        });
    }, [drivers, driverNameFilter, driverEmailFilter]);

    const filteredVehiclesForAdmin = useMemo(() => {
        const query = vehiclePlateFilter.trim().toLocaleLowerCase().replace(/[\s-]+/g, "");

        if (!query) return vehicles;

        return vehicles.filter((vehicle) =>
            (vehicle.licensePlate || "")
                .toLocaleLowerCase()
                .replace(/[\s-]+/g, "")
                .includes(query)
        );
    }, [vehicles, vehiclePlateFilter]);
    const filteredDriversForAdmin = filteredDrivers;
    const filteredAttendeesForAdmin = filteredAttendees;
    const filteredApproversForAdmin = approvers;
    const filteredReportersForAdmin = reporters;
    const filteredRequestingForAdmin = bookings.requesting;


    const handleEditBooking = (booking: Booking) => {
        const vehicle = vehicles.find(v => v.id === booking.vehicleId);
        if(vehicle) {
            setSelectedBooking(booking);
            setSelectedVehicle(vehicle as unknown as string);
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

    const handleVehicleAdded = (newVehicle: Omit<Vehicle, 'id' | 'dataAiHint' | 'bookingStatus' | 'bookedBy' | 'goingTime' | 'comebackTime' | 'toDestination' | 'attendees' | 'driver' | 'startDate'>) => {
        addVehicleToContext(newVehicle);
    };

    const handleVehicleEdited = (updatedVehicle: Vehicle) => {
        updateVehicleInContext(updatedVehicle);
    }

    const handleDeleteVehicle = (id: string, name: string) => {
        deleteVehicle(id);
        toast({ title: "Vehicle Deleted", description: `${name} has been removed.` });
    };
    
    const handleDriverAdded = (newDriver: Omit<Driver, 'id'>) => {
        addDriverToContext(newDriver);
    };
    
    const handleDriverEdited = (updatedDriver: Driver) => {
        updateDriverInContext(updatedDriver);
    }

    const handleDeleteDriver = (id: string, name: string) => {
        deleteDriver(id);
        toast({ title: "Driver Deleted", description: `${name} has been removed.` });
    };

    const handleAttendeeAdded = (newAttendee: Omit<Attendee, 'id'>) => {
        addAttendeeToContext(newAttendee);
    };

    const handleAttendeeEdited = (updatedAttendee: Attendee) => {
        updateAttendeeInContext(updatedAttendee);
    }
    
    const handleDeleteAttendee = (id: string, name: string) => {
        deleteAttendee(id);
        toast({ title: "Attendee Deleted", description: `${name} has been removed.` });
    };

    const handleApproverAdded = (newApprover: Omit<Approver, 'id'>) => {
        addApproverToContext(newApprover);
    };

    const handleApproverEdited = (updatedApprover: Approver) => {
        updateApproverInContext(updatedApprover);
    }
    
    const handleDeleteApprover = (id: string, name: string) => {
        deleteApprover(id);
        toast({ title: "Approver Deleted", description: `${name} has been removed.` });
    };

    const handleReporterAdded = (newReporter: Omit<Reporter, 'id'>) => {
        addReporterToContext(newReporter);
    };

    const handleReporterEdited = (updatedReporter: Reporter) => {
        updateReporterInContext(updatedReporter);
    }
    
    const handleDeleteReporter = (id: string, name: string) => {
        deleteReporter(id);
        toast({ title: "Reporter Deleted", description: `${name} has been removed.` });
    };

    const openVehicleForm = (vehicle: Vehicle | null = null) => {
        setEditingVehicle(vehicle);
        setIsAddVehicleOpen(true);
    }
    
    const openDriverForm = (driver: Driver | null = null) => {
        setEditingDriver(driver);
        setIsAddDriverOpen(true);
    }

    const openAttendeeForm = (attendee: Attendee | null = null) => {
        setEditingAttendee(attendee);
        setIsAddAttendeeOpen(true);
    }

    const openApproverForm = (approver: Approver | null = null) => {
        setEditingApprover(approver);
        setIsAddApproverOpen(true);
    }
    
    const openReporterForm = (reporter: Reporter | null = null) => {
        setEditingReporter(reporter);
        setIsAddReporterOpen(true);
    }

    const getStatusVariant = (status: string) => {
        switch (status) {
            case 'Available':
                return 'default';
            case 'Maintenance':
                return 'destructive';
            case 'Booked': // Fallback for original status
            case 'Ongoing':
            case 'Approved':
                return 'secondary';
            case 'Requesting':
                return 'outline';
            default:
                return 'outline';
        }
    }

    const getDriverStatusVariant = (status: string) => {
        switch (status) {
            case 'Available':
                return 'default';
            case 'Take leave':
                return 'destructive';
            case 'On trip province':
                return 'secondary';
            case 'Ongoing':
                return 'secondary';
            case 'Approved':
                return 'secondary';
            default:
                return 'outline';
        }
    }

    const translateDriverStatus = (status: string) => {
        switch (status) {
            case 'Available': return 'ຫວ່າງ';
            case 'Take leave': return 'ລາພັກ';
            case 'On trip province': return 'ເດີນທາງຕ່າງແຂວງ';
            case 'Ongoing': return 'ກຳລັງເດີນທາງ';
            case 'Approved': return 'ອະນຸມັດແລ້ວ';
            default: return status;
        }
    }
    
    const getApproverStatusVariant = (status: Approver['status'] | Attendee['status'] | Reporter['status']) => {
        switch (status) {
            case 'Active':
                return 'default';
            case 'Inactive':
                return 'secondary';
            default:
                return 'outline';
        }
    }

    return (
        <div className="space-y-6">
            <div className="app-hero relative mb-4 flex min-h-16 items-center justify-center rounded-2xl border p-2 text-foreground md:mb-6">
                <div className="text-center">
                    <h1 className="font-headline text-xl md:text-2xl font-bold">ໜ້າ Admin</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ອະນຸມັດການຈອງລົດ, ຈັດການລົດ ແລະ ໂຊເຟີ
                    </p>
                </div>
            </div>

            <div className="glass-panel flex items-center rounded-2xl border p-1">
                <button
                onClick={() => setActiveTab('approve')}
                className={cn(
                    "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                    activeTab === 'approve'
                    ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                    : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                )}
                >
                    ລາຍການອະນຸມັດ
                    {filteredRequestingForAdmin.length > 0 && <Badge variant={activeTab === 'approve' ? 'secondary' : 'default'} className="rounded-full">{filteredRequestingForAdmin.length}</Badge>}
                </button>
                <button
                onClick={() => setActiveTab('manage')}
                className={cn(
                    "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                    activeTab === 'manage'
                    ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                    : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                )}
                >
                    ຈັດການລົດ&ໂຊເຟີ
                </button>
                <button
                onClick={() => setActiveTab('administrator')}
                className={cn(
                    "flex-1 px-2 sm:px-4 py-2 text-sm font-medium transition-colors text-center rounded-full flex items-center justify-center gap-2",
                    activeTab === 'administrator'
                    ? 'border border-primary/25 bg-primary/10 text-primary shadow-[0_0_14px_rgba(75,225,229,0.1)]'
                    : 'border border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                )}
                >
                    Administrator
                </button>
            </div>

            {activeTab === 'approve' && (
                <ApproveRequestList onEdit={handleEditBooking} />
            )}

            {activeTab === 'administrator' && (
            <div id="administrator-sections" className="scroll-mt-2 space-y-3">
             <div className="glass-panel sticky top-2 z-30 grid grid-cols-2 gap-1 rounded-2xl border p-1.5 shadow-[0_10px_28px_rgba(0,8,24,0.28)] backdrop-blur-xl">
                <button
                    type="button"
                    onClick={() => setAdministratorTab('approvers')}
                    className={cn(
                        "flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-center text-xs font-medium transition-all sm:min-h-10 sm:px-3 sm:text-sm",
                        administratorTab === 'approvers'
                            ? "border-primary/35 bg-primary/15 text-primary shadow-[inset_0_1px_rgba(255,255,255,0.1),0_0_16px_rgba(75,225,229,0.1)]"
                            : "border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                    )}
                >
                    <Shield className="h-4 w-4 shrink-0" />
                    <span>ຈັດການຜູ້ອະນຸມັດ</span>
                </button>
                <button
                    type="button"
                    onClick={() => setAdministratorTab('reporters')}
                    className={cn(
                        "flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-center text-xs font-medium transition-all sm:min-h-10 sm:px-3 sm:text-sm",
                        administratorTab === 'reporters'
                            ? "border-primary/35 bg-primary/15 text-primary shadow-[inset_0_1px_rgba(255,255,255,0.1),0_0_16px_rgba(75,225,229,0.1)]"
                            : "border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                    )}
                >
                    <FileBarChart className="h-4 w-4 shrink-0" />
                    <span>Manage Reporters</span>
                </button>
             </div>
             {/* Manage Approvers Section */}
             {administratorTab === 'approvers' && (
             <Card>
                <CardHeader className="gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                     <div className="min-w-0">
                        <CardTitle className="font-headline text-xl sm:text-2xl">ຈັດການຜູ້ອະນຸມັດ</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">ເພີ່ມ ຫຼື ແກ້ໄຂລາຍລະອຽດຜູ້ອະນຸມັດ.</CardDescription>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="h-9 w-full text-xs sm:ml-auto sm:h-10 sm:w-auto sm:text-sm">
                                    Columns <SlidersHorizontal className="ml-2 h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                {Object.entries(approverColumns).map(([key, value]) => (
                                    <DropdownMenuCheckboxItem
                                        key={key}
                                        className="capitalize"
                                        checked={value as boolean}
                                        onCheckedChange={(checked) => setApproverColumns(prev => ({...prev, [key]: checked}))}
                                    >
                                        {key.replace(/([A-Z])/g, ' $1')}
                                    </DropdownMenuCheckboxItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button onClick={() => openApproverForm()} className="h-9 w-full px-2 text-xs sm:h-10 sm:w-auto sm:px-4 sm:text-sm">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Approver
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-2.5 pt-0 sm:p-4 sm:pt-0 md:p-0">
                    <div className="grid gap-2 md:hidden">
                        {loadingApprovers ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="rounded-2xl border border-white/[0.12] bg-white/[0.035] p-2.5">
                                    <div className="flex items-center justify-between gap-3">
                                        <Skeleton className="h-5 w-1/2" />
                                        <Skeleton className="h-5 w-16 rounded-full" />
                                    </div>
                                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                                        <Skeleton className="h-11 rounded-lg" />
                                        <Skeleton className="h-11 rounded-lg" />
                                    </div>
                                </div>
                            ))
                        ) : filteredApproversForAdmin.length > 0 ? (
                            filteredApproversForAdmin.map((approver) => (
                                <article
                                    key={approver.id}
                                    className="overflow-hidden rounded-2xl border border-cyan-100/[0.16] bg-[linear-gradient(145deg,rgba(91,116,158,0.28),rgba(31,48,78,0.5))] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_20px_rgba(0,8,24,0.18)]"
                                >
                                    <div className="flex min-w-0 items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            {approverColumns.name && <h3 className="text-base font-semibold leading-snug text-foreground">{approver.name}</h3>}
                                            <Badge variant="outline" className="mt-1.5 rounded-full text-[10px]">
                                                <MapPin className="mr-1 h-3 w-3" />
                                                {approver.branch || "HQ"}
                                            </Badge>
                                        </div>
                                        {approverColumns.status && (
                                            <Badge variant={getApproverStatusVariant(approver.status)} className="shrink-0 rounded-full text-[10px]">
                                                {approver.status}
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                                        {approverColumns.mobile && (
                                            <div className="min-w-0 rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Mobile</p>
                                                <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                                                    <Phone className="h-3 w-3 shrink-0 text-primary" />
                                                    <span className="truncate">{approver.mobile || "N/A"}</span>
                                                </p>
                                            </div>
                                        )}
                                        {approverColumns.email && (
                                            <div className="min-w-0 rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Email</p>
                                                <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                                                    <Mail className="h-3 w-3 shrink-0 text-primary" />
                                                    <span className="truncate" title={approver.email}>{approver.email}</span>
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {approverColumns.actions && (
                                        <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-white/[0.1] pt-2">
                                            <Button variant="outline" size="sm" className="h-8 w-full text-xs" onClick={() => openApproverForm(approver)}>
                                                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                                Edit
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="outline" size="sm" className="h-8 w-full border-destructive/35 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive">
                                                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                                        Delete
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently delete the approver "{approver.name}".
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteApprover(approver.id, approver.name)}>
                                                            Delete
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    )}
                                </article>
                            ))
                        ) : (
                            <div className="rounded-2xl border border-dashed border-white/[0.14] p-8 text-center">
                                <Shield className="mx-auto h-8 w-8 text-muted-foreground" />
                                <p className="mt-2 text-sm font-medium">No approvers found</p>
                            </div>
                        )}
                    </div>
                    <div className="hidden md:block">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {approverColumns.name && <TableHead>Name</TableHead>}
                                {approverColumns.mobile && <TableHead>Mobile Phone</TableHead>}
                                {approverColumns.email && <TableHead>Email</TableHead>}
                                <TableHead>Branch</TableHead>
                                {approverColumns.status && <TableHead>Status</TableHead>}
                                {approverColumns.actions && <TableHead>Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingApprovers ? (
                                Array.from({ length: 2 }).map((_, i) => (
                                <TableRow key={i}>
                                    {approverColumns.name && <TableCell><Skeleton className="h-4 w-32" /></TableCell>}
                                    {approverColumns.mobile && <TableCell><Skeleton className="h-4 w-24" /></TableCell>}
                                    {approverColumns.email && <TableCell><Skeleton className="h-4 w-40" /></TableCell>}
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    {approverColumns.status && <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>}
                                    {approverColumns.actions && <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>}
                                </TableRow>
                                ))
                            ) : (
                                filteredApproversForAdmin.map((approver) => (
                                    <TableRow key={approver.id}>
                                        {approverColumns.name && <TableCell className="font-medium">{approver.name}</TableCell>}
                                        {approverColumns.mobile && <TableCell>{approver.mobile}</TableCell>}
                                        {approverColumns.email && <TableCell>{approver.email}</TableCell>}
                                        <TableCell><Badge variant="outline">{approver.branch || "HQ"}</Badge></TableCell>
                                        {approverColumns.status && <TableCell>
                                            <Badge variant={getApproverStatusVariant(approver.status)}>{approver.status}</Badge>
                                        </TableCell>}
                                        {approverColumns.actions && <TableCell>
                                            <div className="flex items-center">
                                                <Button variant="ghost" size="icon" onClick={() => openApproverForm(approver)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This will permanently delete the approver "{approver.name}".
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteApprover(approver.id, approver.name)}>
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                    </div>
                </CardContent>
            </Card>
            )}

            {/* Manage Reporters Section */}
            {administratorTab === 'reporters' && (
            <Card>
                <CardHeader className="gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                     <div className="min-w-0">
                        <CardTitle className="font-headline text-xl sm:text-2xl">Manage Reporters</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">Add or edit reporter details.</CardDescription>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="h-9 w-full text-xs sm:ml-auto sm:h-10 sm:w-auto sm:text-sm">
                                    Columns <SlidersHorizontal className="ml-2 h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                {Object.entries(reporterColumns).map(([key, value]) => (
                                    <DropdownMenuCheckboxItem
                                        key={key}
                                        className="capitalize"
                                        checked={value as boolean}
                                        onCheckedChange={(checked) => setReporterColumns(prev => ({...prev, [key]: checked}))}
                                    >
                                        {key.replace(/([A-Z])/g, ' $1')}
                                    </DropdownMenuCheckboxItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button onClick={() => openReporterForm()} className="h-9 w-full px-2 text-xs sm:h-10 sm:w-auto sm:px-4 sm:text-sm">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Reporter
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-2.5 pt-0 sm:p-4 sm:pt-0 md:p-0">
                    <div className="grid gap-2 md:hidden">
                        {loadingReporters ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="rounded-2xl border border-white/[0.12] bg-white/[0.035] p-2.5">
                                    <div className="flex items-center justify-between gap-3">
                                        <Skeleton className="h-5 w-1/2" />
                                        <Skeleton className="h-5 w-16 rounded-full" />
                                    </div>
                                    <Skeleton className="mt-2 h-11 rounded-lg" />
                                </div>
                            ))
                        ) : filteredReportersForAdmin.length > 0 ? (
                            filteredReportersForAdmin.map((reporter) => (
                                <article
                                    key={reporter.id}
                                    className="overflow-hidden rounded-2xl border border-cyan-100/[0.16] bg-[linear-gradient(145deg,rgba(91,116,158,0.28),rgba(31,48,78,0.5))] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_20px_rgba(0,8,24,0.18)]"
                                >
                                    <div className="flex min-w-0 items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            {reporterColumns.name && <h3 className="text-base font-semibold leading-snug text-foreground">{reporter.name}</h3>}
                                            <Badge variant="outline" className="mt-1.5 rounded-full text-[10px]">
                                                <MapPin className="mr-1 h-3 w-3" />
                                                {reporter.branch || "HQ"}
                                            </Badge>
                                        </div>
                                        {reporterColumns.status && (
                                            <Badge variant={getApproverStatusVariant(reporter.status)} className="shrink-0 rounded-full text-[10px]">
                                                {reporter.status}
                                            </Badge>
                                        )}
                                    </div>

                                    {reporterColumns.email && (
                                        <div className="mt-2 min-w-0 rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                            <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Email</p>
                                            <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                                                <Mail className="h-3 w-3 shrink-0 text-primary" />
                                                <span className="truncate" title={reporter.email}>{reporter.email}</span>
                                            </p>
                                        </div>
                                    )}

                                    {reporterColumns.actions && (
                                        <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-white/[0.1] pt-2">
                                            <Button variant="outline" size="sm" className="h-8 w-full text-xs" onClick={() => openReporterForm(reporter)}>
                                                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                                Edit
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="outline" size="sm" className="h-8 w-full border-destructive/35 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive">
                                                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                                        Delete
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently delete the reporter "{reporter.name}".
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteReporter(reporter.id, reporter.name)}>
                                                            Delete
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    )}
                                </article>
                            ))
                        ) : (
                            <div className="rounded-2xl border border-dashed border-white/[0.14] p-8 text-center">
                                <FileBarChart className="mx-auto h-8 w-8 text-muted-foreground" />
                                <p className="mt-2 text-sm font-medium">No reporters found</p>
                            </div>
                        )}
                    </div>
                    <div className="hidden md:block">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {reporterColumns.name && <TableHead>Name</TableHead>}
                                {reporterColumns.email && <TableHead>Email</TableHead>}
                                <TableHead>Branch</TableHead>
                                {reporterColumns.status && <TableHead>Status</TableHead>}
                                {reporterColumns.actions && <TableHead>Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingReporters ? (
                                Array.from({ length: 2 }).map((_, i) => (
                                <TableRow key={i}>
                                    {reporterColumns.name && <TableCell><Skeleton className="h-4 w-32" /></TableCell>}
                                    {reporterColumns.email && <TableCell><Skeleton className="h-4 w-40" /></TableCell>}
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    {reporterColumns.status && <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>}
                                    {reporterColumns.actions && <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>}
                                </TableRow>
                                ))
                            ) : (
                                filteredReportersForAdmin.map((reporter) => (
                                    <TableRow key={reporter.id}>
                                        {reporterColumns.name && <TableCell className="font-medium">{reporter.name}</TableCell>}
                                        {reporterColumns.email && <TableCell>{reporter.email}</TableCell>}
                                        <TableCell><Badge variant="outline">{reporter.branch || "HQ"}</Badge></TableCell>
                                        {reporterColumns.status && <TableCell>
                                            <Badge variant={getApproverStatusVariant(reporter.status)}>{reporter.status}</Badge>
                                        </TableCell>}
                                        {reporterColumns.actions && <TableCell>
                                            <div className="flex items-center">
                                                <Button variant="ghost" size="icon" onClick={() => openReporterForm(reporter)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This will permanently delete the reporter "{reporter.name}".
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteReporter(reporter.id, reporter.name)}>
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                    </div>
                </CardContent>
            </Card>
            )}

            </div>
            )}
            
            {activeTab === 'manage' && (
                <div id="management-sections" className="scroll-mt-2 space-y-3">
                <div className="glass-panel sticky top-2 z-30 grid grid-cols-3 gap-1 rounded-2xl border p-1.5 shadow-[0_10px_28px_rgba(0,8,24,0.28)] backdrop-blur-xl">
                    <button
                        type="button"
                        onClick={() => setManagementTab('vehicles')}
                        className={cn(
                            "flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-center text-[11px] font-medium leading-4 transition-all sm:min-h-10 sm:flex-row sm:gap-1 sm:px-3 sm:text-sm",
                            managementTab === 'vehicles'
                                ? "border-primary/35 bg-primary/15 text-primary shadow-[inset_0_1px_rgba(255,255,255,0.1),0_0_16px_rgba(75,225,229,0.1)]"
                                : "border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                        )}
                    >
                        <CarFront className="h-4 w-4 shrink-0" />
                        <span className="text-balance">ຈັດການລົດ</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setManagementTab('drivers')}
                        className={cn(
                            "flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-center text-[11px] font-medium leading-4 transition-all sm:min-h-10 sm:flex-row sm:gap-1 sm:px-3 sm:text-sm",
                            managementTab === 'drivers'
                                ? "border-primary/35 bg-primary/15 text-primary shadow-[inset_0_1px_rgba(255,255,255,0.1),0_0_16px_rgba(75,225,229,0.1)]"
                                : "border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                        )}
                    >
                        <UserRound className="h-4 w-4 shrink-0" />
                        <span className="text-balance">ຈັດການໂຊເຟີ</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setManagementTab('attendees')}
                        className={cn(
                            "flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-center text-[11px] font-medium leading-4 transition-all sm:min-h-10 sm:flex-row sm:gap-1 sm:px-3 sm:text-sm",
                            managementTab === 'attendees'
                                ? "border-primary/35 bg-primary/15 text-primary shadow-[inset_0_1px_rgba(255,255,255,0.1),0_0_16px_rgba(75,225,229,0.1)]"
                                : "border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                        )}
                    >
                        <UsersRound className="h-4 w-4 shrink-0" />
                        <span className="text-balance">ຈັດການຜູ້ເດີນທາງ</span>
                    </button>
                </div>
                {/* Manage Vehicles Section */}
                {managementTab === 'vehicles' && (
                <Card>
                    <CardHeader className="gap-2 p-3 sm:p-6">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <CardTitle className="font-headline text-xl sm:text-2xl">ຈັດການລົດ</CardTitle>
                                <CardDescription className="text-xs sm:text-sm">ເພີ່ມ, ແກ້ໄຂ, ຫຼື ລຶບລົດອອກຈາກລະບົບ.</CardDescription>
                            </div>
                            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" className="h-9 w-full text-xs sm:ml-auto sm:h-10 sm:w-auto sm:text-sm">
                                            Columns <SlidersHorizontal className="ml-2 h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        {Object.entries(vehicleColumns).map(([key, value]) => (
                                            <DropdownMenuCheckboxItem
                                                key={key}
                                                className="capitalize"
                                                checked={value as boolean}
                                                onCheckedChange={(checked) => setVehicleColumns(prev => ({...prev, [key]: checked}))}
                                            >
                                                {key.replace(/([A-Z])/g, ' $1')}
                                            </DropdownMenuCheckboxItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <Button onClick={() => openVehicleForm()} className="h-9 w-full text-xs sm:h-10 sm:w-auto sm:text-sm">
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Add Vehicle
                                </Button>
                            </div>
                        </div>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="search"
                                value={vehiclePlateFilter}
                                onChange={(event) => setVehiclePlateFilter(event.target.value)}
                                placeholder="ຄົ້ນຫາປ້າຍທະບຽນ..."
                                aria-label="Search vehicles by license plate"
                                className="h-10 rounded-xl border-white/[0.14] bg-[#142640]/55 pl-9 text-sm placeholder:text-muted-foreground/70 focus-visible:border-primary/60"
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="p-2.5 pt-0 sm:p-4 sm:pt-0 md:p-0">
                        <div className="grid gap-2 md:hidden">
                            {loadingVehicles ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className="rounded-2xl border border-white/[0.12] bg-white/[0.035] p-3">
                                        <div className="flex gap-3">
                                            <Skeleton className="h-20 w-20 shrink-0 rounded-xl" />
                                            <div className="flex-1 space-y-2 py-1">
                                                <Skeleton className="h-5 w-2/3" />
                                                <Skeleton className="h-4 w-1/2" />
                                                <Skeleton className="h-5 w-20 rounded-full" />
                                            </div>
                                        </div>
                                        <div className="mt-3 grid grid-cols-3 gap-2">
                                            {Array.from({ length: 3 }).map((_, fieldIndex) => (
                                                <Skeleton key={fieldIndex} className="h-12 rounded-xl" />
                                            ))}
                                        </div>
                                    </div>
                                ))
                            ) : filteredVehiclesForAdmin.length > 0 ? (
                                filteredVehiclesForAdmin.map((vehicle) => (
                                    <article
                                        key={vehicle.id}
                                        className="overflow-hidden rounded-2xl border border-cyan-100/[0.16] bg-[linear-gradient(145deg,rgba(91,116,158,0.28),rgba(31,48,78,0.5))] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_20px_rgba(0,8,24,0.18)]"
                                    >
                                        <div className="flex min-w-0 items-start gap-2.5">
                                            {vehicleColumns.image && (
                                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cyan-200/30 bg-white p-1 shadow-[0_5px_14px_rgba(0,8,24,0.22)]">
                                                    <Image
                                                        src={vehicle.imageUrl}
                                                        alt={vehicle.name}
                                                        width={64}
                                                        height={64}
                                                        className="h-full w-full object-contain"
                                                    />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        {vehicleColumns.name && <h3 className="truncate text-base font-semibold text-foreground">{vehicle.name}</h3>}
                                                        {vehicleColumns.licensePlate && (
                                                            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#aac0df]">
                                                                <CarFront className="h-3.5 w-3.5 text-primary" />
                                                                <span className="truncate">{vehicle.licensePlate}</span>
                                                            </p>
                                                        )}
                                                    </div>
                                                    {vehicleColumns.status && (
                                                        <Badge variant={getStatusVariant(vehicle.status)} className="shrink-0 rounded-full text-[10px]">
                                                            {vehicle.status}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                    {vehicleColumns.type && <Badge variant="outline" className="rounded-full text-[10px]">{vehicle.type}</Badge>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                                            {vehicleColumns.seats && (
                                                <div className="rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                    <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Seats</p>
                                                    <p className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                                                        <Users className="h-3 w-3 text-primary" />
                                                        {vehicle.seats}
                                                    </p>
                                                </div>
                                            )}
                                            <div className="rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Branch</p>
                                                <p className="truncate text-[13px] font-semibold text-foreground">{vehicle.branch || "HQ"}</p>
                                            </div>
                                        </div>

                                        {vehicleColumns.actions && (
                                            <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-white/[0.1] pt-2">
                                                <Button variant="outline" size="sm" className="h-8 w-full text-xs" onClick={() => openVehicleForm(vehicle)}>
                                                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                                    Edit
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="outline" size="sm" className="h-8 w-full border-destructive/35 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive">
                                                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                                            Delete
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This will permanently delete the vehicle "{vehicle.name}".
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteVehicle(vehicle.id, vehicle.name)}>
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        )}
                                    </article>
                                ))
                            ) : (
                                <div className="rounded-2xl border border-dashed border-white/[0.14] p-8 text-center">
                                    <CarFront className="mx-auto h-8 w-8 text-muted-foreground" />
                                    <p className="mt-2 text-sm font-medium">
                                        {vehiclePlateFilter.trim() ? "No matching license plate" : "No vehicles found"}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {vehicleColumns.image && <TableHead>Image</TableHead>}
                                    {vehicleColumns.name && <TableHead>Model</TableHead>}
                                    {vehicleColumns.licensePlate && <TableHead>License Plate</TableHead>}
                                    {vehicleColumns.seats && <TableHead>Seats</TableHead>}
                                    {vehicleColumns.type && <TableHead>Type</TableHead>}
                                    <TableHead>Branch</TableHead>
                                    {vehicleColumns.status && <TableHead>Status</TableHead>}
                                    {vehicleColumns.actions && <TableHead>Actions</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingVehicles ? (
                                    Array.from({ length: 3 }).map((_, i) => (
                                    <TableRow key={i}>
                                        {vehicleColumns.image && <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>}
                                        {vehicleColumns.name && <TableCell><Skeleton className="h-4 w-32" /></TableCell>}
                                        {vehicleColumns.licensePlate && <TableCell><Skeleton className="h-4 w-24" /></TableCell>}
                                        {vehicleColumns.seats && <TableCell><Skeleton className="h-4 w-12" /></TableCell>}
                                        {vehicleColumns.type && <TableCell><Skeleton className="h-4 w-20" /></TableCell>}
                                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                        {vehicleColumns.status && <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>}
                                        {vehicleColumns.actions && <TableCell><Skeleton className="h-8 w-8 rounded-full" /></TableCell>}
                                    </TableRow>
                                    ))
                                ) : filteredVehiclesForAdmin.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={Object.values(vehicleColumns).filter(Boolean).length + 1}
                                            className="h-28 text-center text-muted-foreground"
                                        >
                                            {vehiclePlateFilter.trim() ? "No matching license plate" : "No vehicles found"}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredVehiclesForAdmin.map((vehicle) => (
                                        <TableRow key={vehicle.id}>
                                            {vehicleColumns.image && <TableCell>
                                                <Image src={vehicle.imageUrl} alt={vehicle.name} width={40} height={40} className="rounded-full object-cover" style={{ width: '40px', height: '40px' }} />
                                            </TableCell>}
                                            {vehicleColumns.name && <TableCell className="font-medium">{vehicle.name}</TableCell>}
                                            {vehicleColumns.licensePlate && <TableCell>{vehicle.licensePlate}</TableCell>}
                                            {vehicleColumns.seats && <TableCell>{vehicle.seats}</TableCell>}
                                            {vehicleColumns.type && <TableCell>{vehicle.type}</TableCell>}
                                            <TableCell><Badge variant="outline">{vehicle.branch || "HQ"}</Badge></TableCell>
                                            {vehicleColumns.status && <TableCell>
                                                <Badge variant={getStatusVariant(vehicle.status)}>{vehicle.status}</Badge>
                                            </TableCell>}
                                            {vehicleColumns.actions && <TableCell>
                                                <div className="flex items-center">
                                                    <Button variant="ghost" size="icon" onClick={() => openVehicleForm(vehicle)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This will permanently delete the vehicle "{vehicle.name}".
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteVehicle(vehicle.id, vehicle.name)}>
                                                                    Delete
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>}
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        </div>
                    </CardContent>
                </Card>
                )}
    
                {/* Manage Drivers Section */}
                {managementTab === 'drivers' && (
                <Card>
                    <CardHeader className="gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                         <div className="min-w-0">
                            <CardTitle className="font-headline text-xl sm:text-2xl">ຈັດການໂຊເຟີ</CardTitle>
                            <CardDescription className="text-xs sm:text-sm">ເພີ່ມໂຊເຟີໃໝ່ ແລະ ຈັດການໂປຣໄຟລ໌ທີ່ມີຢູ່.</CardDescription>
                        </div>
                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="h-9 w-full text-xs sm:ml-auto sm:h-10 sm:w-auto sm:text-sm">
                                        Columns <SlidersHorizontal className="ml-2 h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    {Object.entries(driverColumns).map(([key, value]) => (
                                        <DropdownMenuCheckboxItem
                                            key={key}
                                            className="capitalize"
                                            checked={value as boolean}
                                            onCheckedChange={(checked) => setDriverColumns(prev => ({...prev, [key]: checked}))}
                                        >
                                            {key.replace(/([A-Z])/g, ' $1')}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Button onClick={() => openDriverForm()} className="h-9 w-full text-xs sm:h-10 sm:w-auto sm:text-sm">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Driver
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2.5 p-2.5 pt-0 sm:space-y-4 sm:p-4 sm:pt-0">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4">
                            <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມຊື່..."
                                    className="h-9 pl-10 sm:h-10"
                                    value={driverNameFilter}
                                    onChange={e => setDriverNameFilter(e.target.value)}
                                />
                            </div>
                             <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມອີເມວ..."
                                    className="h-9 pl-10 sm:h-10"
                                    value={driverEmailFilter}
                                    onChange={e => setDriverEmailFilter(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="grid gap-2 md:hidden">
                            {loadingDrivers ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className="rounded-2xl border border-white/[0.12] bg-white/[0.035] p-3">
                                        <div className="flex gap-3">
                                            <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
                                            <div className="flex-1 space-y-2 py-1">
                                                <Skeleton className="h-5 w-2/3" />
                                                <Skeleton className="h-4 w-1/2" />
                                                <Skeleton className="h-5 w-20 rounded-full" />
                                            </div>
                                        </div>
                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                            <Skeleton className="h-14 rounded-xl" />
                                            <Skeleton className="h-14 rounded-xl" />
                                        </div>
                                    </div>
                                ))
                            ) : filteredDriversForAdmin.length > 0 ? (
                                filteredDriversForAdmin.map((driver) => (
                                    <article
                                        key={driver.id}
                                        className="overflow-hidden rounded-2xl border border-cyan-100/[0.16] bg-[linear-gradient(145deg,rgba(91,116,158,0.28),rgba(31,48,78,0.5))] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_20px_rgba(0,8,24,0.18)]"
                                    >
                                        <div className="flex min-w-0 items-start gap-2.5">
                                            {driverColumns.image && (
                                                <Image
                                                    src={driver.imageUrl}
                                                    alt={driver.name}
                                                    width={56}
                                                    height={56}
                                                    className="h-14 w-14 shrink-0 rounded-full border-2 border-cyan-200/40 bg-white object-cover shadow-[0_5px_14px_rgba(0,8,24,0.24)]"
                                                />
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    {driverColumns.name && <h3 className="min-w-0 text-base font-semibold leading-snug text-foreground">{driver.name}</h3>}
                                                    {driverColumns.status && (
                                                        <Badge variant={getDriverStatusVariant(driver.status)} className="shrink-0 rounded-full text-[10px]">
                                                            {translateDriverStatus(driver.status)}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <Badge variant="outline" className="mt-1.5 rounded-full text-[10px]">
                                                    <MapPin className="mr-1 h-3 w-3" />
                                                    {driver.branch || "HQ"}
                                                </Badge>
                                            </div>
                                        </div>

                                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                                            {driverColumns.mobile && (
                                                <div className="min-w-0 rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                    <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Mobile</p>
                                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                                                        <Phone className="h-3 w-3 shrink-0 text-primary" />
                                                        <span className="truncate">{driver.mobile || "N/A"}</span>
                                                    </p>
                                                </div>
                                            )}
                                            {driverColumns.email && (
                                                <div className="min-w-0 rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                    <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Email</p>
                                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                                                        <Mail className="h-3 w-3 shrink-0 text-primary" />
                                                        <span className="truncate" title={driver.email}>{driver.email || "N/A"}</span>
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        {driverColumns.actions && (
                                            <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-white/[0.1] pt-2">
                                                <Button variant="outline" size="sm" className="h-8 w-full text-xs" onClick={() => openDriverForm(driver)}>
                                                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                                    Edit
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="outline" size="sm" className="h-8 w-full border-destructive/35 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive">
                                                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                                            Delete
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This will permanently delete the driver "{driver.name}".
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteDriver(driver.id, driver.name)}>
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        )}
                                    </article>
                                ))
                            ) : (
                                <div className="rounded-2xl border border-dashed border-white/[0.14] p-8 text-center">
                                    <Users className="mx-auto h-8 w-8 text-muted-foreground" />
                                    <p className="mt-2 text-sm font-medium">No drivers found</p>
                                </div>
                            )}
                        </div>
                        <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {driverColumns.image && <TableHead>Image</TableHead>}
                                    {driverColumns.name && <TableHead>Name</TableHead>}
                                    {driverColumns.mobile && <TableHead>Mobile Phone</TableHead>}
                                    {driverColumns.email && <TableHead>Email</TableHead>}
                                    <TableHead>Branch</TableHead>
                                    {driverColumns.status && <TableHead>Status</TableHead>}
                                    {driverColumns.actions && <TableHead>Actions</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingDrivers ? (
                                    Array.from({ length: 2 }).map((_, i) => (
                                    <TableRow key={i}>
                                        {driverColumns.image && <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>}
                                        {driverColumns.name && <TableCell><Skeleton className="h-4 w-32" /></TableCell>}
                                        {driverColumns.mobile && <TableCell><Skeleton className="h-4 w-24" /></TableCell>}
                                        {driverColumns.email && <TableCell><Skeleton className="h-4 w-40" /></TableCell>}
                                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                        {driverColumns.status && <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>}
                                        {driverColumns.actions && <TableCell><Skeleton className="h-8 w-8 rounded-full" /></TableCell>}
                                    </TableRow>
                                    ))
                                ) : (
                                    filteredDriversForAdmin.map((driver) => (
                                        <TableRow key={driver.id}>
                                            {driverColumns.image && <TableCell>
                                                <Image src={driver.imageUrl} alt={driver.name} width={40} height={40} className="rounded-full object-cover" style={{ width: '40px', height: '40px' }} />
                                            </TableCell>}
                                            {driverColumns.name && <TableCell className="font-medium">{driver.name}</TableCell>}
                                            {driverColumns.mobile && <TableCell>{driver.mobile}</TableCell>}
                                            {driverColumns.email && <TableCell>{driver.email}</TableCell>}
                                            <TableCell><Badge variant="outline">{driver.branch || "HQ"}</Badge></TableCell>
                                            {driverColumns.status && <TableCell>
                                                <Badge variant={getDriverStatusVariant(driver.status)}>{translateDriverStatus(driver.status)}</Badge>
                                            </TableCell>}
                                            {driverColumns.actions && <TableCell>
                                                <div className="flex items-center">
                                                    <Button variant="ghost" size="icon" onClick={() => openDriverForm(driver)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This will permanently delete the driver "{driver.name}".
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteDriver(driver.id, driver.name)}>
                                                                    Delete
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>}
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        </div>
                    </CardContent>
                </Card>
                )}
                {/* Manage Attendees Section */}
                {managementTab === 'attendees' && (
                <Card>
                    <CardHeader className="gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                        <div className="min-w-0">
                            <CardTitle className="font-headline text-xl sm:text-2xl">ຈັດການຜູ້ເດີນທາງ</CardTitle>
                            <CardDescription className="text-xs sm:text-sm">ເພີ່ມ ຫຼື ແກ້ໄຂລາຍລະອຽດຜູ້ເດີນທາງ.</CardDescription>
                        </div>
                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="h-9 w-full text-xs sm:ml-auto sm:h-10 sm:w-auto sm:text-sm">
                                        Columns <SlidersHorizontal className="ml-2 h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    {Object.entries(attendeeColumns).map(([key, value]) => (
                                        <DropdownMenuCheckboxItem
                                            key={key}
                                            className="capitalize"
                                            checked={value as boolean}
                                            onCheckedChange={(checked) => setAttendeeColumns(prev => ({...prev, [key]: checked}))}
                                        >
                                            {key.replace(/([A-Z])/g, ' $1')}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Button onClick={() => openAttendeeForm()} className="h-9 w-full px-2 text-[11px] sm:h-10 sm:w-auto sm:px-4 sm:text-sm">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                ເພີ່ມຜູ້ເດີນທາງ
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2.5 p-2.5 pt-0 sm:space-y-4 sm:p-4 sm:pt-0">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4">
                            <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມຊື່..."
                                    className="h-9 pl-10 sm:h-10"
                                    value={attendeeNameFilter}
                                    onChange={e => setAttendeeNameFilter(e.target.value)}
                                />
                            </div>
                             <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມອີເມວ..."
                                    className="h-9 pl-10 sm:h-10"
                                    value={attendeeEmailFilter}
                                    onChange={e => setAttendeeEmailFilter(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="grid gap-2 md:hidden">
                            {loadingAttendees ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className="rounded-2xl border border-white/[0.12] bg-white/[0.035] p-3">
                                        <div className="flex gap-3">
                                            <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
                                            <div className="flex-1 space-y-2 py-1">
                                                <Skeleton className="h-5 w-2/3" />
                                                <Skeleton className="h-4 w-1/2" />
                                                <Skeleton className="h-5 w-20 rounded-full" />
                                            </div>
                                        </div>
                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                            <Skeleton className="h-14 rounded-xl" />
                                            <Skeleton className="h-14 rounded-xl" />
                                        </div>
                                    </div>
                                ))
                            ) : filteredAttendeesForAdmin.length > 0 ? (
                                filteredAttendeesForAdmin.map((attendee) => (
                                    <article
                                        key={attendee.id}
                                        className="overflow-hidden rounded-2xl border border-cyan-100/[0.16] bg-[linear-gradient(145deg,rgba(91,116,158,0.28),rgba(31,48,78,0.5))] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_20px_rgba(0,8,24,0.18)]"
                                    >
                                        <div className="flex min-w-0 items-start gap-2.5">
                                            {attendeeColumns.image && (
                                                <Image
                                                    src={attendee.imageUrl || "https://placehold.co/100x100.png"}
                                                    alt={attendee.name}
                                                    width={56}
                                                    height={56}
                                                    className="h-14 w-14 shrink-0 rounded-full border-2 border-cyan-200/40 bg-white object-cover shadow-[0_5px_14px_rgba(0,8,24,0.24)]"
                                                />
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    {attendeeColumns.name && <h3 className="min-w-0 text-base font-semibold leading-snug text-foreground">{attendee.name}</h3>}
                                                    {attendeeColumns.status && (
                                                        <Badge variant={getApproverStatusVariant(attendee.status || 'Active')} className="shrink-0 rounded-full text-[10px]">
                                                            {attendee.status || 'Active'}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                    <Badge variant="outline" className="rounded-full text-[10px]">
                                                        <MapPin className="mr-1 h-3 w-3" />
                                                        {attendee.branch || "HQ"}
                                                    </Badge>
                                                    {attendeeColumns.department && attendee.department && (
                                                        <Badge variant="outline" className="rounded-full text-[10px]">
                                                            <Building2 className="mr-1 h-3 w-3" />
                                                            {attendee.department}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                                            {attendeeColumns.mobile && (
                                                <div className="min-w-0 rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                    <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Mobile</p>
                                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                                                        <Phone className="h-3 w-3 shrink-0 text-primary" />
                                                        <span className="truncate">{attendee.mobile || "N/A"}</span>
                                                    </p>
                                                </div>
                                            )}
                                            {attendeeColumns.email && (
                                                <div className="min-w-0 rounded-lg border border-white/[0.1] bg-[#142640]/65 px-2.5 py-1.5">
                                                    <p className="text-[9px] font-medium uppercase tracking-wide text-[#8fa7c9]">Email</p>
                                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                                                        <Mail className="h-3 w-3 shrink-0 text-primary" />
                                                        <span className="truncate" title={attendee.email}>{attendee.email || "N/A"}</span>
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        {attendeeColumns.actions && (
                                            <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-white/[0.1] pt-2">
                                                <Button variant="outline" size="sm" className="h-8 w-full text-xs" onClick={() => openAttendeeForm(attendee)}>
                                                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                                    Edit
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="outline" size="sm" className="h-8 w-full border-destructive/35 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive">
                                                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                                            Delete
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This will permanently delete the attendee "{attendee.name}".
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteAttendee(attendee.id, attendee.name)}>
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        )}
                                    </article>
                                ))
                            ) : (
                                <div className="rounded-2xl border border-dashed border-white/[0.14] p-8 text-center">
                                    <Users className="mx-auto h-8 w-8 text-muted-foreground" />
                                    <p className="mt-2 text-sm font-medium">No attendees found</p>
                                </div>
                            )}
                        </div>
                        <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {attendeeColumns.image && <TableHead>Image</TableHead>}
                                    {attendeeColumns.name && <TableHead>ຊື່</TableHead>}
                                    {attendeeColumns.mobile && <TableHead>ເບີໂທ</TableHead>}
                                    {attendeeColumns.department && <TableHead>Department</TableHead>}
                                    {attendeeColumns.email && <TableHead>Email</TableHead>}
                                    <TableHead>Branch</TableHead>
                                    {attendeeColumns.status && <TableHead>ສະຖານະ</TableHead>}
                                    {attendeeColumns.actions && <TableHead>Actions</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingAttendees ? (
                                    Array.from({ length: 2 }).map((_, i) => (
                                    <TableRow key={i}>
                                        {attendeeColumns.image && <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>}
                                        {attendeeColumns.name && <TableCell><Skeleton className="h-4 w-32" /></TableCell>}
                                        {attendeeColumns.mobile && <TableCell><Skeleton className="h-4 w-24" /></TableCell>}
                                        {attendeeColumns.department && <TableCell><Skeleton className="h-4 w-24" /></TableCell>}
                                        {attendeeColumns.email && <TableCell><Skeleton className="h-4 w-40" /></TableCell>}
                                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                        {attendeeColumns.status && <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>}
                                        {attendeeColumns.actions && <TableCell><Skeleton className="h-8 w-8 rounded-full" /></TableCell>}
                                    </TableRow>
                                    ))
                                ) : (
                                    filteredAttendeesForAdmin.map((attendee) => (
                                        <TableRow key={attendee.id}>
                                            {attendeeColumns.image && (
                                                <TableCell>
                                                    <Image src={attendee.imageUrl || "https://placehold.co/100x100.png"} alt={attendee.name} width={40} height={40} className="rounded-full object-cover" style={{ width: '40px', height: '40px' }} />
                                                </TableCell>
                                            )}
                                            {attendeeColumns.name && <TableCell className="font-medium">{attendee.name}</TableCell>}
                                            {attendeeColumns.mobile && <TableCell>{attendee.mobile}</TableCell>}
                                            {attendeeColumns.department && <TableCell>{attendee.department}</TableCell>}
                                            {attendeeColumns.email && <TableCell>{attendee.email}</TableCell>}
                                            <TableCell><Badge variant="outline">{attendee.branch || "HQ"}</Badge></TableCell>
                                            {attendeeColumns.status && <TableCell>
                                                <Badge variant={getApproverStatusVariant(attendee.status || 'Active')}>{attendee.status || 'Active'}</Badge>
                                            </TableCell>}
                                            {attendeeColumns.actions && <TableCell>
                                                <div className="flex items-center">
                                                    <Button variant="ghost" size="icon" onClick={() => openAttendeeForm(attendee)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This will permanently delete the attendee "{attendee.name}".
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteAttendee(attendee.id, attendee.name)}>
                                                                    Delete
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>}
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        </div>
                    </CardContent>
                </Card>
                )}
                </div>
            )}


            <AddVehicleForm
                isOpen={isAddVehicleOpen}
                onOpenChange={setIsAddVehicleOpen}
                onVehicleAdded={handleVehicleAdded}
                onVehicleEdited={handleVehicleEdited}
                vehicle={editingVehicle}
            />

            <AddDriverForm
                isOpen={isAddDriverOpen}
                onOpenChange={setIsAddDriverOpen}
                onDriverAdded={handleDriverAdded}
                onDriverEdited={handleDriverEdited}
                driver={editingDriver}
            />
            
            <AddApproverForm
                isOpen={isAddApproverOpen}
                onOpenChange={setIsAddApproverOpen}
                onApproverAdded={handleApproverAdded}
                onApproverEdited={handleApproverEdited}
                approver={editingApprover}
            />

            <AddReporterForm
                isOpen={isAddReporterOpen}
                onOpenChange={setIsAddReporterOpen}
                onReporterAdded={handleReporterAdded}
                onReporterEdited={handleReporterEdited}
                reporter={editingReporter}
            />

            <AddAttendeeForm
                isOpen={isAddAttendeeOpen}
                onOpenChange={setIsAddAttendeeOpen}
                onAttendeeAdded={handleAttendeeAdded}
                onAttendeeEdited={handleAttendeeEdited}
                attendee={editingAttendee}
                allAttendees={attendees}
            />

            {selectedVehicle && (
                <BookingForm
                    vehicle={selectedVehicle as unknown as Vehicle}
                    booking={selectedBooking}
                    isOpen={isBookingFormOpen}
                    onOpenChange={setIsBookingFormOpen}
                    onBookingCreated={(bookingData: any) => {
                        if (selectedBooking) {
                            handleUpdateBooking({ 
                                ...selectedBooking, 
                                ...bookingData, 
                                vehicle: bookingData.vehicle?.name || selectedBooking.vehicle,
                                vehicleId: bookingData.vehicle?.id || selectedBooking.vehicleId,
                            });
                        }
                    }}
                    bookings={bookings.requesting.concat(bookings.approved, bookings.ongoing)}
                />
            )}
        </div>
    );
} 
    

    
