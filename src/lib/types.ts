

export type Vehicle = {
  id: string;
  name: string;
  type: 'ລົດກະບະສູງ' | 'ລົດກະບະຕ່ຳ' | 'ລົດເກງ' | 'ລົດຈິບ' | 'ລົດຕູ້';
  seats: number;
  imageUrl: string;
  dataAiHint: string;
  licensePlate: string;
  status: 'Available' | 'Maintenance' | 'Booked';
  firestoreStatus: 'Available' | 'Maintenance'; // The status stored in Firestore
  bookingStatus?: 'Ongoing' | 'Approved' | 'Requesting';
  bookedBy?: string;
  goingTime?: string;
  comebackTime?: string;
  toDestination?: string;
  attendees?: string[];
  startDate?: string;
};

export type Coordinates = {
  lat: number;
  lng: number;
};

export type ArrivalPoint = {
    name: string;
    coordinates: Coordinates;
}

export type Booking = {
  id: string;
  vehicleId: string;
  vehicle: string;
  user: string;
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
    name: string;
    mobile: string;
    email: string;
    licenseNumber: string;
    licenseExpiry: string;
    imageUrl: string;
    status: 'Available' | 'Take leave' | 'Ongoing' | 'Approved';
    experience?: number;
};

export type Attendee = {
    id: string;
    name: string;
    mobile: string;
    email?: string;
    status: 'Active' | 'Inactive';
};

export type Approver = {
    id: string;
    name: string;
    mobile: string;
    email: string;
    status: 'Active' | 'Inactive';
};

export type Reporter = {
    id: string;
    name: string;
    email: string;
    status: 'Active' | 'Inactive';
};

export type User = {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
};

    