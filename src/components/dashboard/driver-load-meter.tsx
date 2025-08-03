
"use client"

import { useMemo } from "react";
import { Pie, PieChart, Cell } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import type { Driver, Booking } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const WEEKLY_BOOKING_TARGET = 5; // e.g., 1 booking per workday
const GAUGE_COLORS = ["hsl(var(--chart-1))", "hsl(var(--muted))"];

type DriverLoadData = {
  driver: Driver;
  weeklyBookings: number;
  loadPercentage: number;
};

type DriverLoadMeterProps = {
  drivers: Driver[];
  bookings: Booking[];
};

export function DriverLoadMeter({ drivers, bookings }: DriverLoadMeterProps) {

  const driverLoadData = useMemo(() => {
    const driverActivity: { [key: string]: { driver: Driver, count: number } } = {};

    drivers.forEach(driver => {
      driverActivity[driver.id] = { driver, count: 0 };
    });

    bookings.forEach(booking => {
      const driver = drivers.find(d => d.name === booking.driver);
      if (driver && driverActivity[driver.id]) {
        driverActivity[driver.id].count++;
      }
    });

    return Object.values(driverActivity)
      .filter(d => d.count > 0)
      .map(d => ({
        driver: d.driver,
        weeklyBookings: d.count,
        loadPercentage: Math.min(100, (d.count / WEEKLY_BOOKING_TARGET) * 100),
      }))
      .sort((a, b) => b.loadPercentage - a.loadPercentage);

  }, [drivers, bookings]);

  if (driverLoadData.length === 0) {
    return null; // Don't render the card if no drivers have activity
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Driver Load Meter</CardTitle>
        <CardDescription>
          Weekly booking load for active drivers (Target: {WEEKLY_BOOKING_TARGET} bookings/week).
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {driverLoadData.map(({ driver, weeklyBookings, loadPercentage }) => (
          <Card key={driver.id} className="p-4 flex flex-col items-center justify-center text-center">
            <div className="relative h-24 w-24">
              <PieChart width={96} height={96}>
                <Pie
                  data={[{ value: loadPercentage }, { value: 100 - loadPercentage }]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={40}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  paddingAngle={0}
                >
                  <Cell fill={GAUGE_COLORS[0]} />
                  <Cell fill={GAUGE_COLORS[1]} />
                </Pie>
              </PieChart>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold">{Math.round(loadPercentage)}%</span>
              </div>
            </div>
            <Avatar className="h-12 w-12 mt-3">
                <AvatarImage src={driver.imageUrl} alt={driver.name} />
                <AvatarFallback>{driver.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <p className="mt-2 font-semibold">{driver.name}</p>
            <p className="text-sm text-muted-foreground">{weeklyBookings} booking{weeklyBookings !== 1 ? 's' : ''} this week</p>
          </Card>
        ))}
      </CardContent>
    </Card>
  );
}
