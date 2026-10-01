
"use client"

import { useMemo } from "react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Legend, TooltipProps } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import type { Booking, Driver, Vehicle } from "@/lib/types";
import { format, parse, getHours } from "date-fns"
import { Clock } from "lucide-react";

const chartConfig = {
  vehicles: {
    label: "ລົດ",
    color: "hsl(var(--chart-1))",
  },
  drivers: {
    label: "ໂຊເຟີ",
    color: "hsl(var(--chart-2))",
  },
}

type PeakUtilizationChartProps = {
  bookings: Booking[];
  vehicles: Vehicle[];
  drivers: Driver[];
}

const CustomTooltipContent = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-xl border border-white/[0.14] bg-[rgba(28,40,67,0.96)] p-2 text-foreground shadow-[0_14px_32px_rgba(0,0,0,0.38)] backdrop-blur-xl">
          <p className="font-bold text-foreground mb-1">{label}</p>
          {payload.map((pld, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full" style={{backgroundColor: pld.color}}></div>
                <span>{pld.name}:</span>
                <span className="font-semibold">{pld.value?.toFixed(0)}%</span>
            </div>
          ))}
        </div>
      );
    }
  
    return null;
  };

export function PeakUtilizationChart({ bookings, vehicles, drivers }: PeakUtilizationChartProps) {
    const { chartData, peakVehicleTime, peakDriverTime } = useMemo(() => {
        const hourlyData = Array.from({ length: 19 }, (_, i) => ({
          hour: i + 6,
          hourLabel: format(new Date(2023, 0, 1, i + 6), "ha"),
          activeVehicles: new Set<string>(),
          activeDrivers: new Set<string>(),
        }));
    
        const todayString = format(new Date(), 'yyyy-MM-dd');

        const activeBookingsToday = bookings.filter(b => b.startDate === todayString);

        activeBookingsToday.forEach(booking => {
          try {
            const startHour = getHours(parse(booking.goingTime, 'HH:mm', new Date()));
            const endHour = getHours(parse(booking.comebackTime, 'HH:mm', new Date()));
            
            for (let i = startHour; i < endHour; i++) {
              const dataEntry = hourlyData.find(d => d.hour === i);
              if (dataEntry) {
                dataEntry.activeVehicles.add(booking.vehicleId);
                dataEntry.activeDrivers.add(booking.driver);
              }
            }
          } catch (e) {
            console.error("Error parsing booking times", e);
          }
        });

        const totalVehicles = vehicles.length > 0 ? vehicles.length : 1;
        const totalDrivers = drivers.length > 0 ? drivers.length : 1;

        const formattedChartData = hourlyData.map(data => ({
            name: data.hourLabel,
            vehicles: (data.activeVehicles.size / totalVehicles) * 100,
            drivers: (data.activeDrivers.size / totalDrivers) * 100,
        }));
    
        let maxVehicleUtilization = 0;
        let vehiclePeak = "ບໍ່ມີຂໍ້ມູນ";
        let maxDriverUtilization = 0;
        let driverPeak = "ບໍ່ມີຂໍ້ມູນ";

        formattedChartData.forEach(data => {
            if (data.vehicles > maxVehicleUtilization) {
                maxVehicleUtilization = data.vehicles;
                vehiclePeak = data.name;
            }
            if (data.drivers > maxDriverUtilization) {
                maxDriverUtilization = data.drivers;
                driverPeak = data.name;
            }
        });

        return { chartData: formattedChartData, peakVehicleTime: vehiclePeak, peakDriverTime: driverPeak };
      }, [bookings, vehicles, drivers]);

  return (
    <Card className="h-full">
        <CardHeader>
            <CardTitle className="text-xl font-bold">ຊົ່ວໂມງທີ່ມີການນຳໃຊ້ສູງສຸດ</CardTitle>
            <CardDescription>ການວິເຄາະການເຄື່ອນໄຫວປະຈຳວັນຂອງລົດ ແລະ ໂຊເຟີ</CardDescription>
        </CardHeader>
        <CardContent className="pb-2">
            <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="fillVehicles" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-vehicles)" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="var(--color-vehicles)" stopOpacity={0.1} />
                        </linearGradient>
                        <linearGradient id="fillDrivers" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-drivers)" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="var(--color-drivers)" stopOpacity={0.1} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis 
                        dataKey="name" 
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                    />
                    <YAxis 
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value: number) => `${value}%`}
                        domain={[0, 100]}
                    />
                    <ChartTooltip content={<CustomTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Area
                        dataKey="vehicles"
                        type="natural"
                        fill="url(#fillVehicles)"
                        stroke="var(--color-vehicles)"
                        strokeWidth={2}
                        stackId="a"
                    />
                    <Area
                        dataKey="drivers"
                        type="natural"
                        fill="url(#fillDrivers)"
                        stroke="var(--color-drivers)"
                        strokeWidth={2}
                        stackId="b"
                    />
                </AreaChart>
            </ChartContainer>
        </CardContent>
        <CardFooter className="flex justify-center gap-8 pt-4">
            <div className="text-center">
                <p className="text-sm text-muted-foreground">ຈຸດສູງສຸດຂອງລົດ</p>
                <p className="text-lg font-bold text-primary">{peakVehicleTime}</p>
            </div>
            <div className="text-center">
                <p className="text-sm text-muted-foreground">ຈຸດສູງສຸດຂອງໂຊເຟີ</p>
                <p className="text-lg font-bold" style={{color: "hsl(var(--chart-2))"}}>{peakDriverTime}</p>
            </div>
        </CardFooter>
    </Card>
  )
}
