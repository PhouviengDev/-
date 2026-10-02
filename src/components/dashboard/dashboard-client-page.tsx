
"use client"

import { ArrowRight, Calendar, FileDown, Repeat2 } from "lucide-react";
import { useAppContext } from "@/context/app-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { endOfDay, isThisYear, parseISO, format, isWithinInterval } from "date-fns";
import type { Booking } from "@/lib/types";
import { DriverFeedbackList } from "@/components/dashboard/driver-feedback-list";
import { CarWorkloadChart } from "@/components/dashboard/car-workload-chart";
import { downloadToExcel } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { DriverWorkloadChart } from "@/components/dashboard/driver-workload-chart";
import { DriverDistanceChart } from "@/components/dashboard/driver-distance-chart";
import { VehicleDistanceChart } from "./vehicle-distance-chart";
import { DateRange } from "react-day-picker";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Calendar as CalendarComponent } from "../ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

const BOOKING_STATUS_META: Record<Booking['status'], { label: string; className: string }> = {
  Requesting: { label: 'Requesting', className: 'border-amber-300/30 bg-amber-400/15 text-amber-200' },
  Approved: { label: 'Approved', className: 'border-emerald-300/30 bg-emerald-400/15 text-emerald-200' },
  Ongoing: { label: 'Ongoing', className: 'border-blue-300/30 bg-blue-400/15 text-blue-200' },
  Completed: { label: 'Completed', className: 'border-cyan-300/30 bg-cyan-400/15 text-cyan-200' },
  Cancelled: { label: 'Cancelled', className: 'border-rose-300/30 bg-rose-400/15 text-rose-200' },
  "Don't Approve": { label: 'Not Approved', className: 'border-slate-300/25 bg-slate-400/15 text-slate-200' },
};

const formatTransactionDate = (value: string, pattern: string) => {
  try {
    return format(parseISO(value), pattern);
  } catch {
    return value;
  }
};

export function DashboardClientPage() {
  const { vehicles, drivers, bookings, attendees } = useAppContext();
  const [exportDateRange, setExportDateRange] = useState<DateRange | undefined>(undefined);
  const { toast } = useToast();

  const allBookings = useMemo(() => [
    ...bookings.requesting,
    ...bookings.approved,
    ...bookings.ongoing,
    ...bookings.completed,
  ], [bookings]);
  
  const filteredBookings = useMemo(() => {
    return allBookings.filter(booking => {
        try {
            const bookingDate = parseISO(booking.startDate);
            return isThisYear(bookingDate);
        } catch (e) {
            return false;
        }
    });
  }, [allBookings]);

  const filteredCompletedBookings = useMemo(() => {
    return filteredBookings.filter(b => b.status === 'Completed');
  }, [filteredBookings]);

  const feedbackData = useMemo(() => {
    return bookings.completed.filter(b => b.status === 'Completed' && b.rating);
  }, [bookings.completed]);

  const tripTransactions = useMemo(() => {
    const rangeStart = exportDateRange?.from;
    const rangeEnd = exportDateRange?.to;

    return allBookings
      .filter(booking => {
        try {
          const bookingDate = parseISO(booking.startDate);
          return rangeStart && rangeEnd
            ? isWithinInterval(bookingDate, { start: rangeStart, end: endOfDay(rangeEnd) })
            : isThisYear(bookingDate);
        } catch {
          return false;
        }
      })
      .sort((a, b) => (
        b.startDate.localeCompare(a.startDate)
        || b.goingTime.localeCompare(a.goingTime)
        || b.id.localeCompare(a.id)
      ))
      .slice(0, 50);
  }, [allBookings, exportDateRange]);

  const transferTrips = useMemo(() => {
    const rangeStart = exportDateRange?.from;
    const rangeEnd = exportDateRange?.to;

    return allBookings
      .flatMap(booking => (booking.transferHistory || []).map((transfer, index) => ({
        id: `${booking.id}-${transfer.transferredAt}-${index}`,
        booking,
        transfer,
      })))
      .filter(({ transfer }) => {
        try {
          const transferDate = parseISO(transfer.transferredAt);
          return rangeStart && rangeEnd
            ? isWithinInterval(transferDate, { start: rangeStart, end: endOfDay(rangeEnd) })
            : isThisYear(transferDate);
        } catch {
          return false;
        }
      })
      .sort((a, b) => b.transfer.transferredAt.localeCompare(a.transfer.transferredAt))
      .slice(0, 50);
  }, [allBookings, exportDateRange]);

  const handleExportDetailedLog = () => {
    if (!exportDateRange?.from || !exportDateRange?.to) {
        toast({
            variant: "destructive",
            title: "Date Range Required",
            description: "Please select a date range to export the log.",
        });
        return;
    }

    const dataToExport = allBookings
        .filter(b => {
            if (b.status !== 'Completed') return false;
            try {
                return isWithinInterval(parseISO(b.startDate), { start: exportDateRange.from!, end: exportDateRange.to! });
            } catch (e) {
                return false;
            }
        })
        .sort((a, b) => {
            const dateOrder = a.startDate.localeCompare(b.startDate);
            if (dateOrder !== 0) return dateOrder;

            const timeOrder = a.goingTime.localeCompare(b.goingTime);
            if (timeOrder !== 0) return timeOrder;

            return a.id.localeCompare(b.id);
        })
        .map((b, index) => {
            const vehicle = vehicles.find(v => v.id === b.vehicleId);
            const distance = (b.endKilometers || 0) - (b.startKilometers || 0);
            
            const userRequesting = b.user || 'N/A';
            
            const requester = attendees.find(a => a.email === b.email);
            const department = requester?.department || 'N/A';

            const startTime = b.startedAt ? format(parseISO(b.startedAt), 'HH:mm') : b.goingTime;
            const endTime = b.finishedAt ? format(parseISO(b.finishedAt), 'HH:mm') : b.comebackTime;

            return {
                'ລໍາດັບ': index + 1,
                'ວັນທີ ເດືອນ ປີ': format(parseISO(b.startDate), 'd-MMM-yy'),
                'ຜູ້ຂໍນໍາໃຊ້': userRequesting,
                'ເຫດຜົນການນໍາໃຊ້ລົດ': b.purpose,
                'ທະບຽນລົດ': vehicle?.licensePlate || 'N/A',
                'ພາກສ່ວນຜູ້ຮ່ວມເດີນທາງ': department,
                'ໂຊເຟີ': b.driver,
                'ເວລາເລີ່ມນໍາໃຊ້': startTime,
                'ເລກກົງເຕີເລີ່ມ': b.startKilometers,
                'ເວລານໍາໃຊ້ສໍາເລັດ': endTime,
                'ເລກກົງເຕີສຸດທ້າຍ': b.endKilometers,
                'ໄລຍະທາງ (km)': distance > 0 ? distance : 0,
                'ຈໍານວນຖ້ຽວ': 1,
            };
        });
    
    if (dataToExport.length === 0) {
        toast({
            title: "No Data",
            description: "There is no completed booking data to export for the selected date range.",
        });
        return;
    }

    downloadToExcel([{ sheetName: 'Detailed Log', data: dataToExport }], "detailed_booking_log");
  };

  return (
    <div className="space-y-6">
       <div className="app-hero relative mb-4 flex min-h-16 items-center justify-center rounded-2xl border p-2 text-foreground md:mb-6">
            <div className="text-center">
                <h1 className="font-headline text-xl md:text-2xl font-bold">Dashboard</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    ໜ້າສະແດງຈັດການລາຍງານຕ່າງໆ
                </p>
            </div>
       </div>
       <Tabs defaultValue="trip-transaction" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3 gap-1 p-1">
                <TabsTrigger
                    value="trip-transaction"
                    className="min-w-0 whitespace-normal px-1.5 py-2 text-center text-[11px] leading-tight sm:px-3 sm:text-sm"
                >
                    Trip Transaction
                </TabsTrigger>
                <TabsTrigger
                    value="user-comment"
                    className="min-w-0 whitespace-normal px-1.5 py-2 text-center text-[11px] leading-tight sm:px-3 sm:text-sm"
                >
                    User Comment
                </TabsTrigger>
                <TabsTrigger
                    value="driver-performance"
                    className="min-w-0 whitespace-normal px-1.5 py-2 text-center text-[11px] leading-tight sm:px-3 sm:text-sm"
                >
                    Driver Performance
                </TabsTrigger>
            </TabsList>

            <TabsContent value="trip-transaction" className="mt-0 space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Report the Trip</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        id="export-date"
                                        variant="outline"
                                        size="sm"
                                        className={cn(
                                            "w-full justify-start text-left font-normal sm:w-[280px]",
                                            !exportDateRange && "text-muted-foreground"
                                        )}
                                    >
                                        <Calendar className="mr-2 h-4 w-4" />
                                        {exportDateRange?.from ? (
                                            exportDateRange.to ? (
                                            <>
                                                {format(exportDateRange.from, "LLL dd, y")} -{" "}
                                                {format(exportDateRange.to, "LLL dd, y")}
                                            </>
                                            ) : (
                                            format(exportDateRange.from, "LLL dd, y")
                                            )
                                        ) : (
                                            <span>Pick a date range for export</span>
                                        )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <CalendarComponent
                                        initialFocus
                                        mode="range"
                                        defaultMonth={exportDateRange?.from}
                                        selected={exportDateRange}
                                        onSelect={setExportDateRange}
                                        numberOfMonths={2}
                                    />
                                </PopoverContent>
                            </Popover>
                            <Button size="sm" onClick={handleExportDetailedLog}>
                                <FileDown className="mr-2 h-4 w-4" />
                                Export to Excel
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <Card className="min-w-0">
                        <CardHeader>
                            <CardTitle>Trip Transaction List</CardTitle>
                            <CardDescription>
                                {exportDateRange?.from && exportDateRange?.to
                                    ? "Bookings within the selected report period."
                                    : "The latest 50 booking transactions from this year."}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {tripTransactions.length === 0 ? (
                                <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center">
                                    <Calendar className="mb-2 h-6 w-6 text-primary" />
                                    <p className="font-medium">No trip transactions found</p>
                                    <p className="text-xs text-muted-foreground">
                                        Choose another report period to view booking activity.
                                    </p>
                                </div>
                            ) : (
                                <ScrollArea className="h-[min(52vh,32rem)] pr-3">
                                    <div className="space-y-2.5">
                                        {tripTransactions.map(booking => {
                                            const vehicle = vehicles.find(item => item.id === booking.vehicleId);
                                            const status = BOOKING_STATUS_META[booking.status];

                                            return (
                                                <article
                                                    key={booking.id}
                                                    className="rounded-xl border border-border/70 bg-background/25 p-3 shadow-sm"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="truncate font-semibold">{booking.vehicle}</p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {vehicle?.licensePlate || "No plate"}
                                                            </p>
                                                        </div>
                                                        <Badge
                                                            variant="outline"
                                                            className={cn("shrink-0", status.className)}
                                                        >
                                                            {status.label}
                                                        </Badge>
                                                    </div>
                                                    <div className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
                                                        <p>
                                                            {formatTransactionDate(booking.startDate, "dd MMM yyyy")} · {booking.goingTime}–{booking.comebackTime}
                                                        </p>
                                                        <p className="truncate sm:text-right">User: {booking.user}</p>
                                                    </div>
                                                    <div className="mt-2 flex min-w-0 items-center gap-1.5 text-xs">
                                                        <span className="truncate">{booking.fromDestination || "N/A"}</span>
                                                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" />
                                                        <span className="truncate">{booking.toDestination || "N/A"}</span>
                                                    </div>
                                                    <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                                                        {booking.purpose || "No purpose provided"}
                                                    </p>
                                                </article>
                                            );
                                        })}
                                    </div>
                                </ScrollArea>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="min-w-0">
                        <CardHeader>
                            <CardTitle>Transfer Trip Information</CardTitle>
                            <CardDescription>
                                Recorded driver reassignments for the selected report period.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {transferTrips.length === 0 ? (
                                <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center">
                                    <Repeat2 className="mb-2 h-6 w-6 text-primary" />
                                    <p className="font-medium">No transfer records found</p>
                                    <p className="max-w-sm text-xs text-muted-foreground">
                                        New driver transfers will appear here automatically. Earlier transfers were not recorded by the previous system.
                                    </p>
                                </div>
                            ) : (
                                <ScrollArea className="h-[min(52vh,32rem)] pr-3">
                                    <div className="space-y-2.5">
                                        {transferTrips.map(({ id, booking, transfer }) => {
                                            const vehicle = vehicles.find(item => item.id === booking.vehicleId);

                                            return (
                                                <article
                                                    key={id}
                                                    className="rounded-xl border border-border/70 bg-background/25 p-3 shadow-sm"
                                                >
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="min-w-0">
                                                            <p className="truncate font-semibold">{booking.vehicle}</p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {vehicle?.licensePlate || "No plate"}
                                                            </p>
                                                        </div>
                                                        <span className="shrink-0 text-right text-[11px] text-muted-foreground">
                                                            {formatTransactionDate(transfer.transferredAt, "dd MMM yyyy, HH:mm")}
                                                        </span>
                                                    </div>
                                                    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-lg border border-border/60 bg-background/30 p-2">
                                                        <div className="min-w-0">
                                                            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Previous driver</p>
                                                            <p className="break-words text-sm font-semibold">{transfer.fromDriver}</p>
                                                        </div>
                                                        <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
                                                        <div className="min-w-0 text-right">
                                                            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">New driver</p>
                                                            <p className="break-words text-sm font-semibold">{transfer.toDriver}</p>
                                                        </div>
                                                    </div>
                                                    <p className="mt-2 text-xs text-muted-foreground">
                                                        Transferred by: {transfer.transferredBy || transfer.transferredByEmail || "Unknown user"}
                                                    </p>
                                                </article>
                                            );
                                        })}
                                    </div>
                                </ScrollArea>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </TabsContent>

            <TabsContent value="user-comment" className="mt-0">
                <DriverFeedbackList drivers={drivers} feedback={feedbackData} />
            </TabsContent>

            <TabsContent value="driver-performance" className="mt-0">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <DriverWorkloadChart bookings={filteredBookings} drivers={drivers} />
                    <DriverDistanceChart bookings={filteredCompletedBookings} drivers={drivers} />
                    <CarWorkloadChart bookings={filteredCompletedBookings} />
                    <VehicleDistanceChart bookings={filteredCompletedBookings} vehicles={vehicles} />
                </div>
            </TabsContent>
       </Tabs>
    </div>
  );
}
