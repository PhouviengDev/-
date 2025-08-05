
"use client"

import { Car, Users, CalendarCheck, CheckCircle, XCircle, Wrench, ShieldCheck, UserCheck, UserX, Clock, ThumbsUp, Truck, Activity, ChevronLeft, ChevronRight, Calendar, User, LineChart, Star, BarChart as BarChartIcon, ClipboardList } from "lucide-react";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo, useEffect, useCallback } from "react";
import { isToday, isThisWeek, isThisMonth, isThisYear, parseISO, getWeek, getYear, getMonth, startOfWeek, endOfWeek, setWeek, parse, addWeeks, subWeeks, eachDayOfInterval, format, isSameDay, setYear, setMonth, isWithinInterval, differenceInHours } from "date-fns";
import type { Booking, Driver, ArrivalPoint, Vehicle } from "@/lib/types";
import { DriverFeedbackList } from "@/components/dashboard/driver-feedback-list";
import { MostBookedCarsChart } from "@/components/dashboard/most-booked-cars-chart";
import { CarUtilizationGauge } from "@/components/dashboard/car-utilization-gauge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getWeeksInYear, haversineDistance } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApprovedTrips } from "@/components/dashboard/approved-trips";
import { OngoingTrips } from "@/components/dashboard/ongoing-trips";
import { DriverUtilizationGauge } from "@/components/dashboard/driver-utilization-gauge";
import { BookingStatusCard } from "@/components/dashboard/booking-status-card";
import { PeakUtilizationChart } from "@/components/dashboard/peak-utilization-chart";

type View = 'Today' | 'Week' | 'Month' | 'Year';
type Tab = "overview" | "cd-dashboard";

export default function DashboardPage() {
  const { vehicles, drivers, bookings, loadingVehicles, loadingDrivers, startBooking, addArrival, finishBooking } = useAppContext();
  
  const [activeTab, setActiveTab] = useState<Tab>("overview");


  const tabItems: { key: Tab, label: string, icon: React.ElementType }[] = [
    { key: "overview", label: "Overview", icon: BarChartIcon },
    { key: "cd-dashboard", label: "Active Dashboard", icon: ClipboardList },
  ];

  const allBookings = useMemo(() => [
    ...bookings.requesting,
    ...bookings.approved,
    ...bookings.ongoing,
    ...bookings.completed,
  ], [bookings]);
  
  const completedBookings = useMemo(() => bookings.completed.filter(b => b.status === 'Completed'), [bookings.completed]);

  const availableYears = useMemo(() => {
    if (loadingDrivers || loadingVehicles) return [getYear(new Date())];
    const years = new Set(allBookings.map(b => getYear(parseISO(b.startDate))));
    const baseYear = getYear(new Date());
    if (!years.has(baseYear)) {
      years.add(baseYear);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [allBookings, loadingDrivers, loadingVehicles]);

  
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

const bookingTrends = useMemo(() => {
    const bookingsByStatus: Record<string, number> = {
        Requesting: bookings.requesting.length,
        Approved: bookings.approved.length,
        Ongoing: bookings.ongoing.length,
        Completed: allBookings.filter(b => b.status === 'Completed').length,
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
    
    const dayOfWeekData = Object.entries(bookingsByDay).map(([day, total]) => ({
        day,
        total,
    }));
    
    return {
        bookingsByStatus,
        dayOfWeekData
    }
}, [allBookings, bookings]);


  const approvedBookingsList = useMemo(() => {
    return bookings.approved.map(b => {
        const vehicle = vehicles.find(v => v.id === b.vehicleId);
        return `${b.vehicle} (${vehicle?.licensePlate || 'N/A'}) - ${b.driver}`;
    });
  }, [bookings.approved, vehicles]);
  
  const ongoingBookingsList = useMemo(() => {
    return bookings.ongoing.map(b => {
        const vehicle = vehicles.find(v => v.id === b.vehicleId);
        return `${b.vehicle} (${vehicle?.licensePlate || 'N/A'}) - ${b.driver}`;
    });
  }, [bookings.ongoing, vehicles]);

  const totalCars = vehicles.length;
  const availableCarsList = vehicles.filter(v => v.status === 'Available');
  const availableCars = availableCarsList.length;
  const maintenanceCarsList = vehicles.filter(v => v.status === 'Maintenance');
  const maintenanceCars = maintenanceCarsList.length;


  const totalDrivers = drivers.length;
  const availableDriversList = drivers.filter(d => d.status === 'Available');
  const availableDrivers = availableDriversList.length;
  const onLeaveDriversList = drivers.filter(d => d.status === 'Take leave');
  const onLeaveDrivers = onLeaveDriversList.length;
  
  const driversWithApproved = new Set(bookings.approved.map(b => b.driver)).size;
  const driversWithOngoing = new Set(bookings.ongoing.map(b => b.driver)).size;
  const driversWithCompleted = new Set(bookings.completed.filter(b => b.status === 'Completed').map(b => b.driver)).size;

  const activeDriverCount = new Set([...bookings.approved, ...bookings.ongoing, ...bookings.completed.filter(b => b.status === 'Completed')].map(b => b.driver)).size;

  const isLoading = loadingVehicles || loadingDrivers;

  const feedbackData = useMemo(() => {
    return bookings.completed.filter(b => b.status === 'Completed' && b.rating);
  }, [bookings.completed]);

  const weeklyBookings = useMemo(() => {
    return allBookings.filter(b => {
      try {
        return isThisWeek(parseISO(b.startDate), { weekStartsOn: 1 });
      } catch (error) {
        return false;
      }
    });
  }, [allBookings]);

  const activeBookingsForChart = useMemo(() => {
    return allBookings.filter(b => b.status === 'Approved' || b.status === 'Ongoing');
  }, [allBookings]);


  return (
    <div className="space-y-6">
       <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
                <h1 className="font-headline text-3xl md:text-4xl">Dashboard</h1>
                <p className="mt-1 text-muted-foreground">
                    An overview of your fleet&apos;s performance and booking activity.
                </p>
            </div>
       </div>
       
        <div className="border-b">
            <div className="grid grid-cols-2">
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
            {activeTab === "overview" && (
                <div className="space-y-4">
                    {isLoading ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                           <Card key={i}>
                                <CardContent className="p-4 flex items-center gap-4">
                                    <Skeleton className="h-12 w-12 rounded-lg" />
                                    <div className="flex-1 space-y-1">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-8 w-12" />
                                    </div>
                                </CardContent>
                           </Card>
                        ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <div className="lg:col-span-1">
                                <CarUtilizationGauge vehicles={vehicles} />
                            </div>
                            <div className="lg:col-span-1">
                                <DriverUtilizationGauge drivers={drivers} />
                            </div>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-2">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base font-semibold">Active Bookings</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <BookingStatusCard
                                            title="Approved"
                                            subtitle="Ready to go"
                                            count={bookings.approved.length}
                                            icon={ShieldCheck}
                                            variant="approved"
                                            items={approvedBookingsList}
                                        />
                                        <BookingStatusCard
                                            title="Ongoing"
                                            subtitle="In progress"
                                            count={bookings.ongoing.length}
                                            icon={Clock}
                                            variant="ongoing"
                                            items={ongoingBookingsList}
                                        />
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base font-semibold">Fleet Status</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <BookingStatusCard
                                            title="Available"
                                            subtitle="Ready for booking"
                                            count={availableCars}
                                            icon={CheckCircle}
                                            variant="available"
                                            items={availableCarsList.map(v => `${v.name} (${v.licensePlate})`)}
                                        />
                                        <BookingStatusCard
                                            title="Maintenance"
                                            subtitle="Temporarily unavailable"
                                            count={maintenanceCars}
                                            icon={Wrench}
                                            variant="maintenance"
                                            items={maintenanceCarsList.map(v => `${v.name} (${v.licensePlate})`)}
                                        />
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base font-semibold">Driver Status</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <BookingStatusCard
                                            title="Available"
                                            subtitle="Ready for new trips"
                                            count={availableDrivers}
                                            icon={UserCheck}
                                            variant="available"
                                            items={availableDriversList.map(d => d.name)}
                                        />
                                        <BookingStatusCard
                                            title="On Leave"
                                            subtitle="Temporarily unavailable"
                                            count={onLeaveDrivers}
                                            icon={UserX}
                                            variant="maintenance"
                                            items={onLeaveDriversList.map(d => d.name)}
                                        />
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-3">
                           <PeakUtilizationChart bookings={activeBookingsForChart} vehicles={vehicles} drivers={drivers} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-3">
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
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                    
                    <Card>
                        <CardHeader>
                            <CardTitle className="font-headline text-2xl">Monthly Booking Report</CardTitle>
                            <CardDescription>Key performance highlights for the current month.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <div className="flex items-center gap-4 rounded-lg bg-secondary p-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20 text-primary">
                                    <Calendar className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Total Bookings</p>
                                    <p className="text-2xl font-bold">{monthlyReport.totalBookings}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 rounded-lg bg-secondary p-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20 text-primary">
                                    <Car className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Most Used Car</p>
                                    <p className="text-2xl font-bold truncate">{monthlyReport.mostUsedCar}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 rounded-lg bg-secondary p-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20 text-primary">
                                    <User className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Most Active Driver</p>
                                    <p className="text-2xl font-bold truncate">{monthlyReport.mostActiveDriver}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 rounded-lg bg-secondary p-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/20 text-destructive">
                                    <Wrench className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Maintenance Events</p>
                                    <p className="text-2xl font-bold">{monthlyReport.maintenanceEvents}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <MostBookedCarsChart bookings={allBookings} />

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

                    <DriverFeedbackList drivers={drivers} feedback={feedbackData} />
                </div>
            )}
             {activeTab === "cd-dashboard" && (
                <div className="space-y-6">
                    <ApprovedTrips 
                        approvedBookings={bookings.approved}
                        vehicles={vehicles}
                        drivers={drivers}
                        onStartTrip={startBooking}
                    />
                    <OngoingTrips 
                        ongoingBookings={bookings.ongoing}
                        vehicles={vehicles}
                        drivers={drivers}
                        onAddArrival={addArrival}
                        onFinishTrip={finishBooking}
                    />
                </div>
            )}
        </div>
    </div>
  );
}
