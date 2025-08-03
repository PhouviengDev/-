
"use client"

import { Car, Users, CalendarCheck } from "lucide-react";
import { BookingsChart } from "@/components/dashboard/bookings-chart";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { vehicles, availableDrivers, bookings, loadingVehicles, loadingDrivers } = useAppContext();

  const totalBookings = bookings.requesting.length + bookings.approved.length + bookings.ongoing.length + bookings.completed.length;
  const availableCars = vehicles.filter(v => v.status === 'Available').length;
  const activeDrivers = availableDrivers.length;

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
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : (
          <>
            <StatsCard title="Total Bookings" value={totalBookings.toString()} icon={CalendarCheck} />
            <StatsCard title="Available Cars" value={availableCars.toString()} icon={Car} />
            <StatsCard title="Active Drivers" value={activeDrivers.toString()} icon={Users} />
          </>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
         {isLoading ? <Skeleton className="h-80 lg:col-span-2" /> : <BookingsChart bookings={allBookings} />}
         {/* Other charts can be added here */}
      </div>
    </div>
  );
}
