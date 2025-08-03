
"use client"

import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent
} from "@/components/ui/chart";
import type { Booking } from "@/lib/types";
import { useMemo } from "react";

const chartConfig = {
  Approved: { label: "Approved", color: "hsl(var(--chart-2))" },
  Ongoing: { label: "Ongoing", color: "hsl(var(--chart-5))" },
  Completed: { label: "Completed", color: "hsl(var(--chart-1))" },
}

type BookingsOverTimeChartProps = {
  bookings: Booking[];
}

export function BookingsOverTimeChart({ bookings }: BookingsOverTimeChartProps) {

  const chartData = useMemo(() => {
    const monthlyData: { [key: string]: { month: string, Approved: number, Ongoing: number, Completed: number } } = {};

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    monthNames.forEach(month => {
        monthlyData[month] = { month, Approved: 0, Ongoing: 0, Completed: 0 };
    });

    bookings.forEach(booking => {
      try {
        if (booking.status === 'Approved' || booking.status === 'Ongoing' || booking.status === 'Completed') {
            const date = new Date(booking.startDate);
            const month = date.toLocaleString('default', { month: 'short' });
            if (monthlyData[month]) {
                monthlyData[month][booking.status]++;
            }
        }
      } catch (e) {
        console.error("Invalid date for booking", booking);
      }
    });

    return Object.values(monthlyData);
  }, [bookings]);

  return (
    <Card className="shadow-sm lg:col-span-2">
      <CardHeader>
        <CardTitle>Bookings Over Time</CardTitle>
        <CardDescription>Monthly booking volume by status.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height={300}>
                <AreaChart
                    data={chartData}
                    margin={{
                        top: 10,
                        right: 30,
                        left: 0,
                        bottom: 0,
                    }}
                >
                    <defs>
                        <linearGradient id="colorApproved" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-Approved)" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="var(--color-Approved)" stopOpacity={0.1}/>
                        </linearGradient>
                         <linearGradient id="colorOngoing" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-Ongoing)" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="var(--color-Ongoing)" stopOpacity={0.1}/>
                        </linearGradient>
                        <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-Completed)" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="var(--color-Completed)" stopOpacity={0.1}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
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
                    <ChartTooltip cursor={{ fill: 'hsla(var(--accent) / 0.2)' }} content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Area type="monotone" dataKey="Completed" stackId="1" stroke="var(--color-Completed)" fill="url(#colorCompleted)" />
                    <Area type="monotone" dataKey="Ongoing" stackId="1" stroke="var(--color-Ongoing)" fill="url(#colorOngoing)" />
                    <Area type="monotone" dataKey="Approved" stackId="1" stroke="var(--color-Approved)" fill="url(#colorApproved)" />
                </AreaChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
