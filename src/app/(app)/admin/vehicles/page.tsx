
"use client"

import { useState, useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Vehicle } from "@/lib/types";
import { AddVehicleForm } from "@/components/add-vehicle-form";
import { PlusCircle } from "lucide-react";
import { getVehicles } from "@/lib/firestore";
import { Skeleton } from "@/components/ui/skeleton";

export default function ManageVehiclesPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);

    useEffect(() => {
        const fetchVehicles = async () => {
            setLoading(true);
            const vehiclesFromDb = await getVehicles();
            setVehicles(vehiclesFromDb);
            setLoading(false);
        };
        fetchVehicles();
    }, []);

    const handleVehicleAdded = (newVehicle: Vehicle) => {
        setVehicles(prev => [...prev, newVehicle]);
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
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-headline text-3xl md:text-4xl">Manage Vehicles</h1>
                    <p className="mt-1 text-muted-foreground">
                        Add, edit, or remove vehicles from the fleet.
                    </p>
                </div>
                <Button onClick={() => setIsAddVehicleOpen(true)}>
                    <PlusCircle className="mr-2" />
                    Add Vehicle
                </Button>
            </div>

            <Card>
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
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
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

            <AddVehicleForm
                isOpen={isAddVehicleOpen}
                onOpenChange={setIsAddVehicleOpen}
                onVehicleAdded={handleVehicleAdded}
            />
        </div>
    );
}
