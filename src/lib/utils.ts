
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { getWeek, startOfYear, endOfYear, eachWeekOfInterval, format, parse, isBefore } from "date-fns";
import type { Booking, Coordinates, ArrivalPoint } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}


export function getWeeksInYear(year: number) {
  const yearDate = new Date(year, 0, 1);
  const firstDayOfYear = startOfYear(yearDate);
  const lastDayOfYear = endOfYear(yearDate);

  const weeks = eachWeekOfInterval({
    start: firstDayOfYear,
    end: lastDayOfYear,
  }, { weekStartsOn: 1 }); // Start week on Monday

  return weeks.map((weekStart) => {
    const weekNumber = getWeek(weekStart, { weekStartsOn: 1 });
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    return {
      weekNumber: weekNumber,
      label: `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d')}`,
      start: weekStart,
      end: weekEnd,
    };
  });
}

export const checkOverlap = (bookingA: Booking, bookingB: Booking): boolean => {
    if (bookingA.startDate !== bookingB.startDate) {
        return false; // For simplicity, only check for same-day overlaps
    }

    const startA = parse(`${bookingA.startDate} ${bookingA.goingTime}`, 'yyyy-MM-dd HH:mm', new Date());
    const endA = parse(`${bookingA.endDate} ${bookingA.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());
    const startB = parse(`${bookingB.startDate} ${bookingB.goingTime}`, 'yyyy-MM-dd HH:mm', new Date());
    const endB = parse(`${bookingB.endDate} ${bookingB.comebackTime}`, 'yyyy-MM-dd HH:mm', new Date());

    // Overlap exists if one booking starts before the other ends, and vice-versa
    return isBefore(startA, endB) && isBefore(startB, endA);
};


export const haversineDistance = (coords1: Coordinates, coords2: Coordinates): number => {
    const toRad = (x: number) => (x * Math.PI) / 180;

    const R = 6371; // Earth radius in kilometers
    const dLat = toRad(coords2.lat - coords1.lat);
    const dLon = toRad(coords2.lng - coords1.lng);
    const lat1 = toRad(coords1.lat);
    const lat2 = toRad(coords2.lat);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return distance;
};
