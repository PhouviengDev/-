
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
import type { Booking, Driver } from "@/lib/types";
import { useMemo } from "react";
import { Button } from "../ui/button";
import { downloadToExcel } from "@/lib/utils";
import { FileDown } from "lucide-react";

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
      if (booking.driver && booking.driver !== "ກຳນົດໃຫ້ໂອໂຕ" && booking.driver !== "ຂໍຂັບເອງ" && (booking.status === 'Completed' || booking.status === 'Ongoing' || booking.status === 'Approved')) {
        if (driverBookingCounts.hasOwnProperty(booking.driver)) {
            driverBookingCounts[booking.driver]++;
        }
      }
    });

    return Object.entries(driverBookingCounts)
      .map(([name, count]) => ({ name, trips: count }))
      .sort((a, b) => b.trips - a.trips);
  }, [bookings, drivers]);

  const handleExport = () => {
    downloadToExcel(chartData, "driver_workload_report");
  }

  return (
    <Card className="shadow-sm h-full flex flex-col">
      <CardHeader>
        <CardTitle>ຈຳນວນການນຳໃຊ້ລົດຂອງໂຊເຟີ</CardTitle>
        <CardDescription>ຈຳນວນຖ້ຽວຂອງໂຊເຟີແຕ່ລະຄົນ</CardDescription>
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
