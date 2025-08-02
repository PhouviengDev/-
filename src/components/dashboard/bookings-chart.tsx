"use client"

import { Bar, BarChart, XAxis, YAxis } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

const chartData = [
  { month: "Jan", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Feb", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Mar", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Apr", total: Math.floor(Math.random() * 50) + 10 },
  { month: "May", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Jun", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Jul", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Aug", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Sep", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Oct", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Nov", total: Math.floor(Math.random() * 50) + 10 },
  { month: "Dec", total: Math.floor(Math.random() * 50) + 10 },
]

const chartConfig = {
  total: {
    label: "Bookings",
    color: "hsl(var(--primary))",
  },
}

export function BookingsChart() {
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
