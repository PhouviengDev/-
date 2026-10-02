"use client";

import { useState } from "react";
import { Calendar, FileDown } from "lucide-react";
import { endOfDay, format, isWithinInterval, parseISO, startOfDay } from "date-fns";
import type { DateRange } from "react-day-picker";

import { useAppContext } from "@/context/app-context";
import { useToast } from "@/hooks/use-toast";
import { downloadToExcel } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function TripReportExport() {
  const { allBookings, attendees, vehicles } = useAppContext();
  const [exportDateRange, setExportDateRange] = useState<DateRange>();
  const { toast } = useToast();

  const handleExportDetailedLog = () => {
    if (!exportDateRange?.from || !exportDateRange.to) {
      toast({
        variant: "destructive",
        title: "Date Range Required",
        description: "Please select a complete date range before exporting.",
      });
      return;
    }

    const rangeStart = startOfDay(exportDateRange.from);
    const rangeEnd = endOfDay(exportDateRange.to);
    const dataToExport = allBookings
      .filter(booking => {
        if (booking.status !== "Completed") return false;

        try {
          return isWithinInterval(parseISO(booking.startDate), {
            start: rangeStart,
            end: rangeEnd,
          });
        } catch {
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
      .map((booking, index) => {
        const vehicle = vehicles.find(item => item.id === booking.vehicleId);
        const requester = attendees.find(item => item.email === booking.email);
        const distance = (booking.endKilometers || 0) - (booking.startKilometers || 0);
        const startTime = booking.startedAt
          ? format(parseISO(booking.startedAt), "HH:mm")
          : booking.goingTime;
        const endTime = booking.finishedAt
          ? format(parseISO(booking.finishedAt), "HH:mm")
          : booking.comebackTime;

        return {
          "ລໍາດັບ": index + 1,
          "ວັນທີ ເດືອນ ປີ": format(parseISO(booking.startDate), "d-MMM-yy"),
          "ຜູ້ຂໍນໍາໃຊ້": booking.user || "N/A",
          "ເຫດຜົນການນໍາໃຊ້ລົດ": booking.purpose,
          "ທະບຽນລົດ": vehicle?.licensePlate || "N/A",
          "ພາກສ່ວນຜູ້ຮ່ວມເດີນທາງ": requester?.department || "N/A",
          "ໂຊເຟີ": booking.driver,
          "ເວລາເລີ່ມນໍາໃຊ້": startTime,
          "ເລກກົງເຕີເລີ່ມ": booking.startKilometers,
          "ເວລານໍາໃຊ້ສໍາເລັດ": endTime,
          "ເລກກົງເຕີສຸດທ້າຍ": booking.endKilometers,
          "ໄລຍະທາງ (km)": distance > 0 ? distance : 0,
          "ຈໍານວນຖ້ຽວ": 1,
        };
      });

    if (dataToExport.length === 0) {
      toast({
        title: "No Data",
        description: "There are no completed trips in the selected date range.",
      });
      return;
    }

    downloadToExcel(
      [{ sheetName: "Detailed Log", data: dataToExport }],
      "detailed_booking_log",
    );
  };

  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <CardTitle>Report the Trip</CardTitle>
        <CardDescription>
          Select a date range and export completed trip transactions to Excel.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="admin-export-date"
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal sm:w-[280px]",
                  !exportDateRange && "text-muted-foreground",
                )}
              >
                <Calendar className="mr-2 h-4 w-4 shrink-0" />
                {exportDateRange?.from ? (
                  exportDateRange.to ? (
                    <span className="truncate">
                      {format(exportDateRange.from, "LLL dd, y")} - {format(exportDateRange.to, "LLL dd, y")}
                    </span>
                  ) : (
                    format(exportDateRange.from, "LLL dd, y")
                  )
                ) : (
                  <span>Pick a date range for export</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto max-w-[calc(100vw-2rem)] p-0" align="start">
              <CalendarComponent
                initialFocus
                mode="range"
                defaultMonth={exportDateRange?.from}
                selected={exportDateRange}
                onSelect={setExportDateRange}
                numberOfMonths={1}
              />
            </PopoverContent>
          </Popover>
          <Button onClick={handleExportDetailedLog}>
            <FileDown className="mr-2 h-4 w-4" />
            Export to Excel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
