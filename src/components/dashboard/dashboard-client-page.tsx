
"use client"

import { ArrowRight, Calendar, Repeat2, UserRound } from "lucide-react";
import { useAppContext } from "@/context/app-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMemo } from "react";
import { isThisYear, parseISO, format } from "date-fns";
import { DriverFeedbackList } from "@/components/dashboard/driver-feedback-list";
import { CarWorkloadChart } from "@/components/dashboard/car-workload-chart";
import { DriverWorkloadChart } from "@/components/dashboard/driver-workload-chart";
import { DriverDistanceChart } from "@/components/dashboard/driver-distance-chart";
import { VehicleDistanceChart } from "./vehicle-distance-chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const formatTransactionDate = (value: string, pattern: string) => {
  try {
    return format(parseISO(value), pattern);
  } catch {
    return value;
  }
};

export function DashboardClientPage() {
  const { vehicles, drivers, attendees, bookings } = useAppContext();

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
    return allBookings
      .filter(booking => {
        if (booking.status !== 'Completed') return false;

        try {
          return isThisYear(parseISO(booking.startDate));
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
  }, [allBookings]);

  const transferTrips = useMemo(() => {
    return allBookings
      .flatMap(booking => (booking.transferHistory || []).map((transfer, index) => ({
        id: `${booking.id}-${transfer.transferredAt}-${index}`,
        booking,
        transfer,
      })))
      .filter(({ transfer }) => {
        try {
          return isThisYear(parseISO(transfer.transferredAt));
        } catch {
          return false;
        }
      })
      .sort((a, b) => b.transfer.transferredAt.localeCompare(a.transfer.transferredAt))
      .slice(0, 50);
  }, [allBookings]);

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
                    value="user-comment"
                    className="min-w-0 whitespace-normal px-1.5 py-2 text-center text-[11px] leading-tight sm:px-3 sm:text-sm"
                >
                    ຄຳຄິດເຫັນຜູ້ໃຊ້
                </TabsTrigger>
                <TabsTrigger
                    value="driver-performance"
                    className="min-w-0 whitespace-normal px-1.5 py-2 text-center text-[11px] leading-tight sm:px-3 sm:text-sm"
                >
                    ປະສິດທິພາບໂຊເຟີ
                </TabsTrigger>
                <TabsTrigger
                    value="trip-transaction"
                    className="min-w-0 whitespace-normal px-1.5 py-2 text-center text-[11px] leading-tight sm:px-3 sm:text-sm"
                >
                    ລາຍການຖ້ຽວ
                </TabsTrigger>
            </TabsList>

            <TabsContent value="trip-transaction" className="mt-0 space-y-4">
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <Card className="min-w-0">
                        <CardHeader>
                            <CardTitle>ລາຍການຖ້ຽວສຳເລັດ</CardTitle>
                            <CardDescription>
                                ສະແດງ 50 ຖ້ຽວເດີນທາງທີ່ສຳເລັດຫຼ້າສຸດຂອງປີນີ້.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {tripTransactions.length === 0 ? (
                                <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center">
                                    <Calendar className="mb-2 h-6 w-6 text-primary" />
                                    <p className="font-medium">ບໍ່ພົບລາຍການຖ້ຽວສຳເລັດ</p>
                                    <p className="text-xs text-muted-foreground">
                                        ຍັງບໍ່ມີຖ້ຽວເດີນທາງທີ່ສຳເລັດໃນປີນີ້.
                                    </p>
                                </div>
                            ) : (
                                <ScrollArea className="h-[min(52vh,32rem)] pr-3">
                                    <div className="space-y-2.5">
                                        {tripTransactions.map(booking => {
                                            const vehicle = vehicles.find(item => item.id === booking.vehicleId);
                                            const driverName = booking.driver?.trim() || "ບໍ່ລະບຸໂຊເຟີ";
                                            const normalizedDriverName = driverName.toLocaleLowerCase();
                                            const driverProfile = drivers.find(item => item.name.trim().toLocaleLowerCase() === normalizedDriverName);
                                            const selfDriveProfile = attendees.find(item => item.name.trim().toLocaleLowerCase() === normalizedDriverName);
                                            const driverImageUrl = driverProfile?.imageUrl || selfDriveProfile?.imageUrl;

                                            return (
                                                <article
                                                    key={booking.id}
                                                    className="rounded-xl border border-border/70 bg-background/25 p-3 shadow-sm"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex min-w-0 items-center gap-2">
                                                            <Avatar className="h-9 w-9 shrink-0 border border-primary/35 shadow-sm" title={driverName}>
                                                                {driverImageUrl && <AvatarImage src={driverImageUrl} alt={driverName} />}
                                                                <AvatarFallback className="bg-primary/10 text-primary">
                                                                    <UserRound className="h-4 w-4" />
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div className="min-w-0">
                                                                <p className="truncate font-semibold">{booking.vehicle}</p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {vehicle?.licensePlate || "ບໍ່ມີທະບຽນ"}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <Badge
                                                            variant="outline"
                                                            className="shrink-0 border-cyan-300/30 bg-cyan-400/15 text-cyan-200"
                                                        >
                                                            ສຳເລັດແລ້ວ
                                                        </Badge>
                                                    </div>
                                                    <div className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
                                                        <p>
                                                            {formatTransactionDate(booking.startDate, "dd MMM yyyy")} · {booking.goingTime}–{booking.comebackTime}
                                                        </p>
                                                        <p className="truncate sm:text-right">ຜູ້ຈອງ: {booking.user}</p>
                                                    </div>
                                                    <div className="mt-2 flex min-w-0 items-center gap-1.5 text-xs">
                                                        <span className="truncate">{booking.fromDestination || "N/A"}</span>
                                                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" />
                                                        <span className="truncate">{booking.toDestination || "N/A"}</span>
                                                    </div>
                                                    <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                                                        {booking.purpose || "ບໍ່ລະບຸຈຸດປະສົງ"}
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
                            <CardTitle>ຂໍ້ມູນການໂອນຖ້ຽວເດີນທາງ</CardTitle>
                            <CardDescription>
                                ບັນທຶກການປ່ຽນໂຊເຟີຂອງຖ້ຽວເດີນທາງໃນປີນີ້.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {transferTrips.length === 0 ? (
                                <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center">
                                    <Repeat2 className="mb-2 h-6 w-6 text-primary" />
                                    <p className="font-medium">ບໍ່ພົບຂໍ້ມູນການໂອນຖ້ຽວ</p>
                                    <p className="max-w-sm text-xs text-muted-foreground">
                                        ການປ່ຽນໂຊເຟີໃໝ່ຈະສະແດງຢູ່ນີ້ອັດຕະໂນມັດ. ລະບົບເກົ່າບໍ່ໄດ້ບັນທຶກຂໍ້ມູນກ່ອນໜ້ານີ້.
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
                                                                {vehicle?.licensePlate || "ບໍ່ມີທະບຽນ"}
                                                            </p>
                                                        </div>
                                                        <span className="shrink-0 text-right text-[11px] text-muted-foreground">
                                                            {formatTransactionDate(transfer.transferredAt, "dd MMM yyyy, HH:mm")}
                                                        </span>
                                                    </div>
                                                    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-lg border border-border/60 bg-background/30 p-2">
                                                        <div className="min-w-0">
                                                            <p className="text-[10px] tracking-wide text-muted-foreground">ໂຊເຟີຄົນເກົ່າ</p>
                                                            <p className="break-words text-sm font-semibold">{transfer.fromDriver}</p>
                                                        </div>
                                                        <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
                                                        <div className="min-w-0 text-right">
                                                            <p className="text-[10px] tracking-wide text-muted-foreground">ໂຊເຟີຄົນໃໝ່</p>
                                                            <p className="break-words text-sm font-semibold">{transfer.toDriver}</p>
                                                        </div>
                                                    </div>
                                                    <p className="mt-2 text-xs text-muted-foreground">
                                                        ປ່ຽນໂດຍ: {transfer.transferredBy || transfer.transferredByEmail || "ບໍ່ລະບຸຜູ້ໃຊ້"}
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
