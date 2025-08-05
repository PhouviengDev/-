
"use client"

import { useMemo } from "react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Booking } from "@/lib/types";
import { format, parse } from "date-fns"

const chartConfig = {
  vehicles: {
    label: "Vehicles",
    color: "hsl(var(--chart-1))",
  },
  drivers: {
    label: "Drivers",
    color: "hsl(var(--chart-2))",
  },
}

type PeakUtilizationChartProps = {
  bookings: Booking[];
}

export function PeakUtilizationChart({ bookings }: PeakUtilizationChartProps) {

  const chartData = useMemo(() => {
    const hourlyData = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i.toString().padStart(2, '0')}:00`,
      vehicles: 0,
      drivers: 0,
    }));

    const todayString = format(new Date(), 'yyyy-MM-dd');

    bookings.forEach(booking => {
        if (booking.startDate !== todayString) return; // Only consider today's bookings
      try {
        const startHour = parse(booking.goingTime, 'HH:mm', new Date()).getHours();
        const endHour = parse(booking.comebackTime, 'HH:mm', new Date()).getHours();
        
        for (let i = startHour; i < endHour; i++) {
          if (hourlyData[i]) {
            hourlyData[i].vehicles += 1;
            hourlyData[i].drivers += 1; 
          }
        }
      } catch (e) {
        console.error("Error parsing booking times", e);
      }
    });

    return hourlyData.slice(6, 23); // Show from 6am to 10pm
  }, [bookings]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Peak Utilization Hours</CardTitle>
        <CardDescription>Vehicle and driver utilization throughout the current day.</CardDescription>
      </CardHeader>
      <CardContent>
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <defs>
                    <linearGradient id="fillVehicles" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-vehicles)" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="var(--color-vehicles)" stopOpacity={0.1} />
                    </linearGradient>
                    <linearGradient id="fillDrivers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-drivers)" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="var(--color-drivers)" stopOpacity={0.1} />
                    </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis 
                    dataKey="hour" 
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={(value) => value.slice(0, 5)}
                />
                <YAxis 
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Area
                  dataKey="vehicles"
                  type="natural"
                  fill="url(#fillVehicles)"
                  fillOpacity={0.4}
                  stroke="var(--color-vehicles)"
                  stackId="a"
                />
                <Area
                  dataKey="drivers"
                  type="natural"
                  fill="url(#fillDrivers)"
                  fillOpacity={0.4}
                  stroke="var(--color-drivers)"
                  stackId="a"
                />
              </AreaChart>
            </ResponsiveContainer>
         </ChartContainer>
      </CardContent>
    </Card>
  )
}
