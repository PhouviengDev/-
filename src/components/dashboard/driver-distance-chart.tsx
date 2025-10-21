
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
  distance: {
    label: "Distance (km)",
    color: "hsl(var(--chart-4))",
  },
}

type DriverDistanceChartProps = {
  bookings: Booking[];
  drivers: Driver[];
}

export function DriverDistanceChart({ bookings, drivers }: DriverDistanceChartProps) {

  const chartData = useMemo(() => {
    const driverDistances: { [key: string]: number } = {};
    drivers.forEach(driver => {
        driverDistances[driver.name] = 0;
    });

    bookings.forEach(booking => {
      if (
        booking.driver && 
        booking.driver !== "ກຳນົດໃຫ້ໂອໂຕ" && 
        booking.driver !== "ຂໍຂັບເອງ" && 
        booking.status === 'Completed' &&
        booking.startKilometers !== undefined &&
        booking.endKilometers !== undefined
      ) {
        if (driverDistances.hasOwnProperty(booking.driver)) {
            const distance = booking.endKilometers - booking.startKilometers;
            if(distance > 0) {
                driverDistances[booking.driver] += distance;
            }
        }
      }
    });

    return Object.entries(driverDistances)
      .map(([name, distance]) => ({ name, distance: Math.round(distance) }))
      .filter(item => item.distance > 0)
      .sort((a, b) => b.distance - a.distance);
  }, [bookings, drivers]);

  const handleExport = () => {
    downloadToExcel(chartData, "driver_distance_report");
  }

  return (
    <Card className="shadow-sm h-full flex flex-col">
      <CardHeader>
        <CardTitle>ໄລຍະທາງທັງໝົດຂອງໂຊເຟີ</CardTitle>
        <CardDescription>ໄລຍະທາງທີ່ເດີນທາງຂອງໂຊເຟີແຕ່ລະຄົນ (km)</CardDescription>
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
                  <linearGradient id="colorDistance" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-4))" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="hsl(var(--chart-4))" stopOpacity={0.4}/>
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
              <Bar dataKey="distance" radius={[4, 4, 0, 0]} fill="url(#colorDistance)" />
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
