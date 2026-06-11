
import React, { useState, useEffect } from 'react';
import { Role } from '../../types';
import { useData } from '../data/DataContext';
import Card from '../../components/Card';
import Spinner from '../../components/Spinner';
import { Activity, Users, Filter, Database, HeartPulse, Calendar } from 'lucide-react';

const AdminDashboard: React.FC = () => {
    const { users, inventory, appointments, bloodDrives, refreshData } = useData();
    const [filterRole, setFilterRole] = useState<string>('All');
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
    
    // Calculate User Stats
    const roleCounts = {
        [Role.Patient]: users.filter(u => u.role === Role.Patient).length,
        [Role.Doctor]: users.filter(u => u.role === Role.Doctor).length,
        [Role.Donor]: users.filter(u => u.role === Role.Donor).length,
        [Role.Staff]: users.filter(u => u.role === Role.Staff).length,
        [Role.Admin]: users.filter(u => u.role === Role.Admin).length,
    };
    
    const maxUserCount = Math.max(...Object.values(roleCounts), 1);

    const filteredUsers = filterRole === 'All' 
        ? users 
        : users.filter(u => u.role === filterRole);

    // System Overview Stats
    const totalUnits = inventory.reduce((sum, item) => sum + item.units, 0);
    const totalAppointments = appointments.length;
    const activeDrives = bloodDrives.length;

    if (isInitializing) {
        return <div className="flex justify-center items-center h-screen"><Spinner /></div>;
    }

    return (
        <div className="space-y-8">
            
            {/* System Health Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl shadow border border-gray-100 flex items-center space-x-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                        <Users className="h-8 w-8 text-blue-600" />
                    </div>
                    <div>
                        <p className="text-gray-500 text-sm font-medium">Total Users</p>
                        <p className="text-2xl font-bold text-gray-800">{users.length}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow border border-gray-100 flex items-center space-x-4">
                    <div className="bg-red-100 p-3 rounded-full">
                        <Database className="h-8 w-8 text-red-600" />
                    </div>
                    <div>
                        <p className="text-gray-500 text-sm font-medium">Inventory Units</p>
                        <p className="text-2xl font-bold text-gray-800">{totalUnits}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow border border-gray-100 flex items-center space-x-4">
                    <div className="bg-green-100 p-3 rounded-full">
                        <HeartPulse className="h-8 w-8 text-green-600" />
                    </div>
                    <div>
                        <p className="text-gray-500 text-sm font-medium">Total Appointments</p>
                        <p className="text-2xl font-bold text-gray-800">{totalAppointments}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow border border-gray-100 flex items-center space-x-4">
                    <div className="bg-purple-100 p-3 rounded-full">
                        <Calendar className="h-8 w-8 text-purple-600" />
                    </div>
                    <div>
                        <p className="text-gray-500 text-sm font-medium">Active Drives</p>
                        <p className="text-2xl font-bold text-gray-800">{activeDrives}</p>
                    </div>
                </div>
            </div>

            {/* User Registry & Analytics Section */}
            <Card title="User Registry & Analytics">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Graph Section */}
                    <div className="lg:col-span-1 p-6 bg-gray-50 rounded-lg border">
                        <h4 className="text-lg font-semibold text-gray-700 mb-6 flex items-center"><Activity className="h-5 w-5 mr-2 text-blue-600"/> User Distribution</h4>
                        <div className="flex items-end justify-around h-48 gap-2 pt-4">
                            {Object.entries(roleCounts).map(([role, count]) => (
                                <div key={role} className="flex flex-col items-center w-full group h-full justify-end">
                                    <div className="relative w-full max-w-[40px] flex flex-col justify-end h-full">
                                        <div 
                                            className={`w-full rounded-t-md transition-all duration-700 ease-out relative ${
                                                role === Role.Patient ? 'bg-blue-500' :
                                                role === Role.Doctor ? 'bg-green-500' :
                                                role === Role.Donor ? 'bg-red-500' : 
                                                role === Role.Staff ? 'bg-orange-500' : 'bg-purple-500'
                                            }`}
                                            style={{ height: `${Math.max((count / maxUserCount) * 100, 5)}%` }}
                                        >
                                            <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                                                {count} Users
                                            </div>
                                        </div>
                                    </div>
                                    <span className="mt-3 text-[9px] uppercase font-bold text-gray-500 text-center leading-tight truncate w-full">{role}</span>
                                    <span className="text-xs font-bold text-gray-800">{count}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="lg:col-span-2">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                             <h4 className="text-lg font-semibold text-gray-700 flex items-center"><Users className="h-5 w-5 mr-2 text-blue-600" /> Registered Users</h4>
                             <div className="flex items-center gap-2">
                                <Filter className="h-4 w-4 text-gray-500" />
                                <select 
                                    value={filterRole} 
                                    onChange={(e) => setFilterRole(e.target.value)}
                                    className="p-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="All">All Roles</option>
                                    <option value={Role.Doctor}>Doctors</option>
                                    <option value={Role.Patient}>Patients</option>
                                    <option value={Role.Donor}>Donors</option>
                                    <option value={Role.Staff}>Staff</option>
                                    <option value={Role.Admin}>Admins</option>
                                </select>
                             </div>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-gray-200 max-h-[300px] overflow-y-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name / Email</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {filteredUsers.length > 0 ? (
                                        filteredUsers.map(u => (
                                            <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-900">{u.name}</div>
                                                    <div className="text-xs text-gray-500">{u.email}</div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                        u.role === Role.Patient ? 'bg-blue-100 text-blue-800' :
                                                        u.role === Role.Doctor ? 'bg-green-100 text-green-800' :
                                                        u.role === Role.Donor ? 'bg-red-100 text-red-800' : 
                                                        u.role === Role.Staff ? 'bg-orange-100 text-orange-800' : 'bg-purple-100 text-purple-800'
                                                    }`}>
                                                        {u.role}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {u.phone}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {u.role === Role.Doctor && <span className="truncate block max-w-[150px]" title={u.specialization}>{u.specialization}</span>}
                                                    {u.role === Role.Patient && u.bloodGroup && <span>BG: {u.bloodGroup}</span>}
                                                    {u.role === Role.Donor && u.bloodGroup && (
                                                        <div>
                                                            <span className="block">BG: {u.bloodGroup}</span>
                                                            <span className="text-xs text-green-600 font-semibold">Pts: {u.credits || 0}</span>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">
                                                No users found matching filter.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
};

export default AdminDashboard;
