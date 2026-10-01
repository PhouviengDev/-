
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
import type { Driver } from "@/lib/types";

const GAUGE_COLORS = ["hsl(var(--chart-2))", "hsl(var(--chart-1))"]; // In Use (purple-ish), Available (green-ish)

type DriverUtilizationGaugeProps = {
  drivers: Driver[];
};

const CustomTooltip = ({ active, payload }: TooltipProps<number, string>) => {
    if (active && payload && payload.length) {
      if (payload[0].name === 'In Use') {
        const inUseDrivers = payload[0].payload.drivers;
        return (
          <div className="rounded-xl border border-white/[0.14] bg-[rgba(28,40,67,0.96)] p-2 text-foreground shadow-[0_14px_32px_rgba(0,0,0,0.38)] backdrop-blur-xl">
            <p className="font-bold text-foreground">Active Drivers:</p>
            <ul className="list-disc list-inside text-muted-foreground">
              {inUseDrivers.map((d: Driver) => <li key={d.id}>{d.name}</li>)}
            </ul>
          </div>
        );
      }
    }
  
    return null;
  };

export function DriverUtilizationGauge({ drivers }: DriverUtilizationGaugeProps) {
  const { totalDrivers, inUseDrivers, utilizationPercentage, inUseDriversList } = useMemo(() => {
    const total = drivers.length;
    if (total === 0) {
        return { totalDrivers: 0, inUseDrivers: 0, utilizationPercentage: 0, inUseDriversList: [] };
    }
    const inUseList = drivers.filter(d => d.status === 'Ongoing' || d.status === 'On trip province');
    const inUse = inUseList.length;
    const percentage = (inUse / total) * 100;
    return { totalDrivers: total, inUseDrivers: inUse, utilizationPercentage: percentage, inUseDriversList: inUseList };
  }, [drivers]);

  if (totalDrivers === 0) {
    return null;
  }

  const chartData = [
      { name: 'In Use', value: utilizationPercentage, drivers: inUseDriversList },
      { name: 'Available', value: 100 - utilizationPercentage },
  ];

  return (
    <Card className="shadow-sm h-full flex flex-col">
        <CardHeader>
            <CardTitle>ການນຳໃຊ້ໂຊເຟີ</CardTitle>
            <CardDescription>ກິດຈະກຳຂອງໂຊເຟີປັດຈຸບັນ</CardDescription>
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
                ໂຊເຟີ {inUseDrivers} ໃນ {totalDrivers} ຄົນທີ່ກຳລັງນຳໃຊ້ລົດ.
             </p>
        </CardContent>
    </Card>
  );
}
