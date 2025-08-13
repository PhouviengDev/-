
"use client"

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useAppContext } from "@/context/app-context";
import type { Vehicle } from "@/lib/types";
import Image from "next/image";
import { Car, Users } from "lucide-react";

type BookVehicleDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onVehicleSelected: (vehicle: Vehicle) => void;
};

export function BookVehicleDialog({ isOpen, onOpenChange, onVehicleSelected }: BookVehicleDialogProps) {
  const { vehicles } = useAppContext();
  const [search, setSearch] = useState("");

  const availableVehicles = useMemo(() => {
    return vehicles.filter(v => 
        v.status === "Available" && 
        (v.name.toLowerCase().includes(search.toLowerCase()) || 
         v.licensePlate.toLowerCase().includes(search.toLowerCase()))
    );
  }, [vehicles, search]);

  const handleSelect = (vehicle: Vehicle) => {
    onVehicleSelected(vehicle);
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book a Vehicle</DialogTitle>
          <DialogDescription>
            Select an available vehicle from the list to start your booking.
          </DialogDescription>
        </DialogHeader>
        <Command className="rounded-lg border shadow-md">
          <CommandInput 
            value={search}
            onValueChange={setSearch}
            placeholder="Search for a vehicle..." 
          />
          <CommandList>
            <CommandEmpty>No available vehicles found.</CommandEmpty>
            <CommandGroup>
              {availableVehicles.map((vehicle) => (
                <CommandItem
                  key={vehicle.id}
                  onSelect={() => handleSelect(vehicle)}
                  className="flex items-start gap-4 p-2 cursor-pointer"
                >
                  <Image
                    src={vehicle.imageUrl}
                    alt={vehicle.name}
                    width={80}
                    height={80}
                    className="rounded-md object-cover"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold">{vehicle.name}</p>
                    <p className="text-sm text-muted-foreground">{vehicle.licensePlate}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Car className="h-3 w-3" /> {vehicle.type}</span>
                        <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {vehicle.seats} seats</span>
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
