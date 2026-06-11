
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { User } from '../../types';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (userData: Omit<User, 'id'>) => Promise<boolean>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_URL = 'http://localhost:8004/api';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('mediConnect_token');
      const savedUser = localStorage.getItem('mediConnect_user');
      
      if (token && savedUser) {
        setUser(JSON.parse(savedUser));
      }
      setIsLoading(false);
    };
    checkSession();
  }, []);

  const register = async (userData: Omit<User, 'id'>): Promise<boolean> => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });

      if (response.ok) {
        return true;
      }
      return false;
    } catch (error) {
      console.error("Registration error:", error);
      return false;
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const data = await response.json();
        const { token, user: backendUser } = data;
        
        // Convert snake_case to camelCase
        const user: User = {
          id: backendUser.id,
          name: backendUser.name,
          email: backendUser.email,
          phone: backendUser.phone,
          role: backendUser.role,
          bloodGroup: backendUser.blood_group,
          dob: backendUser.dob,
          specialization: backendUser.specialization,
          qualifications: backendUser.qualifications || null,
          consultationFee: backendUser.consultation_fee,
          credits: backendUser.credits,
          lastDonationDate: backendUser.last_donation_date,
          availability: typeof backendUser.availability === 'string' 
            ? JSON.parse(backendUser.availability || '[]') 
            : backendUser.availability,
        };
        
        localStorage.setItem('mediConnect_token', token);
        localStorage.setItem('mediConnect_user', JSON.stringify(user));
        setUser(user);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('mediConnect_token');
    localStorage.removeItem('mediConnect_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
