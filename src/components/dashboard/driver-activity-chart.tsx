
"use client"

import { Bar, BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import type { Booking, Driver } from "@/lib/types";
import { useMemo } from "react";

const chartConfig = {
  Ongoing: {
    label: "Ongoing",
    color: "hsl(var(--chart-5))",
  },
  Completed: {
    label: "Completed",
    color: "hsl(var(--chart-1))",
  },
}

type DriverActivityChartProps = {
  bookings: Booking[];
  drivers: Driver[];
}

export function DriverActivityChart({ bookings, drivers }: DriverActivityChartProps) {

  const chartData = useMemo(() => {
    const driverActivity: { [key: string]: { name: string, Ongoing: number, Completed: number } } = {};

    drivers.forEach(driver => {
        driverActivity[driver.name] = { name: driver.name, Ongoing: 0, Completed: 0 };
    });

    bookings.forEach(booking => {
      if (driverActivity[booking.driver]) {
        if (booking.status === 'Ongoing') {
            driverActivity[booking.driver].Ongoing++;
        } else if (booking.status === 'Completed') {
            driverActivity[booking.driver].Completed++;
        }
      }
    });

    return Object.values(driverActivity)
      .filter(d => d.Ongoing > 0 || d.Completed > 0)
      .sort((a, b) => (b.Completed + b.Ongoing) - (a.Completed + a.Ongoing));
  }, [bookings, drivers]);

  return (
    <Card className="shadow-sm lg:col-span-2">
      <CardHeader>
        <CardTitle>Driver Activity</CardTitle>
        <CardDescription>Number of ongoing and completed bookings per driver.</CardDescription>
      </CardHeader>
      <CardContent>
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                layout="vertical"
                data={chartData}
                stackOffset="expand"
                margin={{
                  top: 5,
                  right: 20,
                  left: 20,
                  bottom: 5,
                }}
              >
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
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="Ongoing" stackId="a" fill="var(--color-Ongoing)" radius={[0, 4, 4, 0]} />
                <Bar dataKey="Completed" stackId="a" fill="var(--color-Completed)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
         </ChartContainer>
      </CardContent>
    </Card>
  )
}
