import { useState, useEffect } from 'react';

const AUTH_TOKEN_KEY = 'auth_token';
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';

export interface UserData {
  name: string;
  email: string;
  avatar: string;
}

export function useAuth() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);

  useEffect(() => {
    const storedUserData = localStorage.getItem('user_data');
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);

    if (storedUserData && storedToken) {
      try {
        setUserData(JSON.parse(storedUserData));
        setIsLoggedIn(true);
      } catch (e) {
        console.error('Error parsing user data:', e);
        setIsLoggedIn(false);
      }
    } else {
      setIsLoggedIn(false);
    }
  }, []);

  const logout = async () => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    // Clear local state
    localStorage.removeItem('user_data');
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUserData(null);
    setIsLoggedIn(false);

    // Fire-and-forget API call
    if (token) {
      fetch(`${API_BASE}/api/v1/tarot-ai/auth/signout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
        .then(res => console.log('Signout response', res.status))
        .catch(err => console.warn('Signout API error (non-critical):', err));
    }
  };

  const backup = () => {
    const userData = localStorage.getItem('user_data');

    if (!userData) {
      alert('Không có dữ liệu để sao lưu');
      return;
    }

    try {
      const backupData = {
        user: JSON.parse(userData),
        timestamp: new Date().toISOString()
      };

      const dataStr = JSON.stringify(backupData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tarot-ai-backup-${new Date().getTime()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert('Đã sao lưu dữ liệu thành công!');
    } catch (e) {
      console.error('Backup error:', e);
      alert('Lỗi khi sao lưu dữ liệu');
    }
  };

  return {
    isLoggedIn,
    userData,
    logout,
    backup
  };
}
