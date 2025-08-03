

"use client"

import { Car, Users, CalendarCheck, CheckCircle, XCircle, Wrench, ShieldCheck, UserCheck, UserX, Clock, ThumbsUp, Truck, Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { BookingsOverTimeChart } from "@/components/dashboard/bookings-over-time-chart";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo, useEffect } from "react";
import { isToday, isThisWeek, isThisMonth, isThisYear, parseISO, getWeek, getYear, getMonth, startOfWeek, endOfWeek, setWeek, parse, addWeeks, subWeeks, eachDayOfInterval, format, isSameDay, setYear, setMonth, isWithinInterval } from "date-fns";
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
  
  const allBookings = useMemo(() => [
    ...bookings.requesting,
    ...bookings.approved,
    ...bookings.ongoing,
    ...bookings.completed,
  ], [bookings]);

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
  const completedBookings = filteredBookings.filter(b => b.status === 'Completed').length;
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

       <Tabs defaultValue="overview">
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 h-auto sm:h-10">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="cars">Cars</TabsTrigger>
          <TabsTrigger value="drivers">Drivers</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="space-y-4 pt-4">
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
            <div className="grid grid-cols-1 gap-4">
                <Card className="col-span-1">
                     <BookingsOverTimeChart bookings={allBookings} />
                </Card>
            </div>
             <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <CarStatusChart vehicles={vehicles} bookings={bookings} />
                <DriverFeedbackList drivers={drivers} feedback={feedbackData} />
            </div>
        </TabsContent>
        <TabsContent value="cars" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                    <MostBookedCarsChart bookings={allBookings} />
                </div>
                <FleetStatusByTypeChart vehicles={vehicles} />
            </div>
             <Card>
                <CardHeader>
                    <CardTitle>Fleet Utilization</CardTitle>
                    <CardDescription>A snapshot of how many cars are currently in use.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    <CarUtilizationGauge vehicles={vehicles} />
                </CardContent>
             </Card>
        </TabsContent>
         <TabsContent value="drivers" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                    <DriverActivityChart bookings={allBookings} drivers={drivers} />
                </div>
                <TopDriversByRatingChart bookings={allBookings} drivers={drivers} />
            </div>
             <DriverLoadMeter drivers={drivers} bookings={weeklyBookings} />
             <DriverBookingTrendsChart drivers={drivers} bookings={allBookings} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
