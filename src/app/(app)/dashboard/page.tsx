
"use client"

import { Car, Users, CalendarCheck, CheckCircle, XCircle, Wrench, ShieldCheck, UserCheck, UserX, Clock, ThumbsUp, Truck, Activity } from "lucide-react";
import { BookingsChart } from "@/components/dashboard/bookings-chart";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { isToday, isThisWeek, parseISO, startOfWeek, endOfWeek, eachDayOfInterval, format, isEqual, isSameDay } from "date-fns";
import type { Booking } from "@/lib/types";
import { DriverFeedbackList } from "@/components/dashboard/driver-feedback-list";
import { CarStatusChart } from "@/components/dashboard/car-status-chart";
import { MostBookedCarsChart } from "@/components/dashboard/most-booked-cars-chart";
import { BookingsOverTimeChart } from "@/components/dashboard/bookings-over-time-chart";
import { DriverActivityChart } from "@/components/dashboard/driver-activity-chart";
import { DriverLoadMeter } from "@/components/dashboard/driver-load-meter";
import { DriverBookingTrendsChart } from "@/components/dashboard/driver-booking-trends-chart";
import { FleetStatusByTypeChart } from "@/components/dashboard/fleet-status-by-type-chart";
import { CarUtilizationGauge } from "@/components/dashboard/car-utilization-gauge";
import { TopDriversByRatingChart } from "@/components/dashboard/top-drivers-by-rating-chart";

type View = 'Today' | 'Week';

export default function DashboardPage() {
  const { vehicles, drivers, bookings, loadingVehicles, loadingDrivers } = useAppContext();
  const [carDetailView, setCarDetailView] = useState<View>('Week');
  const [selectedDate, setSelectedDate] = useState<Date | 'all'>('all');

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

  const filteredBookings = useMemo(() => {
    if (carDetailView === 'Today') {
        setSelectedDate('all');
        return allBookings.filter(b => isToday(parseISO(b.startDate)));
    }
    
    // Week view
    const weekBookings = allBookings.filter(b => isThisWeek(parseISO(b.startDate), { weekStartsOn: 1 }));
    if (selectedDate === 'all') {
        return weekBookings;
    }
    return weekBookings.filter(b => isSameDay(parseISO(b.startDate), selectedDate));

  }, [allBookings, carDetailView, selectedDate]);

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
        <TabsList>
          <TabsTrigger value="carDetail">Car Detail</TabsTrigger>
          <TabsTrigger value="driverDetail">Driver Detail</TabsTrigger>
          <TabsTrigger value="destinationDetail">Graph Statistic</TabsTrigger>
        </TabsList>
        <TabsContent value="carDetail" className="space-y-4">
            <div className="flex items-center gap-2">
                <Button variant={carDetailView === 'Today' ? 'default' : 'outline'} onClick={() => setCarDetailView('Today')}>Today View</Button>
                <Button variant={carDetailView === 'Week' ? 'default' : 'outline'} onClick={() => setCarDetailView('Week')}>Week View</Button>
            </div>

            {carDetailView === 'Week' && (
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant={selectedDate === 'all' ? 'secondary' : 'outline'} size="sm" onClick={() => setSelectedDate('all')}>All Week</Button>
                    {weekDays.map(day => (
                        <Button 
                            key={day.toString()} 
                            variant={selectedDate !== 'all' && isEqual(day, selectedDate) ? 'secondary' : 'outline'} 
                            size="sm"
                            onClick={() => setSelectedDate(day)}
                        >
                            {format(day, 'EEE')}
                        </Button>
                    ))}
                </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
             <div className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-80" />
                ) : (
                    <BookingsChart bookings={allBookings} />
                )}
            </div>
             <div className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-80" />
                ) : (
                    <MostBookedCarsChart bookings={allBookings} />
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
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {isLoading ? (
                    <>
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
            <div className="pt-4">
              {isLoading ? (
                <Skeleton className="h-80" />
              ) : (
                <TopDriversByRatingChart drivers={drivers} bookings={allBookings} />
              )}
            </div>
            <div className="pt-4">
              {isLoading ? (
                <Skeleton className="h-80" />
              ) : (
                 <DriverActivityChart drivers={drivers} bookings={allBookings} />
              )}
            </div>
            <div className="pt-4">
              {isLoading ? (
                <Skeleton className="h-96" />
              ) : (
                <DriverLoadMeter drivers={drivers} bookings={weeklyBookings} />
              )}
            </div>
             <div className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-96" />
                ) : (
                    <DriverBookingTrendsChart drivers={drivers} bookings={allBookings} />
                )}
            </div>
        </TabsContent>
        <TabsContent value="destinationDetail" className="space-y-4">
             {isLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Skeleton className="h-96 lg:col-span-2" />
                </div>
            ) : (
                <div className="space-y-4">
                    {/* All charts have been moved. This tab can be repurposed or removed. */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Graph Statistics</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p>All charts have been moved to the 'Car Detail' and 'Driver Detail' tabs.</p>
                        </CardContent>
                    </Card>
                </div>
            )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
