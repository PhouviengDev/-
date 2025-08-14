import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { 
  getWeek, 
  startOfYear, 
  endOfYear, 
  eachWeekOfInterval, 
  format, 
  parse, 
  isBefore, 
  isAfter, 
  parseISO, 
  isWithinInterval,
  addMinutes
} from "date-fns";
import type { Booking, Coordinates } from "./types";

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
  }, { weekStartsOn: 1 });

  return weeks.map((weekStart) => {
    const weekNumber = getWeek(weekStart, { weekStartsOn: 1 });
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    return {
      weekNumber,
      label: `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d')}`,
      start: weekStart,
      end: weekEnd,
    };
  });
}

type OverlapCheckableBooking = {
  startDate: string;
  endDate: string;
  goingTime: string;
  comebackTime: string;
};

export const checkOverlap = (
  existingBooking: OverlapCheckableBooking, 
  newBooking: OverlapCheckableBooking
): boolean => {
  try {
    // Parse dates with times
    const parseBookingTime = (dateStr: string, timeStr: string) => {
      const [hours, minutes] = timeStr.split(':').map(Number);
      const date = parseISO(dateStr);
      date.setHours(hours, minutes);
      return date;
    };

    const existingStart = parseBookingTime(existingBooking.startDate, existingBooking.goingTime);
    const existingEnd = parseBookingTime(existingBooking.endDate, existingBooking.comebackTime);
    const newStart = parseBookingTime(newBooking.startDate, newBooking.goingTime);
    const newEnd = parseBookingTime(newBooking.endDate, newBooking.comebackTime);

    // Add buffer time (15 minutes) to prevent back-to-back bookings
    const bufferStart = addMinutes(newEnd, 15);
    const bufferEnd = addMinutes(newStart, -15);

    // Check all overlap scenarios
    return (
      // New booking starts during existing booking
      isWithinInterval(newStart, { start: existingStart, end: existingEnd }) ||
      // New booking ends during existing booking
      isWithinInterval(newEnd, { start: existingStart, end: existingEnd }) ||
      // New booking completely contains existing booking
      (isBefore(newStart, existingStart) && isAfter(newEnd, existingEnd)) ||
      // New booking is completely within existing booking
      (isBefore(existingStart, newStart) && isAfter(existingEnd, newEnd)) ||
      // New booking overlaps with buffer time
      isWithinInterval(bufferStart, { start: existingStart, end: existingEnd }) ||
      isWithinInterval(bufferEnd, { start: existingStart, end: existingEnd })
    );
  } catch (e) {
    console.error("Error checking overlap:", e);
    return false;
  }
};

export const haversineDistance = (coords1: Coordinates, coords2: Coordinates): number => {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(coords2.lat - coords1.lat);
  const dLon = toRad(coords2.lng - coords1.lng);
  const lat1 = toRad(coords1.lat);
  const lat2 = toRad(coords2.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};