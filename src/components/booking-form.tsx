
"use client"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { format, isBefore, parse, parseISO, addHours, startOfDay, isAfter } from "date-fns"
import { CalendarIcon, Check, ChevronsUpDown, PlusCircle, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose, DialogDescription } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { toast } from "@/hooks/use-toast"
import type { Vehicle, Booking, Driver } from "@/lib/types"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { useAppContext } from "@/context/app-context"
import { useEffect, useMemo, useState } from "react"
import { checkOverlap } from "@/lib/utils"
import { Badge } from "./ui/badge"

const isIOS = () => {
  if (typeof window === 'undefined') return false
  return [
    'iPad Simulator',
    'iPhone Simulator',
    'iPod Simulator',
    'iPad',
    'iPhone',
    'iPod'
  ].includes(navigator.platform) || 
  (navigator.userAgent.includes("Mac") && "ontouchend" in document)
}

const createBookingFormSchema = (
  bookings: Booking[],
  vehicleId: string,
  booking: Booking | null
) =>
  z.object({
    date: z.date({ required_error: "A booking date is required." }),
    returnDate: z.date({ required_error: "A return date is required." }),
    goingTime: z.string().min(1, "Going time is required."),
    comebackTime: z.string().min(1, "Comeback time is required."),
    purpose: z.string().min(1, "Purpose is required."),
    fromDestination: z.string().min(1, "From destination is required."),
    toDestination: z.string().min(1, "To destination is required."),
    attendees: z.array(z.string()).optional(),
    driver: z.string().min(1, "Driver selection is required."),
    extendReason: z.string().optional(),
  }).refine(
    (data) => {
      if (!data.date || !data.goingTime) return true
      if (booking?.status === 'Ongoing') return true;
      try {
        const bookingDateTime = parse(
          `${format(data.date, "yyyy-MM-dd")} ${data.goingTime}`,
          "yyyy-MM-dd HH:mm",
          new Date()
        )
        if (!booking) {
             return !isBefore(bookingDateTime, new Date())
        }
        return true;
      } catch {
        return true 
      }
    },
    {
      message: "ບໍ່ສາມາດຈອງເວລາໃນອະດີດໄດ້.",
      path: ["goingTime"],
    }
  )
  .superRefine((data, ctx) => {
    if (isBefore(startOfDay(data.returnDate), startOfDay(data.date))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Return date cannot be before the start date.",
        path: ["returnDate"],
      })
    } else if (
      format(data.date, "yyyy-MM-dd") === format(data.returnDate, "yyyy-MM-dd")
    ) {
      try {
        const newBookingStart = parse(
          `${format(data.date, "yyyy-MM-dd")} ${data.goingTime}`,
          "yyyy-MM-dd HH:mm",
          new Date()
        )
        const newBookingEnd = parse(
          `${format(data.date, "yyyy-MM-dd")} ${data.comebackTime}`,
          "yyyy-MM-dd HH:mm",
          new Date()
        )
        if (isBefore(newBookingEnd, newBookingStart)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Comeback time cannot be before going time.",
            path: ["comebackTime"],
          })
        }
      } catch (e) {
      }
    }

    const vehicleBookings = bookings.filter(
      (b) =>
        b.vehicleId === vehicleId &&
        b.id !== booking?.id &&
        (b.status === "Approved" || b.status === "Ongoing" || b.status === "Requesting")
    )

    const newBooking = {
      startDate: format(data.date, "yyyy-MM-dd"),
      endDate: format(data.returnDate, "yyyy-MM-dd"),
      goingTime: data.goingTime,
      comebackTime: data.comebackTime,
    }

    for (const existingBooking of vehicleBookings) {
      if (checkOverlap(existingBooking, newBooking)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `ຊ່ວງເວລານີ້ຊ້ຳກັບການຈອງອື່ນ (${existingBooking.status}): ${format(
            parseISO(existingBooking.startDate),
            "MMM d"
          )} ${existingBooking.goingTime}-${existingBooking.comebackTime}`,
          path: ["goingTime"],
        })
        break
      }
    }
    
    if (booking && booking.status === 'Ongoing') {
      try {
        const originalEndDateTime = parse(`${booking.endDate} ${booking.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
        const newEndDateTime = parse(`${format(data.returnDate, 'yyyy-MM-dd')} ${data.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());

        if (isAfter(newEndDateTime, originalEndDateTime) && (!data.extendReason || data.extendReason.trim() === '')) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "A reason is required to extend the trip.",
                path: ["extendReason"],
            });
        }
      } catch (e) {
      }
    }
  })

type BookingFormValues = z.infer<ReturnType<typeof createBookingFormSchema>>

type BookingFormProps = {
  vehicle: Vehicle
  booking: Booking | null
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onBookingCreated: (
    booking: Omit<
      Booking,
      "id" | "status" | "imageUrl" | "dataAiHint" | "vehicleId" | "user" | "vehicle"
    > & { vehicle: Vehicle }
  ) => void
  initialTime?: string | null
  initialDate?: Date | null
  bookings: Booking[]
  activeTab?: "vehicles" | "motorcycles" | "timeline"
}

type DriverOption = {
  id: string
  name: string
  status?: Driver["status"]
  branch?: string
}

export function BookingForm({
  vehicle,
  booking,
  isOpen,
  onOpenChange,
  onBookingCreated,
  initialTime = null,
  initialDate = null,
  bookings = [],
  activeTab = "vehicles",
}: BookingFormProps) {
  const { user, attendees, updateBooking, addAttendee, vehicles: allVehicles, isAttendee, isApprover, drivers, availableDrivers } =
    useAppContext()
  const [attendeeComboboxOpen, setAttendeeComboboxOpen] = useState(false)
  const [driverComboboxOpen, setDriverComboboxOpen] = useState(false)
  const [vehicleComboboxOpen, setVehicleComboboxOpen] = useState(false)
  const [attendeeSearch, setAttendeeSearch] = useState("")
  const [currentVehicle, setCurrentVehicle] = useState<Vehicle>(vehicle)
  const [isIOSDevice, setIsIOSDevice] = useState(false)
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);

  const isMotorcycle = currentVehicle.type === "ລົດຈັກ";
  
  const currentUserAttendee = user ? attendees.find(a => a.email?.toLowerCase() === user.email?.toLowerCase()) : null;
  const currentUserName = currentUserAttendee?.name || user?.displayName;

  const driverOptions = useMemo<DriverOption[]>(() => {
    if (isMotorcycle) {
      const selfDriveOption = { id: "self", name: "ຂໍຂັບເອງ" };

      if (!isApprover) return [selfDriveOption];

      const allDriverOptions = drivers
        .filter((driver) => driver.name !== currentUserName)
        .map((driver) => ({
          id: driver.id,
          name: driver.name,
          status: driver.status,
          branch: driver.branch || "HQ",
        }));

      return [selfDriveOption, ...allDriverOptions];
    }
    const baseOptions = [
      { id: "auto", name: "ກຳນົດໃຫ້ໂອໂຕ" },
      { id: "self", name: "ຂໍຂັບເອງ" },
    ];
    if (availableDrivers && availableDrivers.length > 0) {
      const vehicleBranch = currentVehicle.branch || "HQ";
      const branchDrivers = availableDrivers.filter(
        d => (d.branch || "HQ") === vehicleBranch
      );
      const driverList = branchDrivers.map(d => ({ id: d.id, name: d.name }));
      return [...baseOptions, ...driverList];
    }
    return baseOptions;
  }, [availableDrivers, isMotorcycle, currentVehicle, isApprover, drivers, currentUserName]);

  useEffect(() => {
    setIsIOSDevice(isIOS())
  }, [])

  useEffect(() => {
    setCurrentVehicle(vehicle)
  }, [vehicle])

  const isEditMode = !!booking
  const isOngoingExtension = isEditMode && booking.status === 'Ongoing';
  const bookingFormSchema = createBookingFormSchema(bookings, currentVehicle.id, booking)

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
        extendReason: booking.extendReason || '',
      }
    }

    const goingTime = initialTime || format(new Date(), "HH:mm")
    const comebackTime = initialTime
      ? format(addHours(parse(initialTime, "HH:mm", new Date()), 1), "HH:mm")
      : ""

    const initialAttendees = (
      isMotorcycle || (isAttendee && currentUserName) ? [currentUserName] : []
    ).filter(Boolean) as string[]
    const initialDriver = isMotorcycle ? "ຂໍຂັບເອງ" : "ກຳນົດໃຫ້ໂອໂຕ"
    const defaultDate = initialDate ? new Date(initialDate) : new Date()

    return {
      date: defaultDate,
      returnDate: new Date(defaultDate),
      goingTime,
      comebackTime,
      purpose: "",
      fromDestination: "",
      toDestination: "",
      attendees: initialAttendees,
      driver: initialDriver,
      extendReason: '',
    }
  }, [isEditMode, booking, initialTime, initialDate, isMotorcycle, currentUserName, isAttendee])

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues,
  })

  useEffect(() => {
    const subscription = form.watch((value, { name, type }) => {
      if (type === 'change' && ['date', 'returnDate', 'goingTime', 'comebackTime'].includes(name as string)) {
        const { date, returnDate, goingTime, comebackTime } = value;
        if (!date || !returnDate || !goingTime || !comebackTime) {
          setConflictWarning(null);
          return;
        }

        const vehicleBookings = bookings.filter(
          (b) =>
            b.vehicleId === currentVehicle.id &&
            b.id !== booking?.id &&
            (b.status === "Approved" || b.status === "Ongoing" || b.status === "Requesting")
        );

        const newBooking = {
          startDate: format(date, "yyyy-MM-dd"),
          endDate: format(returnDate, "yyyy-MM-dd"),
          goingTime,
          comebackTime,
        };

        let warning = null;
        for (const existingBooking of vehicleBookings) {
          if (checkOverlap(existingBooking, newBooking)) {
            warning = `ຊ່ວງເວລານີ້ຊ້ຳກັບການຈອງອື່ນ (${existingBooking.status}): ${format(
                parseISO(existingBooking.startDate),
                "MMM d"
              )} ${existingBooking.goingTime}-${existingBooking.comebackTime}`;
            break;
          }
        }
        setConflictWarning(warning);
      }
    });
    return () => subscription.unsubscribe();
  }, [form, bookings, currentVehicle.id, booking?.id]);

  const watchedDriver = form.watch("driver");
  const isSelfDrive = watchedDriver === 'ຂໍຂັບເອງ';

  const availableVehiclesForBooking = useMemo(() => {
    const newBookingData = form.getValues();
    if (!newBookingData.date || !newBookingData.returnDate) {
        return allVehicles.filter((v) => v.status !== "Maintenance");
    }

    const newBooking = {
      startDate: format(newBookingData.date, "yyyy-MM-dd"),
      endDate: format(newBookingData.returnDate, "yyyy-MM-dd"),
      goingTime: newBookingData.goingTime,
      comebackTime: newBookingData.comebackTime,
    }

    let filtered = allVehicles
    if (activeTab === "vehicles") {
      filtered = allVehicles.filter((v) => v.type !== "ລົດຈັກ")
    } else if (activeTab === "motorcycles") {
      filtered = allVehicles.filter((v) => v.type === "ລົດຈັກ")
    }

    if (!newBookingData.goingTime || !newBookingData.comebackTime) {
      return filtered.filter((v) => v.status !== "Maintenance" && v.bookingStatus !== 'Ongoing')
    }

    const otherBookings = bookings.filter(
      (b) => b.id !== booking?.id && (b.status === "Approved" || b.status === "Ongoing")
    )

    return filtered.filter((v) => {
      if (v.status === "Maintenance" || v.bookingStatus === 'Ongoing') return false
      const vehicleBookings = otherBookings.filter((b) => b.vehicleId === v.id)
      return !vehicleBookings.some((b) => checkOverlap(b, newBooking))
    })
  }, [
    form.watch("date"),
    form.watch("returnDate"),
    form.watch("goingTime"),
    form.watch("comebackTime"),
    allVehicles,
    bookings,
    booking,
    activeTab,
  ])

  useEffect(() => {
    if (isOpen) {
      if (isEditMode && booking) {
        form.reset({
          ...defaultValues,
          date: parseISO(booking.startDate),
          returnDate: parseISO(booking.endDate),
          driver: booking.driver,
          attendees: booking.attendees || [],
          extendReason: booking.extendReason || '',
        })
      } else {
        form.reset(defaultValues)
      }
    }
  }, [isOpen, defaultValues, form, isEditMode, booking])

  useEffect(() => {
    if (!isEditMode) {
      if (isMotorcycle) {
        if (currentUserName) {
          form.setValue("attendees", [currentUserName])
        }
        form.setValue("driver", "ຂໍຂັບເອງ")
      } else {
        if (form.getValues("driver") !== 'ຂໍຂັບເອງ') {
            if (isAttendee && currentUserName) {
              form.setValue("attendees", [currentUserName])
            }
            form.setValue("driver", "ກຳນົດໃຫ້ໂອໂຕ")
        }
      }
    }
  }, [currentVehicle, isEditMode, currentUserName, form, isAttendee, isMotorcycle])
  
  useEffect(() => {
    if (isSelfDrive && currentUserName) {
      if (isEditMode && booking?.userId !== user?.uid && booking?.driver === 'ຂໍຂັບເອງ') {
        return; 
      }
      form.setValue('attendees', [currentUserName]);
    }
  }, [isSelfDrive, currentUserName, form, isEditMode, booking, user]);

  function onSubmit(data: BookingFormValues) {
    if (isEditMode && booking) {
      updateBooking(booking.id, {
        startDate: format(data.date, "yyyy-MM-dd"),
        endDate: format(data.returnDate, "yyyy-MM-dd"),
        vehicleId: currentVehicle.id,
        vehicle: currentVehicle.name,
        imageUrl: currentVehicle.imageUrl,
        dataAiHint: currentVehicle.dataAiHint,
        ...data,
      })
      toast({
        title: "Booking Updated",
        description: `Your booking for ${currentVehicle.name} has been updated.`,
      })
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
      })
      toast({
        title: "Booking Requested",
        description: `Your request for ${currentVehicle.name} has been submitted.`,
      })
    }
    onOpenChange(false)
    form.reset()
  }

  const handleCreateAttendee = async (attendeeName: string) => {
    const newAttendeeData = {
      name: attendeeName,
      mobile: "N/A",
      status: 'Active' as const,
    }
    try {
      await addAttendee(newAttendeeData)
      const currentValues = form.getValues("attendees") || []
      form.setValue("attendees", [...currentValues, attendeeName])
      setAttendeeSearch("")
      toast({
        title: "Attendee Created",
        description: `${attendeeName} has been added and selected.`,
      })
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create attendee.",
      })
    }
  }

  const showCreateOption =
    attendeeSearch &&
    !attendees.some((att) => att.name.toLowerCase() === attendeeSearch.toLowerCase())

  const renderDateField = (field: any, label: string, minDate?: Date, disabled: boolean = false) => {
    if (isIOSDevice) {
      return (
        <FormItem className="space-y-1 sm:space-y-2">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              type="date"
              disabled={disabled}
              value={field.value ? format(field.value, "yyyy-MM-dd") : ""}
              onChange={(e) => {
                const dateString = e.target.value;
                if(dateString) {
                    const [year, month, day] = dateString.split('-').map(Number);
                    const date = new Date(Date.UTC(year, month - 1, day));
                    field.onChange(date);
                } else {
                    field.onChange(null);
                }
              }}
              min={minDate ? format(minDate, "yyyy-MM-dd") : undefined}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      );
    }

    return (
      <FormItem className="flex flex-col space-y-1 sm:space-y-2">
        <FormLabel>{label}</FormLabel>
        <Popover modal={false}>
          <PopoverTrigger asChild>
            <FormControl>
              <Button
                variant={"outline"}
                disabled={disabled}
                className={cn(
                  "w-full pl-3 text-left font-normal",
                  !field.value && "text-muted-foreground"
                )}
              >
                {field.value ? format(field.value, "PPP") : <span>ເລືອກວັນທີ</span>}
                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
              </Button>
            </FormControl>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={field.value}
              onSelect={field.onChange}
              disabled={(date) => (minDate ? isBefore(date, startOfDay(minDate)) : isBefore(date, startOfDay(new Date())))}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <FormMessage />
      </FormItem>
    );
  };

  return (
    <Form {...form}>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="flex max-h-[calc(100dvh-1rem)] flex-col gap-2.5 p-4 sm:max-h-[90vh] sm:max-w-lg sm:gap-4 sm:p-6"
        >
          <DialogHeader className="space-y-1 text-left sm:space-y-1.5">
            <div className="grid grid-cols-2 items-start gap-2">
              <DialogTitle className="col-span-2 pr-8">{isOngoingExtension ? "Extend Trip" : isEditMode ? "ແກ້ໄຂການຈອງ" : "ຈອງລົດ"}</DialogTitle>
              <Popover open={!isOngoingExtension && vehicleComboboxOpen} onOpenChange={setVehicleComboboxOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" className="h-9 w-full min-w-0 justify-between px-3 text-xs sm:h-10 sm:text-sm" disabled={isOngoingExtension}>
                    <span className="truncate">
                      {currentVehicle.name} ({currentVehicle.licensePlate})
                    </span>
                    <ChevronsUpDown className="ml-1.5 h-4 w-4 shrink-0 opacity-50" />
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
                              setCurrentVehicle(v)
                              setVehicleComboboxOpen(false)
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
              <FormField
                control={form.control}
                name="driver"
                render={({ field }) => (
                  <FormItem className="min-w-0 space-y-0">
                    <Popover open={!isOngoingExtension && driverComboboxOpen} onOpenChange={setDriverComboboxOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            disabled={isOngoingExtension}
                            className={cn(
                              "h-9 w-full min-w-0 justify-between px-3 text-xs sm:h-10 sm:text-sm",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            <span className="truncate">
                              {field.value === 'ຂໍຂັບເອງ' && currentUserName ? currentUserName : (field.value || "ເລືອກຄົນຂັບ")}
                            </span>
                            <ChevronsUpDown className="ml-1.5 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                          <CommandInput placeholder="ຄົ້ນຫາຄົນຂັບ..." />
                          <CommandList>
                            <CommandEmpty>ບໍ່ພົບຄົນຂັບ.</CommandEmpty>
                            <CommandGroup>
                              {driverOptions.map((option) => (
                                <CommandItem
                                  value={option.name}
                                  key={option.id}
                                  onSelect={() => {
                                    form.setValue("driver", option.name)
                                    setDriverComboboxOpen(false)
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
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate">
                                      {option.name === 'ຂໍຂັບເອງ' && currentUserName ? currentUserName : option.name}
                                    </p>
                                    {'status' in option && option.status ? (
                                      <p className="truncate text-[10px] text-muted-foreground">
                                        {option.branch} · {option.status}
                                      </p>
                                    ) : null}
                                  </div>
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
            </div>
            <DialogDescription className="text-center text-xs leading-4 sm:text-left sm:text-sm">
              {isEditMode
                ? "ອັບເດດລາຍລະອຽດສຳລັບການຈອງນີ້."
                : "ກະລຸນາຕື່ມແບບຟອມຂ້າງລຸ່ມນີ້ເພື່ອຂໍຈອງລົດຄັນນີ້."}
            </DialogDescription>
            {conflictWarning && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive p-3 rounded-md text-sm flex items-center gap-2 mt-2">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <p>{conflictWarning}</p>
              </div>
            )}
          </DialogHeader>
          <div className="-mr-2 flex-1 overflow-y-auto pr-2 sm:-mr-6 sm:pr-6">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-2.5 [&_label]:text-xs sm:space-y-4 sm:[&_label]:text-sm">
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => renderDateField(field, "ວັນທີເລີ່ມ", undefined, isOngoingExtension)}
                  />
                  <FormField
                    control={form.control}
                    name="returnDate"
                    render={({ field }) =>
                      renderDateField(
                        field,
                        "ວັນທີກັບ",
                        form.getValues("date") || new Date()
                      )
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <FormField
                    control={form.control}
                    name="goingTime"
                    render={({ field }) => (
                      <FormItem className="space-y-1 sm:space-y-2">
                        <FormLabel>ເວລາໄປ</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} disabled={isOngoingExtension} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="comebackTime"
                    render={({ field }) => (
                      <FormItem className="space-y-1 sm:space-y-2">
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
                    <FormItem className="space-y-1 sm:space-y-2">
                      <FormLabel>ຈຸດປະສົງ</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="ເຊັ່ນ: ໄປປະຊຸມ, ສົ່ງເອກະສານ, etc."
                          className="min-h-[60px] sm:min-h-[80px]"
                          {...field}
                          disabled={isOngoingExtension}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 {isOngoingExtension && (
                    <FormField
                        control={form.control}
                        name="extendReason"
                        render={({ field }) => (
                            <FormItem className="space-y-1 sm:space-y-2">
                                <FormLabel>ເຫດຜົນໃນການຕໍ່ເວລາ</FormLabel>
                                <FormControl>
                                    <Textarea
                                        placeholder="ຕົວຢ່າງ: ກອງປະຊຸມເລີກຊ້າ, ລົດຕິດ..."
                                        className="min-h-[60px] sm:min-h-[80px]"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <FormField
                    control={form.control}
                    name="fromDestination"
                    render={({ field }) => (
                      <FormItem className="space-y-1 sm:space-y-2">
                        <FormLabel>ບ່ອນຮັບ</FormLabel>
                        <FormControl>
                          <Input placeholder="ຕົວຢ່າງ:​ ສຳນັກງານໃຫ່ຍ CSE" {...field} disabled={isOngoingExtension}/>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="toDestination"
                    render={({ field }) => (
                      <FormItem className="space-y-1 sm:space-y-2">
                        <FormLabel>ບ່ອນສົ່ງ</FormLabel>
                        <FormControl>
                          <Input placeholder="ຕົວຢ່າງ: ທະນາຄານ XYZ" {...field} disabled={isOngoingExtension} />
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
                    <FormItem className="flex flex-col space-y-1 sm:space-y-2">
                      <FormLabel>ຜູ້ຮ່ວມເດີນທາງ</FormLabel>
                      <Popover open={!isOngoingExtension && attendeeComboboxOpen} onOpenChange={setAttendeeComboboxOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between font-normal"
                              disabled={isSelfDrive || isOngoingExtension}
                            >
                              <span className="truncate">
                                {field.value && field.value.length > 0
                                  ? field.value.join(", ")
                                  : "ເລືອກຜູ້ຮ່ວມເດີນທາງ"}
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
                                      const currentValues = field.value || []
                                      const newValues = currentValues.includes(attendee.name)
                                        ? currentValues.filter((v) => v !== attendee.name)
                                        : [...currentValues, attendee.name]
                                      form.setValue("attendees", newValues)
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
            </form>
          </div>
          <DialogFooter className="flex-shrink-0 pt-1 sm:pt-4">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                ຍົກເລີກ
              </Button>
            </DialogClose>
            <Button type="submit" onClick={form.handleSubmit(onSubmit)}>
              {isEditMode ? "ບັນທຶກການປ່ຽນແປງ" : "ກົດສ້າງ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Form>
  )
}
