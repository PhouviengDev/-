
"use client"

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Driver } from "@/lib/types";
import { AddDriverForm } from "@/components/add-driver-form";
import { PlusCircle } from "lucide-react";

const initialDrivers: Driver[] = [
  { id: "1", name: "John Doe", mobile: "123-456-7890", licenseNumber: "D12345", licenseExpiry: "2025-12-31", imageUrl: "https://placehold.co/100x100.png" },
  { id: "2", name: "Jane Smith", mobile: "098-765-4321", licenseNumber: "S67890", licenseExpiry: "2024-11-30", imageUrl: "https://placehold.co/100x100.png" },
];


export default function ManageDriversPage() {
    const [drivers, setDrivers] = useState(initialDrivers);
    const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);

    const handleDriverAdded = (newDriver: Driver) => {
        setDrivers(prev => [...prev, newDriver]);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-headline text-3xl md:text-4xl">Manage Drivers</h1>
                    <p className="mt-1 text-muted-foreground">
                        Onboard new drivers and manage existing profiles.
                    </p>
                </div>
                <Button onClick={() => setIsAddDriverOpen(true)}>
                    <PlusCircle className="mr-2" />
                    Add Driver
                </Button>
            </div>

            <Card>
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
                            {drivers.map((driver) => (
                                <TableRow key={driver.id}>
                                    <TableCell>
                                        <Image src={driver.imageUrl} alt={driver.name} width={40} height={40} className="rounded-full object-cover" />
                                    </TableCell>
                                    <TableCell className="font-medium">{driver.name}</TableCell>
                                    <TableCell>{driver.mobile}</TableCell>
                                    <TableCell>{driver.licenseNumber}</TableCell>
                                    <TableCell>{driver.licenseExpiry}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <AddDriverForm
                isOpen={isAddDriverOpen}
                onOpenChange={setIsAddDriverOpen}
                onDriverAdded={handleDriverAdded}
            />
        </div>
    );
}
