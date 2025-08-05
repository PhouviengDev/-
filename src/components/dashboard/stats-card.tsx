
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
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
            </div>
            <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">{title}</p>
                <p className="text-3xl font-bold">{value}</p>
                {description && (
                    <p className="text-xs text-muted-foreground">{description}</p>
                )}
            </div>
        </div>
        {details.length > 0 && (
          <div className="mt-4 space-y-2 border-t pt-2">
            {details.map((detail) => (
               <div key={detail.label} className="flex items-center justify-between text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <detail.icon className="h-3.5 w-3.5" />
                    <span>{detail.label}</span>
                </div>
                <span className="font-semibold text-base">{detail.value}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
