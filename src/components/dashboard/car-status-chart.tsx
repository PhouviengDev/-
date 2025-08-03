
"use client"

import { useMemo } from "react";
import { Pie, PieChart, Cell } from "recharts"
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
  ChartLegendContent
} from "@/components/ui/chart";
import type { Vehicle, Booking } from "@/lib/types";
import { Label } from "../ui/label";

const chartConfig = {
  Available: { label: "Available", color: "hsl(var(--chart-1))" },
  Requesting: { label: "Requesting", color: "hsl(var(--chart-4))" },
  Approved: { label: "Approved", color: "hsl(var(--chart-2))" },
  Ongoing: { label: "Ongoing", color: "hsl(var(--chart-5))" },
  "Under Maintenance": { label: "Maintenance", color: "hsl(var(--destructive))" },
};

type CarStatusChartProps = {
  vehicles: Vehicle[];
  bookings: {
    requesting: Booking[];
    approved: Booking[];
    ongoing: Booking[];
    completed: Booking[];
  };
}

export function CarStatusChart({ vehicles, bookings }: CarStatusChartProps) {

  const chartData = useMemo(() => {
    const availableCount = vehicles.filter(v => v.status === 'Available').length;
    const maintenanceCount = vehicles.filter(v => v.status === 'Maintenance').length;
    
    return [
      { name: "Available", value: availableCount, fill: "var(--color-Available)" },
      { name: "Requesting", value: bookings.requesting.length, fill: "var(--color-Requesting)" },
      { name: "Approved", value: bookings.approved.length, fill: "var(--color-Approved)" },
      { name: "Ongoing", value: bookings.ongoing.length, fill: "var(--color-Ongoing)" },
      { name: "Under Maintenance", value: maintenanceCount, fill: "var(--color-Under Maintenance)" },
    ].filter(item => item.value > 0);
  }, [vehicles, bookings]);

  const totalVehicles = vehicles.length;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Car Status Distribution</CardTitle>
        <CardDescription>A breakdown of the current status of all vehicles in the fleet.</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[300px]"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius={50}
              outerRadius={80}
              strokeWidth={5}
              labelLine={false}
              label={({ cx, cy, midAngle, innerRadius, outerRadius, value, index }) => {
                const RADIAN = Math.PI / 180;
                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                const y = cy + radius * Math.sin(-midAngle * RADIAN);

                return (
                  <text
                    x={x}
                    y={y}
                    fill="white"
                    textAnchor={x > cx ? 'start' : 'end'}
                    dominantBaseline="central"
                    className="text-xs font-bold"
                  >
                    {value}
                  </text>
                );
              }}
            >
              {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
             <ChartLegend
                content={<ChartLegendContent nameKey="name" />}
                className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
            />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
