
"use client"

import { Bar, BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Booking, Driver } from "@/lib/types";
import { useMemo } from "react";

const chartConfig = {
  trips: {
    label: "Trips",
    color: "hsl(var(--chart-2))",
  },
}

type DriverWorkloadChartProps = {
  bookings: Booking[];
  drivers: Driver[];
}

export function DriverWorkloadChart({ bookings, drivers }: DriverWorkloadChartProps) {

  const chartData = useMemo(() => {
    const driverBookingCounts: { [key: string]: number } = {};
    drivers.forEach(driver => {
        driverBookingCounts[driver.name] = 0;
    });

    bookings.forEach(booking => {
      if (booking.driver && booking.driver !== "Auto-assign" && (booking.status === 'Completed' || booking.status === 'Ongoing' || booking.status === 'Approved')) {
        if (driverBookingCounts.hasOwnProperty(booking.driver)) {
            driverBookingCounts[booking.driver]++;
        }
      }
    });

    return Object.entries(driverBookingCounts)
      .map(([name, count]) => ({ name, trips: count }))
      .sort((a, b) => b.trips - a.trips);
  }, [bookings, drivers]);

  return (
    <Card className="shadow-sm h-full">
      <CardHeader>
        <CardTitle>Driver Workload</CardTitle>
        <CardDescription>Number of trips assigned per driver.</CardDescription>
      </CardHeader>
      <CardContent>
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={chartData}
                margin={{
                  top: 5,
                  right: 20,
                  left: -10,
                  bottom: 5,
                }}
              >
                <defs>
                    <linearGradient id="colorTrips" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.4}/>
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis 
                    dataKey="name"
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false}
                    axisLine={false}
                />
                <YAxis
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <ChartTooltip
                  cursor={{ fill: 'hsla(var(--accent) / 0.2)' }}
                  content={<ChartTooltipContent />}
                />
                <Bar dataKey="trips" radius={[4, 4, 0, 0]} fill="url(#colorTrips)" />
              </BarChart>
            </ResponsiveContainer>
         </ChartContainer>
      </CardContent>
    </Card>
  )
}
