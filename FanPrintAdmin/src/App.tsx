import { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';

interface User {
  username: string;
  display_name: string;
  is_admin: boolean;
}

function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const savedToken = localStorage.getItem('fanprint_admin_session_token');
    const savedUserJson = localStorage.getItem('fanprint_admin_session_user');

    if (savedToken && savedUserJson) {
      try {
        const parsedUser = JSON.parse(savedUserJson);
        if (parsedUser.is_admin) {
          setToken(savedToken);
          setUser(parsedUser);
        } else {
          // Clean up non-admin session
          localStorage.removeItem('fanprint_admin_session_token');
          localStorage.removeItem('fanprint_admin_session_user');
        }
      } catch (e) {
        console.error('Error parsing saved admin session user:', e);
        localStorage.removeItem('fanprint_admin_session_token');
        localStorage.removeItem('fanprint_admin_session_user');
      }
    }
    setCheckingAuth(false);
  }, []);

  const handleLoginSuccess = (loggedInUser: User, sessionToken: string) => {
    setToken(sessionToken);
    setUser(loggedInUser);
    localStorage.setItem('fanprint_admin_session_token', sessionToken);
    localStorage.setItem('fanprint_admin_session_user', JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('fanprint_admin_session_token');
    localStorage.removeItem('fanprint_admin_session_user');
  };

  if (checkingAuth) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        color: 'var(--color-text-secondary)',
        fontSize: '14px',
        fontFamily: 'var(--font-mono)'
      }}>
        Initializing Admin Console...
      </div>
    );
  }

  if (!token || !user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <Dashboard 
      user={user} 
      token={token} 
      onLogout={handleLogout} 
    />
  );
}

export default App;
