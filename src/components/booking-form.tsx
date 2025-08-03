
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { format, isBefore, parse } from "date-fns"
import { CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { toast } from "@/hooks/use-toast"
import type { Vehicle, Booking, Driver } from "@/lib/types"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { useAppContext } from "@/context/app-context"
import { useEffect } from "react"

const bookingFormSchema = z.object({
  dateRange: z.object({
    from: z.date({
      required_error: "A start date is required.",
    }),
    to: z.date({
      required_error: "An end date is required.",
    }),
  }),
  goingTime: z.string().min(1, "Going time is required."),
  comebackTime: z.string().min(1, "Comeback time is required."),
  purpose: z.string().min(1, "Purpose is required."),
  fromDestination: z.string().min(1, "From destination is required."),
  toDestination: z.string().min(1, "To destination is required."),
  attendees: z.string().optional(),
  driver: z.string().min(1, "Driver selection is required."),
})

type BookingFormValues = z.infer<typeof bookingFormSchema>

type BookingFormProps = {
  vehicle: Vehicle
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onBookingCreated: (booking: Omit<Booking, 'id' | 'status' | 'imageUrl' | 'dataAiHint' | 'vehicleId' | 'user' | 'vehicle'> & { vehicle: Vehicle }) => void;
  initialTime?: string | null;
}

export function BookingForm({ vehicle, isOpen, onOpenChange, onBookingCreated, initialTime = null }: BookingFormProps) {
  const { availableDrivers } = useAppContext();
  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
        goingTime: initialTime || '',
        comebackTime: '',
        purpose: '',
        fromDestination: '',
        toDestination: '',
        attendees: '',
        driver: '',
    }
  })

  useEffect(() => {
    if (initialTime) {
      form.setValue('goingTime', initialTime);
    }
    if (!isOpen) {
      form.reset();
    }
  }, [initialTime, isOpen, form]);

  function onSubmit(data: BookingFormValues) {
    const now = new Date();
    const bookingDateTime = parse(
      `${format(data.dateRange.from, 'yyyy-MM-dd')} ${data.goingTime}`,
      'yyyy-MM-dd HH:mm',
      new Date()
    );

    if (isBefore(bookingDateTime, now)) {
      toast({
        variant: 'destructive',
        title: 'Invalid Booking Time',
        description: 'You cannot book a vehicle for a time that has already passed.',
      });
      return;
    }


    onBookingCreated({
        vehicle: vehicle,
        startDate: format(data.dateRange.from, "yyyy-MM-dd"),
        endDate: format(data.dateRange.to, "yyyy-MM-dd"),
        goingTime: data.goingTime,
        comebackTime: data.comebackTime,
        purpose: data.purpose,
        driver: data.driver,
        fromDestination: data.fromDestination,
        toDestination: data.toDestination,
    });
    toast({
      title: "Booking Requested",
      description: `Your request for ${vehicle.name} has been submitted.`,
    })
    onOpenChange(false)
    form.reset()
  }

  const driverOptions = [...availableDrivers.map(d => d.name), "Auto-assign"];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Book {vehicle.name}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto pr-6 -mr-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="dateRange"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Booking Dates</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value?.from && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {field.value?.from ? (
                            field.value.to ? (
                              <>
                                {format(field.value.from, "LLL dd, y")} -{" "}
                                {format(field.value.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(field.value.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Pick a date range</span>
                          )}
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={field.value?.from}
                        selected={{from: field.value?.from, to: field.value?.to}}
                        onSelect={field.onChange}
                        numberOfMonths={1}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
                 <FormField
                    control={form.control}
                    name="goingTime"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Going Time</FormLabel>
                        <FormControl>
                            <Input type="time" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                 />
                 <FormField
                    control={form.control}
                    name="comebackTime"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Come Back Time</FormLabel>
                        <FormControl>
                            <Input type="time" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
            
            <FormField
                control={form.control}
                name="purpose"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Purpose</FormLabel>
                    <FormControl>
                        <Textarea placeholder="e.g. Client meeting" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
            />

            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="fromDestination"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>From</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. Office" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="toDestination"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>To</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. Client's Location" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            <FormField
              control={form.control}
              name="attendees"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Attendee List (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="e.g. John Smith, Jane Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="driver"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a driver" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {driverOptions.map((driver) => (
                        <SelectItem key={driver} value={driver}>{driver}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        </div>
        <DialogFooter className="pt-4 flex-shrink-0">
            <DialogClose asChild>
                <Button type="button" variant="ghost">Cancel</Button>
            </DialogClose>
            <Button type="submit" onClick={form.handleSubmit(onSubmit)}>Submit Request</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
