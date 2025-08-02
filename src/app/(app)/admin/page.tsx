
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Car, Users, CheckSquare } from "lucide-react";

const adminSections = [
    {
        title: "Manage Vehicles",
        description: "Add, edit, or remove vehicles from the fleet.",
        icon: Car,
        href: "/admin/vehicles"
    },
    {
        title: "Manage Drivers",
        description: "Onboard new drivers and manage existing profiles.",
        icon: Users,
        href: "/admin/drivers"
    },
    {
        title: "Approve Bookings",
        description: "Review and approve pending booking requests.",
        icon: CheckSquare,
        href: "/activity"
    },
]

export default function AdminPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-headline text-3xl md:text-4xl">Admin Panel</h1>
                <p className="mt-1 text-muted-foreground">
                    Manage your fleet, drivers, and booking approvals.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {adminSections.map((section) => (
                    <Link href={section.href} key={section.title}>
                        <Card className="h-full shadow-lg transition-all duration-300 hover:border-primary hover:shadow-xl">
                            <CardHeader className="flex-row items-center gap-4 space-y-0">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                                    <section.icon className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                    <CardTitle className="font-headline text-lg">{section.title}</CardTitle>
                                </div>
                            </CardHeader>
                             <CardContent>
                                <CardDescription>{section.description}</CardDescription>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>
        </div>
    );
}
