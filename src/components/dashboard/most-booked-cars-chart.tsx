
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
import type { Booking } from "@/lib/types";
import { useMemo } from "react";

const chartConfig = {
  bookings: {
    label: "Bookings",
    color: "hsl(var(--chart-1))",
  },
}

type MostBookedCarsChartProps = {
  bookings: Booking[];
}

export function MostBookedCarsChart({ bookings }: MostBookedCarsChartProps) {

  const chartData = useMemo(() => {
    const carBookingCounts: { [key: string]: number } = {};

    bookings.forEach(booking => {
      if (booking.vehicle) {
        carBookingCounts[booking.vehicle] = (carBookingCounts[booking.vehicle] || 0) + 1;
      }
    });

    return Object.entries(carBookingCounts)
      .map(([name, count]) => ({ name, bookings: count }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 10); // Show top 10
  }, [bookings]);

  return (
    <Card className="shadow-sm lg:col-span-2">
      <CardHeader>
        <CardTitle>Most Frequently Booked Cars</CardTitle>
        <CardDescription>Top 10 most popular cars in the fleet.</CardDescription>
      </CardHeader>
      <CardContent>
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                layout="vertical"
                data={chartData}
                margin={{
                  top: 5,
                  right: 20,
                  left: 20,
                  bottom: 5,
                }}
              >
                <defs>
                    <linearGradient id="colorBookings" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0.4}/>
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" stroke="#888888" fontSize={12} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={100}
                  tickLine={false}
                  axisLine={false}
                  stroke="#888888"
                  fontSize={12}
                />
                <ChartTooltip
                  cursor={{ fill: 'hsla(var(--accent) / 0.2)' }}
                  content={<ChartTooltipContent />}
                />
                <Bar dataKey="bookings" radius={[0, 4, 4, 0]} fill="url(#colorBookings)" />
              </BarChart>
            </ResponsiveContainer>
         </ChartContainer>
      </CardContent>
    </Card>
  )
}
