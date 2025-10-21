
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
import type { Booking, Vehicle } from "@/lib/types";
import { useMemo } from "react";

const chartConfig = {
  distance: {
    label: "Distance (km)",
    color: "hsl(var(--chart-5))",
  },
}

type VehicleDistanceChartProps = {
  bookings: Booking[];
  vehicles: Vehicle[];
}

export function VehicleDistanceChart({ bookings, vehicles }: VehicleDistanceChartProps) {

  const chartData = useMemo(() => {
    const vehicleDistances: { [key: string]: number } = {};
    vehicles.forEach(vehicle => {
        vehicleDistances[vehicle.name] = 0;
    });

    bookings.forEach(booking => {
      if (
        booking.vehicleId && 
        booking.status === 'Completed' &&
        booking.startKilometers !== undefined &&
        booking.endKilometers !== undefined
      ) {
        const vehicleName = vehicles.find(v => v.id === booking.vehicleId)?.name;
        if (vehicleName && vehicleDistances.hasOwnProperty(vehicleName)) {
            const distance = booking.endKilometers - booking.startKilometers;
            if(distance > 0) {
                vehicleDistances[vehicleName] += distance;
            }
        }
      }
    });

    return Object.entries(vehicleDistances)
      .map(([name, distance]) => ({ name, distance: Math.round(distance) }))
      .filter(item => item.distance > 0)
      .sort((a, b) => b.distance - a.distance);
  }, [bookings, vehicles]);

  return (
    <Card className="shadow-sm h-full flex flex-col">
      <CardHeader>
        <CardTitle>ໄລຍະທາງທັງໝົດຂອງລົດ</CardTitle>
        <CardDescription>ໄລຍະທາງທີ່ເດີນທາງຂອງລົດແຕ່ລະຄັນ (km)</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{
                top: 5,
                right: 20,
                left: 10,
                bottom: 5,
              }}
            >
              <defs>
                  <linearGradient id="colorVehicleDistance" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="5%" stopColor="hsl(var(--chart-5))" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="hsl(var(--chart-5))" stopOpacity={0.4}/>
                  </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <YAxis 
                  dataKey="name"
                  type="category"
                  stroke="#888888" 
                  fontSize={12} 
                  tickLine={false}
                  axisLine={false}
                  width={80}
                  interval={0}
              />
              <XAxis
                type="number"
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
              <Bar dataKey="distance" radius={[0, 4, 4, 0]} fill="url(#colorVehicleDistance)" />
            </BarChart>
         </ChartContainer>
      </CardContent>
    </Card>
  )
}

    