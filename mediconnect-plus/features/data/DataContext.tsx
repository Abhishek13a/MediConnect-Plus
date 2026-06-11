
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { User, Role, Appointment, BloodInventory, Prescription, BloodDrive, Donation, Notification } from '../../types';
import { useAuth } from '../auth/AuthContext';

interface DataContextType {
  users: User[];
  doctors: User[];
  appointments: Appointment[];
  inventory: BloodInventory[];
  prescriptions: Prescription[];
  bloodDrives: BloodDrive[];
  donations: Donation[];
  notifications: Notification[];
  refreshData: () => void;
  addAppointment: (app: Appointment) => Promise<void>;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => Promise<void>;
  updateDoctorAvailability: (doctorId: string, slots: string[]) => Promise<void>;
  addPrescription: (pres: Prescription) => Promise<void>;
  updateInventory: (type: string, amount: number) => Promise<void>;
  addBloodDrive: (drive: BloodDrive) => Promise<void>;
  recordDonation: (donorId: string, bloodGroup: string) => Promise<void>;
  markNotificationRead: (id: string) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const API_URL = 'http://localhost:8004/api';

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  const [users, setUsers] = useState<User[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [inventory, setInventory] = useState<BloodInventory[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [bloodDrives, setBloodDrives] = useState<BloodDrive[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const doctors = users.filter(u => u.role === Role.Doctor);

  const fetchData = async (endpoint: string) => {
    try {
      const token = localStorage.getItem('mediConnect_token');
      const res = await fetch(`${API_URL}/${endpoint}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        console.log(`[${endpoint}] Response:`, data);
        return data;
      }
      return [];
    } catch (error) {
      console.error(`Error fetching ${endpoint}:`, error);
      return [];
    }
  };

  const postData = async (endpoint: string, body: any, method = 'POST') => {
    try {
      const token = localStorage.getItem('mediConnect_token');
      await fetch(`${API_URL}/${endpoint}`, {
        method,
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body),
      });
      refreshData();
    } catch (error) {
      console.error(`Error posting to ${endpoint}:`, error);
    }
  };

  const refreshData = async () => {
    if (!localStorage.getItem('mediConnect_token')) return;

    try {
      const usersRes = await fetchData('users');
      const appsRes = await fetchData('appointments');
      const invRes = await fetchData('inventory');
      const presRes = await fetchData('prescriptions');
      const drivesRes = await fetchData('drives');
      const donRes = await fetchData('donations');
      const notifRes = await fetchData('notifications');

      // Extract arrays from responses, handling both direct arrays and wrapped responses
      const usersData = Array.isArray(usersRes) ? usersRes : usersRes?.users || [];
      const appsData = Array.isArray(appsRes) ? appsRes : appsRes?.appointments || [];
      const invData = Array.isArray(invRes) ? invRes : invRes?.inventory || [];
      const presData = Array.isArray(presRes) ? presRes : presRes?.prescriptions || [];
      const drivesData = Array.isArray(drivesRes) ? drivesRes : drivesRes?.drives || [];
      const donData = Array.isArray(donRes) ? donRes : donRes?.donations || [];
      const notifData = Array.isArray(notifRes) ? notifRes : notifRes?.notifications || [];

      // Convert snake_case to camelCase for users
      const convertedUsers = usersData.map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        bloodGroup: u.blood_group,
        dob: u.dob,
        specialization: u.specialization,
        qualifications: u.qualifications || null,
        consultationFee: u.consultation_fee,
        credits: u.credits,
        lastDonationDate: u.last_donation_date,
        availability: typeof u.availability === 'string' ? JSON.parse(u.availability || '[]') : u.availability,
      }));

      // Convert snake_case to camelCase for appointments
      const convertedApps = appsData.map((a: any) => ({
        id: a.id,
        patientId: a.patient_id,
        doctorId: a.doctor_id,
        patientName: a.patient_name,
        doctorName: a.doctor_name,
        doctorSpecialization: a.doctor_specialization,
        consultationFee: a.consultation_fee,
        date: a.date,
        time: a.time,
        status: a.status,
      }));

      // Convert snake_case to camelCase for prescriptions
      const convertedPres = presData.map((p: any) => ({
        id: p.id,
        appointmentId: p.appointment_id,
        doctorName: p.doctor_name,
        patientName: p.patient_name,
        date: p.date,
        notes: p.notes,
        medicines: typeof p.medicines === 'string' ? JSON.parse(p.medicines || '[]') : p.medicines,
      }));

      // Convert snake_case to camelCase for blood drives
      const convertedDrives = drivesData.map((d: any) => ({
        id: d.id,
        name: d.name,
        location: d.location,
        date: d.date,
        startTime: d.start_time,
        endTime: d.end_time,
        slotsAvailable: d.slots_available,
      }));

      // Convert snake_case to camelCase for donations
      const convertedDon = donData.map((d: any) => ({
        id: d.id,
        driveName: d.drive_name,
        location: d.location,
        date: d.date,
        status: d.status,
      }));

      // Convert snake_case to camelCase for notifications
      const convertedNotif = notifData.map((n: any) => ({
        id: n.id,
        userId: n.user_id,
        message: n.message,
        date: n.date,
        isRead: n.is_read,
      }));

      // Convert snake_case to camelCase for inventory
      const convertedInv = invData.map((i: any) => ({
        bloodType: i.blood_type,
        units: i.units,
      }));

      setUsers(convertedUsers);
      setAppointments(convertedApps);
      setInventory(convertedInv);
      setPrescriptions(convertedPres);
      setBloodDrives(convertedDrives);
      setDonations(convertedDon);
      setNotifications(convertedNotif);
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  };

  useEffect(() => {
    if (user) {
        refreshData();
    }
  }, [user]);

  // --- Actions ---

  const addAppointment = async (app: Appointment) => {
    await postData('appointments', app);
  };

  const updateAppointmentStatus = async (id: string, status: Appointment['status']) => {
    await postData(`appointments/${id}/status`, { status }, 'PATCH');
  };

  const updateDoctorAvailability = async (doctorId: string, slots: string[]) => {
    await postData(`users/${doctorId}/availability`, { slots }, 'PATCH');
  };

  const addPrescription = async (pres: Prescription) => {
    await postData('prescriptions', pres);
  };
  
  const updateInventory = async (type: string, amount: number) => {
      await postData('inventory', { bloodType: type, units: amount }, 'PUT');
  };

  const addBloodDrive = async (drive: BloodDrive) => {
      await postData('drives', drive);
  };

  const recordDonation = async (donorId: string, bloodGroup: string) => {
    await postData('donations/record', { donorId, bloodGroup });
  };

  const markNotificationRead = async (id: string) => {
      await postData(`notifications/${id}/read`, {}, 'PATCH');
  };

  return (
    <DataContext.Provider value={{ 
        users,
        doctors, 
        appointments, 
        inventory, 
        prescriptions,
        bloodDrives,
        donations,
        notifications,
        refreshData,
        addAppointment,
        updateAppointmentStatus,
        updateDoctorAvailability,
        addPrescription,
        updateInventory,
        addBloodDrive,
        recordDonation,
        markNotificationRead
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
