import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { getWeek, startOfYear, endOfYear, eachWeekOfInterval, format } from "date-fns";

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
