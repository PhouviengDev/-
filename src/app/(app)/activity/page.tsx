import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type { Booking } from "@/lib/types";

const requestingBookings: Booking[] = [
    { id: 'B005', vehicle: 'Volkswagen Golf', user: 'David', startDate: '2023-10-30', endDate: '2023-10-31', status: 'Requested' },
    { id: 'B006', vehicle: 'Chevrolet Malibu', user: 'Eve', startDate: '2023-11-01', endDate: '2023-11-01', status: 'Requested' },
];

const approvedBookings: Booking[] = [
    { id: 'B002', vehicle: 'Honda CR-V', user: 'Bob', startDate: '2023-10-28', endDate: '2023-10-29', status: 'Approved' },
];

const ongoingBookings: Booking[] = [
    { id: 'B001', vehicle: 'Toyota Camry', user: 'Alice', startDate: '2023-10-27', endDate: '2023-10-27', status: 'Ongoing' },
];

const completedBookings: Booking[] = [
    { id: 'B003', vehicle: 'Ford Focus', user: 'Charlie', startDate: '2023-10-25', endDate: '2023-10-25', status: 'Completed' },
    { id: 'B004', vehicle: 'Jeep Grand Cherokee', user: 'Alice', startDate: '2023-10-20', endDate: '2023-10-22', status: 'Completed' },
];

export default function ActivityPage() {
  return (
    <div className="space-y-6">
       <div>
        <h1 className="font-headline text-3xl md:text-4xl">Booking Activity</h1>
        <p className="mt-1 text-muted-foreground">
          Track your ongoing and completed bookings.
        </p>
      </div>
      <Tabs defaultValue="requesting" className="w-full">
        <TabsList>
          <TabsTrigger value="requesting">Requesting</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
          <TabsTrigger value="completed">History</TabsTrigger>
        </TabsList>
        <TabsContent value="requesting">
          <Card>
            <CardHeader>
              <CardTitle>Requesting Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={requestingBookings} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="approved">
          <Card>
            <CardHeader>
              <CardTitle>Approved Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={approvedBookings} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="ongoing">
          <Card>
            <CardHeader>
              <CardTitle>Ongoing & Upcoming Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={ongoingBookings} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="completed">
           <Card>
            <CardHeader>
              <CardTitle>Booking History</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingTable bookings={completedBookings} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function BookingTable({ bookings }: { bookings: Booking[] }) {
    const getBadgeVariant = (status: Booking['status']) => {
        switch (status) {
            case 'Completed':
                return 'secondary';
            case 'Approved':
                return 'default';
            case 'Ongoing':
                return 'default';
            case 'Requested':
                return 'outline';
            default:
                return 'default';
        }
    }
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {bookings.map((booking) => (
                    <TableRow key={booking.id}>
                        <TableCell className="font-medium">{booking.vehicle}</TableCell>
                        <TableCell>{booking.user}</TableCell>
                        <TableCell>{booking.startDate} to {booking.endDate}</TableCell>
                        <TableCell className="text-right">
                           <Badge variant={getBadgeVariant(booking.status)}>{booking.status}</Badge>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}