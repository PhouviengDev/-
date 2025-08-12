
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { format, isBefore, parse, parseISO } from "date-fns"
import { CalendarIcon, Check, ChevronsUpDown, X, PlusCircle } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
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
import type { Vehicle, Booking, Driver, Attendee } from "@/lib/types"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { useAppContext } from "@/context/app-context"
import { useEffect, useMemo, useState, useRef } from "react"
import { checkOverlap } from "@/lib/utils"
import { Badge } from "./ui/badge"

const createBookingFormSchema = (bookings: Booking[], vehicleId: string, bookingId: string | undefined, isRequestingEdit: boolean) => z.object({
  date: z.date({
    required_error: "A booking date is required.",
  }),
  goingTime: z.string().min(1, "Going time is required."),
  comebackTime: z.string().min(1, "Comeback time is required."),
  purpose: z.string().min(1, "Purpose is required."),
  fromDestination: z.string().min(1, "From destination is required."),
  toDestination: z.string().min(1, "To destination is required."),
  attendees: z.array(z.string()).optional(),
  driver: z.string().min(1, "Driver selection is required."),
}).refine(data => {
    if (isRequestingEdit) return true; // Skip past time validation for requesting edits
    if (!data.date || !data.goingTime) return true;
    const now = new Date();
    const bookingDateTime = parse(
      `${format(data.date, 'yyyy-MM-dd')} ${data.goingTime}`,
      'yyyy-MM-dd HH:mm',
      new Date()
    );
    return !isBefore(bookingDateTime, now);
}, {
    message: "Booking time cannot be in the past.",
    path: ["goingTime"],
}).superRefine((data, ctx) => {
    const newBookingStart = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.goingTime}`, 'yyyy-MM-dd HH:mm', new Date());
    const newBookingEnd = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());

    if (isBefore(newBookingEnd, newBookingStart)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Comeback time cannot be before going time.",
            path: ["comebackTime"],
        });
    }

    const vehicleBookingsOnDate = bookings.filter(b => 
        b.vehicleId === vehicleId && 
        b.id !== bookingId &&
        format(parseISO(b.startDate), 'yyyy-MM-dd') === format(data.date, 'yyyy-MM-dd') &&
        (b.status === 'Approved' || b.status === 'Ongoing')
    );
    
    for (const existingBooking of vehicleBookingsOnDate) {
        const existingStart = parse(`${existingBooking.startDate} ${existingBooking.goingTime}`, 'yyyy-MM-dd HH:mm', new Date());
        const existingEnd = parse(`${existingBooking.endDate} ${existingBooking.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());

        const overlaps = (newBookingStart < existingEnd && newBookingEnd > existingStart);
        
        if (overlaps) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `This time slot overlaps with an existing booking from ${format(existingStart, 'HH:mm')} to ${format(existingEnd, 'HH:mm')}.`,
                path: ["goingTime"],
            });
            break;
        }
    }
});

type BookingFormValues = z.infer<ReturnType<typeof createBookingFormSchema>>

type BookingFormProps = {
  vehicle: Vehicle
  booking: Booking | null
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onBookingCreated: (booking: Omit<Booking, 'id' | 'status' | 'imageUrl' | 'dataAiHint' | 'vehicleId' | 'user' | 'vehicle'> & { vehicle: Vehicle }) => void;
  initialTime?: string | null;
  bookings: Booking[];
}

export function BookingForm({ vehicle, booking, isOpen, onOpenChange, onBookingCreated, initialTime = null, bookings = [] }: BookingFormProps) {
  const { drivers, attendees, allBookings, updateBooking, addAttendee } = useAppContext();
  const [attendeeComboboxOpen, setAttendeeComboboxOpen] = useState(false);
  const [driverComboboxOpen, setDriverComboboxOpen] = useState(false);
  const [attendeeSearch, setAttendeeSearch] = useState("");
  
  const isEditMode = !!booking;
  const isRequestingEdit = isEditMode && booking.status === 'Requesting';
  const isApprovedEdit = isEditMode && booking.status === 'Approved';
  const bookingFormSchema = createBookingFormSchema(bookings, vehicle.id, booking?.id, isRequestingEdit || isApprovedEdit);
  
  const defaultValues = useMemo(() => {
    if (isEditMode && booking) {
        return {
            date: parseISO(booking.startDate),
            goingTime: booking.goingTime,
            comebackTime: booking.comebackTime,
            purpose: booking.purpose,
            fromDestination: booking.fromDestination,
            toDestination: booking.toDestination,
            attendees: booking.attendees || [],
            driver: booking.driver,
        };
    }
    return {
        date: new Date(),
        goingTime: initialTime || format(new Date(), 'HH:mm'),
        comebackTime: '',
        purpose: '',
        fromDestination: '',
        toDestination: '',
        attendees: [],
        driver: 'ກຳນົດໃຫ້ໂອໂຕ',
    };
  }, [isEditMode, booking, initialTime]);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (isOpen) {
        if(isEditMode && booking){
            form.reset({
                ...defaultValues,
                date: parseISO(booking.startDate),
                driver: booking.driver, // explicitly set driver
                attendees: booking.attendees || []
            });
        } else {
             form.reset(defaultValues);
        }
    }
  }, [isOpen, defaultValues, form, isEditMode, booking]);

  const { date, goingTime, comebackTime } = form.watch();

  const filteredAvailableDrivers = useMemo(() => {
    if (!date || !goingTime || !comebackTime) {
      return drivers.filter(d => d.status !== 'Take leave' && d.status !== 'Ongoing');
    }

    const newBookingRequest: Partial<Booking> = {
      id: booking?.id,
      startDate: format(date, "yyyy-MM-dd"),
      endDate: format(date, "yyyy-MM-dd"),
      goingTime,
      comebackTime,
    };

    const activeBookings = allBookings.filter(b => (b.status === 'Approved' || b.status === 'Ongoing') && b.id !== booking?.id);

    return drivers.filter(driver => {
      if (driver.status === 'Ongoing' || driver.status === 'Take leave') return false;
      const driverBookings = activeBookings.filter(b => b.driver === driver.name);
      return !driverBookings.some(b => checkOverlap(b, newBookingRequest as Booking));
    });

  }, [date, goingTime, comebackTime, drivers, allBookings, booking]);

  function onSubmit(data: BookingFormValues) {
    if (isEditMode && booking) {
        updateBooking(booking.id, {
            ...booking,
            startDate: format(data.date, "yyyy-MM-dd"),
            endDate: format(data.date, "yyyy-MM-dd"),
            ...data
        })
        toast({
            title: "Booking Updated",
            description: `Your booking for ${vehicle.name} has been updated.`,
          })
    } else {
        onBookingCreated({
            vehicle: vehicle,
            startDate: format(data.date, "yyyy-MM-dd"),
            endDate: format(data.date, "yyyy-MM-dd"),
            goingTime: data.goingTime,
            comebackTime: data.comebackTime,
            purpose: data.purpose,
            driver: data.driver,
            fromDestination: data.fromDestination,
            toDestination: data.toDestination,
            attendees: data.attendees,
        });
        toast({
          title: "Booking Requested",
          description: `Your request for ${vehicle.name} has been submitted.`,
        })
    }
    onOpenChange(false)
    form.reset()
  }

  const driverOptions = [
    ...filteredAvailableDrivers, 
    { id: 'auto', name: 'ກຳນົດໃຫ້ໂອໂຕ', mobile: '', licenseNumber: '', licenseExpiry: '', imageUrl: '', status: 'Available' as const },
    { id: 'self', name: 'ຂໍຂັບເອງ', mobile: '', licenseNumber: '', licenseExpiry: '', imageUrl: '', status: 'Available' as const }
];
  if(isEditMode && booking && !driverOptions.some(d => d.name === booking.driver)) {
    const existingDriver = drivers.find(d => d.name === booking.driver);
    if(existingDriver) {
        driverOptions.unshift(existingDriver);
    }
  }

  const handleCreateAttendee = async (attendeeName: string) => {
    const newAttendeeData = { name: attendeeName, mobile: "N/A" };
    try {
        await addAttendee(newAttendeeData);
        const currentValues = form.getValues("attendees") || [];
        form.setValue("attendees", [...currentValues, attendeeName]);
        setAttendeeSearch("");
        toast({
            title: "Attendee Created",
            description: `${attendeeName} has been added and selected.`,
        });
    } catch (e) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to create attendee.`,
        });
    }
  };

  const showCreateOption = attendeeSearch && !attendees.some(att => att.name.toLowerCase() === attendeeSearch.toLowerCase());

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'ແກ້ໄຂການຈອງ' : `ຈອງ ${vehicle.name}`}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'ອັບເດດລາຍລະອຽດສຳລັບການຈອງນີ້.' : 'ກະລຸນາຕື່ມແບບຟອມຂ້າງລຸ່ມນີ້ເພື່ອຂໍຈອງລົດຄັນນີ້.'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto pr-6 -mr-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                  <FormItem className="flex flex-col">
                  <FormLabel>ວັນທີຈອງ</FormLabel>
                  <Popover>
                      <PopoverTrigger asChild>
                      <FormControl>
                          <Button
                          variant={"outline"}
                          className={cn(
                              "w-full justify-start text-left font-normal",
                              !field.value && "text-muted-foreground"
                          )}
                          disabled={isApprovedEdit}
                          >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {field.value ? (
                              format(field.value, "LLL dd, y")
                          ) : (
                              <span>Pick a date</span>
                          )}
                          </Button>
                      </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                          initialFocus
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                          date < new Date(new Date().setHours(0,0,0,0))
                          }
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
                        <FormLabel>ເວລາໄປ</FormLabel>
                        <FormControl>
                            <Input type="time" {...field} disabled={isApprovedEdit}/>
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
                        <FormLabel>ເວລາກັບ</FormLabel>
                        <FormControl>
                            <Input type="time" {...field} disabled={isApprovedEdit}/>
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
                    <FormLabel>ຈຸດປະສົງ</FormLabel>
                    <FormControl>
                        <Textarea placeholder="ຕົວຢ່າງ: ປະຊຸມລູກຄ້າ" {...field} disabled={isApprovedEdit}/>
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
                        <FormLabel>ຈາກ</FormLabel>
                        <FormControl>
                            <Input placeholder="ຕົວຢ່າງ: ຫ້ອງການ" {...field} disabled={isApprovedEdit}/>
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
                        <FormLabel>ຫາ</FormLabel>
                        <FormControl>
                            <Input placeholder="ຕົວຢ່າງ: ສະຖານທີ່ຂອງລູກຄ້າ" {...field} disabled={isApprovedEdit}/>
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
                    <FormItem className="flex flex-col">
                    <FormLabel>ຜູ້ເດີນທາງ</FormLabel>
                    <Popover open={attendeeComboboxOpen} onOpenChange={setAttendeeComboboxOpen}>
                        <PopoverTrigger asChild>
                        <FormControl>
                            <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                                "w-full justify-between h-auto",
                                !field.value?.length && "text-muted-foreground"
                            )}
                            >
                            <div className="flex flex-wrap gap-1">
                                {field.value?.length ? field.value.map(name => (
                                    <Badge key={name} variant="secondary" className="font-normal">{name}</Badge>
                                )) : "ເລືອກຜູ້ເດີນທາງ"}
                            </div>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                            <CommandInput placeholder="ຄົ້ນຫາຜູ້ເດີນທາງ..." value={attendeeSearch} onValueChange={setAttendeeSearch}/>
                            <CommandList>
                            <CommandEmpty>
                                {showCreateOption ? 'ບໍ່ພົບຜູ້ເດີນທາງ.' : 'No results.'}
                            </CommandEmpty>
                            <CommandGroup>
                            {attendees.map((attendee) => (
                                <CommandItem
                                key={attendee.id}
                                onSelect={() => {
                                    const currentValues = field.value || [];
                                    const newValue = currentValues.includes(attendee.name)
                                    ? currentValues.filter(val => val !== attendee.name)
                                    : [...currentValues, attendee.name];
                                    form.setValue("attendees", newValue);
                                }}
                                >
                                <Check
                                    className={cn(
                                    "mr-2 h-4 w-4",
                                    field.value?.includes(attendee.name)
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                />
                                {attendee.name}
                                </CommandItem>
                            ))}
                             {showCreateOption && (
                                <CommandItem
                                    onSelect={() => handleCreateAttendee(attendeeSearch)}
                                    className="text-primary"
                                >
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Create and select "{attendeeSearch}"
                                </CommandItem>
                             )}
                            </CommandGroup>
                            </CommandList>
                        </Command>
                        </PopoverContent>
                    </Popover>
                    <FormMessage />
                    </FormItem>
                )}
            />
            
            <FormField
              control={form.control}
              name="driver"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>ໂຊເຟີ</FormLabel>
                  <Popover open={driverComboboxOpen} onOpenChange={setDriverComboboxOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "w-full justify-between",
                            !field.value && "text-muted-foreground"
                          )}
                           disabled={isApprovedEdit}
                        >
                          {field.value
                            ? driverOptions.find(
                                (driver) => driver.name === field.value
                              )?.name
                            : "ເລືອກໂຊເຟີ"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      <Command>
                        <CommandInput placeholder="ຄົ້ນຫາໂຊເຟີ..." />
                        <CommandEmpty>ບໍ່ພົບໂຊເຟີ.</CommandEmpty>
                        <CommandGroup>
                          {driverOptions.map((driver) => (
                            <CommandItem
                              value={driver.name}
                              key={driver.id}
                              onSelect={() => {
                                form.setValue("driver", driver.name);
                                setDriverComboboxOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  driver.name === field.value
                                    ? "opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              {driver.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        </div>
        <DialogFooter className="pt-4 flex-shrink-0">
            <DialogClose asChild>
                <Button type="button" variant="ghost">ຍົກເລີກ</Button>
            </DialogClose>
            <Button type="submit" onClick={form.handleSubmit(onSubmit)}>{isEditMode ? 'ບັນທຶກການປ່ຽນແປງ' : 'ກົດສ້າງ'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

    
