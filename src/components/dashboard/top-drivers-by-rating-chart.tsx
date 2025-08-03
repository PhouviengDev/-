
"use client"

import { Bar, BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LabelList } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Booking, Driver } from "@/lib/types";
import { useMemo } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

const chartConfig = {
  rating: {
    label: "Average Rating",
    color: "hsl(var(--chart-4))",
  },
}

type TopDriversByRatingChartProps = {
  bookings: Booking[];
  drivers: Driver[];
}

export function TopDriversByRatingChart({ bookings, drivers }: TopDriversByRatingChartProps) {

  const chartData = useMemo(() => {
    const driverRatings: { [key: string]: { totalRating: number, count: number } } = {};

    bookings.forEach(booking => {
      if (booking.rating && booking.driver) {
        if (!driverRatings[booking.driver]) {
            driverRatings[booking.driver] = { totalRating: 0, count: 0 };
        }
        driverRatings[booking.driver].totalRating += booking.rating;
        driverRatings[booking.driver].count++;
      }
    });

    return Object.entries(driverRatings)
      .map(([name, data]) => {
        const driverInfo = drivers.find(d => d.name === name);
        return {
          name,
          averageRating: data.count > 0 ? parseFloat((data.totalRating / data.count).toFixed(2)) : 0,
          imageUrl: driverInfo?.imageUrl,
          initial: name.charAt(0),
        }
      })
      .sort((a, b) => b.averageRating - a.averageRating)
      .slice(0, 10); // Show top 10
  }, [bookings, drivers]);

  if (chartData.length === 0) {
    return null;
  }
  
  const CustomizedYAxisTick = (props: any) => {
    const { x, y, payload } = props;
    const driver = chartData.find(d => d.name === payload.value);

    return (
      <g transform={`translate(${x - 110},${y})`}>
        <foreignObject x={0} y={-15} width="100" height="30">
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={driver?.imageUrl} alt={driver?.name} />
              <AvatarFallback>{driver?.initial}</AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground font-medium truncate">{driver?.name}</span>
          </div>
        </foreignObject>
      </g>
    );
  }

  return (
    <Card className="shadow-sm lg:col-span-2">
      <CardHeader>
        <CardTitle>Top Drivers by Rating</CardTitle>
        <CardDescription>Average user rating for the best-performing drivers.</CardDescription>
      </CardHeader>
      <CardContent>
         <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                layout="vertical"
                data={chartData}
                margin={{
                  top: 5,
                  right: 40,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 5]} stroke="#888888" fontSize={12} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={100}
                  tickLine={false}
                  axisLine={false}
                  tick={<CustomizedYAxisTick />}
                />
                <ChartTooltip
                  cursor={{ fill: 'hsla(var(--accent) / 0.2)' }}
                  content={<ChartTooltipContent />}
                />
                <Bar dataKey="averageRating" fill="var(--color-rating)" radius={[0, 4, 4, 0]}>
                    <LabelList 
                        dataKey="averageRating" 
                        position="right" 
                        offset={10}
                        className="fill-foreground font-semibold text-sm"
                        formatter={(value: number) => value.toFixed(1)}
                    />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
         </ChartContainer>
      </CardContent>
    </Card>
  )
}

    