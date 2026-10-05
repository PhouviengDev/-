
"use client"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card"
import type { Booking, Vehicle, Driver, Attendee } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Car,
  User,
  MapPin,
  Clock,
  Calendar,
  Flag,
  Pin,
  ArrowRight,
  Users,
  Gauge,
  Pencil,
} from "lucide-react"
import { format, parseISO, differenceInMinutes } from "date-fns"
import { toast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { useEffect, useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAppContext } from "@/context/app-context"

/* ===========================
   SAFE FORMAT HELPERS (FIX)
=========================== */

function formatDestination(dest: unknown): string {
  if (!dest) return "N/A"

  if (typeof dest === "string") return dest

  if (typeof dest === "object" && "lat" in dest && "lng" in dest) {
    const d = dest as { lat: number; lng: number }
    return `(${d.lat.toFixed(5)}, ${d.lng.toFixed(5)})`
  }

  return "Unknown"
}

function formatArrivalPoint(point: any, index: number): string {
  if (!point) return `Point ${index + 1}`

  if (typeof point.name === "string") return point.name

  if (typeof point === "object" && "lat" in point && "lng" in point) {
    return `(${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})`
  }

  return `Point ${index + 1}`
}

function normalizePersonName(name: string) {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase()
}

/* ===========================
   TRIP DURATION
=========================== */

function TripDuration({ updatedAt }: { updatedAt?: string }) {
  const [duration, setDuration] = useState("Calculating...")

  useEffect(() => {
    if (!updatedAt) return

    const calculate = () => {
      const now = new Date()
      const start = parseISO(updatedAt)
      const mins = differenceInMinutes(now, start)

      if (mins < 60) {
        setDuration(`${mins} ນາທີກ່ອນ`)
      } else {
        setDuration(
          `${Math.floor(mins / 60)} ຊົ່ວໂມງ ${mins % 60} ນາທີກ່ອນ`
        )
      }
    }

    calculate()
    const id = setInterval(calculate, 60000)
    return () => clearInterval(id)
  }, [updatedAt])

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Clock className="h-4 w-4" />
      <span>ເລີ່ມ {duration}</span>
    </div>
  )
}

/* ===========================
   FINISH TRIP DIALOG
=========================== */

function FinishTripDialog({
  booking,
  onFinishTrip,
}: {
  booking: Booking
  onFinishTrip: (booking: Booking, endKilometers: number) => void
}) {
  const [km, setKm] = useState("")
  const [open, setOpen] = useState(false)

  const submit = () => {
    const endKm = parseFloat(km)
    if (isNaN(endKm) || endKm <= (booking.startKilometers || 0)) {
      toast({
        variant: "destructive",
        title: "Invalid Input",
        description: "End kilometer must be greater than start kilometer",
      })
      return
    }

    onFinishTrip(booking, endKm)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="xs" variant="outline">
          ສິ້ນສຸດການເດີນທາງ
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ຢືນຢັນ</DialogTitle>
          <DialogDescription>
            ກະລຸນາໃສ່ເລກກິໂລແມັດສຸດທ້າຍ
          </DialogDescription>
        </DialogHeader>
        <Label>ກິໂລແມັດ</Label>
        <Input
          type="number"
          value={km}
          onChange={(e) => setKm(e.target.value)}
          placeholder={`ເລີ່ມຕົ້ນ: ${booking.startKilometers || 0}`}
        />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">ຍົກເລີກ</Button>
          </DialogClose>
          <Button onClick={submit}>ຢືນຢັນ</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ===========================
   ONGOING TRIP CARD
=========================== */

function OngoingTripCard({
  booking,
  vehicle,
  driver,
  attendeeDirectory,
  onFinishTrip,
  onEditTrip,
}: {
  booking: Booking
  vehicle?: Vehicle
  driver?: Driver
  attendeeDirectory: Attendee[]
  onFinishTrip: (booking: Booking, endKilometers: number) => void
  onEditTrip?: (booking: Booking) => void
}) {
  const arrivalPoints = booking.arrivalPoints || []
  const travellerProfiles = useMemo(() => {
    const uniqueNames = Array.from(
      new Set((booking.attendees || []).map(name => name.trim()).filter(Boolean))
    )

    return uniqueNames.map(name => {
      const normalizedName = normalizePersonName(name)
      const attendee = attendeeDirectory.find(
        item => normalizePersonName(item.name) === normalizedName
      )
      return { name, imageUrl: attendee?.imageUrl }
    })
  }, [attendeeDirectory, booking.attendees])

  return (
    <Card className="rounded-xl shadow-lg flex flex-col">
      <CardHeader className="flex-row items-center justify-between">
        <div className="flex items-center gap-2">
            {driver && (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={driver.imageUrl} alt={driver.name} />
                    <AvatarFallback>{driver.name.charAt(0)}</AvatarFallback>
                </Avatar>
            )}
            <CardTitle className="text-base">
            {typeof booking.vehicle === "string"
                ? booking.vehicle
                : vehicle?.name || "Vehicle"}
            </CardTitle>
        </div>
        <Badge variant="outline">{vehicle?.licensePlate ?? "N/A"}</Badge>
      </CardHeader>

      <CardContent className="space-y-4 text-sm">
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 text-chart-2" />
          <div className="flex flex-wrap gap-1 text-muted-foreground">
            <span>{formatDestination(booking.fromDestination)}</span>
            <ArrowRight className="h-3 w-3 text-chart-3" />

            {arrivalPoints.map((p, i) => (
              <span key={i} className="flex items-center gap-1">
                {formatArrivalPoint(p, i)}
                <ArrowRight className="h-3 w-3 text-chart-3" />
              </span>
            ))}

            <span>{formatDestination(booking.toDestination)}</span>
          </div>
        </div>
        {travellerProfiles.length > 0 && (
          <div className="space-y-2 border-t border-white/[0.1] pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Users className="h-4 w-4 text-chart-4" />
              <span>ຜູ້ເດີນທາງ</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {travellerProfiles.map(profile => (
                <div
                  key={profile.name}
                  className="flex min-w-0 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.05] py-1 pl-1 pr-3"
                >
                  <Avatar className="h-8 w-8 shrink-0 border-2 border-[#9FB8FF]/70 bg-[#dfeaf3]">
                    <AvatarImage src={profile.imageUrl || undefined} alt={profile.name} className="object-cover" />
                    <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">
                      {profile.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="max-w-44 truncate text-xs font-medium text-foreground" title={profile.name}>
                    {profile.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="mt-auto flex justify-between">
        <TripDuration updatedAt={booking.startedAt} />
        <div className="flex items-center gap-2">
          {onEditTrip && (
            <Button variant="outline" size="xs" onClick={() => onEditTrip(booking)}>
              <Pencil className="mr-1 h-3 w-3" />
              ຕໍ່ເວລາ
            </Button>
          )}
          <FinishTripDialog booking={booking} onFinishTrip={onFinishTrip} />
        </div>
      </CardFooter>
    </Card>
  )
}

/* ===========================
   ONGOING TRIPS
=========================== */

export function OngoingTrips({
  ongoingBookings,
  onFinishTrip,
  onEditTrip,
}: {
  ongoingBookings: Booking[]
  onFinishTrip: (booking: Booking, endKilometers: number) => void
  onEditTrip?: (booking: Booking) => void
}) {
  const { vehicles, drivers, attendees } = useAppContext();
  const grouped = useMemo(() => {
    return ongoingBookings.reduce((acc, b) => {
      acc[b.startDate] ??= []
      acc[b.startDate].push(b)
      return acc
    }, {} as Record<string, Booking[]>)
  }, [ongoingBookings])

  return (
    <Card>
      <CardHeader>
        <CardTitle>ລາຍການກຳລັງເດີນທາງ</CardTitle>
      </CardHeader>
      <CardContent>
        {Object.entries(grouped).map(([date, bookings]) => (
          <div key={date} className="space-y-4">
            <h3 className="font-semibold">
              {format(parseISO(date), "EEEE, LLL dd, yyyy")}
            </h3>
            {bookings.map((b) => (
              <OngoingTripCard
                key={b.id}
                 booking={b}
                 vehicle={vehicles.find((v) => v.id === b.vehicleId)}
                 driver={drivers.find((d) => d.name === b.driver)}
                 attendeeDirectory={attendees}
                 onFinishTrip={onFinishTrip}
                onEditTrip={onEditTrip}
              />
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
