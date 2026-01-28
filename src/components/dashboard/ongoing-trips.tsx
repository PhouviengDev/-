
"use client"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card"
import type { Booking, Vehicle, Driver } from "@/lib/types"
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
  onAddArrival,
  onFinishTrip,
  onEditTrip,
}: {
  booking: Booking
  vehicle?: Vehicle
  driver?: Driver
  onAddArrival: (booking: Booking) => Promise<void>
  onFinishTrip: (booking: Booking, endKilometers: number) => void
  onEditTrip?: (booking: Booking) => void
}) {
  const arrivalPoints = booking.arrivalPoints || []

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
      </CardContent>

      <CardFooter className="mt-auto flex justify-between">
        <TripDuration updatedAt={booking.updatedAt} />
        <div className="flex items-center gap-2">
          {onEditTrip && (
            <Button variant="outline" size="xs" onClick={() => onEditTrip(booking)}>
              <Pencil className="mr-1 h-3 w-3" />
              ແກ້ໄຂ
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
  vehicles,
  drivers,
  onAddArrival,
  onFinishTrip,
  onEditTrip,
}: {
  ongoingBookings: Booking[]
  vehicles: Vehicle[]
  drivers: Driver[]
  onAddArrival: (booking: Booking) => Promise<void>
  onFinishTrip: (booking: Booking, endKilometers: number) => void
  onEditTrip?: (booking: Booking) => void
}) {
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
                onAddArrival={onAddArrival}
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
