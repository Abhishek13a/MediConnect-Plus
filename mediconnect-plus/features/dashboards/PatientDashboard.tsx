
import React, { useState, useEffect } from 'react';
import { User, Appointment, Prescription } from '../../types';
import Card from '../../components/Card';
import Spinner from '../../components/Spinner';
import { Calendar, Stethoscope, Pill, Clock, X, FileText, CreditCard, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';

interface BookingModalProps {
    doctor: User;
    onClose: () => void;
    onConfirm: (doctor: User, slot: string) => void;
}

const BookingModal: React.FC<BookingModalProps> = ({ doctor, onClose, onConfirm }) => {
    const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

    const handleConfirm = () => {
        if (selectedSlot) {
            onConfirm(doctor, selectedSlot);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md relative">
                <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                    <X className="h-6 w-6" />
                </button>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Book Appointment</h3>
                <p className="text-gray-700">with <span className="font-semibold">{doctor.name}</span> ({doctor.specialization})</p>
                
                <div className="my-6">
                    <h4 className="text-md font-semibold text-gray-700 mb-3">Select an available slot:</h4>
                    <div className="flex flex-wrap gap-3">
                        {doctor.availability && doctor.availability.length > 0 ? (
                             doctor.availability.map(slot => (
                                <button 
                                    key={slot}
                                    onClick={() => setSelectedSlot(slot)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                                        selectedSlot === slot 
                                        ? 'bg-blue-600 text-white' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                >
                                    {slot}
                                </button>
                            ))
                        ) : (
                            <p className="text-gray-500 text-sm italic">No slots available.</p>
                        )}
                       
                    </div>
                </div>

                <div className="flex justify-end gap-4">
                    <button onClick={onClose} className="px-4 py-2 rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200 font-semibold">
                        Cancel
                    </button>
                    <button 
                        onClick={handleConfirm}
                        disabled={!selectedSlot}
                        className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        Confirm Booking
                    </button>
                </div>
            </div>
        </div>
    );
};

interface PrescriptionDetailModalProps {
    prescription: Prescription;
    onClose: () => void;
}

const PrescriptionDetailModal: React.FC<PrescriptionDetailModalProps> = ({ prescription, onClose }) => {
    const { user } = useAuth();
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl transform transition-all relative">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                    <X className="h-6 w-6" />
                </button>
                <div className="p-6 border-b">
                    <h2 className="text-2xl font-bold text-gray-800 text-center">Prescription Details</h2>
                </div>
                <div className="p-8 max-h-[70vh] overflow-y-auto">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h3 className="font-bold text-xl">{prescription.doctorName}</h3>
                            <p className="text-gray-600">MediConnect Plus Clinic</p>
                        </div>
                        <div>
                            <p className="font-semibold">Date: {new Date(prescription.date).toLocaleDateString()}</p>
                        </div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-md mb-6 border">
                        <h4 className="font-semibold text-gray-700">Patient: <span className="font-normal">{user?.name}</span></h4>
                    </div>
                    <div className="mb-6">
                        <h4 className="font-bold text-lg mb-3 flex items-center"><Pill className="h-5 w-5 mr-2 text-blue-600"/> Medications</h4>
                        <div className="space-y-2 border-l-4 border-blue-200 pl-4">
                            {prescription.medicines.map(med => (
                                <div key={med.id}>
                                    <p className="font-semibold text-gray-800">{med.name}</p>
                                    <p className="text-sm text-gray-600 ml-4">↳ Frequency: {med.frequency}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                    {prescription.notes && (
                        <div className="mb-8">
                            <h4 className="font-bold text-lg mb-3 flex items-center"><FileText className="h-5 w-5 mr-2 text-green-600"/> Doctor's Notes</h4>
                            <p className="text-gray-700 bg-green-50 p-4 rounded-md border border-green-200 whitespace-pre-wrap">{prescription.notes}</p>
                        </div>
                    )}
                </div>
                <div className="p-6 bg-gray-50 rounded-b-lg flex justify-end">
                    <button onClick={onClose} className="px-6 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 font-semibold transition">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const AppointmentStatusBadge: React.FC<{ status: Appointment['status'] }> = ({ status }) => {
    const baseClasses = "text-xs font-bold inline-flex items-center px-2.5 py-0.5 rounded-full";
    if (status === 'Confirmed') {
        return <span className={`${baseClasses} bg-green-100 text-green-800`}><CheckCircle className="h-3 w-3 mr-1" />Confirmed</span>;
    }
    if (status === 'Pending') {
        return <span className={`${baseClasses} bg-yellow-100 text-yellow-800`}><AlertCircle className="h-3 w-3 mr-1" />Pending</span>;
    }
    return <span className={`${baseClasses} bg-red-100 text-red-800`}>Cancelled</span>;
};

const getAppointmentCardClasses = (status: Appointment['status']) => {
    switch(status) {
        case 'Confirmed': return 'bg-green-50 border-green-200';
        case 'Pending': return 'bg-yellow-50 border-yellow-200';
        case 'Cancelled': return 'bg-red-50 border-red-200';
    }
}


const PatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const { doctors, appointments, prescriptions, addAppointment, refreshData } = useData();
  
  const [selectedSpec, setSelectedSpec] = useState<string>('');
  const [filteredDoctors, setFilteredDoctors] = useState<User[]>([]);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<User | null>(null);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initial Data Load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        await refreshData();
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Derive available specializations from actual doctor data
  const availableSpecializations = Array.from(
    new Set(doctors.map(d => d.specialization || 'General'))
  ).sort();

  // Filter doctors based on selection
  useEffect(() => {
      if (selectedSpec) {
          setFilteredDoctors(doctors.filter(d => d.specialization === selectedSpec));
      } else {
          setFilteredDoctors(doctors);
      }
  }, [selectedSpec, doctors]);

  if (isLoading) {
    return <div className="flex justify-center items-center h-screen"><Spinner /></div>;
  }

  const myAppointments = appointments.filter(a => a.patientId === user?.id);
  const myPrescriptions = prescriptions.filter(p => p.patientName === user?.name);

  const handleOpenBookingModal = (doctor: User) => {
    setSelectedDoctor(doctor);
    setIsBookingModalOpen(true);
  };

  const handleCloseBookingModal = () => {
    setSelectedDoctor(null);
    setIsBookingModalOpen(false);
  };

  const handleConfirmBooking = (doctor: User, slot: string) => {
    const newAppointment: Appointment = {
      id: `app-${Date.now()}`,
      patientId: user?.id || '',
      doctorId: doctor.id,
      patientName: user?.name || 'Unknown',
      doctorName: doctor.name,
      doctorSpecialization: doctor.specialization || 'General',
      date: new Date().toLocaleDateString(), // simplified date
      time: slot,
      status: 'Pending',
    };
    addAppointment(newAppointment);
    handleCloseBookingModal();
    alert(`Appointment request with ${doctor.name} at ${slot} sent!`);
  };

  const handleViewPrescription = (prescription: Prescription) => {
    setSelectedPrescription(prescription);
  };

  const handleClosePrescriptionModal = () => {
      setSelectedPrescription(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Column: Appointments and Prescriptions */}
      <div className="lg:col-span-1 space-y-8">
        <Card title="Upcoming Appointments">
           {myAppointments.length > 0 ? myAppointments.map(app => (
               <div key={app.id} className={`p-4 mb-2 rounded-lg border ${getAppointmentCardClasses(app.status)}`}>
                   <div className="flex justify-between items-start">
                    <p className="font-semibold text-gray-800">{app.doctorName} <span className="text-sm font-normal text-gray-600">({app.doctorSpecialization})</span></p>
                    <AppointmentStatusBadge status={app.status} />
                   </div>
                   <div className="flex items-center text-sm text-gray-700 mt-1">
                       <Calendar className="h-4 w-4 mr-2" /> {app.date} at {app.time}
                   </div>
                   {app.consultationFee && (
                       <div className="flex items-center text-sm text-gray-700 mt-1">
                           <CreditCard className="h-4 w-4 mr-2 text-green-600" /> ₹{app.consultationFee}
                       </div>
                   )}
               </div>
           )) : <p className="text-gray-500">No upcoming appointments.</p>}
        </Card>
        <Card title="My Prescriptions">
            {myPrescriptions.length > 0 ? myPrescriptions.map(pre => (
                 <div key={pre.id} className="p-4 mb-2 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="font-semibold text-blue-800">From: {pre.doctorName}</p>
                    <div className="flex items-center text-sm text-gray-700 mt-1">
                        <Calendar className="h-4 w-4 mr-2" /> {pre.date}
                    </div>
                     <button 
                        onClick={() => handleViewPrescription(pre)}
                        className="text-sm text-blue-600 hover:underline mt-2">
                        View Details
                     </button>
                 </div>
            )) : <p className="text-gray-500">No prescriptions found.</p>}
        </Card>
      </div>

      {/* Right Column: Find a Doctor */}
      <div className="lg:col-span-2">
        <Card title="Find and Book a Doctor">
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <select
              value={selectedSpec}
              onChange={(e) => setSelectedSpec(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Specializations</option>
              {availableSpecializations.map(spec => <option key={spec} value={spec}>{spec}</option>)}
            </select>
          </div>
          
          {filteredDoctors.length > 0 ? (
            <div className="space-y-4">
              {filteredDoctors.map(doc => (
                <div key={doc.id} className="p-4 border rounded-lg bg-white shadow-sm transition hover:shadow-md">
                  <div className="flex justify-between items-start">
                    <div>
                        <h4 className="font-bold text-lg text-gray-800">{doc.name}</h4>
                        <p className="text-sm text-gray-600 flex items-center mt-1"><Stethoscope className="h-4 w-4 mr-2" />{doc.specialization} - {doc.qualifications}</p>
                        <p className="text-sm text-gray-800 flex items-center font-semibold mt-1"><CreditCard className="h-4 w-4 mr-2 text-green-600" />₹{doc.consultationFee} Consultation Fee</p>
                    </div>
                    <button onClick={() => handleOpenBookingModal(doc)} className="bg-green-500 text-white text-sm font-semibold py-2 px-4 rounded-full hover:bg-green-600 flex-shrink-0 ml-4 shadow">Book Now</button>
                  </div>
                  <div className="mt-4">
                    <h5 className="text-sm font-semibold mb-2 text-gray-700">Available Slots:</h5>
                    <div className="flex flex-wrap gap-2">
                      {doc.availability && doc.availability.length > 0 ? doc.availability.map(slot => (
                        <div key={slot} className="flex items-center bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-1.5 rounded-full">
                          <Clock className="h-3 w-3 mr-1.5" /> {slot}
                        </div>
                      )) : <span className="text-sm text-gray-500 italic">No slots set by doctor.</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
              <div className="text-center py-10">
                  <p className="text-gray-500 text-lg">No doctors found for this criteria.</p>
              </div>
          )}
        </Card>
      </div>
      {isBookingModalOpen && selectedDoctor && (
        <BookingModal 
            doctor={selectedDoctor}
            onClose={handleCloseBookingModal}
            onConfirm={handleConfirmBooking}
            key={selectedDoctor.id}
        />
      )}
      {selectedPrescription && (
        <PrescriptionDetailModal 
            prescription={selectedPrescription}
            onClose={handleClosePrescriptionModal}
        />
      )}
    </div>
  );
};

export default PatientDashboard;
