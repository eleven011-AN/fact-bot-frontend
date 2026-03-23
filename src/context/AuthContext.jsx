import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load presentation-safe mock session
    const stored = localStorage.getItem('fc_user');
    if (stored) {
      setUser(JSON.parse(stored));
    }
    setLoading(false);
  }, []);

  const loginWithGoogleMock = async () => {
    // Simulate OAuth delay
    await new Promise(r => setTimeout(r, 1500));
    const mockUser = {
      name: 'Akash B R',
      email: 'akashediga.007@gmail.com',
      avatar: 'AR'
    };
    localStorage.setItem('fc_user', JSON.stringify(mockUser));
    setUser(mockUser);
  };

  const logout = () => {
    localStorage.removeItem('fc_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithGoogleMock, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
