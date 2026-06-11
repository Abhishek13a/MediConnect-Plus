
import React, { useState, useEffect } from 'react';
import { BloodDrive, BloodInventory, Role } from '../../types';
import { useData } from '../data/DataContext';
import Card from '../../components/Card';
import Spinner from '../../components/Spinner';
import { Droplet, PlusCircle, MinusCircle, Save, Activity, X } from 'lucide-react';

interface NewDriveModalProps {
    onClose: () => void;
    onSave: (drive: BloodDrive) => void;
}

const NewDriveModal: React.FC<NewDriveModalProps> = ({ onClose, onSave }) => {
    const [formData, setFormData] = useState({
        name: '',
        location: '',
        date: '',
        startTime: '09:00',
        endTime: '17:00',
        slotsAvailable: 50
    });

    const formatTime12Hour = (time24: string) => {
        let [hours, minutes] = time24.split(':');
        let h = parseInt(hours);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        h = h ? h : 12;
        return `${h.toString().padStart(2, '0')}:${minutes} ${ampm}`;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const newDrive: any = {
            id: `bd-${Date.now()}`,
            name: formData.name,
            location: formData.location,
            date: formData.date,
            start_time: formData.startTime,
            end_time: formData.endTime,
            slots_available: Number(formData.slotsAvailable)
        };
        onSave(newDrive);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md relative">
                <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                    <X className="h-6 w-6" />
                </button>
                <h3 className="text-xl font-bold text-gray-800 mb-4">Schedule New Blood Drive</h3>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Event Name</label>
                        <input 
                            type="text" 
                            required 
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                            value={formData.name}
                            onChange={e => setFormData({...formData, name: e.target.value})}
                            placeholder="e.g., City Mall Blood Camp"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Location</label>
                        <input 
                            type="text" 
                            required 
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                            value={formData.location}
                            onChange={e => setFormData({...formData, location: e.target.value})}
                            placeholder="e.g., Central Plaza Hall"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Date</label>
                        <input 
                            type="date" 
                            required 
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                            value={formData.date}
                            onChange={e => setFormData({...formData, date: e.target.value})}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="block text-sm font-medium text-gray-700">Start Time</label>
                            <input 
                                type="time" 
                                required 
                                className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                                value={formData.startTime}
                                onChange={e => setFormData({...formData, startTime: e.target.value})}
                            />
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-700">End Time</label>
                            <input 
                                type="time" 
                                required 
                                className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                                value={formData.endTime}
                                onChange={e => setFormData({...formData, endTime: e.target.value})}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Slots Available</label>
                        <input 
                            type="number" 
                            required 
                            min="1"
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                            value={formData.slotsAvailable}
                            onChange={e => setFormData({...formData, slotsAvailable: Number(e.target.value)})}
                        />
                    </div>
                    
                    <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md font-semibold hover:bg-gray-200">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md font-semibold hover:bg-blue-700">Schedule Drive</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const StaffDashboard: React.FC = () => {
    const { inventory, bloodDrives, updateInventory, recordDonation, users, addBloodDrive, refreshData } = useData();
    
    const [selectedDonorId, setSelectedDonorId] = useState('');
    const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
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
    
    const donors = users.filter(u => u.role === Role.Donor);
    const selectedDonor = users.find(u => u.id === selectedDonorId);

    const totalUnits = inventory.reduce((sum, item) => sum + item.units, 0);

    const getBarColor = (units: number) => {
        if (units < 10) return 'bg-red-600 animate-pulse'; // Critical
        if (units < 20) return 'bg-orange-500';
        if (units < 50) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    const handleInventoryChange = (type: string, currentUnits: number, change: number) => {
        const newValue = Math.max(0, currentUnits + change);
        updateInventory(type, newValue);
    };

    const handleRecordDonation = () => {
        if (!selectedDonorId || !selectedDonor?.bloodGroup) {
            alert("Please select a donor with a valid blood group.");
            return;
        }
        
        if (confirm(`Confirm donation from ${selectedDonor.name} (${selectedDonor.bloodGroup})? This will add 50 credits and update inventory.`)) {
            recordDonation(selectedDonorId, selectedDonor.bloodGroup);
            alert("Donation recorded successfully!");
            setSelectedDonorId('');
        }
    };

    const handleCreateDrive = (drive: BloodDrive) => {
        addBloodDrive(drive);
        setIsDriveModalOpen(false);
        alert("New Blood Drive Scheduled Successfully!");
    };

    if (isInitializing) {
        return <div className="flex justify-center items-center h-screen"><Spinner /></div>;
    }

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column: Inventory Management */}
                <div>
                    <Card title="Blood Inventory Operations">
                        {/* Total Summary Card */}
                        <div className="mb-6 bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-center justify-between">
                            <div className="flex items-center">
                                <div className="bg-blue-100 p-2 rounded-full mr-3">
                                    <Activity className="h-6 w-6 text-blue-600" />
                                </div>
                                <div>
                                    <h4 className="text-blue-900 font-bold">Total Stock</h4>
                                    <p className="text-blue-700 text-sm">Live Inventory Count</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-3xl font-bold text-blue-800">{totalUnits}</span>
                                <span className="text-sm font-medium text-blue-600 ml-1">Units</span>
                            </div>
                        </div>

                        <div className="space-y-6">
                            {inventory.map(item => (
                                <div key={item.bloodType} className="bg-white p-4 rounded-lg border shadow-sm">
                                    <div className="flex justify-between items-center mb-2">
                                        <div className="flex items-center">
                                            <Droplet className={`h-6 w-6 mr-2 ${item.units < 10 ? 'text-red-600' : 'text-red-500'}`} />
                                            <span className="font-bold text-xl text-gray-800 w-10">{item.bloodType}</span>
                                            {item.units < 10 && <span className="ml-2 text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold animate-pulse">LOW</span>}
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <button 
                                                onClick={() => handleInventoryChange(item.bloodType, item.units, -1)}
                                                className="p-1 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"
                                                aria-label="Decrease units"
                                            >
                                                <MinusCircle className="h-6 w-6" />
                                            </button>
                                            <div className="flex flex-col items-center w-16">
                                                <span className="font-mono text-xl font-bold text-gray-800">{item.units}</span>
                                                <span className="text-[10px] text-gray-500 font-semibold uppercase">Units</span>
                                            </div>
                                            <button 
                                                onClick={() => handleInventoryChange(item.bloodType, item.units, 1)}
                                                className="p-1 rounded-full hover:bg-gray-100 text-green-600 transition-colors"
                                                aria-label="Increase units"
                                            >
                                                <PlusCircle className="h-6 w-6" />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                                        <div 
                                            className={`h-3 rounded-full transition-all duration-500 ${getBarColor(item.units)}`} 
                                            style={{ width: `${Math.min(item.units, 100)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>

                {/* Right Column: Actions */}
                <div className="space-y-8">
                    {/* Record Donation Section */}
                    <Card title="Process Donation">
                        <div className="space-y-4">
                            <p className="text-sm text-gray-600">Select a registered donor to record a completed donation.</p>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Select Donor</label>
                                <select 
                                    value={selectedDonorId}
                                    onChange={(e) => setSelectedDonorId(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="">-- Choose Donor --</option>
                                    {donors.map(d => (
                                        <option key={d.id} value={d.id}>
                                            {d.name} ({d.bloodGroup}) - Last: {d.lastDonationDate || 'Never'}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {selectedDonor && (
                                <div className="bg-blue-50 p-3 rounded-md border border-blue-100 text-sm">
                                    <p><strong>Donor:</strong> {selectedDonor.name}</p>
                                    <p><strong>Blood Group:</strong> {selectedDonor.bloodGroup}</p>
                                    <p><strong>Current Credits:</strong> {selectedDonor.credits || 0}</p>
                                </div>
                            )}

                            <button 
                                onClick={handleRecordDonation}
                                disabled={!selectedDonorId}
                                className="w-full flex items-center justify-center bg-green-600 text-white font-bold py-2 px-4 rounded-md hover:bg-green-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                            >
                                <Save className="h-5 w-5 mr-2" /> Process Donation
                            </button>
                        </div>
                    </Card>

                    {/* Drive Management */}
                    <Card title="Blood Drive Management">
                        <div className="mb-4">
                             <button 
                                onClick={() => setIsDriveModalOpen(true)}
                                className="w-full flex items-center justify-center bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700 transition"
                             >
                                <PlusCircle className="h-5 w-5 mr-2" /> Schedule New Drive
                            </button>
                        </div>
                        <div className="space-y-3">
                            {bloodDrives.map(drive => (
                                <div key={drive.id} className="p-3 bg-gray-50 rounded-lg border flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold text-gray-800">{drive.name}</p>
                                        <p className="text-sm text-gray-600">{drive.location} - {drive.date}</p>
                                    </div>
                                    <div className="text-sm font-bold text-gray-500">
                                        {drive.slotsAvailable} slots
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>

            {/* Modal */}
            {isDriveModalOpen && (
                <NewDriveModal 
                    onClose={() => setIsDriveModalOpen(false)}
                    onSave={handleCreateDrive}
                />
            )}
        </div>
    );
};

export default StaffDashboard;
