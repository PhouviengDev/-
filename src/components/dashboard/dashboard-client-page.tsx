
"use client"

import { Calendar, FileDown } from "lucide-react";
import { useAppContext } from "@/context/app-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { isThisYear, parseISO, format, isWithinInterval } from "date-fns";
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
       
       <Card>
            <CardHeader>
                <CardTitle>Export Detailed Report</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                id="export-date"
                                variant={"outline"}
                                size="sm"
                                className={cn(
                                    "w-full sm:w-[280px] justify-start text-left font-normal",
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
       
       <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t pt-6">
            <h3 className="text-lg font-semibold">Dashboard View</h3>
        </div>
       
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2">
                    <CarWorkloadChart bookings={filteredCompletedBookings} />
                </div>
                 <div className="lg:col-span-2">
                    <DriverWorkloadChart bookings={filteredBookings} drivers={drivers} />
                </div>
                <div className="lg:col-span-2">
                    <DriverDistanceChart bookings={filteredCompletedBookings} drivers={drivers} />
                </div>
                <div className="lg:col-span-2">
                    <VehicleDistanceChart bookings={filteredCompletedBookings} vehicles={vehicles} />
                </div>
                <div className="md:col-span-2 lg:col-span-4">
                    <DriverFeedbackList drivers={drivers} feedback={feedbackData} />
                </div>
            </div>
        </div>
    </div>
  );
}
