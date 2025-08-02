import { Car, Users, CalendarCheck } from "lucide-react";
import { BookingsChart } from "@/components/dashboard/bookings-chart";
import { StatsCard } from "@/components/dashboard/stats-card";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
       <div>
        <h1 className="font-headline text-3xl md:text-4xl">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Get a real-time overview of your vehicle booking system.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatsCard title="Total Bookings" value="1,234" icon={CalendarCheck} />
        <StatsCard title="Available Cars" value="12" icon={Car} />
        <StatsCard title="Active Drivers" value="8" icon={Users} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
         <BookingsChart />
         {/* Other charts can be added here */}
      </div>
    </div>
  );
}
