
"use client"

import { Car, Users, CalendarCheck, CheckCircle, XCircle, Wrench, ShieldCheck, UserCheck, UserX, Clock, ThumbsUp, Truck, Activity, ChevronLeft, ChevronRight, Calendar, User, LineChart, Star } from "lucide-react";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo, useEffect, useCallback } from "react";
import { isToday, isThisWeek, isThisMonth, isThisYear, parseISO, getWeek, getYear, getMonth, startOfWeek, endOfWeek, setWeek, parse, addWeeks, subWeeks, eachDayOfInterval, format, isSameDay, setYear, setMonth, isWithinInterval, differenceInHours } from "date-fns";
import type { Booking } from "@/lib/types";
import { DriverFeedbackList } from "@/components/dashboard/driver-feedback-list";
import { CarStatusChart } from "@/components/dashboard/car-status-chart";
import { MostBookedCarsChart } from "@/components/dashboard/most-booked-cars-chart";
import { DriverActivityChart } from "@/components/dashboard/driver-activity-chart";
import { DriverLoadMeter } from "@/components/dashboard/driver-load-meter";
import { DriverBookingTrendsChart } from "@/components/dashboard/driver-booking-trends-chart";
import { FleetStatusByTypeChart } from "@/components/dashboard/fleet-status-by-type-chart";
import { CarUtilizationGauge } from "@/components/dashboard/car-utilization-gauge";
import { TopDriversByRatingChart } from "@/components/dashboard/top-drivers-by-rating-chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getWeeksInYear } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";

type View = 'Today' | 'Week' | 'Month' | 'Year';

export default function DashboardPage() {
  const { vehicles, drivers, bookings, loadingVehicles, loadingDrivers } = useAppContext();
  const [carDetailView, setCarDetailView] = useState<View>('Today');
  
  const [currentDate, setCurrentDate] = useState(new Date());

  const currentYear = getYear(currentDate);
  const currentMonth = getMonth(currentDate);
  const currentWeek = getWeek(currentDate, { weekStartsOn: 1 });

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedWeek, setSelectedWeek] = useState<number>(currentWeek);

  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)
 
  useEffect(() => {
    if (!api) {
      return
    }
 
    setCurrent(api.selectedScrollSnap())
 
    const onSelect = () => {
      setCurrent(api.selectedScrollSnap())
    }
 
    api.on("select", onSelect)
 
    return () => {
      api.off("select", onSelect)
    }
  }, [api])

  const handleTabClick = useCallback((index: number) => {
    api?.scrollTo(index);
  }, [api]);

  const tabItems = ["Overview", "Cars", "Drivers"];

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

  const weeksInYear = useMemo(() => getWeeksInYear(selectedYear), [selectedYear]);
  const monthNames = ["January", "February", "March", "April", "May", "June", 
                     "July", "August", "September", "October", "November", "December"];

  useEffect(() => {
    setSelectedYear(getYear(currentDate));
    setSelectedMonth(getMonth(currentDate));
    setSelectedWeek(getWeek(currentDate, { weekStartsOn: 1 }));
  }, [currentDate]);
  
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


  const filteredBookings = useMemo(() => {
    if (carDetailView === 'Week') {
      const firstDayOfYear = startOfWeek(setYear(new Date(0), selectedYear), { weekStartsOn: 1 });
      const weekStart = addWeeks(firstDayOfYear, selectedWeek - 1);
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      return allBookings.filter(b => {
        try {
          const bookingDate = parseISO(b.startDate);
          return isWithinInterval(bookingDate, { start: weekStart, end: weekEnd });
        } catch (error) {
          return false;
        }
      });
    }
    if (carDetailView === 'Month') {
      return allBookings.filter(b => {
        const bookingDate = parseISO(b.startDate);
        return getYear(bookingDate) === selectedYear && getMonth(bookingDate) === selectedMonth;
      });
    }
    if (carDetailView === 'Year') {
      return allBookings.filter(b => getYear(parseISO(b.startDate)) === selectedYear);
    }
    // Default to Today
    return allBookings.filter(b => {
      try {
        return isToday(parseISO(b.startDate));
      } catch (error) {
        return false;
      }
    });
  }, [allBookings, carDetailView, selectedYear, selectedMonth, selectedWeek]);


  const handleViewChange = (view: View) => {
    setCarDetailView(view);
    setCurrentDate(new Date()); // Reset date on view change
  }

  const totalBookings = filteredBookings.length;
  const requestingBookings = filteredBookings.filter(b => b.status === 'Requesting').length;
  const approvedBookings = filteredBookings.filter(b => b.status === 'Approved').length;
  const ongoingBookings = filteredBookings.filter(b => b.status === 'Ongoing').length;
  const completedBookingsCount = filteredBookings.filter(b => b.status === 'Completed').length;
  const cancelledBookings = filteredBookings.filter(b => b.status === 'Cancelled').length;

  const totalCars = vehicles.length;
  const availableCars = vehicles.filter(v => v.status === 'Available').length;
  const maintenanceCars = vehicles.filter(v => v.status === 'Maintenance').length;

  const totalDrivers = drivers.length;
  const availableDrivers = drivers.filter(d => d.status === 'Available').length;
  const onLeaveDrivers = drivers.filter(d => d.status === 'Take leave').length;
  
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
       
        <div className="mb-4 flex justify-center gap-2 rounded-lg bg-muted p-1">
            {tabItems.map((item, index) => (
                <Button 
                    key={item}
                    onClick={() => handleTabClick(index)}
                    variant={current === index ? "default" : "ghost"}
                    className={cn("w-full transition-all", current === index && "shadow-md")}
                >
                    {item}
                </Button>
            ))}
        </div>

        <Carousel setApi={setApi} className="w-full">
            <CarouselContent>
                <CarouselItem>
                    <div className="space-y-4 pt-2">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <Select value={carDetailView} onValueChange={(value) => handleViewChange(value as View)}>
                                <SelectTrigger className="w-full sm:w-48">
                                    <SelectValue placeholder="Select View" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Today">Today</SelectItem>
                                    <SelectItem value="Week">Week</SelectItem>
                                    <SelectItem value="Month">Month</SelectItem>
                                    <SelectItem value="Year">Year</SelectItem>
                                </SelectContent>
                            </Select>
                            
                            {carDetailView === 'Week' && (
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <Select value={selectedWeek.toString()} onValueChange={(val) => setSelectedWeek(parseInt(val))}>
                                        <SelectTrigger className="w-full sm:w-48">
                                            <SelectValue placeholder="Select Week" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {weeksInYear.map(week => (
                                                <SelectItem key={`${week.weekNumber}-${week.label}`} value={week.weekNumber.toString()}>{week.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Select value={selectedYear.toString()} onValueChange={(val) => setSelectedYear(parseInt(val))}>
                                        <SelectTrigger className="w-full sm:w-32">
                                            <SelectValue placeholder="Select Year" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableYears.map(year => (
                                                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {carDetailView === 'Month' && (
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <Select value={selectedMonth.toString()} onValueChange={(val) => setSelectedMonth(parseInt(val))}>
                                        <SelectTrigger className="w-full sm:w-48">
                                            <SelectValue placeholder="Select Month" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {monthNames.map((month, index) => (
                                                <SelectItem key={month} value={index.toString()}>{month}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Select value={selectedYear.toString()} onValueChange={(val) => setSelectedYear(parseInt(val))}>
                                        <SelectTrigger className="w-full sm:w-32">
                                            <SelectValue placeholder="Select Year" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableYears.map(year => (
                                                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {carDetailView === 'Year' && (
                                <div className="flex items-center gap-2">
                                    <Select value={selectedYear.toString()} onValueChange={(val) => setSelectedYear(parseInt(val))}>
                                        <SelectTrigger className="w-full sm:w-48">
                                            <SelectValue placeholder="Select Year" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableYears.map(year => (
                                                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
          
                        {isLoading ? (
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Card key={i}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-4 w-4" />
                                </CardHeader>
                                <CardContent>
                                    <Skeleton className="h-8 w-12" />
                                    <Skeleton className="h-3 w-32 mt-1" />
                                </CardContent>
                                </Card>
                            ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <StatsCard title="Total Bookings" value={totalBookings.toString()} icon={CalendarCheck} description={`Filtered by ${carDetailView}`} />
                            <StatsCard title="Active Bookings" value={(approvedBookings + ongoingBookings).toString()} icon={Activity} details={[
                                { label: 'Approved', value: approvedBookings, icon: ShieldCheck },
                                { label: 'Ongoing', value: ongoingBookings, icon: Clock },
                            ]} />
                            <StatsCard title="Fleet Status" value={totalCars.toString()} icon={Truck} details={[
                                { label: 'Available', value: availableCars, icon: CheckCircle },
                                { label: 'Maintenance', value: maintenanceCars, icon: Wrench },
                            ]} />
                            <StatsCard title="Driver Status" value={totalDrivers.toString()} icon={Users} details={[
                                { label: 'Available', value: availableDrivers, icon: UserCheck },
                                { label: 'On Leave', value: onLeaveDrivers, icon: UserX },
                            ]} />
                            </div>
                        )}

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

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-1">
                            <DriverFeedbackList drivers={drivers} feedback={feedbackData} />
                        </div>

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
                    </div>
                </CarouselItem>
                <CarouselItem>
                    <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 gap-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Fleet Utilization</CardTitle>
                                    <CardDescription>A snapshot of how many cars are currently in use.</CardDescription>
                                </CardHeader>
                                <CardContent className="flex justify-center p-4">
                                    <CarUtilizationGauge vehicles={vehicles} />
                                </CardContent>
                            </Card>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <MostBookedCarsChart bookings={allBookings} />
                            <FleetStatusByTypeChart vehicles={vehicles} />
                        </div>
                    </div>
                </CarouselItem>
                <CarouselItem>
                    <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            <div className="lg:col-span-2">
                                <DriverActivityChart bookings={allBookings} drivers={drivers} />
                            </div>
                            <TopDriversByRatingChart bookings={allBookings} drivers={drivers} />
                        </div>
                        <DriverLoadMeter drivers={drivers} bookings={weeklyBookings} />
                        <DriverBookingTrendsChart drivers={drivers} bookings={allBookings} />
                    </div>
                </CarouselItem>
            </CarouselContent>
        </Carousel>
    </div>
  );
}

    