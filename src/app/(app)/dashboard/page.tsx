
"use client"

import { Car, Users, CalendarCheck, CheckCircle, XCircle, Wrench, ShieldCheck, UserCheck, UserX, Clock, ThumbsUp, Truck, Activity } from "lucide-react";
import { BookingsChart } from "@/components/dashboard/bookings-chart";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo, useEffect } from "react";
import { isToday, isThisWeek, isThisMonth, isThisYear, parseISO, startOfWeek, endOfWeek, eachDayOfInterval, format, isEqual, isSameDay } from "date-fns";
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

type View = 'Today' | 'Week' | 'Month' | 'Year';

export default function DashboardPage() {
  const { vehicles, drivers, bookings, loadingVehicles, loadingDrivers } = useAppContext();
  const [carDetailView, setCarDetailView] = useState<View>('Today');
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());

  const weekDays = eachDayOfInterval({
    start: startOfWeek(new Date(), { weekStartsOn: 1 }),
    end: endOfWeek(new Date(), { weekStartsOn: 1 })
  });

  const allBookings = useMemo(() => [
    ...bookings.requesting,
    ...bookings.approved,
    ...bookings.ongoing,
    ...bookings.completed,
  ], [bookings]);

  useEffect(() => {
    if (carDetailView !== 'Week') {
        setSelectedDate(new Date());
    } else {
        setSelectedDate(null); // Default to all week
    }
  }, [carDetailView]);

  const filteredBookings = useMemo(() => {
    if (carDetailView === 'Today') {
        return allBookings.filter(b => isToday(parseISO(b.startDate)));
    }
    if (carDetailView === 'Month') {
        return allBookings.filter(b => isThisMonth(parseISO(b.startDate)));
    }
    if (carDetailView === 'Year') {
        return allBookings.filter(b => isThisYear(parseISO(b.startDate)));
    }
    
    // Week view
    const weekBookings = allBookings.filter(b => isThisWeek(parseISO(b.startDate), { weekStartsOn: 1 }));
    if (selectedDate === null) {
        return weekBookings;
    }
    return weekBookings.filter(b => isSameDay(parseISO(b.startDate), selectedDate));

  }, [allBookings, carDetailView, selectedDate]);
  
  const handleViewChange = (view: View) => {
    setCarDetailView(view);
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
    const completedWithFeedback = bookings.completed.filter(b => b.status === 'Completed' && b.rating);
    return completedWithFeedback;
  }, [bookings.completed]);

  const weeklyBookings = useMemo(() => {
    return allBookings.filter(b => isThisWeek(parseISO(b.startDate), { weekStartsOn: 1 }));
  }, [allBookings]);

  return (
    <div className="space-y-6">
       <div>
        <h1 className="font-headline text-3xl md:text-4xl">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Get a real-time overview of your vehicle booking system.
        </p>
      </div>

      <Tabs defaultValue="carDetail" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="carDetail">Car Detail</TabsTrigger>
          <TabsTrigger value="driverDetail">Driver Detail</TabsTrigger>
        </TabsList>
        <TabsContent value="carDetail" className="space-y-4">
            <div className="flex items-center gap-2">
                <Button variant={carDetailView === 'Today' ? 'default' : 'outline'} onClick={() => handleViewChange('Today')}>Today</Button>
                <Button variant={carDetailView === 'Week' ? 'default' : 'outline'} onClick={() => handleViewChange('Week')}>Week</Button>
                <Button variant={carDetailView === 'Month' ? 'default' : 'outline'} onClick={() => handleViewChange('Month')}>Month</Button>
                <Button variant={carDetailView === 'Year' ? 'default' : 'outline'} onClick={() => handleViewChange('Year')}>Year</Button>
            </div>

            {carDetailView === 'Week' && (
                <div className="flex flex-wrap items-center gap-2">
                    <Button 
                        variant={selectedDate === null ? 'secondary' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedDate(null)}
                    >
                        All Week
                    </Button>
                    {weekDays.map(day => (
                        <Button 
                            key={day.toString()} 
                            variant={selectedDate && isEqual(day, selectedDate) ? 'secondary' : 'outline'} 
                            size="sm"
                            className="h-8 w-8 p-0 text-xs"
                            onClick={() => setSelectedDate(day)}
                        >
                            {format(day, 'd')}
                        </Button>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {isLoading ? (
                <>
                  <Skeleton className="h-32" />
                  <Skeleton className="h-32" />
                  <Skeleton className="h-32" />
                  <Skeleton className="h-32" />
                </>
              ) : (
                <>
                  <StatsCard 
                    title="Booking Status" 
                    value={totalBookings.toString()} 
                    icon={CalendarCheck}
                    details={[
                      { label: 'Requesting', value: requestingBookings, icon: Clock },
                      { label: 'Approved', value: approvedBookings, icon: ThumbsUp },
                      { label: 'Ongoing', value: ongoingBookings, icon: Truck },
                      { label: 'Completed', value: completedBookings, icon: CheckCircle },
                      { label: 'Cancelled', value: cancelledBookings, icon: XCircle },
                    ]}
                  />
                  <StatsCard 
                    title="Vehicle Status" 
                    value={totalCars.toString()} 
                    icon={Car} 
                    details={[
                      { label: 'Available', value: availableCars, icon: ShieldCheck },
                      { label: 'Maintenance', value: maintenanceCars, icon: Wrench },
                    ]}
                  />
                  <CarUtilizationGauge vehicles={vehicles} />
                  <CarStatusChart vehicles={vehicles} bookings={bookings} />
                </>
              )}
            </div>
             <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-2">
                {isLoading ? (
                    <>
                        <Skeleton className="h-80" />
                        <Skeleton className="h-80" />
                    </>
                ) : (
                    <>
                        <BookingsChart bookings={allBookings} />
                        <MostBookedCarsChart bookings={allBookings} />
                    </>
                )}
            </div>
            <div className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-80" />
                ) : (
                    <FleetStatusByTypeChart vehicles={vehicles} />
                )}
            </div>
        </TabsContent>
        <TabsContent value="driverDetail" className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {isLoading ? (
                    <>
                        <Skeleton className="h-32" />
                        <Skeleton className="h-32" />
                        <Skeleton className="h-32" />
                    </>
                ) : (
                    <>
                        <StatsCard 
                            title="Driver Availability" 
                            value={totalDrivers.toString()} 
                            icon={Users} 
                            details={[
                                { label: 'Available', value: availableDrivers, icon: UserCheck },
                                { label: 'On Leave', value: onLeaveDrivers, icon: UserX },
                            ]}
                        />
                         <StatsCard 
                            title="Driver Status" 
                            value={activeDriverCount.toString()} 
                            icon={Activity}
                            details={[
                                { label: 'Approved', value: driversWithApproved, icon: ThumbsUp },
                                { label: 'Ongoing', value: driversWithOngoing, icon: Truck },
                                { label: 'Completed', value: driversWithCompleted, icon: CheckCircle },
                            ]}
                        />
                    </>
                )}
            </div>
             <div className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-80" />
                ) : (
                    <DriverFeedbackList drivers={drivers} feedback={feedbackData} />
                )}
            </div>
            <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-2">
              {isLoading ? (
                <>
                    <Skeleton className="h-80" />
                    <Skeleton className="h-80" />
                </>
              ) : (
                <>
                    <TopDriversByRatingChart drivers={drivers} bookings={allBookings} />
                    <DriverActivityChart drivers={drivers} bookings={allBookings} />
                </>
              )}
            </div>
             <div className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-96" />
                ) : (
                    <DriverBookingTrendsChart drivers={drivers} bookings={allBookings} />
                )}
            </div>
             <div className="pt-4">
              {isLoading ? (
                <Skeleton className="h-96" />
              ) : (
                <DriverLoadMeter drivers={drivers} bookings={weeklyBookings} />
              )}
            </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
