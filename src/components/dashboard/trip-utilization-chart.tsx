"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { BarChart3, CalendarDays, Car, Clock3, Route, UserRound } from "lucide-react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Booking, Driver, Vehicle } from "@/lib/types";
import { cn } from "@/lib/utils";

type TripUtilizationChartProps = {
  bookings: Booking[];
  drivers: Driver[];
  vehicles: Vehicle[];
};

type TimelineTrip = {
  booking: Booking;
  driverName: string;
  vehicleName: string;
  licensePlate: string;
  startMinutes: number;
  endMinutes: number;
  startTime: string;
  endTime: string;
  fromDestination: string;
  toDestination: string;
};

type DriverTripGroup = {
  key: string;
  driverName: string;
  driverStatus: Driver["status"] | null;
  trips: TimelineTrip[];
};

const AUTO_ASSIGN_DRIVER = "ກຳນົດໃຫ້ໂອໂຕ";
const SELF_DRIVE_DRIVER = "ຂໍຂັບເອງ";
const HOUR_TICKS = Array.from({ length: 9 }, (_, index) => index * 3);

const DRIVER_STATUS_META: Record<Driver["status"], { label: string; className: string }> = {
  Available: {
    label: "ຫວ່າງ",
    className: "border-cyan-300/40 bg-cyan-400/15 text-cyan-200",
  },
  Approved: {
    label: "ມີຄິວ",
    className: "border-emerald-300/40 bg-emerald-400/15 text-emerald-200",
  },
  Ongoing: {
    label: "ກຳລັງເດີນທາງ",
    className: "border-blue-300/40 bg-blue-400/15 text-blue-200",
  },
  "On trip province": {
    label: "ເດີນທາງຕ່າງແຂວງ",
    className: "border-pink-300/40 bg-pink-400/15 text-pink-200",
  },
  "Take leave": {
    label: "ລາພັກ",
    className: "border-rose-300/40 bg-rose-400/15 text-rose-200",
  },
};

const DRIVER_TRIP_CHART_CONFIG = {
  normalTrips: {
    label: "ຖ້ຽວປົກກະຕິ",
    color: "#49bdd5",
  },
  provinceTrips: {
    label: "ຖ້ຽວຕ່າງແຂວງ",
    color: "#e17daa",
  },
};

function parseTimeToMinutes(value: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return (hours * 60) + minutes;
}

function getTimestampPart(value: string | undefined, pattern: string) {
  if (!value) return null;

  try {
    return format(parseISO(value), pattern);
  } catch {
    return null;
  }
}

function normalizeDriverName(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function getTimelineTrip(
  booking: Booking,
  selectedDate: string,
  vehicles: Vehicle[]
): TimelineTrip | null {
  if (booking.status !== "Completed") return null;

  if (selectedDate < booking.startDate || selectedDate > booking.endDate) return null;

  const actualStartTime = getTimestampPart(booking.startedAt, "HH:mm");
  const actualEndTime = getTimestampPart(booking.finishedAt, "HH:mm");
  const startTime = actualStartTime || booking.goingTime;
  const endTime = actualEndTime || booking.comebackTime;
  const parsedStart = parseTimeToMinutes(startTime);
  const parsedEnd = parseTimeToMinutes(endTime);

  let startMinutes = selectedDate === booking.startDate ? (parsedStart ?? 0) : 0;
  let endMinutes = selectedDate === booking.endDate ? (parsedEnd ?? 1440) : 1440;

  startMinutes = Math.max(0, Math.min(1439, startMinutes));
  endMinutes = Math.max(1, Math.min(1440, endMinutes));
  if (endMinutes <= startMinutes) endMinutes = Math.min(1440, startMinutes + 15);

  const vehicle = vehicles.find(item => item.id === booking.vehicleId);
  const rawDriverName = booking.driver?.trim();
  const driverName = rawDriverName === SELF_DRIVE_DRIVER
    ? `${booking.user} (ຂັບເອງ)`
    : !rawDriverName || rawDriverName === AUTO_ASSIGN_DRIVER
      ? "ຍັງບໍ່ລະບຸໂຊເຟີ"
      : rawDriverName;

  return {
    booking,
    driverName,
    vehicleName: vehicle?.name || booking.vehicle,
    licensePlate: vehicle?.licensePlate || "ບໍ່ມີທະບຽນ",
    startMinutes,
    endMinutes,
    startTime: selectedDate === booking.startDate ? startTime : "00:00",
    endTime: selectedDate === booking.endDate ? endTime : "24:00",
    fromDestination: booking.fromDestination || "N/A",
    toDestination: booking.toDestination || "N/A",
  };
}

export function TripUtilizationChart({ bookings, drivers, vehicles }: TripUtilizationChartProps) {
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [showDriverStatistics, setShowDriverStatistics] = useState(true);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  const timelineTrips = useMemo(() => (
    bookings
      .map(booking => getTimelineTrip(booking, selectedDate, vehicles))
      .filter((trip): trip is TimelineTrip => Boolean(trip))
      .sort((a, b) => (
        a.startMinutes - b.startMinutes
        || a.driverName.localeCompare(b.driverName)
        || a.vehicleName.localeCompare(b.vehicleName)
      ))
  ), [bookings, selectedDate, vehicles]);

  const driverTripGroups = useMemo(() => {
    const groups = new Map<string, DriverTripGroup>();

    drivers.forEach(driver => {
      const driverName = driver.name.trim();
      const key = normalizeDriverName(driverName);
      if (!key || groups.has(key)) return;

      groups.set(key, {
        key,
        driverName,
        driverStatus: driver.status,
        trips: [],
      });
    });

    timelineTrips.forEach(trip => {
      const key = normalizeDriverName(trip.driverName);
      const existingGroup = groups.get(key);

      if (existingGroup) {
        existingGroup.trips.push(trip);
      } else {
        groups.set(key, {
          key,
          driverName: trip.driverName,
          driverStatus: null,
          trips: [trip],
        });
      }
    });

    return Array.from(groups.values())
      .map(group => ({
        ...group,
        trips: group.trips.sort((a, b) => (
          a.startMinutes - b.startMinutes
          || a.vehicleName.localeCompare(b.vehicleName)
        )),
      }))
      .sort((a, b) => a.driverName.localeCompare(b.driverName));
  }, [drivers, timelineTrips]);

  const driverStatisticsData = useMemo(() => (
    driverTripGroups
      .map(group => {
        const provinceTrips = group.trips.filter(trip => (
          trip.booking.startDate !== trip.booking.endDate
        )).length;

        return {
          name: group.driverStatus === "On trip province"
            ? `${group.driverName} (ຕ່າງແຂວງ)`
            : group.driverName,
          normalTrips: group.trips.length - provinceTrips,
          provinceTrips,
          totalTrips: group.trips.length,
        };
      })
      .sort((a, b) => b.totalTrips - a.totalTrips || a.name.localeCompare(b.name))
  ), [driverTripGroups]);

  const summary = useMemo(() => {
    const usedVehicles = new Set(timelineTrips.map(trip => trip.booking.vehicleId));
    const totalMinutes = timelineTrips.reduce(
      (total, trip) => total + (trip.endMinutes - trip.startMinutes),
      0
    );

    return {
      trips: timelineTrips.length,
      drivers: driverTripGroups.length,
      vehicles: usedVehicles.size,
      hours: (totalMinutes / 60).toFixed(1),
    };
  }, [driverTripGroups.length, timelineTrips]);

  return (
    <Card className="min-w-0">
      <CardHeader className="gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <CardTitle>ການນຳໃຊ້ໂຊເຟີ ແລະ ລົດຕາມເວລາ</CardTitle>
          <CardDescription>
            ສະແດງຖ້ຽວທີ່ສຳເລັດແລ້ວທັງໝົດ ຕາມເວລາເລີ່ມ ແລະ ເວລາສິ້ນສຸດໃນວັນທີ່ເລືອກ
          </CardDescription>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-end lg:w-auto">
          <Button
            type="button"
            variant={showDriverStatistics ? "default" : "outline"}
            onClick={() => setShowDriverStatistics(current => !current)}
            aria-expanded={showDriverStatistics}
            className="sm:mb-0"
          >
            <BarChart3 className="mr-2 h-4 w-4" />
            {showDriverStatistics ? "ເຊື່ອງກຣາຟ" : "ເບິ່ງສະຖິຕິໂຊເຟີ"}
          </Button>
          <div className="flex w-full min-w-56 flex-col gap-1.5 text-xs font-medium text-muted-foreground sm:w-auto">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-primary" />
              ເລືອກວັນທີ
            </span>
            <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 min-w-56 justify-between rounded-[10px] px-3 font-medium"
                  aria-label="ເລືອກວັນທີສຳລັບວິເຄາະການນຳໃຊ້ລົດ"
                >
                  <span>{format(parseISO(selectedDate), "dd/MM/yyyy")}</span>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={parseISO(selectedDate)}
                  onSelect={date => {
                    if (!date) return;
                    setSelectedDate(format(date, "yyyy-MM-dd"));
                    setIsDatePickerOpen(false);
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <SummaryItem icon={Route} label="ຈຳນວນຖ້ຽວ" value={String(summary.trips)} />
          <SummaryItem icon={UserRound} label="ໂຊເຟີ" value={String(summary.drivers)} />
          <SummaryItem icon={Car} label="ລົດທີ່ນຳໃຊ້" value={String(summary.vehicles)} />
          <SummaryItem icon={Clock3} label="ຊົ່ວໂມງລວມ" value={summary.hours} />
        </div>

        {showDriverStatistics && driverStatisticsData.length > 0 && (
          <div className="rounded-xl border border-border/70 bg-background/15 p-3">
            <div className="mb-3">
              <h3 className="text-sm font-semibold">ສະຖິຕິຈຳນວນຖ້ຽວຂອງໂຊເຟີ</h3>
              <p className="text-xs text-muted-foreground">ຈຳນວນຖ້ຽວທີ່ສຳເລັດຂອງໂຊເຟີແຕ່ລະຄົນໃນວັນທີ່ເລືອກ</p>
            </div>
            <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <Legend colorClass="bg-[#49bdd5]" label="ຖ້ຽວປົກກະຕິ" />
            </div>
            <ChartContainer
              config={DRIVER_TRIP_CHART_CONFIG}
              className="w-full"
              style={{ height: `${Math.max(280, driverStatisticsData.length * 42)}px` }}
            >
              <BarChart
                accessibilityLayer
                data={driverStatisticsData}
                layout="vertical"
                margin={{ top: 4, right: 28, bottom: 4, left: 12 }}
              >
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, "dataMax + 1"]}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={235}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11 }}
                />
                <ChartTooltip
                  cursor={{ fill: "rgba(73,189,213,0.08)" }}
                  content={<ChartTooltipContent indicator="line" />}
                />
                <Bar
                  dataKey="normalTrips"
                  stackId="trips"
                  fill="var(--color-normalTrips)"
                  radius={[5, 0, 0, 5]}
                />
                <Bar
                  dataKey="provinceTrips"
                  stackId="trips"
                  fill="var(--color-provinceTrips)"
                  radius={[0, 5, 5, 0]}
                >
                  <LabelList
                    dataKey="totalTrips"
                    position="right"
                    className="fill-foreground text-xs font-semibold"
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          </div>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          <Legend colorClass="bg-cyan-400/75" label="ຖ້ຽວປົກກະຕິ" />
          <Legend colorClass="bg-pink-400/75" label="ຖ້ຽວຕ່າງແຂວງ" />
        </div>

        {driverTripGroups.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center">
            <CalendarDays className="mb-2 h-7 w-7 text-primary" />
            <p className="font-medium">ບໍ່ພົບຖ້ຽວເດີນທາງໃນວັນທີ່ເລືອກ</p>
            <p className="text-xs text-muted-foreground">ກະລຸນາເລືອກວັນທີອື່ນເພື່ອເບິ່ງການນຳໃຊ້ໂຊເຟີ ແລະ ລົດ</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border/70">
            <div className="min-w-[980px] p-3">
              <div className="grid grid-cols-[17rem_minmax(0,1fr)] items-end gap-3 border-b border-border/60 pb-2">
                <span className="text-xs font-medium text-muted-foreground">ໂຊເຟີ / ລົດ</span>
                <div className="relative h-5">
                  {HOUR_TICKS.map(hour => (
                    <span
                      key={hour}
                      className="absolute -translate-x-1/2 text-[10px] text-muted-foreground first:translate-x-0 last:-translate-x-full"
                      style={{ left: `${(hour / 24) * 100}%` }}
                    >
                      {String(hour).padStart(2, "0")}:00
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-3">
                {driverTripGroups.map(group => (
                  <section key={group.key} className="overflow-hidden rounded-lg border border-border/55 bg-background/10">
                    <div className="flex items-center gap-2 border-b border-border/50 bg-background/30 px-3 py-2">
                      <UserRound className="h-4 w-4 text-primary" />
                      <h3 className="text-sm font-semibold">
                        {group.driverName} ({group.trips.length})
                      </h3>
                      {group.driverStatus && (
                        <Badge
                          variant="outline"
                          className={cn("ml-auto shrink-0 text-[10px] font-medium", DRIVER_STATUS_META[group.driverStatus].className)}
                        >
                          {DRIVER_STATUS_META[group.driverStatus].label}
                        </Badge>
                      )}
                    </div>
                    <div className="divide-y divide-border/40 px-3">
                      {group.trips.length === 0 ? (
                        <div className="grid min-h-16 grid-cols-[16rem_minmax(0,1fr)] items-center gap-3 py-2">
                          <p className="text-xs text-muted-foreground">ບໍ່ມີຖ້ຽວໃນວັນທີ່ເລືອກ</p>
                          <div
                            className="h-10 rounded-lg border border-dashed border-border/45 bg-background/15"
                            style={{
                              backgroundImage: "repeating-linear-gradient(to right, transparent 0, transparent calc(12.5% - 1px), rgba(148,163,184,0.1) calc(12.5% - 1px), rgba(148,163,184,0.1) 12.5%)",
                            }}
                          />
                        </div>
                      ) : group.trips.map(trip => {
                        const left = (trip.startMinutes / 1440) * 100;
                        const width = ((trip.endMinutes - trip.startMinutes) / 1440) * 100;

                        return (
                          <div
                            key={trip.booking.id}
                            className="grid min-h-20 grid-cols-[16rem_minmax(0,1fr)] items-center gap-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium" title={`${trip.vehicleName} · ${trip.licensePlate}`}>
                                {trip.vehicleName} · {trip.licensePlate}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-foreground" title={`${trip.startTime}–${trip.endTime} · ${trip.fromDestination} → ${trip.toDestination}`}>
                                {trip.startTime}–{trip.endTime} · {trip.fromDestination} → {trip.toDestination}
                              </p>
                            </div>
                            <div
                              className="relative h-10 overflow-hidden rounded-lg border border-border/50 bg-background/25"
                              style={{
                                backgroundImage: "repeating-linear-gradient(to right, transparent 0, transparent calc(12.5% - 1px), rgba(148,163,184,0.16) calc(12.5% - 1px), rgba(148,163,184,0.16) 12.5%)",
                              }}
                            >
                              <div
                                className={cn(
                                  "absolute inset-y-1 flex min-w-10 items-center justify-between gap-2 overflow-hidden rounded-md border px-2 text-[11px] font-semibold shadow-sm",
                                  trip.booking.startDate !== trip.booking.endDate
                                    ? "border-pink-200/60 bg-pink-400/75 text-pink-950"
                                    : "border-cyan-200/60 bg-cyan-400/75 text-cyan-950"
                                )}
                                style={{ left: `${left}%`, width: `${width}%` }}
                                title={`${group.driverName} · ${trip.vehicleName} · ${trip.startTime}–${trip.endTime}`}
                              >
                                <span className="truncate">{trip.vehicleName}</span>
                                <span className="shrink-0">{trip.startTime}–{trip.endTime}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SummaryItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Route;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/25 p-2.5">
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Icon className="h-3.5 w-3.5 text-primary" />
        <span>{label}</span>
      </div>
      <p className="mt-1 text-lg font-semibold leading-none">{value}</p>
    </div>
  );
}

function Legend({ colorClass, label }: { colorClass: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("h-2.5 w-2.5 rounded-full", colorClass)} />
      {label}
    </span>
  );
}
