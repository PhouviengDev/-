import { Bell, CheckCircle, Car } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Notification } from "@/lib/types";
import { cn } from "@/lib/utils";

const notifications: Notification[] = [
  { id: '1', title: 'Booking Approved', description: 'Your booking for the Toyota Camry has been approved.', timestamp: '2 hours ago', read: false },
  { id: '2', title: 'Driver Assigned', description: 'John Doe has been assigned as the driver for your upcoming trip.', timestamp: '1 day ago', read: false },
  { id: '3', title: 'Booking Completed', description: 'Your trip with the Honda CR-V is now complete.', timestamp: '3 days ago', read: true },
  { id: '4', title: 'New Vehicle Added', description: 'A new Volkswagen Golf is now available for booking.', timestamp: '5 days ago', read: true },
];

const getIcon = (title: string) => {
    if (title.includes('Approved')) return <CheckCircle className="h-6 w-6 text-green-500" />;
    if (title.includes('Assigned')) return <CheckCircle className="h-6 w-6 text-blue-500" />;
    if (title.includes('Vehicle')) return <Car className="h-6 w-6 text-gray-500" />;
    return <Bell className="h-6 w-6 text-gray-500" />;
}

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
            <h1 className="font-headline text-3xl md:text-4xl">Notifications</h1>
            <p className="mt-1 text-muted-foreground">
                Stay updated with your booking activities.
            </p>
        </div>
        <Button variant="outline">Mark all as read</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {notifications.map((notification) => (
              <li key={notification.id} className={cn("flex items-start gap-4 p-4 md:p-6", !notification.read && "bg-primary/5")}>
                <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-full bg-accent/50">
                    {getIcon(notification.title)}
                </div>
                <div className="flex-1">
                  <p className="font-semibold">{notification.title}</p>
                  <p className="text-sm text-muted-foreground">{notification.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{notification.timestamp}</p>
                </div>
                 {!notification.read && <div className="mt-1 h-2.5 w-2.5 rounded-full bg-primary"></div>}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
