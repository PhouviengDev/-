
"use client"

import { Bar, BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Booking } from "@/lib/types";
import { useMemo } from "react";
import { Button } from "../ui/button";
import { downloadToExcel } from "@/lib/utils";
import { FileDown } from "lucide-react";

const chartConfig = {
  bookings: {
    label: "Bookings",
    color: "hsl(var(--chart-1))",
  },
}

type CarWorkloadChartProps = {
  bookings: Booking[];
}

export function CarWorkloadChart({ bookings }: CarWorkloadChartProps) {

  const chartData = useMemo(() => {
    const carBookingCounts: { [key: string]: number } = {};

    bookings.forEach(booking => {
      if (booking.vehicle && booking.status === 'Completed') {
        carBookingCounts[booking.vehicle] = (carBookingCounts[booking.vehicle] || 0) + 1;
      }
    });

    return Object.entries(carBookingCounts)
      .map(([name, count]) => ({ name, bookings: count }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 10); // Show top 10
  }, [bookings]);

  const handleExport = () => {
    downloadToExcel(chartData, "car_workload_report");
  }

  return (
    <Card className="shadow-sm h-full flex flex-col">
      <CardHeader>
        <CardTitle>ຈຳນວນການຈອງລົດແຕ່ລະຄັນ</CardTitle>
        <CardDescription>ທ໋ອບ 10 ຄັນທີ່ນິຍົມໃຊ້ຫຼາຍທີ່ສຸດ</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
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
                  <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0.4}/>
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
              <Bar dataKey="bookings" radius={[4, 4, 0, 0]} fill="url(#colorBookings)" />
            </BarChart>
         </ChartContainer>
      </CardContent>
      <CardFooter className="border-t pt-4">
        <Button size="sm" variant="outline" onClick={handleExport} disabled={chartData.length === 0}>
            <FileDown className="mr-2 h-4 w-4" />
            Download Report
        </Button>
      </CardFooter>
    </Card>
  )
}
