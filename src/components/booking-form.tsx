
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { format, isBefore, parse, parseISO, addHours, startOfDay, isAfter } from "date-fns"
import { CalendarIcon, Check, ChevronsUpDown, PlusCircle } from "lucide-react"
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
import type { Vehicle, Booking } from "@/lib/types"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { useAppContext } from "@/context/app-context"
import { useEffect, useMemo, useState } from "react"
import { checkOverlap } from "@/lib/utils"
import { Badge } from "./ui/badge"

const createBookingFormSchema = (
  bookings: Booking[],
  vehicleId: string,
  bookingId: string | undefined
) => z.object({
  date: z.date({ required_error: "A booking date is required." }),
  returnDate: z.date({ required_error: "A return date is required." }),
  goingTime: z.string().min(1, "Going time is required."),
  comebackTime: z.string().min(1, "Comeback time is required."),
  purpose: z.string().min(1, "Purpose is required."),
  fromDestination: z.string().min(1, "From destination is required."),
  toDestination: z.string().min(1, "To destination is required."),
  attendees: z.array(z.string()).optional(),
  driver: z.string().min(1, "Driver selection is required."),
}).refine(data => {
    if (!data.date || !data.goingTime) return true;
    try {
        const bookingDateTime = parse(
          `${format(data.date, 'yyyy-MM-dd')} ${data.goingTime}`,
          'yyyy-MM-dd HH:mm',
          new Date()
        );
        // Prevent booking in the past, applies to both new and edited bookings.
        return !isBefore(bookingDateTime, new Date());
    } catch {
        return true; // Ignore parse errors if time is incomplete
    }
}, {
  message: "Booking time cannot be in the past.",
  path: ["goingTime"],
}).superRefine((data, ctx) => {
  if (isBefore(startOfDay(data.returnDate), startOfDay(data.date))) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Return date cannot be before the start date.",
      path: ["returnDate"],
    });
  } else if (format(data.date, 'yyyy-MM-dd') === format(data.returnDate, 'yyyy-MM-dd')) {
    try {
        const newBookingStart = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.goingTime}`, 'yyyy-MM-dd HH:mm', new Date());
        const newBookingEnd = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
    
        if (isBefore(newBookingEnd, newBookingStart)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Comeback time cannot be before going time.",
            path: ["comebackTime"],
          });
        }
    } catch (e) {
        // ignore parse error if time is not fully entered
    }
  }

  const vehicleBookings = bookings.filter(b => 
    b.vehicleId === vehicleId && 
    b.id !== bookingId &&
    (b.status === 'Approved' || b.status === 'Ongoing' || b.status === 'Requesting')
  );

  const newBooking = {
    startDate: format(data.date, "yyyy-MM-dd"),
    endDate: format(data.returnDate, "yyyy-MM-dd"),
    goingTime: data.goingTime,
    comebackTime: data.comebackTime
  };

  for (const existingBooking of vehicleBookings) {
    if (checkOverlap(existingBooking, newBooking)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `ຊ່ວງເວລານີ້ຊ້ຳກັບການຈອງອື່ນ: ${format(parseISO(existingBooking.startDate), 'MMM d')} ${existingBooking.goingTime}-${existingBooking.comebackTime}`,
        path: ["goingTime"],
      });
      break;
    }
  }
});

type BookingFormValues = z.infer<ReturnType<typeof createBookingFormSchema>>

type BookingFormProps = {
  vehicle: Vehicle;
  booking: Booking | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onBookingCreated: (booking: Omit<Booking, 'id' | 'status' | 'imageUrl' | 'dataAiHint' | 'vehicleId' | 'user' | 'vehicle'> & { vehicle: Vehicle }) => void;
  initialTime?: string | null;
  bookings: Booking[];
  activeTab?: 'vehicles' | 'motorcycles' | 'timeline';
}

export function BookingForm({ 
  vehicle, 
  booking, 
  isOpen, 
  onOpenChange, 
  onBookingCreated, 
  initialTime = null, 
  bookings = [],
  activeTab = 'vehicles'
}: BookingFormProps) {
  const { user, attendees, updateBooking, addAttendee, vehicles: allVehicles, isAttendee } = useAppContext();
  const [attendeeComboboxOpen, setAttendeeComboboxOpen] = useState(false);
  const [driverComboboxOpen, setDriverComboboxOpen] = useState(false);
  const [vehicleComboboxOpen, setVehicleComboboxOpen] = useState(false);
  const [attendeeSearch, setAttendeeSearch] = useState("");
  const [currentVehicle, setCurrentVehicle] = useState<Vehicle>(vehicle);
  
  useEffect(() => {
    setCurrentVehicle(vehicle);
  }, [vehicle]);

  const isEditMode = !!booking;
  const bookingFormSchema = createBookingFormSchema(bookings, currentVehicle.id, booking?.id);
  
  const defaultValues = useMemo(() => {
    if (isEditMode && booking) {
      return {
        date: parseISO(booking.startDate),
        returnDate: parseISO(booking.endDate),
        goingTime: booking.goingTime,
        comebackTime: booking.comebackTime,
        purpose: booking.purpose,
        fromDestination: booking.fromDestination,
        toDestination: booking.toDestination,
        attendees: booking.attendees || [],
        driver: booking.driver,
      };
    }
    
    const goingTime = initialTime || format(new Date(), 'HH:mm');
    const comebackTime = initialTime ? format(addHours(parse(initialTime, 'HH:mm', new Date()), 1), 'HH:mm') : '';

    const isMotorcycle = currentVehicle.type === 'ລົດຈັກ';
    const initialAttendees = ((isMotorcycle || (isAttendee && user?.displayName)) ? [user?.displayName] : []).filter(Boolean) as string[];
    const initialDriver = isMotorcycle ? 'ຂໍຂັບເອງ' : 'ກຳນົດໃຫ້ໂອໂຕ';

    return {
      date: new Date(),
      returnDate: new Date(),
      goingTime,
      comebackTime,
      purpose: '',
      fromDestination: '',
      toDestination: '',
      attendees: initialAttendees,
      driver: initialDriver,
    };
  }, [isEditMode, booking, initialTime, currentVehicle.type, user, isAttendee]);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues,
  });
  
  const availableVehiclesForBooking = useMemo(() => {
    const newBookingData = form.getValues();
    const newBooking = {
      startDate: format(newBookingData.date, "yyyy-MM-dd"),
      endDate: format(newBookingData.returnDate, "yyyy-MM-dd"),
      goingTime: newBookingData.goingTime,
      comebackTime: newBookingData.comebackTime
    };

    let filtered = allVehicles;
    if (activeTab === 'vehicles') {
      filtered = allVehicles.filter(v => v.type !== 'ລົດຈັກ');
    } else if (activeTab === 'motorcycles') {
      filtered = allVehicles.filter(v => v.type === 'ລົດຈັກ');
    }

    if (!newBookingData.goingTime || !newBookingData.comebackTime) {
      return filtered.filter(v => v.firestoreStatus !== 'Maintenance');
    }

    const otherBookings = bookings.filter(
        b => b.id !== booking?.id && (b.status === 'Approved' || b.status === 'Ongoing')
    );

    return filtered.filter(v => {
      if (v.firestoreStatus === 'Maintenance') return false;
      const vehicleBookings = otherBookings.filter(b => b.vehicleId === v.id);
      return !vehicleBookings.some(b => checkOverlap(b, newBooking));
    });
}, [form.watch('date'), form.watch('returnDate'), form.watch('goingTime'), form.watch('comebackTime'), allVehicles, bookings, booking, activeTab]);


  useEffect(() => {
    if (isOpen) {
      if (isEditMode && booking) {
        form.reset({
          ...defaultValues,
          date: parseISO(booking.startDate),
          returnDate: parseISO(booking.endDate),
          driver: booking.driver,
          attendees: booking.attendees || []
        });
      } else {
        form.reset(defaultValues);
      }
    }
  }, [isOpen, defaultValues, form, isEditMode, booking]);
  
  useEffect(() => {
    const isMotorcycle = currentVehicle.type === 'ລົດຈັກ';
    if (!isEditMode) {
      if (isMotorcycle) {
        if (user?.displayName) {
          form.setValue("attendees", [user.displayName]);
        }
        form.setValue("driver", 'ຂໍຂັບເອງ');
      } else {
        if (isAttendee && user?.displayName) {
          form.setValue("attendees", [user.displayName]);
        }
        form.setValue("driver", 'ກຳນົດໃຫ້ໂອໂຕ');
      }
    }
  }, [currentVehicle, isEditMode, user, form, isAttendee]);

  function onSubmit(data: BookingFormValues) {
    if (isEditMode && booking) {
      updateBooking(booking.id, {
        ...booking,
        startDate: format(data.date, "yyyy-MM-dd"),
        endDate: format(data.returnDate, "yyyy-MM-dd"),
        vehicleId: currentVehicle.id,
        vehicle: currentVehicle.name,
        imageUrl: currentVehicle.imageUrl,
        dataAiHint: currentVehicle.dataAiHint,
        ...data
      });
      toast({
        title: "Booking Updated",
        description: `Your booking for ${currentVehicle.name} has been updated.`,
      });
    } else {
      onBookingCreated({
        vehicle: currentVehicle,
        startDate: format(data.date, "yyyy-MM-dd"),
        endDate: format(data.returnDate, "yyyy-MM-dd"),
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
        description: `Your request for ${currentVehicle.name} has been submitted.`,
      });
    }
    onOpenChange(false);
    form.reset();
  }

  const driverOptions = [
    { id: 'auto', name: 'ກຳນົດໃຫ້ໂອໂຕ' },
    { id: 'self', name: 'ຂໍຂັບເອງ' }
  ];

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

  const showCreateOption = attendeeSearch && !attendees.some(att => 
    att.name.toLowerCase() === attendeeSearch.toLowerCase()
  );

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <DialogTitle>{isEditMode ? 'ແກ້ໄຂການຈອງ' : 'ຈອງລົດ'}</DialogTitle>
             <Popover open={vehicleComboboxOpen} onOpenChange={setVehicleComboboxOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        className="w-[250px] justify-between"
                    >
                        <span className="truncate">{currentVehicle.name} ({currentVehicle.licensePlate})</span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                        <CommandInput placeholder="ຄົ້ນຫາລົດ..." />
                        <CommandList>
                        <CommandEmpty>No vehicle found.</CommandEmpty>
                        <CommandGroup>
                            {availableVehiclesForBooking.map((v) => (
                                <CommandItem
                                    key={v.id}
                                    value={`${v.name} ${v.licensePlate}`}
                                    onSelect={() => {
                                        setCurrentVehicle(v);
                                        setVehicleComboboxOpen(false);
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            currentVehicle.id === v.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {v.name} ({v.licensePlate})
                                </CommandItem>
                            ))}
                        </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
          </div>
          <DialogDescription>
            {isEditMode ? 'ອັບເດດລາຍລະອຽດສຳລັບການຈອງນີ້.' : 'ກະລຸນາຕື່ມແບບຟອມຂ້າງລຸ່ມນີ້ເພື່ອຂໍຈອງລົດຄັນນີ້.'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto pr-6 -mr-6">
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>ວັນທີເລີ່ມ</FormLabel>
                      <Popover modal={false}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>ເລືອກວັນທີ</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => isBefore(date, startOfDay(new Date()))}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="returnDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>ວັນທີກັບ</FormLabel>
                      <Popover modal={false}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>ເລືອກວັນທີກັບ</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => {
                                const startDate = form.getValues("date");
                                return isBefore(date, startOfDay(startDate || new Date()));
                            }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               <div className="grid grid-cols-2 gap-4">
                 <FormField
                  control={form.control}
                  name="goingTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ເວລາໄປ</FormLabel>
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
                      <FormLabel>ເວລາກັບ</FormLabel>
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
                      <FormLabel>ຈຸດປະສົງ</FormLabel>
                      <FormControl>
                        <Textarea placeholder="ເຊັ່ນ: ໄປປະຊຸມ, ສົ່ງເອກະສານ, etc." {...field} />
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
                        <FormLabel>ຕົ້ນທາງ</FormLabel>
                        <FormControl>
                            <Input placeholder="ຕົວຢ່າງ:​ ສຳນັກງານໃຫ່ຍ CSE" {...field} />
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
                        <FormLabel>ປາຍທາງ</FormLabel>
                        <FormControl>
                            <Input placeholder="ຕົວຢ່າງ: ທະນາຄານ XYZ" {...field} />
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
                            <FormLabel>ຜູ້ຮ່ວມເດີນທາງ</FormLabel>
                            <Popover open={attendeeComboboxOpen} onOpenChange={setAttendeeComboboxOpen}>
                                <PopoverTrigger asChild>
                                    <FormControl>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            className="w-full justify-between font-normal"
                                        >
                                            <span className="truncate">
                                                {field.value && field.value.length > 0 ? field.value.join(', ') : "ເລືອກຜູ້ຮ່ວມເດີນທາງ"}
                                            </span>
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                    <Command>
                                        <CommandInput 
                                            placeholder="ຄົ້ນຫາ ຫຼື ເພີ່ມຜູ້ເດີນທາງ..."
                                            value={attendeeSearch}
                                            onValueChange={setAttendeeSearch}
                                        />
                                        <CommandList>
                                        <CommandEmpty>
                                            {showCreateOption ? (
                                                <Button
                                                    variant="ghost"
                                                    className="w-full justify-start"
                                                    onClick={() => handleCreateAttendee(attendeeSearch)}
                                                >
                                                    <PlusCircle className="mr-2 h-4 w-4" />
                                                    ເພີ່ມ "{attendeeSearch}"
                                                </Button>
                                            ) : (
                                                "ບໍ່ພົບຜູ້ເດີນທາງ."
                                            )}
                                        </CommandEmpty>
                                        <CommandGroup>
                                            {attendees.map((attendee) => (
                                                <CommandItem
                                                    value={attendee.name}
                                                    key={attendee.id}
                                                    onSelect={() => {
                                                        const currentValues = field.value || [];
                                                        const newValues = currentValues.includes(attendee.name)
                                                            ? currentValues.filter(v => v !== attendee.name)
                                                            : [...currentValues, attendee.name];
                                                        form.setValue("attendees", newValues);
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
                            <FormLabel>ຄົນຂັບ</FormLabel>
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
                                    >
                                        {field.value
                                        ? driverOptions.find(
                                            (option) => option.name === field.value
                                            )?.name
                                        : "ເລືອກຄົນຂັບ"}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                    </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                    <Command>
                                    <CommandGroup>
                                        {driverOptions.map((option) => (
                                        <CommandItem
                                            value={option.name}
                                            key={option.id}
                                            onSelect={() => {
                                                form.setValue("driver", option.name)
                                                setDriverComboboxOpen(false);
                                            }}
                                        >
                                            <Check
                                            className={cn(
                                                "mr-2 h-4 w-4",
                                                option.name === field.value
                                                ? "opacity-100"
                                                : "opacity-0"
                                            )}
                                            />
                                            {option.name}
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
          <Button type="submit" onClick={form.handleSubmit(onSubmit)}>
            {isEditMode ? 'ບັນທຶກການປ່ຽນແປງ' : 'ກົດສ້າງ'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
    
    
