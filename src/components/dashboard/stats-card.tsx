
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

type StatDetail = {
  label: string;
  value: number;
  icon: LucideIcon;
};

type StatsCardProps = {
  title: string;
  value: string;
  icon: LucideIcon;
  details?: StatDetail[];
  description?: string;
};

export function StatsCard({ title, value, icon: Icon, details = [], description }: StatsCardProps) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground text-accent-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
        )}
        {details.length > 0 && (
          <div className="mt-2 space-y-1 border-t pt-2">
            {details.map((detail) => (
               <div key={detail.label} className="flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <detail.icon className="h-3 w-3" />
                    <span>{detail.label}</span>
                </div>
                <span className="font-medium">{detail.value}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
