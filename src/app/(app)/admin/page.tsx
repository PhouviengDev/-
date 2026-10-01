
"use client"

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Vehicle, Driver, Attendee, Approver, Booking, Reporter, Announcement } from "@/lib/types";
import { BRANCHES } from "@/lib/types";
import { AddVehicleForm } from "@/components/add-vehicle-form";
import { AddDriverForm } from "@/components/add-driver-form";
import { AddAttendeeForm } from "@/components/add-attendee-form";
import { AddApproverForm } from "@/components/add-approver-form";
import { AddReporterForm } from "@/components/add-reporter-form";
import { BookingForm } from "@/components/booking-form";
import { PlusCircle, Pencil, FileDown, Shield, Users, FileBarChart, Search, Trash2, SlidersHorizontal } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppContext } from "@/context/app-context";
import { ApproveRequestList } from "@/components/dashboard/approve-request-list";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export default function AdminPage() {
    const { 
        vehicles, loadingVehicles, 
        drivers, loadingDrivers, 
        attendees, loadingAttendees,
        approvers, loadingApprovers,
        reporters, loadingReporters,
        announcement, loadingAnnouncement, updateAnnouncement: updateAnnouncementContext,
        homeHeader, loadingHomeHeader, updateHomeHeader,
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
        userBranch,
    } = useAppContext();

    const [activeTab, setActiveTab] = useState<'approve' | 'manage' | 'administrator'>('approve');
    const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>("all");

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

    const announcementSchema = z.object({
        title: z.string().min(1, "Title is required."),
        description: z.string().min(1, "Description is required."),
        imageUrls: z.string().min(1, "At least one image URL is required."),
        enabled: z.boolean(),
    });

    type AnnouncementFormValues = z.infer<typeof announcementSchema>;

    const announcementForm = useForm<AnnouncementFormValues>({
        resolver: zodResolver(announcementSchema),
        defaultValues: {
            title: "",
            description: "",
            imageUrls: "",
            enabled: true,
        }
    });

    const homeHeaderSchema = z.object({
        title: z.string().trim().min(1, "Header title is required.").max(60, "Use 60 characters or fewer."),
        subtitle: z.string().trim().min(1, "Header subtitle is required.").max(100, "Use 100 characters or fewer."),
    });

    type HomeHeaderFormValues = z.infer<typeof homeHeaderSchema>;

    const homeHeaderForm = useForm<HomeHeaderFormValues>({
        resolver: zodResolver(homeHeaderSchema),
        defaultValues: {
            title: "",
            subtitle: "",
        },
    });

    useEffect(() => {
        if (announcement) {
            announcementForm.reset({
                ...announcement,
                imageUrls: Array.isArray(announcement.imageUrls) ? announcement.imageUrls.join('\n') : (announcement as any).imageUrl || ''
            });
        }
    }, [announcement, announcementForm]);

    useEffect(() => {
        homeHeaderForm.reset(homeHeader);
    }, [homeHeader, homeHeaderForm]);

    const handleAnnouncementSubmit = async (data: AnnouncementFormValues) => {
        const urls = data.imageUrls.split('\n').filter(url => {
            try {
                new URL(url);
                return true;
            } catch (_) {
                return false;
            }
        });
    
        if (urls.length === 0) {
            announcementForm.setError("imageUrls", { type: "manual", message: "Please provide at least one valid URL." });
            return;
        }
        const { imageUrls, ...rest } = data;
        await updateAnnouncementContext({ ...rest, imageUrls: urls });
    };

    const handleHomeHeaderSubmit = async (data: HomeHeaderFormValues) => {
        await updateHomeHeader({
            title: data.title.trim(),
            subtitle: data.subtitle.trim(),
        });
    };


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
        return vehicles.filter(v => selectedBranchFilter === "all" || (v.branch || "HQ") === selectedBranchFilter);
    }, [vehicles, selectedBranchFilter]);

    const filteredDriversForAdmin = useMemo(() => {
        return filteredDrivers.filter(d => selectedBranchFilter === "all" || (d.branch || "HQ") === selectedBranchFilter);
    }, [filteredDrivers, selectedBranchFilter]);

    const filteredAttendeesForAdmin = useMemo(() => {
        return filteredAttendees.filter(a => selectedBranchFilter === "all" || (a.branch || "HQ") === selectedBranchFilter);
    }, [filteredAttendees, selectedBranchFilter]);

    const filteredApproversForAdmin = useMemo(() => {
        return approvers.filter(a => selectedBranchFilter === "all" || (a.branch || "HQ") === selectedBranchFilter);
    }, [approvers, selectedBranchFilter]);

    const filteredReportersForAdmin = useMemo(() => {
        return reporters.filter(r => selectedBranchFilter === "all" || (r.branch || "HQ") === selectedBranchFilter);
    }, [reporters, selectedBranchFilter]);

    const filteredRequestingForAdmin = useMemo(() => {
        return bookings.requesting.filter(b => selectedBranchFilter === "all" || (b.branch || "HQ") === selectedBranchFilter);
    }, [bookings.requesting, selectedBranchFilter]);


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

            {userBranch === "HQ" && (
                <div className="glass-panel mb-4 flex items-center justify-end gap-2 rounded-xl border p-3">
                    <span className="text-sm font-medium text-muted-foreground">ກັ່ນຕອງຕາມສາຂາ (Filter by Branch):</span>
                    <Select value={selectedBranchFilter} onValueChange={setSelectedBranchFilter}>
                        <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="ເລືອກສາຂາ" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">ທັງໝົດ (All Branches)</SelectItem>
                            {BRANCHES.map(b => (
                                <SelectItem key={b} value={b}>{b}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
            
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
                <ApproveRequestList onEdit={handleEditBooking} selectedBranchFilter={selectedBranchFilter} />
            )}

            {activeTab === 'administrator' && (
            <div className="space-y-8">
             {/* Manage Approvers Section */}
             <Card>
                <CardHeader className="flex-row items-center justify-between">
                     <div>
                        <CardTitle className="font-headline text-2xl">ຈັດການຜູ້ອະນຸມັດ</CardTitle>
                        <CardDescription>ເພີ່ມ ຫຼື ແກ້ໄຂລາຍລະອຽດຜູ້ອະນຸມັດ.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="ml-auto">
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
                        <Button onClick={() => openApproverForm()}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Approver
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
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
                </CardContent>
            </Card>

            {/* Manage Reporters Section */}
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                     <div>
                        <CardTitle className="font-headline text-2xl">Manage Reporters</CardTitle>
                        <CardDescription>Add or edit reporter details.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="ml-auto">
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
                        <Button onClick={() => openReporterForm()}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Reporter
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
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
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Manage Special Announcement</CardTitle>
                    <CardDescription>Update the content of the promotional popup.</CardDescription>
                </CardHeader>
                <CardContent>
                    {loadingAnnouncement ? (
                        <Skeleton className="h-40 w-full" />
                    ) : (
                        <Form {...announcementForm}>
                            <form onSubmit={announcementForm.handleSubmit(handleAnnouncementSubmit)} className="space-y-4">
                                <FormField
                                    control={announcementForm.control}
                                    name="enabled"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-base">
                                                Enable Popup
                                            </FormLabel>
                                            <FormDescription>
                                                Show or hide the special announcement popup on the home page.
                                            </FormDescription>
                                        </div>
                                        <FormControl>
                                            <Switch
                                                checked={field.value}
                                                onCheckedChange={field.onChange}
                                            />
                                        </FormControl>
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={announcementForm.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Title</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={announcementForm.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Description</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={announcementForm.control}
                                    name="imageUrls"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Image URLs</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Enter one image URL per line" {...field} rows={4} />
                                            </FormControl>
                                            <FormDescription>
                                                Each URL should be on a new line. These will be displayed in a carousel.
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="submit">Save Announcement</Button>
                            </form>
                        </Form>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Home Header Text</CardTitle>
                    <CardDescription>
                        Edit the title and subtitle displayed over the hydropower banner on the home page.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loadingHomeHeader ? (
                        <Skeleton className="h-40 w-full" />
                    ) : (
                        <Form {...homeHeaderForm}>
                            <form onSubmit={homeHeaderForm.handleSubmit(handleHomeHeaderSubmit)} className="space-y-4">
                                <FormField
                                    control={homeHeaderForm.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Header Title</FormLabel>
                                            <FormControl>
                                                <Input placeholder="ລະບົບຈອງລົດ" {...field} />
                                            </FormControl>
                                            <FormDescription>Maximum 60 characters.</FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={homeHeaderForm.control}
                                    name="subtitle"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Header Subtitle</FormLabel>
                                            <FormControl>
                                                <Input placeholder="ທ່ານສາມາດຈອງລົດໄດ້ເລີຍ" {...field} />
                                            </FormControl>
                                            <FormDescription>
                                                Fallback text used only when the signed-in account has no display name or email. Maximum 100 characters.
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="submit" disabled={homeHeaderForm.formState.isSubmitting}>
                                    {homeHeaderForm.formState.isSubmitting ? "Saving..." : "Save Home Header"}
                                </Button>
                            </form>
                        </Form>
                    )}
                </CardContent>
            </Card>

            </div>
            )}
            
            {activeTab === 'manage' && (
                <div className="space-y-8">
                {/* Manage Vehicles Section */}
                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <div>
                            <CardTitle className="font-headline text-2xl">ຈັດການລົດ</CardTitle>
                            <CardDescription>ເພີ່ມ, ແກ້ໄຂ, ຫຼື ລຶບລົດອອກຈາກລະບົບ.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="ml-auto">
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
                            <Button onClick={() => openVehicleForm()}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Vehicle
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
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
                    </CardContent>
                </Card>
    
                {/* Manage Drivers Section */}
                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                         <div>
                            <CardTitle className="font-headline text-2xl">ຈັດການໂຊເຟີ</CardTitle>
                            <CardDescription>ເພີ່ມໂຊເຟີໃໝ່ ແລະ ຈັດການໂປຣໄຟລ໌ທີ່ມີຢູ່.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="ml-auto">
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
                            <Button onClick={() => openDriverForm()}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Driver
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                        <div className="flex gap-4">
                            <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມຊື່..."
                                    className="pl-10"
                                    value={driverNameFilter}
                                    onChange={e => setDriverNameFilter(e.target.value)}
                                />
                            </div>
                             <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມອີເມວ..."
                                    className="pl-10"
                                    value={driverEmailFilter}
                                    onChange={e => setDriverEmailFilter(e.target.value)}
                                />
                            </div>
                        </div>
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
                    </CardContent>
                </Card>
                {/* Manage Attendees Section */}
                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <div>
                            <CardTitle className="font-headline text-2xl">ຈັດການຜູ້ເດີນທາງ</CardTitle>
                            <CardDescription>ເພີ່ມ ຫຼື ແກ້ໄຂລາຍລະອຽດຜູ້ເດີນທາງ.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="ml-auto">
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
                            <Button onClick={() => openAttendeeForm()}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                ເພີ່ມຜູ້ເດີນທາງ
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                        <div className="flex gap-4">
                            <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມຊື່..."
                                    className="pl-10"
                                    value={attendeeNameFilter}
                                    onChange={e => setAttendeeNameFilter(e.target.value)}
                                />
                            </div>
                             <div className="relative flex-grow">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="ຄົ້ນຫາຕາມອີເມວ..."
                                    className="pl-10"
                                    value={attendeeEmailFilter}
                                    onChange={e => setAttendeeEmailFilter(e.target.value)}
                                />
                            </div>
                        </div>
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
                    </CardContent>
                </Card>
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
    

    
