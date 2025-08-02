
"use client"

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Vehicle } from "@/lib/types";
import { AddVehicleForm } from "@/components/add-vehicle-form";
import { PlusCircle } from "lucide-react";

const initialVehicles: Omit<Vehicle, 'dataAiHint'>[] = [
  { id: "1", name: "Toyota Camry", type: "Sedan", seats: 5, imageUrl: "https://placehold.co/600x400.png", licensePlate: "ABC-123", status: "Available" },
  { id: "2", name: "Honda CR-V", type: "SUV", seats: 5, imageUrl: "https://placehold.co/600x400.png", licensePlate: "DEF-456", status: "Maintenance" },
  { id: "3", name: "Ford Focus", type: "Hatchback", seats: 5, imageUrl: "https://placehold.co/600x400.png", licensePlate: "GHI-789", status: "Available" },
];


export default function ManageVehiclesPage() {
    const [vehicles, setVehicles] = useState(initialVehicles);
    const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);

    const handleVehicleAdded = (newVehicle: Omit<Vehicle, 'dataAiHint'>) => {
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
                            {vehicles.map((vehicle) => (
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
                            ))}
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
