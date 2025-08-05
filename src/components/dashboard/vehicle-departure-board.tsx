
"use client"

import type { Booking, Vehicle, Driver } from "@/lib/types";
import { useMemo, useState, useEffect } from "react";
import { format, parseISO, differenceInMinutes, isBefore, isAfter, parse } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PlaneTakeoff, Clock, Car, User, ArrowRight, CheckCircle, AlertTriangle, ShieldCheck } from "lucide-react";

type DepartureStatus = "In Use" | "In Use Soon" | "Departing Now";

const getStatus = (booking: Booking): DepartureStatus | "Approved" => {
    const now = new Date();
    try {
        const startTime = parse(booking.goingTime, 'HH:mm', new Date());
        const endTime = parse(booking.comebackTime, 'HH:mm', new Date());

        if (isAfter(now, endTime)) return "In Use";
        if (isBefore(now, startTime)) {
            const diff = differenceInMinutes(startTime, now);
            if (diff <= 15) return "Departing Now";
            return "In Use Soon";
        }
        return "In Use";
    } catch {
        return "Approved";
    }
};

const StatusBadge = ({ status }: { status: DepartureStatus | "Approved" | "Ongoing" }) => {
    const statusStyles: Record<typeof status, string> = {
        "In Use": "bg-green-100 text-green-800 border-green-300",
        "In Use Soon": "bg-yellow-100 text-yellow-800 border-yellow-300",
        "Departing Now": "bg-red-100 text-red-800 border-red-300 animate-pulse",
        "Approved": "bg-blue-100 text-blue-800 border-blue-300",
        "Ongoing": "bg-green-100 text-green-800 border-green-300",
    };

    const statusIcons: Record<typeof status, React.ElementType> = {
        "In Use": CheckCircle,
        "In Use Soon": Clock,
        "Departing Now": AlertTriangle,
        "Approved": ShieldCheck,
        "Ongoing": CheckCircle,
    }

    const Icon = statusIcons[status];

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5", statusStyles[status])}>
            <Icon className="h-3 w-3" />
            <span>{status}</span>
        </Badge>
    );
};

export function VehicleDepartureBoard({ bookings, vehicles, drivers }: { bookings: Booking[], vehicles: Vehicle[], drivers: Driver[] }) {
    
    const departureData = useMemo(() => {
        const todayString = format(new Date(), 'yyyy-MM-dd');
        return bookings
            .filter(b => b.startDate === todayString && (b.status === 'Approved' || b.status === 'Ongoing'))
            .map(booking => {
                const vehicle = vehicles.find(v => v.id === booking.vehicleId);
                const driver = drivers.find(d => d.name === booking.driver);
                const status = booking.status === 'Ongoing' ? 'Ongoing' : getStatus(booking);
                return {
                    ...booking,
                    vehicle,
                    driver,
                    status
                };
            })
            .sort((a, b) => {
                const driverA = a.driver?.name || '';
                const driverB = b.driver?.name || '';
                if (driverA !== driverB) {
                    return driverA.localeCompare(driverB);
                }
                const timeA = parse(a.goingTime, "HH:mm", new Date()).getTime();
                const timeB = parse(b.goingTime, "HH:mm", new Date()).getTime();
                return timeA - timeB;
            });
    }, [bookings, vehicles, drivers]);

    if (departureData.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><PlaneTakeoff className="h-6 w-6" /> Vehicle Departure Board</CardTitle>
                    <CardDescription>Real-time view of today&apos;s vehicle departures.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                        <h3 className="text-xl font-medium">No Departures Today</h3>
                        <p className="text-sm text-muted-foreground">Approved or ongoing trips for today will appear here.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }
    
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 font-headline text-2xl"><PlaneTakeoff className="h-6 w-6" /> Vehicle Departure Board</CardTitle>
                <CardDescription>Real-time view of today&apos;s vehicle departures.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead><User className="h-4 w-4 inline-block mr-1" />Driver</TableHead>
                            <TableHead><Clock className="h-4 w-4 inline-block mr-1" />Time</TableHead>
                            <TableHead><Car className="h-4 w-4 inline-block mr-1" />Model</TableHead>
                            <TableHead>License Plate</TableHead>
                            <TableHead>From → To</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {departureData.map(item => (
                            <TableRow key={item.id} className="font-mono">
                                <TableCell>{item.driver?.name || 'N/A'}</TableCell>
                                <TableCell className="font-semibold">{item.goingTime}</TableCell>
                                <TableCell>{item.vehicle?.name || 'N/A'}</TableCell>
                                <TableCell>{item.vehicle?.licensePlate || 'N/A'}</TableCell>
                                <TableCell className="flex items-center gap-1">
                                    <span>{item.fromDestination}</span>
                                    <ArrowRight className="h-4 w-4" />
                                    <span>{item.toDestination}</span>
                                </TableCell>
                                <TableCell>
                                    <StatusBadge status={item.status} />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
