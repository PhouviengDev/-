"use client"

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartTooltipContent } from "@/components/ui/chart";

const data = [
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

export function BookingsChart() {
  return (
    <Card className="col-span-1 shadow-sm lg:col-span-2">
        <CardHeader>
            <CardTitle>Booking Overview</CardTitle>
        </CardHeader>
        <CardContent>
            <ResponsiveContainer width="100%" height={350}>
            <BarChart data={data}>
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
                 <Tooltip
                    cursor={{ fill: 'hsla(var(--accent) / 0.2)' }}
                    content={<ChartTooltipContent />}
                />
                <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
            </ResponsiveContainer>
        </CardContent>
    </Card>
  )
}
