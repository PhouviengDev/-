
"use client"

import type { Driver, Booking } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star } from "lucide-react";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

type DriverFeedbackListProps = {
    drivers: Driver[];
    feedback: Booking[];
};

type FeedbackByDriver = {
    driverInfo: Driver;
    feedbacks: (Booking & { rating: number })[];
    averageRating: number;
};

export function DriverFeedbackList({ drivers, feedback }: DriverFeedbackListProps) {

    const feedbackByDriver = useMemo(() => {
        const groupedData: { [key: string]: { feedbacks: (Booking & { rating: number })[], totalRating: number } } = {};

        feedback.forEach(fb => {
            if (fb.rating) {
                if (!groupedData[fb.driver]) {
                    groupedData[fb.driver] = { feedbacks: [], totalRating: 0 };
                }
                groupedData[fb.driver].feedbacks.push(fb as Booking & { rating: number });
                groupedData[fb.driver].totalRating += fb.rating;
            }
        });

        const result: FeedbackByDriver[] = drivers.map(driver => {
            const driverData = groupedData[driver.name];
            if (driverData) {
                return {
                    driverInfo: driver,
                    feedbacks: driverData.feedbacks,
                    averageRating: driverData.totalRating / driverData.feedbacks.length,
                };
            }
            return null;
        }).filter((d): d is FeedbackByDriver => d !== null);

        result.sort((a, b) => b.averageRating - a.averageRating);
        
        return result;

    }, [drivers, feedback]);

    if (feedbackByDriver.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>ຄຳຕິຊົມຂອງໂຊເຟີ</CardTitle>
                    <CardDescription>ເປັນການທົບທວນການປະຕິບັດງານໂດຍອີງໃສ່ຄຳຕິຊົມຂອງຜູ້ໃຊ້</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                        <h3 className="text-xl font-medium">No Feedback Yet</h3>
                        <p className="text-sm text-muted-foreground">Completed bookings with feedback will appear here.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }
    

    return (
        <Card>
            <CardHeader>
                <CardTitle>ຄຳຕິຊົມຂອງໂຊເຟີ</CardTitle>
                <CardDescription>ເປັນການທົບທວນການປະຕິບັດງານໂດຍອີງໃສ່ຄຳຕິຊົມຂອງຜູ້ໃຊ້</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-1">
                    {feedbackByDriver.map(({ driverInfo, feedbacks, averageRating }) => (
                        <Card key={driverInfo.id} className="flex flex-col">
                            <CardHeader className="flex flex-row items-center gap-4">
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={driverInfo.imageUrl} alt={driverInfo.name} />
                                    <AvatarFallback>{driverInfo.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <h4 className="font-semibold">{driverInfo.name}</h4>
                                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                        <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                        <span>{averageRating.toFixed(1)}</span>
                                        <span className="text-xs">({feedbacks.length} reviews)</span>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1">
                                <ScrollArea className="h-40 rounded-md border p-2">
                                    <div className="space-y-3">
                                        {feedbacks.map(fb => (
                                            <div key={fb.id} className="text-sm">
                                                <div className="flex justify-between items-start">
                                                    <p className="font-medium text-muted-foreground">{fb.user} for <span className="text-foreground">{fb.vehicle}</span></p>
                                                     <div className="flex items-center gap-1 flex-shrink-0">
                                                        <span className="font-semibold">{fb.rating}</span>
                                                        <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                                    </div>
                                                </div>
                                                 <p className="text-muted-foreground italic pl-2 border-l-2 ml-1 mt-1">"{fb.feedback || 'No comment'}"</p>
                                            </div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
