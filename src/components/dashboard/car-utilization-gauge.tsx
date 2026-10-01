
"use client"

import { useMemo } from "react";
import { Pie, PieChart, Cell, Tooltip, TooltipProps } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import type { Vehicle } from "@/lib/types";

const GAUGE_COLORS = ["hsl(var(--destructive))", "hsl(var(--chart-1))"]; // Booked (red-ish), Available (green-ish)

type CarUtilizationGaugeProps = {
  vehicles: Vehicle[];
};

const CustomTooltip = ({ active, payload }: TooltipProps<number, string>) => {
  if (active && payload && payload.length) {
    if (payload[0].name === 'Ongoing') {
      const ongoingVehicles = payload[0].payload.vehicles;
      return (
        <div className="rounded-xl border border-white/[0.14] bg-[rgba(28,40,67,0.96)] p-2 text-foreground shadow-[0_14px_32px_rgba(0,0,0,0.38)] backdrop-blur-xl">
          <p className="font-bold text-foreground">Ongoing Vehicles:</p>
          <ul className="list-disc list-inside text-muted-foreground">
            {ongoingVehicles.map((v: Vehicle) => <li key={v.id}>{v.name}</li>)}
          </ul>
        </div>
      );
    }
  }

  return null;
};

export function CarUtilizationGauge({ vehicles }: CarUtilizationGaugeProps) {
  const { totalVehicles, ongoingVehiclesCount, utilizationPercentage, ongoingVehicleList } = useMemo(() => {
    const total = vehicles.length;
    if (total === 0) {
        return { totalVehicles: 0, ongoingVehiclesCount: 0, utilizationPercentage: 0, ongoingVehicleList: [] };
    }
    const ongoingList = vehicles.filter(v => v.bookingStatus === 'Ongoing');
    const ongoingCount = ongoingList.length;
    const percentage = (ongoingCount / total) * 100;
    return { totalVehicles: total, ongoingVehiclesCount: ongoingCount, utilizationPercentage: percentage, ongoingVehicleList: ongoingList };
  }, [vehicles]);

  if (totalVehicles === 0) {
    return null;
  }

  const chartData = [
      { name: 'Ongoing', value: utilizationPercentage, vehicles: ongoingVehicleList },
      { name: 'Other', value: 100 - utilizationPercentage },
  ];

  return (
    <Card className="shadow-sm h-full flex flex-col">
        <CardHeader>
            <CardTitle>ການນຳໃຊ້ລົດ</CardTitle>
            <CardDescription>ການນຳໃຊ້ລົດໃນປັດຈຸບັນ</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center flex-grow">
             <div className="relative h-28 w-28">
              <PieChart width={112} height={112}>
                <Tooltip content={<CustomTooltip />} />
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={50}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  paddingAngle={0}
                >
                  <Cell fill={GAUGE_COLORS[0]} />
                  <Cell fill={GAUGE_COLORS[1]} />
                </Pie>
              </PieChart>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">{Math.round(utilizationPercentage)}%</span>
              </div>
            </div>
             <p className="mt-2 text-xs text-muted-foreground text-center px-2">
                ລົດ {ongoingVehiclesCount} ໃນ {totalVehicles} ຄັນທີ່ກຳລັງເດີນທາງ.
             </p>
        </CardContent>
    </Card>
  );
}
