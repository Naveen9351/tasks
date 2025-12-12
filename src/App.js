import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import io from 'socket.io-client';

const socket = io('https://task-be-5o1i.onrender.com');

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (saved) setUser(JSON.parse(saved));
  }, []);

  if (!user) return <Login setUser={setUser} />;

  return <Dashboard user={user} socket={socket} />;
}

export default App;