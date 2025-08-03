
"use client"

import { Bar, BarChart, XAxis, YAxis } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Booking } from "@/lib/types";
import { useMemo } from "react";

const chartConfig = {
  total: {
    label: "Bookings",
    color: "hsl(var(--primary))",
  },
}

type BookingsChartProps = {
  bookings: Booking[];
}

export function BookingsChart({ bookings }: BookingsChartProps) {

  const chartData = useMemo(() => {
    const monthlyBookings: { [key: string]: number } = {
      "Jan": 0, "Feb": 0, "Mar": 0, "Apr": 0, "May": 0, "Jun": 0,
      "Jul": 0, "Aug": 0, "Sep": 0, "Oct": 0, "Nov": 0, "Dec": 0,
    };

    bookings.forEach(booking => {
        try {
            const date = new Date(booking.startDate);
            const month = date.toLocaleString('default', { month: 'short' });
            if (monthlyBookings.hasOwnProperty(month)) {
                monthlyBookings[month]++;
            }
        } catch (e) {
            console.error("Invalid date for booking", booking);
        }
    });

    return Object.entries(monthlyBookings).map(([month, total]) => ({ month, total }));
  }, [bookings]);

  return (
    <Card className="col-span-1 shadow-sm lg:col-span-2">
      <CardHeader>
        <CardTitle>Booking Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
          <BarChart accessibilityLayer data={chartData}>
            <XAxis
              dataKey="month"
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
              tickFormatter={(value) => `${value}`}
            />
            <ChartTooltip
              cursor={{ fill: 'hsla(var(--accent) / 0.2)' }}
              content={<ChartTooltipContent />}
            />
            <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
