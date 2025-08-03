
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
import type { Vehicle } from "@/lib/types";
import { useMemo } from "react";

const chartConfig = {
  Available: {
    label: "Available",
    color: "hsl(var(--chart-1))",
  },
  Booked: {
    label: "Booked",
    color: "hsl(var(--chart-4))",
  },
  Maintenance: {
    label: "Maintenance",
    color: "hsl(var(--muted-foreground))",
  },
}

type FleetStatusByTypeChartProps = {
  vehicles: Vehicle[];
}

export function FleetStatusByTypeChart({ vehicles }: FleetStatusByTypeChartProps) {

  const chartData = useMemo(() => {
    const statusByType: { [key: string]: { type: string, Available: number, Booked: number, Maintenance: number } } = {};

    vehicles.forEach(vehicle => {
        if (!statusByType[vehicle.type]) {
            statusByType[vehicle.type] = { type: vehicle.type, Available: 0, Booked: 0, Maintenance: 0 };
        }
        if (vehicle.status === 'Available') {
            statusByType[vehicle.type].Available++;
        } else if (vehicle.status === 'Maintenance') {
            statusByType[vehicle.type].Maintenance++;
        } else if (vehicle.status === 'Booked') { // This status is derived in AppContext
            statusByType[vehicle.type].Booked++;
        }
    });

    return Object.values(statusByType);
  }, [vehicles]);

  return (
    <Card className="shadow-sm lg:col-span-2">
      <CardHeader>
        <CardTitle>Fleet Status by Vehicle Type</CardTitle>
        <CardDescription>Availability comparison across different car types.</CardDescription>
      </CardHeader>
      <CardContent>
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={chartData}
                margin={{
                  top: 5,
                  right: 20,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="type"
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
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="Available" stackId="a" fill="var(--color-Available)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Booked" stackId="a" fill="var(--color-Booked)" />
                <Bar dataKey="Maintenance" stackId="a" fill="var(--color-Maintenance)" radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
         </ChartContainer>
      </CardContent>
    </Card>
  )
}
