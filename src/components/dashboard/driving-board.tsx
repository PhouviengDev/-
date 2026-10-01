
"use client"

import { useMemo } from "react"
import type { Driver, Booking } from "@/lib/types"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Car, Moon, CheckCircle, Users } from "lucide-react"
import { cn } from "@/lib/utils"

type DrivingBoardProps = {
  drivers: Driver[]
  bookings: Booking[]
}

export function DrivingBoard({ drivers, bookings }: DrivingBoardProps) {
  const driverData = useMemo(() => {
    return drivers.map((driver) => {
      const activeBooking = bookings.find(
        (b) =>
          b.driver === driver.name &&
          (b.status === "Approved" || b.status === "Ongoing")
      )

      return {
        ...driver,
        booking: activeBooking,
      }
    }).filter(d => d.booking); // Filter to only include drivers with a booking
  }, [drivers, bookings])

  const getStatusInfo = (driver: (typeof driverData)[0]) => {
    if (driver.booking?.status === "Ongoing") {
      return {
        text: "ກຳລັງເດີນທາງ",
        variant: "default" as const,
        icon: Car,
        className: "border-[#F4C66B]/20 bg-[#F4C66B]/10 text-[#F4C66B]",
      }
    }
    if (driver.booking?.status === "Approved") {
      return {
        text: "ອະນຸມັດແລ້ວ",
        variant: "secondary" as const,
        icon: Car,
        className: "border-primary/20 bg-primary/10 text-primary",
      }
    }
    // Fallback statuses, though they won't be shown due to the filter
    if (driver.status === "Take leave") {
      return { text: "On Leave", variant: "destructive" as const, icon: Moon }
    }
    return { text: "Available", variant: "outline" as const, icon: CheckCircle, className: "border-[#55D8BA]/20 bg-[#55D8BA]/10 text-[#55D8BA]" }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">
          ລາຍການເດີນທາງທັງໝົດ
        </CardTitle>
        <CardDescription>
          ສະຖານະເວລາຈິງຂອງໂຊເຟີທັງໝົດ ແລະ ງານທີ່ໄດ້ຮັບມອບໝາຍ.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ໂຊເຟີ</TableHead>
              <TableHead>ເວລາ</TableHead>
              <TableHead>ລົດ</TableHead>
              <TableHead>ປາຍທາງ</TableHead>
              <TableHead>ຜູ້ເດີນທາງ</TableHead>
              <TableHead className="text-right">ສະຖານະ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {driverData.map((driver) => {
              const status = getStatusInfo(driver)
              return (
                <TableRow key={driver.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage
                          src={driver.imageUrl}
                          alt={driver.name}
                        />
                        <AvatarFallback>
                          {driver.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{driver.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {driver.booking
                      ? `${driver.booking.goingTime} - ${driver.booking.comebackTime}`
                      : "-"}
                  </TableCell>
                  <TableCell>
                    {driver.booking ? (
                      <div className="flex items-center gap-2">
                        <Car className="h-4 w-4 text-muted-foreground" />
                        {driver.booking.vehicle}
                      </div>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell>{driver.booking?.toDestination || "-"}</TableCell>
                  <TableCell>
                    {driver.booking?.attendees && driver.booking.attendees.length > 0 ? (
                        <div className="flex items-center gap-2">
                           <Users className="h-4 w-4 text-muted-foreground" />
                           <span className="truncate">{driver.booking.attendees.join(', ')}</span>
                        </div>
                    ) : (
                        '-'
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={status.variant} className={cn(status.className, "justify-end")}>
                      <status.icon className="mr-2 h-4 w-4" />
                      {status.text}
                    </Badge>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
