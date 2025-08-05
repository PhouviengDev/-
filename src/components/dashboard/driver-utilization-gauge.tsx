
"use client"

import { useMemo } from "react";
import { Pie, PieChart, Cell } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Driver } from "@/lib/types";

const GAUGE_COLORS = ["hsl(var(--chart-2))", "hsl(var(--chart-1))"]; // In Use (purple-ish), Available (green-ish)

type DriverUtilizationGaugeProps = {
  drivers: Driver[];
};

export function DriverUtilizationGauge({ drivers }: DriverUtilizationGaugeProps) {
  const { totalDrivers, inUseDrivers, utilizationPercentage } = useMemo(() => {
    const total = drivers.length;
    if (total === 0) {
        return { totalDrivers: 0, inUseDrivers: 0, utilizationPercentage: 0 };
    }
    const inUse = drivers.filter(d => d.status === 'Ongoing' || d.status === 'Approved').length;
    const percentage = (inUse / total) * 100;
    return { totalDrivers: total, inUseDrivers: inUse, utilizationPercentage: percentage };
  }, [drivers]);

  if (totalDrivers === 0) {
    return null;
  }

  const chartData = [
      { name: 'In Use', value: utilizationPercentage },
      { name: 'Available', value: 100 - utilizationPercentage },
  ];

  return (
    <Card className="shadow-sm h-full flex flex-col">
        <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Driver Utilization</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center flex-grow">
             <div className="relative h-28 w-28">
              <PieChart width={112} height={112}>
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
                {inUseDrivers} of {totalDrivers} drivers currently active.
             </p>
        </CardContent>
    </Card>
  );
}
