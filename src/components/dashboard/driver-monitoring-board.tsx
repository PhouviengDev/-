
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
import { PlaneTakeoff, Car, Moon, CheckCircle } from "lucide-react"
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
    })
  }, [drivers, bookings])

  const getStatusInfo = (driver: (typeof driverData)[0]) => {
    if (driver.booking?.status === "Ongoing") {
      return {
        text: "Ongoing",
        variant: "default" as const,
        icon: PlaneTakeoff,
        className: "border-[#F4C66B]/20 bg-[#F4C66B]/10 text-[#F4C66B]",
      }
    }
    if (driver.booking?.status === "Approved") {
      return {
        text: "Approved",
        variant: "secondary" as const,
        icon: PlaneTakeoff,
        className: "border-primary/20 bg-primary/10 text-primary",
      }
    }
    if (driver.status === "Take leave") {
      return { text: "On Leave", variant: "destructive" as const, icon: Moon }
    }
    return { text: "Available", variant: "outline" as const, icon: CheckCircle, className: "border-[#55D8BA]/20 bg-[#55D8BA]/10 text-[#55D8BA]" }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">
          Driving Board
        </CardTitle>
        <CardDescription>
          Real-time status of all drivers and their assignments.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Driver</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Vehicle</TableHead>
              <TableHead>Destination</TableHead>
              <TableHead className="text-right">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {driverData.map((driver) => {
              const status = getStatusInfo(driver)
              return (
                <TableRow key={driver.id} className="font-mono">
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
                      <span className="font-sans font-medium">{driver.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={status.variant} className={cn(status.className)}>
                      <status.icon className="mr-2 h-4 w-4" />
                      {status.text}
                    </Badge>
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
                  <TableCell className="text-right">
                    {driver.booking
                      ? `${driver.booking.goingTime} - ${driver.booking.comebackTime}`
                      : "-"}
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
