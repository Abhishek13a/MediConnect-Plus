
import React from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { Role } from '../types';
import PatientDashboard from '../features/dashboards/PatientDashboard';
import DoctorDashboard from '../features/dashboards/DoctorDashboard';
import DonorDashboard from '../features/dashboards/DonorDashboard';
import AdminDashboard from '../features/dashboards/AdminDashboard';
import StaffDashboard from '../features/dashboards/StaffDashboard';

const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const getRoleName = (role?: Role): string => {
    switch (role) {
      case Role.Patient:
        return 'Patient';
      case Role.Doctor:
        return 'Doctor';
      case Role.Donor:
        return 'Blood Donor';
      case Role.Staff:
        return 'Hospital Staff';
      case Role.Admin:
        return 'Administrator';
      default:
        return 'User';
    }
  };

  const renderDashboard = () => {
    switch (user?.role) {
      case Role.Patient:
        return <PatientDashboard />;
      case Role.Doctor:
        return <DoctorDashboard />;
      case Role.Donor:
        return <DonorDashboard />;
      case Role.Staff:
        return <StaffDashboard />;
      case Role.Admin:
        return <AdminDashboard />;
      default:
        return <div className="text-center p-8">Invalid user role: {user?.role}</div>;
    }
  };

  if (!user) {
    return <div className="text-center p-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Welcome, {user?.name}</h1>
        <p className="text-gray-600">Your {getRoleName(user?.role)} Dashboard</p>
      </div>
      {renderDashboard()}
    </div>
  );
};

export default DashboardPage;
