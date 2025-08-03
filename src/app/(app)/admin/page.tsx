
"use client"

import { useState, useMemo } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Vehicle, Driver, Booking } from "@/lib/types";
import { AddVehicleForm } from "@/components/add-vehicle-form";
import { AddDriverForm } from "@/components/add-driver-form";
import { PlusCircle, Pencil, FileDown, TrendingUp, Car, User, Wrench, Calendar, Star, LineChart, BrainCircuit } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { useAppContext } from "@/context/app-context";
import jsPDF from "jspdf";
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { getMonth, getYear, isThisMonth, parseISO, differenceInHours, format } from "date-fns";

export default function AdminPage() {
    const { 
        vehicles, loadingVehicles, 
        drivers, loadingDrivers, 
        bookings,
        addVehicle: addVehicleToContext, 
        addDriver: addDriverToContext,
        updateVehicle: updateVehicleInContext,
        updateDriver: updateDriverInContext,
    } = useAppContext();

    const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

    const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);
    const [editingDriver, setEditingDriver] = useState<Driver | null>(null);

    const allBookings = useMemo(() => [
        ...bookings.requesting,
        ...bookings.approved,
        ...bookings.ongoing,
        ...bookings.completed,
    ], [bookings]);
    
    const completedBookings = useMemo(() => bookings.completed.filter(b => b.status === 'Completed'), [bookings.completed]);

    const monthlyReport = useMemo(() => {
        const monthlyBookings = allBookings.filter(b => {
            try {
                return isThisMonth(parseISO(b.startDate))
            } catch {
                return false;
            }
        });
        
        const totalBookings = monthlyBookings.length;
        
        const carBookingCounts = monthlyBookings.reduce((acc, booking) => {
            acc[booking.vehicle] = (acc[booking.vehicle] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const mostUsedCar = Object.keys(carBookingCounts).reduce((a, b) => carBookingCounts[a] > carBookingCounts[b] ? a : b, '');
        
        const driverBookingCounts = monthlyBookings.reduce((acc, booking) => {
            acc[booking.driver] = (acc[booking.driver] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const mostActiveDriver = Object.keys(driverBookingCounts).reduce((a, b) => driverBookingCounts[a] > driverBookingCounts[b] ? a : b, '');

        const maintenanceEvents = vehicles.filter(v => v.status === 'Maintenance').length;

        return {
            totalBookings,
            mostUsedCar: mostUsedCar || "N/A",
            mostActiveDriver: mostActiveDriver || "N/A",
            maintenanceEvents,
        }
    }, [allBookings, vehicles]);
    
    const vehicleUtilization = useMemo(() => {
        return vehicles.map(vehicle => {
            const vehicleBookings = completedBookings.filter(b => b.vehicleId === vehicle.id);
            const totalBookings = vehicleBookings.length;

            const hoursUsed = vehicleBookings.reduce((acc, booking) => {
                try {
                    const startDate = parseISO(`${booking.startDate}T${booking.goingTime}`);
                    const endDate = parseISO(`${booking.endDate}T${booking.comebackTime}`);
                    const duration = differenceInHours(endDate, startDate);
                    return acc + (duration > 0 ? duration : 0);
                } catch {
                    return acc;
                }
            }, 0);

            // Assuming 30 days in a month, 8 hours a day for utilization calculation
            const totalPossibleHours = 30 * 8; 
            const utilization = totalPossibleHours > 0 ? (hoursUsed / totalPossibleHours) * 100 : 0;

            return {
                model: vehicle.name,
                bookings: totalBookings,
                hoursUsed: `${hoursUsed} hrs`,
                utilization: `${utilization.toFixed(0)}%`,
            };
        }).sort((a,b) => b.bookings - a.bookings);
    }, [completedBookings, vehicles]);
    
    const driverPerformance = useMemo(() => {
        return drivers.map(driver => {
            const driverBookings = completedBookings.filter(b => b.driver === driver.name);
            const totalTrips = driverBookings.length;

            const totalHours = driverBookings.reduce((acc, booking) => {
                try {
                    const startDate = parseISO(`${booking.startDate}T${booking.goingTime}`);
                    const endDate = parseISO(`${booking.endDate}T${booking.comebackTime}`);
                    const duration = differenceInHours(endDate, startDate);
                    return acc + (duration > 0 ? duration : 0);
                } catch {
                    return acc;
                }
            }, 0);
            
            const ratedBookings = driverBookings.filter(b => b.rating && b.rating > 0);
            const totalRating = ratedBookings.reduce((acc, b) => acc + (b.rating || 0), 0);
            const averageRating = ratedBookings.length > 0 ? (totalRating / ratedBookings.length) : 0;

            return {
                ...driver,
                trips: totalTrips,
                totalHours: `${totalHours} hrs`,
                averageRating: averageRating.toFixed(1)
            }
        }).sort((a,b) => b.trips - a.trips);
    }, [completedBookings, drivers]);

    const bookingTrends = useMemo(() => {
        const bookingsByStatus = {
            Completed: allBookings.filter(b => b.status === 'Completed').length,
            Ongoing: bookings.ongoing.length,
            Approved: bookings.approved.length,
            Cancelled: allBookings.filter(b => b.status === 'Cancelled').length,
        };

        const bookingsByDay: { [key: string]: number } = {
            'Monday': 0, 'Tuesday': 0, 'Wednesday': 0, 'Thursday': 0, 'Friday': 0, 'Saturday': 0, 'Sunday': 0
        };
        const dayCounts: { [key: string]: number } = {};

        allBookings.forEach(b => {
            try {
                const dayOfWeek = format(parseISO(b.startDate), 'EEEE');
                bookingsByDay[dayOfWeek]++;
            } catch {}
        });
        
        // This part is for average, but let's just show total for now.
        const dayOfWeekData = Object.entries(bookingsByDay).map(([day, total]) => ({
            day,
            total,
        }));
        
        return {
            bookingsByStatus,
            dayOfWeekData
        }
    }, [allBookings, bookings]);


    const handleVehicleAdded = (newVehicle: Omit<Vehicle, 'id' | 'dataAiHint'>) => {
        addVehicleToContext(newVehicle);
    };

    const handleVehicleEdited = (updatedVehicle: Vehicle) => {
        updateVehicleInContext(updatedVehicle);
    }
    
    const handleDriverAdded = (newDriver: Omit<Driver, 'id'>) => {
        addDriverToContext(newDriver);
    };
    
    const handleDriverEdited = (updatedDriver: Driver) => {
        updateDriverInContext(updatedDriver);
    }

    const openVehicleForm = (vehicle: Vehicle | null = null) => {
        setEditingVehicle(vehicle);
        setIsAddVehicleOpen(true);
    }
    
    const openDriverForm = (driver: Driver | null = null) => {
        setEditingDriver(driver);
        setIsAddDriverOpen(true);
    }

    const getStatusVariant = (status: Vehicle['status']) => {
        switch (status) {
            case 'Available':
                return 'default';
            case 'Maintenance':
                return 'destructive';
            default:
                return 'outline';
        }
    }

    const getDriverStatusVariant = (status: Driver['status']) => {
        switch (status) {
            case 'Available':
                return 'default';
            case 'Take leave':
                return 'destructive';
            case 'Ongoing':
                return 'secondary';
            default:
                return 'outline';
        }
    }

    const handleDownloadPdf = () => {
        const doc = new jsPDF();
        doc.text("Vehicle Data", 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Model', 'License Plate', 'Seats', 'Type', 'Status']],
            body: vehicles.map(v => [v.name, v.licensePlate, v.seats, v.type, v.status]),
        });
        doc.save('vehicle_data.pdf');
    }

    const handleDownloadDriverExcel = () => {
        const worksheet = XLSX.utils.json_to_sheet(drivers.map(d => ({
            Name: d.name,
            'Mobile Phone': d.mobile,
            'License Number': d.licenseNumber,
            'License Expiry': d.licenseExpiry,
            Status: d.status,
        })));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Drivers");
        XLSX.writeFile(workbook, "driver_data.xlsx");
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="font-headline text-3xl md:text-4xl">Admin Panel</h1>
                <p className="mt-1 text-muted-foreground">
                    Manage your fleet, drivers, and booking approvals.
                </p>
            </div>

            {/* Manage Vehicles Section */}
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                    <div>
                        <CardTitle className="font-headline text-2xl">Manage Vehicles</CardTitle>
                        <CardDescription>Add, edit, or remove vehicles from the fleet.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={handleDownloadPdf}>
                            <FileDown className="mr-2" />
                            PDF
                        </Button>
                        <Button onClick={() => openVehicleForm()}>
                            <PlusCircle className="mr-2" />
                            Add Vehicle
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Image</TableHead>
                                <TableHead>Model</TableHead>
                                <TableHead>License Plate</TableHead>
                                <TableHead>Seats</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingVehicles ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-16 w-16 rounded-md" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                                </TableRow>
                                ))
                            ) : (
                                vehicles.map((vehicle) => (
                                    <TableRow key={vehicle.id}>
                                        <TableCell>
                                            <Image src={vehicle.imageUrl} alt={vehicle.name} width={64} height={64} className="rounded-md object-cover" />
                                        </TableCell>
                                        <TableCell className="font-medium">{vehicle.name}</TableCell>
                                        <TableCell>{vehicle.licensePlate}</TableCell>
                                        <TableCell>{vehicle.seats}</TableCell>
                                        <TableCell>{vehicle.type}</TableCell>
                                        <TableCell>
                                            <Badge variant={getStatusVariant(vehicle.status)}>{vehicle.status}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Button variant="ghost" size="icon" onClick={() => openVehicleForm(vehicle)}>
                                                <Pencil />
                                            </Button>
                                        </TableCell>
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
                        <CardTitle className="font-headline text-2xl">Manage Drivers</CardTitle>
                        <CardDescription>Onboard new drivers and manage existing profiles.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={handleDownloadDriverExcel}>
                            <FileDown className="mr-2" />
                            Excel
                        </Button>
                        <Button onClick={() => openDriverForm()}>
                            <PlusCircle className="mr-2" />
                            Add Driver
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Image</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Mobile Phone</TableHead>
                                <TableHead>License Number</TableHead>
                                <TableHead>License Expiry</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingDrivers ? (
                                Array.from({ length: 2 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                                </TableRow>
                                ))
                            ) : (
                                drivers.map((driver) => (
                                    <TableRow key={driver.id}>
                                        <TableCell>
                                            <Image src={driver.imageUrl} alt={driver.name} width={40} height={40} className="rounded-full object-cover" />
                                        </TableCell>
                                        <TableCell className="font-medium">{driver.name}</TableCell>
                                        <TableCell>{driver.mobile}</TableCell>
                                        <TableCell>{driver.licenseNumber}</TableCell>
                                        <TableCell>{driver.licenseExpiry}</TableCell>
                                        <TableCell>
                                            <Badge variant={getDriverStatusVariant(driver.status)}>{driver.status}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Button variant="ghost" size="icon" onClick={() => openDriverForm(driver)}>
                                                <Pencil />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Monthly Booking Report</CardTitle>
                    <CardDescription>Key performance highlights for the current month.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                     <div className="flex items-start gap-4 rounded-lg bg-secondary p-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-primary">
                            <Calendar className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Total Bookings</p>
                            <p className="text-2xl font-bold">{monthlyReport.totalBookings}</p>
                        </div>
                     </div>
                     <div className="flex items-start gap-4 rounded-lg bg-secondary p-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-primary">
                            <Car className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Most Used Car</p>
                            <p className="text-2xl font-bold truncate">{monthlyReport.mostUsedCar}</p>
                        </div>
                     </div>
                     <div className="flex items-start gap-4 rounded-lg bg-secondary p-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-primary">
                            <User className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Most Active Driver</p>
                            <p className="text-2xl font-bold truncate">{monthlyReport.mostActiveDriver}</p>
                        </div>
                     </div>
                      <div className="flex items-start gap-4 rounded-lg bg-secondary p-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/20 text-destructive">
                            <Wrench className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Maintenance Events</p>
                            <p className="text-2xl font-bold">{monthlyReport.maintenanceEvents}</p>
                        </div>
                     </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-2xl flex items-center gap-2">
                        <LineChart className="w-6 h-6" />
                        Booking Trends
                    </CardTitle>
                    <CardDescription>A look at booking distribution and weekly patterns.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-6 md:grid-cols-2">
                    <div>
                        <h4 className="font-semibold mb-2">Bookings by Status</h4>
                        <div className="space-y-2 rounded-lg bg-secondary p-4">
                            {Object.entries(bookingTrends.bookingsByStatus).map(([status, count]) => (
                                <div key={status} className="flex justify-between items-center text-sm">
                                    <span className="font-medium text-muted-foreground">{status}</span>
                                    <span className="font-bold">{count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                         <h4 className="font-semibold mb-2">Bookings by Day of Week</h4>
                        <div className="rounded-lg bg-secondary p-4">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Day</TableHead>
                                        <TableHead className="text-right">Total Bookings</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {bookingTrends.dayOfWeekData.map(({day, total}) => (
                                        <TableRow key={day}>
                                            <TableCell className="font-medium">{day}</TableCell>
                                            <TableCell className="text-right font-bold">{total}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                    <div className="md:col-span-2 mt-4 rounded-lg border border-dashed p-4">
                        <div className="flex items-start gap-3">
                           <BrainCircuit className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                           <div>
                             <h4 className="font-semibold">Recommendation</h4>
                             <p className="text-sm text-muted-foreground">Encourage more early-week usage to balance demand and review the possibility of offering weekend services if there's interest.</p>
                           </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Vehicle Utilization Overview</CardTitle>
                    <CardDescription>A summary of car usage and availability from completed trips.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Car Model</TableHead>
                                <TableHead>Bookings</TableHead>
                                <TableHead>Hours Used</TableHead>
                                <TableHead>% Utilization</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingVehicles ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                </TableRow>
                                ))
                            ) : (
                                vehicleUtilization.map((util) => (
                                    <TableRow key={util.model}>
                                        <TableCell className="font-medium">{util.model}</TableCell>
                                        <TableCell>{util.bookings}</TableCell>
                                        <TableCell>{util.hoursUsed}</TableCell>
                                        <TableCell>{util.utilization}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Driver Performance</CardTitle>
                    <CardDescription>An overview of driver activity and user ratings.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Driver Name</TableHead>
                                <TableHead>Trips</TableHead>
                                <TableHead>Total Hours</TableHead>
                                <TableHead>Avg. Trip Rating</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingDrivers ? (
                                Array.from({ length: 2 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                </TableRow>
                                ))
                            ) : (
                                driverPerformance.map((driver) => (
                                    <TableRow key={driver.id}>
                                        <TableCell className="font-medium">{driver.name}</TableCell>
                                        <TableCell>{driver.trips}</TableCell>
                                        <TableCell>{driver.totalHours}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1">
                                                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                                <span>{driver.averageRating}</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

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
        </div>
    );

    