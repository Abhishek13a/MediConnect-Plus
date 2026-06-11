
export enum Role {
  Patient = 'Patient',
  Doctor = 'Doctor',
  Donor = 'Blood Donor',
  Staff = 'Hospital Staff',
  Admin = 'Administrator',
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  password?: string; // For registration form, not stored in active state
  role: Role;
  // Patient/Donor specific
  bloodGroup?: string;
  dob?: string;
  // Donor specific
  credits?: number;
  lastDonationDate?: string;
  // Doctor specific
  specialization?: string;
  qualifications?: string;
  consultationFee?: number;
  availability?: string[]; // Array of time strings e.g. "10:00 AM"
}

export interface Doctor extends User {
  // Helper interface if needed, but User covers it
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  patientName: string;
  doctorName: string;
  doctorSpecialization: string;
  consultationFee?: number | string;
  date: string;
  time: string;
  status: 'Confirmed' | 'Pending' | 'Cancelled';
}

export interface Medicine {
    id: number | string;
    name: string;
    frequency: string;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  doctorName: string;
  patientName: string;
  date: string;
  notes: string;
  medicines: Medicine[];
}

export interface BloodDrive {
  id: string;
  name: string;
  location: string;
  date: string;
  startTime?: string;
  endTime?: string;
  start_time?: string;
  end_time?: string;
  slotsAvailable?: number;
  slots_available?: number;
}

export interface Donation {
    id: string;
    driveName: string;
    location: string;
    date: string;
    status: 'Completed' | 'Scheduled';
}

export interface BloodInventory {
    bloodType: string;
    units: number;
}

export interface Notification {
    id: string;
    userId: string;
    message: string;
    date: string;
    isRead: boolean;
}