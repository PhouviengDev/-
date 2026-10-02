import type { Booking, Vehicle } from '@/lib/types';

export const VEHICLE_DISPLAY_STATUSES = [
  'Available',
  'Requesting',
  'Approved',
  'Ongoing',
  'On trip province',
  'Maintenance',
] as const;

export type VehicleDisplayStatus = (typeof VEHICLE_DISPLAY_STATUSES)[number];

type VehicleStatusMeta = {
  label: string;
  order: number;
  badgeClass: string;
  ringClass: string;
  legendClass: string;
  timelineClass: string;
};

export const VEHICLE_STATUS_META: Record<VehicleDisplayStatus, VehicleStatusMeta> = {
  Available: {
    label: 'ຫວ່າງ',
    order: 1,
    badgeClass: 'border-cyan-100/75 bg-[#28c2df] text-white shadow-[0_4px_12px_rgba(40,194,223,0.34)]',
    ringClass: 'border-[#28c2df] shadow-[inset_0_-7px_12px_rgba(40,194,223,0.1),0_0_0_1px_rgba(40,194,223,0.22),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(40,194,223,0.32)] group-hover:brightness-105',
    legendClass: 'bg-[#28c2df] shadow-[0_0_10px_rgba(40,194,223,0.75)]',
    timelineClass: 'bg-[#28c2df]/65 hover:bg-[#28c2df]/80',
  },
  Requesting: {
    label: 'ລໍຖ້າອະນຸມັດ',
    order: 2,
    badgeClass: 'border-amber-100/75 bg-[#e5ad3d] text-white shadow-[0_4px_12px_rgba(229,173,61,0.34)]',
    ringClass: 'border-[#e5ad3d] shadow-[inset_0_-7px_12px_rgba(229,173,61,0.1),0_0_0_1px_rgba(229,173,61,0.22),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(229,173,61,0.32)] group-hover:brightness-105',
    legendClass: 'bg-[#e5ad3d] shadow-[0_0_10px_rgba(229,173,61,0.75)]',
    timelineClass: 'bg-[#e5ad3d]/80 hover:bg-[#e5ad3d]',
  },
  Approved: {
    label: 'ອະນຸມັດແລ້ວ',
    order: 3,
    badgeClass: 'border-emerald-100/70 bg-[#32c596] text-white shadow-[0_4px_12px_rgba(50,197,150,0.34)]',
    ringClass: 'border-[#32c596] shadow-[inset_0_-7px_12px_rgba(50,197,150,0.1),0_0_0_1px_rgba(50,197,150,0.22),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(50,197,150,0.32)] group-hover:brightness-105',
    legendClass: 'bg-[#32c596] shadow-[0_0_10px_rgba(50,197,150,0.75)]',
    timelineClass: 'bg-[#32c596]/80 hover:bg-[#32c596]',
  },
  Ongoing: {
    label: 'ກຳລັງເດີນທາງ',
    order: 4,
    badgeClass: 'border-blue-100/70 bg-[#6e94ff] text-white shadow-[0_4px_12px_rgba(110,148,255,0.34)]',
    ringClass: 'border-[#6e94ff] shadow-[inset_0_-7px_12px_rgba(110,148,255,0.1),0_0_0_1px_rgba(110,148,255,0.22),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(110,148,255,0.32)] group-hover:brightness-105',
    legendClass: 'bg-[#6e94ff] shadow-[0_0_10px_rgba(110,148,255,0.75)]',
    timelineClass: 'bg-[#6e94ff]/80 hover:bg-[#6e94ff]',
  },
  'On trip province': {
    label: 'ເດີນທາງຕ່າງແຂວງ',
    order: 5,
    badgeClass: 'border-pink-100/70 bg-[#e17daa] text-white shadow-[0_4px_12px_rgba(225,125,170,0.34)]',
    ringClass: 'border-[#e17daa] shadow-[inset_0_-7px_12px_rgba(225,125,170,0.1),0_0_0_1px_rgba(225,125,170,0.22),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(225,125,170,0.32)] group-hover:brightness-105',
    legendClass: 'bg-[#e17daa] shadow-[0_0_10px_rgba(225,125,170,0.75)]',
    timelineClass: 'bg-[#e17daa]/80 hover:bg-[#e17daa]',
  },
  Maintenance: {
    label: 'ກຳລັງສ້ອມແປງ',
    order: 6,
    badgeClass: 'border-rose-100/70 bg-[#ef6073] text-white shadow-[0_4px_12px_rgba(239,96,115,0.34)]',
    ringClass: 'border-[#ef6073] shadow-[inset_0_-7px_12px_rgba(239,96,115,0.1),0_0_0_1px_rgba(239,96,115,0.22),0_9px_22px_rgba(3,12,28,0.42),0_0_18px_rgba(239,96,115,0.32)] group-hover:brightness-105',
    legendClass: 'bg-[#ef6073] shadow-[0_0_10px_rgba(239,96,115,0.75)]',
    timelineClass: 'bg-[#ef6073]/80 hover:bg-[#ef6073]',
  },
};

export function isVehicleDisplayStatus(value: string): value is VehicleDisplayStatus {
  return VEHICLE_DISPLAY_STATUSES.includes(value as VehicleDisplayStatus);
}

export function getBookingDisplayStatus(booking: Booking): Exclude<VehicleDisplayStatus, 'Available' | 'Maintenance'> {
  if (booking.status === 'Ongoing' && booking.startDate !== booking.endDate) {
    return 'On trip province';
  }
  if (booking.status === 'Requesting' || booking.status === 'Approved' || booking.status === 'Ongoing') {
    return booking.status;
  }
  return 'Requesting';
}

const TIMELINE_BOOKING_STATUSES = new Set<Booking['status']>([
  'Requesting',
  'Approved',
  'Ongoing',
]);

function timeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return (hours * 60) + minutes;
}

export function bookingOverlapsTimelineHour(
  booking: Booking,
  date: string,
  hour: number
): boolean {
  if (
    !TIMELINE_BOOKING_STATUSES.has(booking.status)
    || booking.startDate > date
    || booking.endDate < date
  ) {
    return false;
  }

  const bookingStart = booking.startDate < date ? 0 : timeToMinutes(booking.goingTime);
  const bookingEnd = booking.endDate > date ? 24 * 60 : timeToMinutes(booking.comebackTime);
  if (bookingStart === null || bookingEnd === null || bookingEnd <= bookingStart) return false;

  const slotStart = hour * 60;
  const slotEnd = slotStart + 60;
  return bookingStart < slotEnd && bookingEnd > slotStart;
}

export function getTimelineBookingForHour(
  bookings: Booking[],
  date: string,
  hour: number,
  preferredStatus?: VehicleDisplayStatus | null
): Booking | undefined {
  const matchingBookings = bookings.filter(booking =>
    bookingOverlapsTimelineHour(booking, date, hour)
  );

  if (preferredStatus && preferredStatus !== 'Available' && preferredStatus !== 'Maintenance') {
    const preferredBooking = matchingBookings.find(booking =>
      getBookingDisplayStatus(booking) === preferredStatus
    );
    if (preferredBooking) return preferredBooking;
  }

  return matchingBookings.sort((a, b) =>
    VEHICLE_STATUS_META[getBookingDisplayStatus(b)].order
      - VEHICLE_STATUS_META[getBookingDisplayStatus(a)].order
  )[0];
}

export function getVehicleDisplayStatus(vehicle: Vehicle): VehicleDisplayStatus {
  if (vehicle.status === 'Maintenance') return 'Maintenance';
  if (vehicle.bookingStatus === 'Ongoing' && vehicle.startDate !== vehicle.endDate) {
    return 'On trip province';
  }
  return vehicle.bookingStatus || 'Available';
}
