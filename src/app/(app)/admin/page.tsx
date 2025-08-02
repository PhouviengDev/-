
"use client"

import { useState, useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Vehicle, Driver } from "@/lib/types";
import { AddVehicleForm } from "@/components/add-vehicle-form";
import { AddDriverForm } from "@/components/add-driver-form";
import { PlusCircle } from "lucide-react";
import { getVehicles, getDrivers } from "@/lib/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

export default function AdminPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loadingVehicles, setLoadingVehicles] = useState(true);
    const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);

    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [loadingDrivers, setLoadingDrivers] = useState(true);
    const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);

    useEffect(() => {
        const fetchVehicles = async () => {
            setLoadingVehicles(true);
            const vehiclesFromDb = await getVehicles();
            setVehicles(vehiclesFromDb);
            setLoadingVehicles(false);
        };
        fetchVehicles();

        const fetchDrivers = async () => {
            setLoadingDrivers(true);
            const driversFromDb = await getDrivers();
            setDrivers(driversFromDb);
            setLoadingDrivers(false);
        };
        fetchDrivers();
    }, []);

    const handleVehicleAdded = (newVehicle: Vehicle) => {
        setVehicles(prev => [...prev, newVehicle]);
    };
    
    const handleDriverAdded = (newDriver: Driver) => {
        setDrivers(prev => [...prev, newDriver]);
    };

    const getStatusVariant = (status: Vehicle['status']) => {
        switch (status) {
            case 'Available':
                return 'default';
            case 'Maintenance':
                return 'destructive';
            case 'Booked':
                return 'secondary';
            default:
                return 'outline';
        }
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="font-headline text-3xl md:text-4xl">Admin Panel</h1>
                <p className="mt-1 text-muted-foreground">
                    Manage your fleet, drivers, and booking approvals.
                </p>
            </div>

            {/* Manage Vehicles Section */}
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                    <div>
                        <CardTitle className="font-headline text-2xl">Manage Vehicles</CardTitle>
                        <CardDescription>Add, edit, or remove vehicles from the fleet.</CardDescription>
                    </div>
                    <Button onClick={() => setIsAddVehicleOpen(true)}>
                        <PlusCircle className="mr-2" />
                        Add Vehicle
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Image</TableHead>
                                <TableHead>Model</TableHead>
                                <TableHead>License Plate</TableHead>
                                <TableHead>Seats</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingVehicles ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-16 w-16 rounded-md" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                </TableRow>
                                ))
                            ) : (
                                vehicles.map((vehicle) => (
                                    <TableRow key={vehicle.id}>
                                        <TableCell>
                                            <Image src={vehicle.imageUrl} alt={vehicle.name} width={64} height={64} className="rounded-md object-cover" />
                                        </TableCell>
                                        <TableCell className="font-medium">{vehicle.name}</TableCell>
                                        <TableCell>{vehicle.licensePlate}</TableCell>
                                        <TableCell>{vehicle.seats}</TableCell>
                                        <TableCell>{vehicle.type}</TableCell>
                                        <TableCell>
                                            <Badge variant={getStatusVariant(vehicle.status)}>{vehicle.status}</Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Manage Drivers Section */}
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                     <div>
                        <CardTitle className="font-headline text-2xl">Manage Drivers</CardTitle>
                        <CardDescription>Onboard new drivers and manage existing profiles.</CardDescription>
                    </div>
                    <Button onClick={() => setIsAddDriverOpen(true)}>
                        <PlusCircle className="mr-2" />
                        Add Driver
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Image</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Mobile Phone</TableHead>
                                <TableHead>License Number</TableHead>
                                <TableHead>License Expiry</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingDrivers ? (
                                Array.from({ length: 2 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                </TableRow>
                                ))
                            ) : (
                                drivers.map((driver) => (
                                    <TableRow key={driver.id}>
                                        <TableCell>
                                            <Image src={driver.imageUrl} alt={driver.name} width={40} height={40} className="rounded-full object-cover" />
                                        </TableCell>
                                        <TableCell className="font-medium">{driver.name}</TableCell>
                                        <TableCell>{driver.mobile}</TableCell>
                                        <TableCell>{driver.licenseNumber}</TableCell>
                                        <TableCell>{driver.licenseExpiry}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Approve Bookings</CardTitle>
                    <CardDescription>Review and approve pending booking requests.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild>
                        <Link href="/activity">Go to Activity Page</Link>
                    </Button>
                </CardContent>
            </Card>

            <AddVehicleForm
                isOpen={isAddVehicleOpen}
                onOpenChange={setIsAddVehicleOpen}
                onVehicleAdded={handleVehicleAdded}
            />

            <AddDriverForm
                isOpen={isAddDriverOpen}
                onOpenChange={setIsAddDriverOpen}
                onDriverAdded={handleDriverAdded}
            />
        </div>
    );
}
