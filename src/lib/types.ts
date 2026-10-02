
export const BRANCHES = ["HQ", "NK2", "NK3", "NEM", "NPS", "XNN1", "NNG3A"] as const;
export type Branch = typeof BRANCHES[number];

export type Vehicle = {
  id: string;
  name: string;
  type: 'ລົດກະບະສູງ' | 'ລົດກະບະຕ່ຳ' | 'ລົດເກງ' | 'ລົດຈິບ' | 'ລົດຕູ້' | 'ລົດຈັກ';
  seats: number;
  imageUrl: string;
  dataAiHint: string;
  licensePlate: string;
  status: 'Available' | 'Maintenance';
  maintenanceSince?: string;
  firestoreStatus?: 'Available' | 'Maintenance'; // Raw status from DB
  bookingStatus?: 'Ongoing' | 'Approved' | 'Requesting';
  bookedBy?: string;
  bookedByEmail?: string;
  goingTime?: string;
  comebackTime?: string;
  toDestination?: string;
  driver?: string;
  attendees?: string[];
  startDate?: string;
  endDate?: string;
  purpose?: string;
  lastKilometers?: number;
  branch?: string;
};

export type Coordinates = {
  lat: number;
  lng: number;
};

export type ArrivalPoint = {
    name: string;
    coordinates: Coordinates;
}

export type DriverTransfer = {
  fromDriver: string;
  toDriver: string;
  transferredAt: string;
  transferredBy?: string;
  transferredByEmail?: string;
};

export type Booking = {
  id: string;
  vehicleId: string;
  vehicle: string;
  user: string;
  userId?: string;
  email?: string;
  startDate: string;
  endDate: string;
  goingTime: string;
  comebackTime: string;
  status: 'Ongoing' | 'Completed' | 'Requesting' | 'Approved' | 'Cancelled' | "Don't Approve";
  imageUrl: string;
  dataAiHint: string;
  driver: string;
  purpose: string;
  updatedAt?: string;
  startedAt?: string;
  finishedAt?: string;
  fromDestination: string;
  toDestination: string;
  rating?: number;
  feedback?: string;
  attendees?: string[];
  startCoordinates?: Coordinates;
  startKilometers?: number;
  arrivalPoints?: ArrivalPoint[];
  finishCoordinates?: Coordinates;
  endKilometers?: number;
  extendReason?: string;
  autoCancelled?: boolean;
  autoCancelledAt?: string;
  cancellationReason?: string;
  branch?: string;
  transferHistory?: DriverTransfer[];
};

export type Notification = {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
};

export type Driver = {
    id: string;
    uid?: string;
    name: string;
    mobile: string;
    email: string;
    imageUrl: string;
    status: 'Available' | 'Take leave' | 'On trip province' | 'Ongoing' | 'Approved';
    experience?: number;
    fcmToken?: string; // Fallback field
    branch?: string;
};

export type Attendee = {
    id: string;
    name: string;
    mobile: string;
    email?: string;
    status: 'Active' | 'Inactive';
    department?: string;
    imageUrl?: string;
    branch?: string;
};

export type Approver = {
    id: string;
    name: string;
    mobile: string;
    email: string;
    status: 'Active' | 'Inactive';
    branch?: string;
};

export type Reporter = {
    id: string;
    name: string;
    email: string;
    status: 'Active' | 'Inactive';
    branch?: string;
};

export type User = {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
};

export type Announcement = {
  title: string;
  description: string;
  imageUrls: string[];
  enabled: boolean;
};

export type HomeHeaderSettings = {
  title: string;
  subtitle: string;
};
