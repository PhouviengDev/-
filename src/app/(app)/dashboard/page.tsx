
"use client"

import { Car, Users, CalendarCheck, CheckCircle, XCircle, Wrench, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { BookingsChart } from "@/components/dashboard/bookings-chart";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function DashboardPage() {
  const { vehicles, drivers, bookings, loadingVehicles, loadingDrivers } = useAppContext();

  const totalBookings = bookings.requesting.length + bookings.approved.length + bookings.ongoing.length + bookings.completed.length;
  const completedBookings = bookings.completed.filter(b => b.status === 'Completed').length;
  const cancelledBookings = bookings.completed.filter(b => b.status === 'Cancelled').length;

  const totalCars = vehicles.length;
  const availableCars = vehicles.filter(v => v.status === 'Available').length;
  const maintenanceCars = vehicles.filter(v => v.status === 'Maintenance').length;

  const totalDrivers = drivers.length;
  const availableDrivers = drivers.filter(d => d.status === 'Available').length;
  const onLeaveDrivers = drivers.filter(d => d.status === 'Take leave').length;

  const allBookings = [
    ...bookings.requesting,
    ...bookings.approved,
    ...bookings.ongoing,
    ...bookings.completed,
  ];

  const isLoading = loadingVehicles || loadingDrivers;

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
          <TabsTrigger value="destinationDetail">Destination Detail</TabsTrigger>
        </TabsList>
        <TabsContent value="carDetail" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {isLoading ? (
                <>
                  <Skeleton className="h-32" />
                  <Skeleton className="h-32" />
                </>
              ) : (
                <>
                  <StatsCard 
                    title="Total Bookings" 
                    value={totalBookings.toString()} 
                    icon={CalendarCheck}
                    details={[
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
                </>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4">
                {isLoading ? <Skeleton className="h-80" /> : <BookingsChart bookings={allBookings} />}
            </div>
        </TabsContent>
        <TabsContent value="driverDetail" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {isLoading ? (
                    <Skeleton className="h-32" />
                ) : (
                    <StatsCard 
                        title="Driver Status" 
                        value={totalDrivers.toString()} 
                        icon={Users} 
                        details={[
                            { label: 'Available', value: availableDrivers, icon: UserCheck },
                            { label: 'On Leave', value: onLeaveDrivers, icon: UserX },
                        ]}
                    />
                )}
            </div>
             <Card>
                <CardHeader>
                    <CardTitle>Driver Details</CardTitle>
                    <CardDescription>Overview of driver activity and availability.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Driver details will be displayed here.</p>
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="destinationDetail">
             <Card>
                <CardHeader>
                    <CardTitle>Destination Details</CardTitle>
                    <CardDescription>Analysis of booking destinations.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Destination details will be displayed here.</p>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
