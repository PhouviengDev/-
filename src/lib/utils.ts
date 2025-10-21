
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
  addMinutes,
  set
} from "date-fns";
import type { Booking, Coordinates } from "./types";
import * as XLSX from 'xlsx';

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
    const parseBookingTime = (dateStr: string, timeStr: string) => {
      const date = parseISO(dateStr);
      const [hours, minutes] = timeStr.split(':').map(Number);
      return set(date, { hours, minutes, seconds: 0, milliseconds: 0 });
    };

    const existingStart = parseBookingTime(existingBooking.startDate, existingBooking.goingTime);
    const existingEnd = parseBookingTime(existingBooking.endDate, existingBooking.comebackTime);
    const newStart = parseBookingTime(newBooking.startDate, newBooking.goingTime);
    const newEnd = parseBookingTime(newBooking.endDate, newBooking.comebackTime);

    // B starts during A
    if (isAfter(newStart, existingStart) && isBefore(newStart, existingEnd)) return true;
    // B ends during A
    if (isAfter(newEnd, existingStart) && isBefore(newEnd, existingEnd)) return true;
    // B contains A
    if (isBefore(newStart, existingStart) && isAfter(newEnd, existingEnd)) return true;
    // A contains B
    if (isAfter(newStart, existingStart) && isBefore(newEnd, existingEnd)) return true;
    // Edge case: B starts exactly when A ends
    if (newStart.getTime() === existingEnd.getTime()) return false; 
    // Edge case: B ends exactly when A starts
    if (newEnd.getTime() === existingStart.getTime()) return false;
    // Edge case: They are the same booking times
    if (newStart.getTime() === existingStart.getTime() && newEnd.getTime() === existingEnd.getTime()) return true;

    return false;
  } catch (e) {
    console.error("Error checking overlap:", e);
    return true; // Fail safe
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

export const downloadToExcel = (sheets: { sheetName: string; data: any[] }[], fileName: string) => {
    const workbook = XLSX.utils.book_new();
    sheets.forEach(sheet => {
        if (sheet.data.length > 0) {
            const worksheet = XLSX.utils.json_to_sheet(sheet.data);
            XLSX.utils.book_append_sheet(workbook, worksheet, sheet.sheetName);
        }
    });
    const finalFileName = `${fileName}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
    XLSX.writeFile(workbook, finalFileName);
};
