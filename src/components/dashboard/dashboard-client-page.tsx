
"use client"

import { Car, Users, CalendarCheck, CheckCircle, XCircle, Wrench, ShieldCheck, UserCheck, UserX, Clock, ThumbsUp, Truck, Activity, ChevronLeft, ChevronRight, Calendar, User, LineChart, Star, BarChart as BarChartIcon, ClipboardList, PlaneTakeoff, Hourglass, Shield, UserCog, FileText, FileDown } from "lucide-react";
import { StatsCard } from "@/components/dashboard/stats-card";
import { useAppContext } from "@/context/app-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useMemo, useEffect, useCallback } from "react";
import { isToday, isThisWeek, isThisMonth, isThisYear, parseISO, getWeek, getYear, getMonth, startOfWeek, endOfWeek, setWeek, parse, addWeeks, subWeeks, eachDayOfInterval, format, isSameDay, setYear, setMonth, isWithinInterval, differenceInHours } from "date-fns";
import type { Booking, Driver, ArrivalPoint, Vehicle } from "@/lib/types";
import { DriverFeedbackList } from "@/components/dashboard/driver-feedback-list";
import { CarWorkloadChart } from "@/components/dashboard/car-workload-chart";
import { CarUtilizationGauge } from "@/components/dashboard/car-utilization-gauge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getWeeksInYear, haversineDistance, downloadToExcel } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApprovedTrips } from "@/components/dashboard/approved-trips";
import { OngoingTrips } from "@/components/dashboard/ongoing-trips";
import { DriverUtilizationGauge } from "@/components/dashboard/driver-utilization-gauge";
import { BookingStatusCard } from "@/components/dashboard/booking-status-card";
import { PeakUtilizationChart } from "@/components/dashboard/peak-utilization-chart";
import { DriverWorkloadChart } from "@/components/dashboard/driver-workload-chart";
import { DriverDistanceChart } from "@/components/dashboard/driver-distance-chart";
import { Separator } from "../ui/separator";
import { VehicleDistanceChart } from "./vehicle-distance-chart";
import { DateRange } from "react-day-picker";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Calendar as CalendarComponent } from "../ui/calendar";

type View = 'Today' | 'Week' | 'Month' | 'Year' | 'Custom';

export function DashboardClientPage() {
  const { vehicles, drivers, bookings, loadingVehicles, loadingDrivers, attendees, approvers, reporters, startBooking, addArrival, finishBooking, cancelBooking } = useAppContext();
  const [view, setView] = useState<View>('Year');
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

  const allBookings = useMemo(() => [
    ...bookings.requesting,
    ...bookings.approved,
    ...bookings.ongoing,
    ...bookings.completed,
  ], [bookings]);
  
  const completedBookings = useMemo(() => bookings.completed.filter(b => b.status === 'Completed'), [bookings.completed]);
  
  const filteredBookings = useMemo(() => {
    const filterFn = (booking: Booking) => {
        try {
            const bookingDate = parseISO(booking.startDate);
            if (view === 'Custom' && dateRange?.from && dateRange?.to) {
                return isWithinInterval(bookingDate, { start: dateRange.from, end: dateRange.to });
            }
            switch (view) {
                case 'Today': return isToday(bookingDate);
                case 'Week': return isThisWeek(bookingDate, { weekStartsOn: 1 });
                case 'Month': return isThisMonth(bookingDate);
                case 'Year': return isThisYear(bookingDate);
                default: return true;
            }
        } catch (e) {
            return false;
        }
    };
    return allBookings.filter(filterFn);
  }, [allBookings, view, dateRange]);

  const filteredCompletedBookings = useMemo(() => {
    return filteredBookings.filter(b => b.status === 'Completed');
  }, [filteredBookings]);

  const handleSetView = (newView: View) => {
    setView(newView);
    if (newView !== 'Custom') {
        setDateRange(undefined);
    }
  };

  const approvedBookingsList = useMemo(() => {
    return bookings.approved.map(b => {
        const vehicle = vehicles.find(v => v.id === b.vehicleId);
        return `${b.vehicle} (${vehicle?.licensePlate || 'N/A'}) - ${b.driver}`;
    });
  }, [bookings.approved, vehicles]);
  
  const ongoingBookingsList = useMemo(() => {
    return bookings.ongoing.map(b => {
        const vehicle = vehicles.find(v => v.id === b.vehicleId);
        return `${b.vehicle} (${vehicle?.licensePlate || 'N/A'}) - ${b.driver}`;
    });
  }, [bookings.ongoing, vehicles]);

  const requestingBookingsList = useMemo(() => {
    return bookings.requesting.map(b => {
        const vehicle = vehicles.find(v => v.id === b.vehicleId);
        return `${b.user} - ${b.vehicle}`;
    });
  }, [bookings.requesting, vehicles]);

  const totalCars = vehicles.length;
  const availableCarsList = vehicles.filter(v => v.status === 'Available');
  const availableCars = availableCarsList.length;
  const maintenanceCarsList = vehicles.filter(v => v.status === 'Maintenance');
  const maintenanceCars = maintenanceCarsList.length;


  const totalDrivers = drivers.length;
  const availableDriversList = drivers.filter(d => d.status === 'Available');
  const availableDrivers = availableDriversList.length;
  const onLeaveDriversList = drivers.filter(d => d.status === 'Take leave');
  const onLeaveDrivers = onLeaveDriversList.length;
  
  const driversWithApproved = new Set(bookings.approved.map(b => b.driver)).size;
  const driversWithOngoing = new Set(bookings.ongoing.map(b => b.driver)).size;
  const driversWithCompleted = new Set(bookings.completed.filter(b => b.status === 'Completed').map(b => b.driver)).size;

  const activeDriverCount = new Set([...bookings.approved, ...bookings.ongoing, ...bookings.completed.filter(b => b.status === 'Completed')].map(b => b.driver)).size;

  const isLoading = loadingVehicles || loadingDrivers;

  const feedbackData = useMemo(() => {
    return bookings.completed.filter(b => b.status === 'Completed' && b.rating);
  }, [bookings.completed]);

  const activeBookingsForChart = useMemo(() => {
    return allBookings.filter(b => b.status === 'Approved' || b.status === 'Ongoing');
  }, [allBookings]);

  const handleExportAll = () => {
    const carWorkloadData = Object.entries(
        filteredCompletedBookings.reduce((acc: { [key: string]: number }, booking) => {
            if (booking.vehicle) {
                acc[booking.vehicle] = (acc[booking.vehicle] || 0) + 1;
            }
            return acc;
        }, {})
    ).map(([name, count]) => ({ name, bookings: count }))
     .sort((a, b) => b.bookings - a.bookings)
     .slice(0, 10);

    const driverWorkloadData = Object.entries(
      filteredBookings.reduce((acc: { [key: string]: number }, booking) => {
        if (booking.driver && booking.driver !== "ກຳນົດໃຫ້ໂອໂຕ" && booking.driver !== "ຂໍຂັບເອງ") {
          if (acc.hasOwnProperty(booking.driver)) {
            acc[booking.driver]++;
          } else {
             const driverExists = drivers.some(d => d.name === booking.driver);
             if(driverExists) acc[booking.driver] = 1;
          }
        }
        return acc;
      }, drivers.reduce((acc: { [key: string]: number }, driver) => {
        acc[driver.name] = 0;
        return acc;
      }, {}))
    ).map(([name, count]) => ({ name, trips: count }))
     .sort((a, b) => b.trips - a.trips);

    const driverDistanceData = Object.entries(
      filteredCompletedBookings.reduce((acc: { [key: string]: number }, booking) => {
        if (booking.driver && booking.driver !== "ກຳນົດໃຫ້ໂອໂຕ" && booking.driver !== "ຂໍຂັບເອງ" && booking.startKilometers !== undefined && booking.endKilometers !== undefined) {
          if (acc.hasOwnProperty(booking.driver)) {
              const distance = booking.endKilometers - booking.startKilometers;
              if(distance > 0) acc[booking.driver] += distance;
          }
        }
        return acc;
      }, drivers.reduce((acc: { [key: string]: number }, driver) => {
        acc[driver.name] = 0;
        return acc;
      }, {}))
    ).map(([name, distance]) => ({ name, distance: Math.round(distance) }))
     .filter(item => item.distance > 0)
     .sort((a, b) => b.distance - a.distance);
    
    const vehicleDistanceData = Object.entries(
        filteredCompletedBookings.reduce((acc: { [key: string]: number }, booking) => {
          if (booking.vehicleId && booking.startKilometers !== undefined && booking.endKilometers !== undefined) {
              const vehicleName = vehicles.find(v => v.id === booking.vehicleId)?.name || booking.vehicle;
              const distance = booking.endKilometers - booking.startKilometers;
              if (distance > 0) {
                  acc[vehicleName] = (acc[vehicleName] || 0) + distance;
              }
          }
          return acc;
        }, vehicles.reduce((acc: { [key: string]: number }, vehicle) => {
            acc[vehicle.name] = 0;
            return acc;
        }, {}))
    ).map(([name, distance]) => ({ name, distance: Math.round(distance) }))
     .filter(item => item.distance > 0)
     .sort((a, b) => b.distance - a.distance);

    const sheets = [
      { sheetName: "Car Workload", data: carWorkloadData },
      { sheetName: "Driver Workload", data: driverWorkloadData },
      { sheetName: "Driver Distance", data: driverDistanceData },
      { sheetName: "Vehicle Distance", data: vehicleDistanceData },
    ];
    
    downloadToExcel(sheets, "dashboard_reports");
  };

  const handleExportDetailedLog = () => {
    const dataToExport = filteredCompletedBookings.map((b, index) => {
        const vehicle = vehicles.find(v => v.id === b.vehicleId);
        const distance = (b.endKilometers || 0) - (b.startKilometers || 0);
        
        const primaryAttendeeName = (b.attendees && b.attendees.length > 0 ? b.attendees[0] : b.user);
        const primaryAttendee = attendees.find(att => att.name === primaryAttendeeName);
        const department = primaryAttendee ? primaryAttendee.department : 'N/A';

        return {
            'ລໍາດັບ': index + 1,
            'ວັນທີ ເດືອນ ປີ': format(parseISO(b.startDate), 'd-MMM-yy'),
            'ເຫດຜົນການນໍາໃຊ້ລົດ': b.purpose,
            'ທະບຽນລົດ': vehicle?.licensePlate || 'N/A',
            'ພາກສ່ວນຂໍນໍາໃຊ້': department,
            'ໂຊເຟີ': b.driver,
            'ເວລາເລີ່ມນໍາໃຊ້': b.goingTime,
            'ເລກກົງເຕີເລີ່ມ': b.startKilometers,
            'ເວລານໍາໃຊ້ສໍາເລັດ': b.comebackTime,
            'ເລກກົງເຕີສຸດທ້າຍ': b.endKilometers,
            'ໄລຍະທາງ (km)': distance > 0 ? distance : 0,
            'ຈໍານວນຖ້ຽວ': 1,
        };
    });

    downloadToExcel([{ sheetName: 'Detailed Log', data: dataToExport }], "detailed_booking_log");
  };

  return (
    <div className="space-y-6">
       <div className="relative bg-gradient-to-r from-primary to-accent text-primary-foreground p-1 rounded-lg shadow-md flex justify-center items-center mb-6">
            <div className="text-center">
                <h1 className="font-headline text-xl md:text-2xl font-bold">Dashboard</h1>
                <p className="mt-1 text-sm text-primary-foreground/80">
                    ໜ້າສະແດງເຄື່ອງມືໃນການບໍລິຫານຈັດການລົດ ແລະ ໂຊເຟີ
                </p>
            </div>
       </div>
       
       <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleExportAll}>
                    <FileDown className="mr-2 h-4 w-4" />
                    Export All Reports
                </Button>
                <Button size="sm" variant="outline" onClick={handleExportDetailedLog}>
                    <FileDown className="mr-2 h-4 w-4" />
                    Export Detailed Log
                </Button>
            </div>
            <div className="flex items-center justify-end gap-2 flex-wrap">
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant={"outline"}
                            size="sm"
                            className={cn(
                                "w-auto justify-start text-left font-normal",
                                !dateRange && "text-muted-foreground",
                                view === "Custom" && "border-primary"
                            )}
                        >
                            <Calendar className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (
                                dateRange.to ? (
                                <>
                                    {format(dateRange.from, "LLL dd, y")} -{" "}
                                    {format(dateRange.to, "LLL dd, y")}
                                </>
                                ) : (
                                format(dateRange.from, "LLL dd, y")
                                )
                            ) : (
                                <span>Pick a date</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                        <CalendarComponent
                            initialFocus
                            mode="range"
                            defaultMonth={dateRange?.from}
                            selected={dateRange}
                            onSelect={(range) => {
                                setDateRange(range);
                                if (range?.from && range?.to) {
                                    setView('Custom');
                                }
                            }}
                            numberOfMonths={2}
                        />
                    </PopoverContent>
                </Popover>
                {(['Today', 'Week', 'Month', 'Year'] as View[]).map(v => (
                    <Button 
                        key={v}
                        variant={view === v ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleSetView(v)}
                    >
                        {v}
                    </Button>
                ))}
            </div>
        </div>
       
        <div className="space-y-4">
            {isLoading ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                   <Card key={i}>
                        <CardContent className="p-4 flex items-center gap-4">
                            <Skeleton className="h-12 w-12 rounded-lg" />
                            <div className="flex-1 space-y-1">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-8 w-12" />
                            </div>
                        </CardContent>
                   </Card>
                ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">ຈຳນວນກິດຈະກຳ ແຕ່ລະປະເພດ</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            <BookingStatusCard
                                title="ລໍຖ້າອະນຸມັດ"
                                subtitle=""
                                count={bookings.requesting.length}
                                icon={Hourglass}
                                variant="requesting"
                                items={requestingBookingsList}
                            />
                            <BookingStatusCard
                                title="ອະນຸມັດແລ້ວ"
                                subtitle=""
                                count={bookings.approved.length}
                                icon={ShieldCheck}
                                variant="approved"
                                items={approvedBookingsList}
                            />
                            <BookingStatusCard
                                title="ກຳລັງເດີນທາງ"
                                subtitle=""
                                count={bookings.ongoing.length}
                                icon={Clock}
                                variant="ongoing"
                                items={ongoingBookingsList}
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">ສະຖານະລົດ ແລະ ໂຊເຟີ</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                             <BookingStatusCard
                                title="ລົດຫວ່າງ"
                                subtitle=""
                                count={availableCars}
                                icon={CheckCircle}
                                variant="available"
                                items={availableCarsList.map(v => `${v.name} (${v.licensePlate})`)}
                            />
                            <BookingStatusCard
                                title="ລົດກຳລັງສ້ອມແປງ"
                                subtitle=""
                                count={maintenanceCars}
                                icon={Wrench}
                                variant="maintenance"
                                items={maintenanceCarsList.map(v => `${v.name} (${v.licensePlate})`)}
                            />
                            <Separator className="my-2.5" />
                            <BookingStatusCard
                                title="ໂຊເຟີຫວ່າງ"
                                subtitle=""
                                count={availableDrivers}
                                icon={UserCheck}
                                variant="available"
                                items={availableDriversList.map(d => d.name)}
                            />
                            <BookingStatusCard
                                title="ໂຊເຟີລາພັກ"
                                subtitle=""
                                count={onLeaveDrivers}
                                icon={UserX}
                                variant="maintenance"
                                items={onLeaveDriversList.map(d => d.name)}
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">User Roles</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            <BookingStatusCard
                                title="Attendees"
                                subtitle="Can request bookings"
                                count={attendees.length}
                                icon={Users}
                                variant="available"
                                items={attendees.map(a => a.name)}
                            />
                            <BookingStatusCard
                                title="Drivers"
                                subtitle="Can drive vehicles"
                                count={drivers.length}
                                icon={UserCog}
                                variant="approved"
                                items={drivers.map(d => d.name)}
                            />
                            <BookingStatusCard
                                title="Approvers"
                                subtitle="Can approve bookings"
                                count={approvers.length}
                                icon={Shield}
                                variant="ongoing"
                                items={approvers.map(a => a.name)}
                            />
                            <BookingStatusCard
                                title="Reporters"
                                subtitle="Can view reports"
                                count={reporters.length}
                                icon={FileText}
                                variant="maintenance"
                                items={reporters.map(r => r.name)}
                            />
                        </CardContent>
                    </Card>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2">
                    <DriverUtilizationGauge drivers={drivers} />
                </div>
                <div className="lg:col-span-2">
                    <CarUtilizationGauge vehicles={vehicles} />
                </div>
                <div className="md:col-span-2 lg:col-span-4">
                    <PeakUtilizationChart bookings={activeBookingsForChart} vehicles={vehicles} drivers={drivers} />
                </div>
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
