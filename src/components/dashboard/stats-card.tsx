
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { LucideIcon } from "lucide-react";

type StatDetail = {
  label: string;
  value: number;
  icon: LucideIcon;
  subItems?: string[];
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
      <CardHeader>
        <CardTitle className="text-base font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
            </div>
            <div className="flex-1">
                <p className="text-3xl font-bold">{value}</p>
                {description && (
                    <p className="text-xs text-muted-foreground">{description}</p>
                )}
            </div>
        </div>
        {details.length > 0 && (
          <div className="mt-4 space-y-2 border-t pt-2">
            {details.map((detail) => (
              <div key={detail.label}>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                        <detail.icon className="h-3.5 w-3.5" />
                        <span>{detail.label}</span>
                    </div>
                    <span className="font-semibold text-base">{detail.value}</span>
                </div>
                {detail.subItems && detail.subItems.length > 0 && (
                  <ScrollArea className="h-20 mt-1 pl-5">
                    <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1">
                        {detail.subItems.map((item, index) => (
                            <li key={index}>{item}</li>
                        ))}
                    </ul>
                  </ScrollArea>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

    
