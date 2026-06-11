
import React, { useState, useEffect } from 'react';
import { Appointment, Medicine, Prescription } from '../../types';
import Card from '../../components/Card';
import Spinner from '../../components/Spinner';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';
import { Calendar, User, FileText, PlusCircle, Trash2, Eye, Pill, Clock, X, Zap, ListPlus } from 'lucide-react';

// --- Prescription Preview Modal Component ---
interface PrescriptionData {
    patientName: string;
    date: string;
    medicines: Medicine[];
    notes: string;
}

interface PrescriptionPreviewModalProps {
    prescription: PrescriptionData;
    doctorName: string;
    onClose: () => void;
    onConfirm: () => Promise<void>;
    loading: boolean;
    isSigned: boolean;
    onSign: () => void;
}

const PrescriptionPreviewModal: React.FC<PrescriptionPreviewModalProps> = ({ prescription, doctorName, onClose, onConfirm, loading, isSigned, onSign }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl transform transition-all">
                <div className="p-6 border-b">
                    <h2 className="text-2xl font-bold text-gray-800 text-center">Prescription Preview</h2>
                </div>
                <div className="p-8 max-h-[70vh] overflow-y-auto">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h3 className="font-bold text-xl">{doctorName}</h3>
                            <p className="text-gray-600">MediConnect Plus Clinic</p>
                        </div>
                        <div>
                            <p className="font-semibold">Date: {new Date(prescription.date).toLocaleDateString()}</p>
                        </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-md mb-6 border">
                        <h4 className="font-semibold text-gray-700">Patient: <span className="font-normal">{prescription.patientName}</span></h4>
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
                            <h4 className="font-bold text-lg mb-3 flex items-center"><FileText className="h-5 w-5 mr-2 text-green-600"/> Additional Notes</h4>
                            <p className="text-gray-700 bg-green-50 p-4 rounded-md border border-green-200 whitespace-pre-wrap">{prescription.notes}</p>
                        </div>
                    )}
                    
                    <div className="mt-16 text-right">
                        {!isSigned ? (
                             <button
                                onClick={onSign}
                                className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors"
                            >
                                Click to Sign Digitally
                            </button>
                        ) : (
                            <div className="inline-block">
                                <p 
                                    className="italic text-gray-700 pb-2 border-b-2 border-gray-400 text-2xl" 
                                    style={{ fontFamily: "'Caveat', cursive" }}
                                >
                                    {doctorName}
                                </p>
                                <p className="text-center font-semibold mt-2 text-gray-800">{doctorName}</p>
                                <p className="text-xs text-gray-500 text-center">Digitally Signed</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="p-6 bg-gray-50 rounded-b-lg flex justify-end gap-4">
                    <button onClick={onClose} className="px-6 py-2 rounded-md text-gray-800 bg-gray-200 hover:bg-gray-300 font-semibold transition">
                        Edit
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading || !isSigned}
                        className="px-6 py-2 rounded-md text-white bg-green-600 hover:bg-green-700 font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center"
                    >
                        {loading ? 'Confirming...' : 'Confirm & Upload'}
                    </button>
                </div>
            </div>
        </div>
    );
};


const DoctorDashboard: React.FC = () => {
    const { user } = useAuth();
    const { appointments, updateAppointmentStatus, addPrescription, updateDoctorAvailability, refreshData } = useData();

    // Local state for prescription form
    const [patientName, setPatientName] = useState('');
    const [prescriptionDate, setPrescriptionDate] = useState(new Date().toISOString().split('T')[0]);
    const [customNotes, setCustomNotes] = useState('');
    const [medicines, setMedicines] = useState<Medicine[]>([]);
    const [newMedicineName, setNewMedicineName] = useState('');
    const [newMedicineFreq, setNewMedicineFreq] = useState('Once a day');
    
    // State for Slots
    const [slots, setSlots] = useState<string[]>(user?.availability || []);
    
    // Availability Tab State
    const [availabilityMode, setAvailabilityMode] = useState<'manual' | 'auto'>('manual');
    
    // Manual Mode State
    const [newSlot, setNewSlot] = useState('09:00');

    // Auto Mode State
    const [batchStart, setBatchStart] = useState('09:00');
    const [batchEnd, setBatchEnd] = useState('17:00');
    const [slotDuration, setSlotDuration] = useState(15); // minutes
    
    const [loading, setLoading] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isSigned, setIsSigned] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);
    
    // Initial data load
    useEffect(() => {
        const loadData = async () => {
            setIsInitializing(true);
            try {
                await refreshData();
            } catch (error) {
                console.error('Error loading data:', error);
            } finally {
                setIsInitializing(false);
            }
        };
        loadData();
    }, []);
    
    // Sync slots from user object
    useEffect(() => {
        if (user?.availability) {
            setSlots(user.availability);
        }
    }, [user]);

    const myAppointments = appointments.filter(a => a.doctorId === user?.id);

    const handleConfirmAppointment = (appId: string) => {
        updateAppointmentStatus(appId, 'Confirmed');
    };

    const handleAddMedicine = () => {
        if (newMedicineName.trim() === '') return;
        const newMedicine: Medicine = {
            id: Date.now(),
            name: newMedicineName.trim(),
            frequency: newMedicineFreq,
        };
        setMedicines(prev => [...prev, newMedicine]);
        setNewMedicineName('');
        setNewMedicineFreq('Once a day');
    };

    const handleRemoveMedicine = (medId: number | string) => {
        setMedicines(prev => prev.filter(med => med.id !== medId));
    };
    
    const handleOpenPreview = () => {
        if (!patientName || medicines.length === 0) {
            alert("Please provide the patient's name and add at least one medicine before previewing.");
            return;
        }
        setIsSigned(false); 
        setIsPreviewOpen(true);
    };
    
    const handleSign = () => {
        setIsSigned(true);
    };

    const handleConfirmUpload = async () => {
        setLoading(true);
        const newPrescription: Prescription = {
            id: `pre-${Date.now()}`,
            appointmentId: 'manual',
            doctorName: user?.name || 'Doctor',
            patientName: patientName,
            date: prescriptionDate,
            notes: customNotes,
            medicines: medicines
        };
        
        await new Promise(resolve => setTimeout(resolve, 1000)); 
        addPrescription(newPrescription);
        
        setLoading(false);
        setIsPreviewOpen(false);
        alert(`Prescription for ${patientName} has been uploaded.`);
        
        // Reset form state
        setPatientName('');
        setMedicines([]);
        setCustomNotes('');
    };

    // --- Helper: Format Time to AM/PM ---
    const formatTime12Hour = (time24: string) => {
        let [hours, minutes] = time24.split(':');
        let h = parseInt(hours);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        h = h ? h : 12; // the hour '0' should be '12'
        return `${h.toString().padStart(2, '0')}:${minutes} ${ampm}`;
    };

    // --- Slot Management Handlers ---
    
    const handleManualAddSlot = () => {
        const formattedSlot = formatTime12Hour(newSlot);
        if (!slots.includes(formattedSlot)) {
            const newSlots = [...slots, formattedSlot].sort(); // Basic string sort, ideally needs date object sort
            updateSlots(newSlots);
        }
    };

    const handleBatchGenerate = () => {
        if (batchStart >= batchEnd) {
            alert("End time must be after start time.");
            return;
        }

        const start = new Date(`2000-01-01T${batchStart}`);
        const end = new Date(`2000-01-01T${batchEnd}`);
        const generatedSlots: string[] = [];

        while (start < end) {
            const timeString = start.toTimeString().slice(0, 5); // "HH:MM"
            const formatted = formatTime12Hour(timeString);
            if (!slots.includes(formatted) && !generatedSlots.includes(formatted)) {
                generatedSlots.push(formatted);
            }
            start.setMinutes(start.getMinutes() + Number(slotDuration));
        }

        // Combine with existing slots and sort
        // Note: Sorting strings "09:00 AM" and "02:00 PM" is tricky alphabetically.
        // For simplicity in this mock, we append.
        const combinedSlots = [...slots, ...generatedSlots];
        // Basic dedupe just in case
        const uniqueSlots = Array.from(new Set(combinedSlots));
        
        updateSlots(uniqueSlots);
        alert(`Generated ${generatedSlots.length} new slots.`);
    };

    const handleRemoveSlot = (slotToRemove: string) => {
        const newSlots = slots.filter(s => s !== slotToRemove);
        updateSlots(newSlots);
    };

    const updateSlots = (newSlots: string[]) => {
        setSlots(newSlots);
        if (user?.id) {
            updateDoctorAvailability(user.id, newSlots);
        }
    }

    const handleClearAllSlots = () => {
        if(confirm("Are you sure you want to clear all availability slots?")) {
            updateSlots([]);
        }
    }

    if (isInitializing) {
        return <div className="flex justify-center items-center h-screen"><Spinner /></div>;
    }

    if (!user) {
        return <div className="text-center p-8">Loading user data...</div>;
    }

    return (
        <>
             <style>
                @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap');
            </style>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-8">
                    <Card title="My Appointments">
                        <div className="space-y-4 max-h-[400px] overflow-y-auto">
                            {myAppointments.length > 0 ? myAppointments.map(app => (
                                <div key={app.id} className={`p-4 rounded-lg border ${app.status === 'Confirmed' ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
                                    <p className="font-semibold text-gray-800">{app.patientName}</p>
                                    <div className="flex items-center text-sm text-gray-600 mt-1">
                                        <Calendar className="h-4 w-4 mr-2" /> {app.date} at {app.time}
                                    </div>
                                    <div className="mt-2 flex gap-2">
                                        {app.status === 'Pending' ? (
                                            <button 
                                                onClick={() => handleConfirmAppointment(app.id)}
                                                className="text-xs bg-green-500 text-white py-1 px-2 rounded hover:bg-green-600 w-full"
                                            >
                                                Confirm Request
                                            </button>
                                        ) : (
                                            <span className="text-xs bg-gray-200 text-gray-700 py-1 px-2 rounded w-full text-center">Confirmed</span>
                                        )}
                                    </div>
                                </div>
                            )) : <p className="text-gray-500">No appointments found.</p>}
                        </div>
                    </Card>
                    
                    <Card title="Manage Availability">
                        {/* Tabs */}
                        <div className="flex mb-4 border-b">
                            <button 
                                onClick={() => setAvailabilityMode('manual')}
                                className={`flex-1 py-2 text-sm font-medium flex items-center justify-center ${availabilityMode === 'manual' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <ListPlus className="h-4 w-4 mr-2" /> Manual Add
                            </button>
                            <button 
                                onClick={() => setAvailabilityMode('auto')}
                                className={`flex-1 py-2 text-sm font-medium flex items-center justify-center ${availabilityMode === 'auto' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <Zap className="h-4 w-4 mr-2" /> Auto-Schedule
                            </button>
                        </div>

                        {/* Manual Mode */}
                        {availabilityMode === 'manual' && (
                            <div className="mb-4 animate-fade-in">
                                <label className="block text-xs font-medium text-gray-700 mb-1">Pick a Time</label>
                                <div className="flex gap-2">
                                    <input 
                                        type="time" 
                                        value={newSlot} 
                                        onChange={(e) => setNewSlot(e.target.value)}
                                        className="flex-grow p-2 border rounded-md"
                                    />
                                    <button 
                                        onClick={handleManualAddSlot}
                                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
                                    >
                                        <PlusCircle className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Auto Mode */}
                        {availabilityMode === 'auto' && (
                            <div className="mb-4 space-y-3 animate-fade-in">
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Start Time</label>
                                        <input type="time" value={batchStart} onChange={(e) => setBatchStart(e.target.value)} className="w-full p-2 border rounded-md text-sm"/>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">End Time</label>
                                        <input type="time" value={batchEnd} onChange={(e) => setBatchEnd(e.target.value)} className="w-full p-2 border rounded-md text-sm"/>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Slot Duration (Min/Patient)</label>
                                    <select 
                                        value={slotDuration} 
                                        onChange={(e) => setSlotDuration(Number(e.target.value))}
                                        className="w-full p-2 border rounded-md text-sm"
                                    >
                                        <option value={10}>10 mins (6 patients/hr)</option>
                                        <option value={15}>15 mins (4 patients/hr)</option>
                                        <option value={20}>20 mins (3 patients/hr)</option>
                                        <option value={30}>30 mins (2 patients/hr)</option>
                                        <option value={45}>45 mins (Check-ups)</option>
                                        <option value={60}>60 mins (Surgery/Detailed)</option>
                                    </select>
                                </div>
                                <button 
                                    onClick={handleBatchGenerate}
                                    className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 text-sm font-bold shadow-sm"
                                >
                                    Generate Slots
                                </button>
                            </div>
                        )}

                        {/* Slot List */}
                        <div className="mt-6 pt-4 border-t">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-bold text-gray-700">Current Availability ({slots.length})</span>
                                {slots.length > 0 && (
                                    <button onClick={handleClearAllSlots} className="text-xs text-red-500 hover:underline">Clear All</button>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                                {slots.length > 0 ? slots.map(slot => (
                                    <div key={slot} className="bg-gray-100 border rounded-full px-3 py-1 text-sm flex items-center transition hover:bg-gray-200">
                                        <Clock className="h-3 w-3 mr-1 text-gray-500" />
                                        {slot}
                                        <button 
                                            onClick={() => handleRemoveSlot(slot)}
                                            className="ml-2 text-red-500 hover:text-red-700"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </div>
                                )) : <p className="text-sm text-gray-500 italic">No slots added yet.</p>}
                            </div>
                        </div>
                    </Card>
                </div>
                
                <div className="lg:col-span-2">
                    <Card title="Create Digital Prescription">
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Patient Name</label>
                                    <input
                                        type="text" value={patientName}
                                        onChange={e => setPatientName(e.target.value)}
                                        className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                                        placeholder="Enter patient name"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Prescription Date</label>
                                    <input
                                        type="date" value={prescriptionDate}
                                        onChange={e => setPrescriptionDate(e.target.value)}
                                        className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Medicines</label>
                                <div className="space-y-2">
                                    {medicines.map(med => (
                                        <div key={med.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-md">
                                            <span>{med.name} <span className="text-gray-500 text-sm">({med.frequency})</span></span>
                                            <button onClick={() => handleRemoveMedicine(med.id)} className="text-red-500 hover:text-red-700">
                                                <Trash2 className="h-4 w-4"/>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2 mt-2">
                                    <input type="text" placeholder="Medicine Name" value={newMedicineName} onChange={e => setNewMedicineName(e.target.value)} className="flex-grow p-2 border border-gray-300 rounded-md"/>
                                    <select value={newMedicineFreq} onChange={e => setNewMedicineFreq(e.target.value)} className="p-2 border border-gray-300 rounded-md">
                                        <option>Once a day</option>
                                        <option>Twice a day</option>
                                        <option>Thrice a day</option>
                                        <option>As needed</option>
                                    </select>
                                    <button onClick={handleAddMedicine} className="bg-blue-500 text-white p-2 rounded-md hover:bg-blue-600">
                                        <PlusCircle className="h-5 w-5"/>
                                    </button>
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Custom Notes / Advice</label>
                                <textarea
                                    value={customNotes}
                                    onChange={e => setCustomNotes(e.target.value)}
                                    rows={4}
                                    placeholder="e.g., Drink plenty of water, avoid strenuous activity..."
                                    className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                                />
                            </div>

                            <button
                                onClick={handleOpenPreview}
                                disabled={loading}
                                className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700 transition disabled:bg-gray-400 flex items-center justify-center"
                            >
                                <Eye className="h-5 w-5 mr-2" /> Preview Prescription
                            </button>
                        </div>
                    </Card>
                </div>
            </div>

            {isPreviewOpen && (
                <PrescriptionPreviewModal
                    prescription={{
                        patientName,
                        date: prescriptionDate,
                        medicines,
                        notes: customNotes
                    }}
                    doctorName={user?.name || 'Dr. Me'}
                    onClose={() => setIsPreviewOpen(false)}
                    onConfirm={handleConfirmUpload}
                    loading={loading}
                    isSigned={isSigned}
                    onSign={handleSign}
                />
            )}
        </>
    );
};

export default DoctorDashboard;
