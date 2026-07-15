
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Button } from "@/components/ui/button"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { toast } from "@/hooks/use-toast"
import type { Vehicle } from "@/lib/types"
import { BRANCHES } from "@/lib/types"
import { useAppContext } from "@/context/app-context"
import { Input } from "./ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { useEffect } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover"
import { Calendar } from "./ui/calendar"
import { CalendarIcon } from "lucide-react"
import { format, parseISO } from "date-fns"
import { cn } from "@/lib/utils"

const addVehicleFormSchema = z.object({
  name: z.string().min(1, "Model is required."),
  licensePlate: z.string().min(1, "License plate is required."),
  imageUrl: z.string().url("Please enter a valid image URL."),
  seats: z.coerce.number().int().min(1, "Seating capacity must be at least 1."),
  type: z.enum(['ລົດກະບະສູງ', 'ລົດກະບະຕ່ຳ', 'ລົດເກງ', 'ລົດຈິບ', 'ລົດຕູ້', 'ລົດຈັກ']),
  status: z.enum(['Available', 'Maintenance', 'Ongoing', 'Approved', 'Requesting']),
  maintenanceSince: z.date().optional(),
  lastKilometers: z.coerce.number().min(0).optional().default(0),
  branch: z.string().min(1, "Branch selection is required."),
})

type AddVehicleFormValues = z.infer<typeof addVehicleFormSchema>

type AddVehicleFormProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onVehicleAdded: (vehicle: Omit<Vehicle, 'id' | 'dataAiHint' | 'bookingStatus' | 'bookedBy' | 'goingTime' | 'comebackTime' | 'toDestination' | 'attendees' | 'driver' | 'startDate'>) => void
  onVehicleEdited: (vehicle: Vehicle) => void
  vehicle: Vehicle | null
}

export function AddVehicleForm({ isOpen, onOpenChange, onVehicleAdded, onVehicleEdited, vehicle }: AddVehicleFormProps) {
  const { userBranch } = useAppContext();
  const form = useForm<AddVehicleFormValues>({
    resolver: zodResolver(addVehicleFormSchema),
    defaultValues: {
      name: "",
      licensePlate: "",
      imageUrl: "https://placehold.co/600x400.png",
      seats: 5,
      type: "ລົດຕູ້",
      status: "Available",
      maintenanceSince: undefined,
      lastKilometers: 0,
      branch: "HQ",
    }
  })

  const isEditMode = !!vehicle;
  const watchStatus = form.watch("status");

  useEffect(() => {
    if (isOpen) {
        if (isEditMode && vehicle) {
            form.reset({
                ...vehicle,
                status: vehicle.status || 'Available', 
                maintenanceSince: vehicle.maintenanceSince ? parseISO(vehicle.maintenanceSince) : undefined,
                lastKilometers: vehicle.lastKilometers || 0,
                branch: vehicle.branch || "HQ",
            });
        } else {
            form.reset({
                name: "",
                licensePlate: "",
                imageUrl: "https://placehold.co/600x400.png",
                seats: 5,
                type: "ລົດຕູ້",
                status: "Available",
                maintenanceSince: undefined,
                lastKilometers: 0,
                branch: userBranch || "HQ",
            });
        }
    }
  }, [isOpen, isEditMode, vehicle, form, userBranch]);


  async function onSubmit(data: AddVehicleFormValues) {
    try {
        const vehiclePayload = {
            ...data,
            maintenanceSince: data.status === 'Maintenance'
                ? (data.maintenanceSince || new Date()).toISOString()
                : undefined,
        };

        if (isEditMode && vehicle) {
            onVehicleEdited({ ...vehicle, ...vehiclePayload } as any);
            toast({
                title: "Vehicle Updated",
                description: `${data.name} has been updated.`,
            });
        } else {
            const newVehicle = {
              name: vehiclePayload.name,
              licensePlate: vehiclePayload.licensePlate,
              imageUrl: vehiclePayload.imageUrl,
              seats: vehiclePayload.seats,
              type: vehiclePayload.type,
              status: vehiclePayload.status,
              maintenanceSince: vehiclePayload.maintenanceSince,
              lastKilometers: vehiclePayload.lastKilometers,
              branch: vehiclePayload.branch,
            }
            onVehicleAdded(newVehicle as any);
            toast({
                title: "Vehicle Added",
                description: `${data.name} has been added to the fleet.`,
            });
        }
        onOpenChange(false);
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to ${isEditMode ? 'update' : 'add'} the vehicle. Please try again.`,
        });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Vehicle' : 'Add New Vehicle'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Model</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Toyota Camry" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="licensePlate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>License Plate</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. ABC-123" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="branch"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Branch (ສາຂາ)</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    value={field.value} 
                    disabled={userBranch !== "HQ"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select branch" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BRANCHES.map((b) => (
                        <SelectItem key={b} value={b}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://placehold.co/600x400.png" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="seats"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Seating Capacity</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Car Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="ລົດກະບະສູງ">ລົດກະບະສູງ</SelectItem>
                            <SelectItem value="ລົດກະບະຕ່ຳ">ລົດກະບະຕ່ຳ</SelectItem>
                            <SelectItem value="ລົດເກງ">ລົດເກງ</SelectItem>
                            <SelectItem value="ລົດຈິບ">ລົດຈິບ</SelectItem>
                            <SelectItem value="ລົດຕູ້">ລົດຕູ້</SelectItem>
                            <SelectItem value="ລົດຈັກ">ລົດຈັກ</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Available">Available</SelectItem>
                                <SelectItem value="Maintenance">Maintenance</SelectItem>
                                <SelectItem value="Approved">Approved</SelectItem>
                                <SelectItem value="Ongoing">Ongoing</SelectItem>
                                <SelectItem value="Requesting">Requesting</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="lastKilometers"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Current Kilometers</FormLabel>
                        <FormControl>
                        <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
            {watchStatus === 'Maintenance' && (
                <FormField
                    control={form.control}
                    name="maintenanceSince"
                    render={({ field }) => (
                        <FormItem className="flex flex-col">
                            <FormLabel>Maintenance Since</FormLabel>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <FormControl>
                                        <Button
                                            variant={"outline"}
                                            className={cn(
                                                "w-full pl-3 text-left font-normal",
                                                !field.value && "text-muted-foreground"
                                            )}
                                        >
                                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                        </Button>
                                    </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={field.value}
                                        onSelect={field.onChange}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            )}
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                  <Button type="button" variant="ghost">Cancel</Button>
              </DialogClose>
              <Button type="submit">{isEditMode ? 'Save Changes' : 'Add Vehicle'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
