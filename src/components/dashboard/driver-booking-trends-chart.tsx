
"use client"

import { useState, useMemo } from "react";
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
} from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Booking, Driver } from "@/lib/types";
import { eachDayOfInterval, subDays, format, isSameDay, parseISO } from "date-fns";

const chartConfig = {
  bookings: { label: "Bookings", color: "hsl(var(--chart-1))" },
}

type DriverBookingTrendsChartProps = {
  bookings: Booking[];
  drivers: Driver[];
}

export function DriverBookingTrendsChart({ bookings, drivers }: DriverBookingTrendsChartProps) {
  const [selectedDriverId, setSelectedDriverId] = useState<string | 'all'>(drivers.length > 0 ? drivers[0].id : 'all');
  const [timeRange, setTimeRange] = useState<'7d' | '30d'>('30d');

  const chartData = useMemo(() => {
    const days = timeRange === '7d' ? 7 : 30;
    const endDate = new Date();
    const startDate = subDays(endDate, days - 1);

    const dateRange = eachDayOfInterval({ start: startDate, end: endDate });

    const dailyData = dateRange.map(date => ({
        date: format(date, 'MMM d'),
        bookings: 0,
    }));
    
    const filteredBookings = bookings.filter(booking => {
        if (selectedDriverId !== 'all') {
            const driver = drivers.find(d => d.id === selectedDriverId);
            if (!driver || driver.name !== booking.driver) {
                return false;
            }
        }
        try {
            const bookingDate = parseISO(booking.startDate);
            return isSameDay(bookingDate, startDate) || (bookingDate > startDate && bookingDate <= endDate);
        } catch (e) {
            return false;
        }
    });

    filteredBookings.forEach(booking => {
        const bookingDate = parseISO(booking.startDate);
        const formattedDate = format(bookingDate, 'MMM d');
        const dayData = dailyData.find(d => d.date === formattedDate);
        if (dayData) {
            dayData.bookings++;
        }
    });

    return dailyData;
  }, [bookings, drivers, selectedDriverId, timeRange]);
  
  const selectedDriverName = selectedDriverId === 'all' 
    ? 'All Drivers' 
    : drivers.find(d => d.id === selectedDriverId)?.name || 'Select Driver';


  return (
    <Card className="shadow-sm lg:col-span-2">
      <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
            <CardTitle>Driver Booking Trends</CardTitle>
            <CardDescription>{selectedDriverName} - Last {timeRange === '7d' ? '7' : '30'} Days</CardDescription>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <Select value={selectedDriverId} onValueChange={setSelectedDriverId}>
                <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Select Driver" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Drivers</SelectItem>
                    {drivers.map(driver => (
                        <SelectItem key={driver.id} value={driver.id}>{driver.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select value={timeRange} onValueChange={(value) => setTimeRange(value as '7d' | '30d')}>
                 <SelectTrigger className="w-full md:w-32">
                    <SelectValue placeholder="Select Range" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="7d">Last 7 Days</SelectItem>
                    <SelectItem value="30d">Last 30 Days</SelectItem>
                </SelectContent>
            </Select>
        </div>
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
                        <linearGradient id="colorBookingsTrend" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-bookings)" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="var(--color-bookings)" stopOpacity={0.1}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                        dataKey="date"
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
                        tickFormatter={(value) => `${value}`}
                    />
                    <ChartTooltip cursor={{ fill: 'hsla(var(--accent) / 0.2)' }} content={<ChartTooltipContent />} />
                    <Area type="monotone" dataKey="bookings" stroke="var(--color-bookings)" fill="url(#colorBookingsTrend)" />
                </AreaChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
