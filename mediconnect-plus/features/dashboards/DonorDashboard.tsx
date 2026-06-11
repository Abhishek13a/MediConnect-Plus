
import React, { useState, useEffect } from 'react';
import { BloodDrive, Donation } from '../../types';
import { generateBloodDrives } from '../../services/geminiService';
import Card from '../../components/Card';
import Spinner from '../../components/Spinner';
import { Droplets, MapPin, Calendar, CheckCircle, Clock, X, AlertCircle, Award, Bell, Check } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';

// --- Booking Modal Component ---
interface BookingModalProps {
    drive: BloodDrive;
    onClose: () => void;
    onConfirm: (drive: BloodDrive, slot: string) => void;
}

const BookingModal: React.FC<BookingModalProps> = ({ drive, onClose, onConfirm }) => {
    const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
    
    // Helper to generate mock time slots
    const generateTimeSlots = (startTime: string, slotsAvailable: number): string[] => {
        const slots = [];
        const startHour = parseInt(startTime.split(':')[0]);
        const isPM = startTime.toLowerCase().includes('pm');
        let currentHour = startHour;
        if (isPM && currentHour !== 12) currentHour += 12;
        if (!isPM && currentHour === 12) currentHour = 0;

        for (let i = 0; i < Math.min(slotsAvailable, 8); i++) {
            const date = new Date();
            date.setHours(currentHour, i * 20, 0, 0); 
            slots.push(date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
        }
        return slots;
    };

    const availableSlots = generateTimeSlots(drive.startTime, drive.slotsAvailable);

    const handleConfirm = () => {
        if (selectedSlot) {
            onConfirm(drive, selectedSlot);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md relative animate-fade-in-up">
                <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                    <X className="h-6 w-6" />
                </button>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Book Donation Slot</h3>
                <p className="text-gray-700">for <span className="font-semibold">{drive.name}</span></p>
                <p className="text-sm text-gray-500">{drive.date}</p>
                
                <div className="my-6">
                    <h4 className="text-md font-semibold text-gray-700 mb-3">Select an available time:</h4>
                    {availableSlots.length > 0 ? (
                        <div className="flex flex-wrap gap-3">
                            {availableSlots.map(slot => (
                                <button 
                                    key={slot}
                                    onClick={() => setSelectedSlot(slot)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                                        selectedSlot === slot 
                                        ? 'bg-red-600 text-white' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                >
                                    {slot}
                                </button>
                            ))}
                        </div>
                    ) : <p className="text-gray-500">No slots available for this drive.</p>}
                </div>

                <div className="flex justify-end gap-4">
                    <button onClick={onClose} className="px-4 py-2 rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200 font-semibold">
                        Cancel
                    </button>
                    <button 
                        onClick={handleConfirm}
                        disabled={!selectedSlot}
                        className="px-4 py-2 rounded-md text-white bg-red-600 hover:bg-red-700 font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        Confirm Booking
                    </button>
                </div>
            </div>
        </div>
    );
};

const DonationStatusBadge: React.FC<{ status: Donation['status'] }> = ({ status }) => {
    const baseClasses = "text-xs font-bold inline-flex items-center px-2.5 py-0.5 rounded-full";
    if (status === 'Completed') {
        return <span className={`${baseClasses} bg-green-100 text-green-800`}><CheckCircle className="h-3 w-3 mr-1" />Completed</span>;
    }
    return <span className={`${baseClasses} bg-yellow-100 text-yellow-800`}><AlertCircle className="h-3 w-3 mr-1" />Scheduled</span>;
};


const DonorDashboard: React.FC = () => {
    const { user } = useAuth();
    const { bloodDrives, notifications, markNotificationRead, refreshData } = useData(); // Use real data
    
    const [localDonations, setLocalDonations] = useState<Donation[]>([]);
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    const [selectedDrive, setSelectedDrive] = useState<BloodDrive | null>(null);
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
    
    // Filter notifications for this user
    const myNotifications = notifications.filter(n => n.userId === user?.id);
    const unreadCount = myNotifications.filter(n => !n.isRead).length;

    const handleOpenBookingModal = (drive: BloodDrive) => {
        setSelectedDrive(drive);
        setIsBookingModalOpen(true);
    };

    const handleCloseBookingModal = () => {
        setSelectedDrive(null);
        setIsBookingModalOpen(false);
    };

    const handleConfirmBooking = (drive: BloodDrive, slot: string) => {
        const newDonation: Donation = {
            id: `don-${Date.now()}`,
            driveName: drive.name,
            location: drive.location,
            date: `${drive.date} at ${slot}`,
            status: 'Scheduled',
        };
        setLocalDonations(prev => [newDonation, ...prev]);
        handleCloseBookingModal();
        alert(`Slot booked successfully for ${drive.name}!`);
    };

    if (isInitializing) {
        return <div className="flex justify-center items-center h-screen"><Spinner /></div>;
    }

    if (!user) {
        return <div className="text-center p-8">Loading user data...</div>;
    }

    return (
        <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Left Column: Profile & History */}
                <div className="lg:col-span-1 space-y-8">
                    {/* Credits Card */}
                    <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 opacity-10 transform translate-x-4 -translate-y-4">
                            <Award className="h-32 w-32" />
                        </div>
                        <h3 className="text-lg font-medium text-red-100 mb-1">My Contribution</h3>
                        <div className="flex items-baseline">
                            <span className="text-4xl font-bold">{user?.credits || 0}</span>
                            <span className="ml-2 text-red-100">Credit Points</span>
                        </div>
                        <p className="mt-4 text-sm text-red-100 bg-red-700 bg-opacity-30 p-2 rounded-lg inline-block">
                            Next Milestone: {(Math.floor((user?.credits || 0) / 100) + 1) * 100} pts
                        </p>
                    </div>

                    {/* Notifications Card */}
                    <Card title={`Notifications ${unreadCount > 0 ? `(${unreadCount})` : ''}`}>
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                            {myNotifications.length > 0 ? (
                                myNotifications.map(notif => (
                                    <div 
                                        key={notif.id} 
                                        className={`p-3 rounded-lg text-sm border transition-colors ${
                                            notif.isRead ? 'bg-gray-50 border-gray-100' : 'bg-red-50 border-red-200'
                                        }`}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex gap-2">
                                                <Bell className={`h-4 w-4 mt-0.5 flex-shrink-0 ${notif.isRead ? 'text-gray-400' : 'text-red-500'}`} />
                                                <div>
                                                    <p className={`${notif.isRead ? 'text-gray-600' : 'text-gray-900 font-medium'}`}>
                                                        {notif.message}
                                                    </p>
                                                    <p className="text-xs text-gray-400 mt-1">{new Date(notif.date).toLocaleDateString()}</p>
                                                </div>
                                            </div>
                                            {!notif.isRead && (
                                                <button onClick={() => markNotificationRead(notif.id)} title="Mark as read">
                                                    <Check className="h-4 w-4 text-gray-400 hover:text-green-600" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-gray-500 text-sm italic">No new notifications.</p>
                            )}
                        </div>
                    </Card>

                    {/* History Card */}
                    <Card title="My Donation History">
                         {/* Merging local booking history for demo purposes with user history if available */}
                        <div className="space-y-3">
                             {localDonations.length > 0 ? localDonations.map(donation => (
                                <div key={donation.id} className={`p-3 rounded-lg border ${donation.status === 'Completed' ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
                                    <div className="flex justify-between items-start">
                                        <p className="font-semibold text-gray-800">{donation.driveName}</p>
                                        <DonationStatusBadge status={donation.status} />
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">{donation.date}</div>
                                </div>
                            )) : (
                                <div className="text-center py-4">
                                    <p className="text-gray-500 text-sm">No active bookings found.</p>
                                </div>
                            )}
                            
                            {user?.lastDonationDate && (
                                <div className="p-3 rounded-lg border bg-green-50 border-green-200 mt-4">
                                    <div className="flex justify-between items-start">
                                        <p className="font-semibold text-gray-800">Previous Donation</p>
                                        <DonationStatusBadge status='Completed' />
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">{user.lastDonationDate}</div>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>

                {/* Right Column: Drives */}
                <div className="lg:col-span-2">
                    <Card title="Upcoming Blood Donation Drives">
                        <div className="space-y-4">
                            {bloodDrives.map(drive => {
                                const isBooked = localDonations.some(d => d.driveName === drive.name && d.status === 'Scheduled');
                                const isFull = drive.slotsAvailable === 0;

                                return (
                                    <div key={drive.id} className="p-4 border rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                            <div>
                                                <h4 className="font-bold text-lg text-red-700">{drive.name}</h4>
                                                <p className="text-sm text-gray-600 flex items-center mt-1"><MapPin className="h-4 w-4 mr-2" />{drive.location}</p>
                                                <p className="text-sm text-gray-600 flex items-center mt-1"><Calendar className="h-4 w-4 mr-2" />{drive.date} &bull; {drive.startTime} - {drive.endTime}</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-2 w-full md:w-auto">
                                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${drive.slotsAvailable < 10 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                                    {drive.slotsAvailable} Slots Left
                                                </span>
                                                <button 
                                                    onClick={() => handleOpenBookingModal(drive)}
                                                    disabled={isBooked || isFull}
                                                    className={`font-semibold py-2 px-6 rounded-full text-sm transition-colors shadow-sm w-full md:w-auto ${
                                                        isBooked ? 'bg-green-500 text-white cursor-not-allowed' :
                                                        isFull ? 'bg-gray-400 text-white cursor-not-allowed' :
                                                        'bg-red-600 text-white hover:bg-red-700'
                                                    }`}
                                                >
                                                    {isBooked ? 'Booked' : isFull ? 'Full' : 'Book Slot'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </Card>
                </div>
            </div>
            {isBookingModalOpen && selectedDrive && (
                <BookingModal 
                    drive={selectedDrive}
                    onClose={handleCloseBookingModal}
                    onConfirm={handleConfirmBooking}
                />
            )}
            <style>
            {`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.3s ease-out forwards;
                }
            `}
            </style>
        </>
    );
};

export default DonorDashboard;
