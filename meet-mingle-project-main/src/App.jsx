import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  Sparkles, Home as HomeIcon, Calendar, Map as MapIcon, Heart, Users, MessageSquare, 
  Moon, Sun, Grid, User, Bell
} from 'lucide-react';

// Pages
import Home from './pages/Home';
import Volunteer from './pages/Volunteer';
import Messages from './pages/Messages';
import CreateAccount from './pages/CreateAccount';
import Login from './pages/Login';
import Map from './pages/Map';
import Communities from './pages/Communities';
import Profile from './pages/Profile';
import CreateEvent from './pages/CreateEvent';
import Notifications from './pages/Notifications';
import Events from './pages/Events'; 
import EventDetails from './pages/EventDetails';
import CreateCommunities from './pages/CreateCommunities';
import About from './pages/About';
import Settings from './pages/Settings'; // <-- Added Settings import
import { getApiBaseUrl } from './lib/api';

function Navbar({ toggleDark, isDark }) {
  const location = useLocation();
  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
  const [unreadCount, setUnreadCount] = useState(0);
  const [messageUnreadCount, setMessageUnreadCount] = useState(0);
  const apiBaseUrl = getApiBaseUrl();

  useEffect(() => {
    let alive = true;
    const loadUnreadCount = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        if (alive) {
          setUnreadCount(0);
          setMessageUnreadCount(0);
        }
        return;
      }
      try {
        const response = await fetch(`${apiBaseUrl}/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Unable to load notifications.');
        if (alive) {
          const unreadNotifications = (data.notifications || []).filter((notification) => notification.unread);
          setUnreadCount(unreadNotifications.length);
          setMessageUnreadCount(unreadNotifications.filter((notification) => notification.category === 'messages').length);
        }
      } catch {
        if (alive) {
          setUnreadCount(0);
          setMessageUnreadCount(0);
        }
      }
    };

    loadUnreadCount();
    const intervalId = window.setInterval(loadUnreadCount, 15000);
    window.addEventListener('meetmingle:notifications', loadUnreadCount);
    return () => {
      alive = false;
      window.clearInterval(intervalId);
      window.removeEventListener('meetmingle:notifications', loadUnreadCount);
    };
  }, [apiBaseUrl, location.pathname]);
  
  const navItems = [
    { name: 'Home', icon: HomeIcon, path: '/home' },
    { name: 'Events', icon: Calendar, path: '/events' },
    { name: 'Map', icon: MapIcon, path: '/map' },
    { name: 'Volunteer', icon: Heart, path: '/volunteer' },
    { name: 'Communities', icon: Users, path: '/communities' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
  ];

  return (
    <nav className={`border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-50 transition-colors ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white'}`}>
      <div className="flex items-center gap-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-purple rounded-full flex items-center justify-center text-white">
            <Sparkles size={16} />
          </div>
          <span className={`text-xl font-bold ${isDark ? 'text-white' : 'text-brand-purple'}`}>MeetMingle</span>
        </Link>

        {/* Navigation Links */}
        <div className="flex gap-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '');
            return (
              <Link 
                key={item.name}
                to={item.path} 
                className={`flex items-center gap-2 px-3 py-2 rounded-t-lg transition-all border-b-2 ${
                  isActive 
                    ? 'text-brand-purple border-brand-purple bg-purple-50/50 dark:bg-gray-800' 
                    : `border-transparent ${isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-800'}`
                }`}
              >
                <span className="relative inline-flex">
                  <item.icon size={18} />
                  {item.name === 'Messages' && messageUnreadCount > 0 ? (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      1
                    </span>
                  ) : null}
                </span>
                <span className="font-medium text-sm">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Right Side Icons */}
      <div className="flex items-center gap-4">
        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDark}
          aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
          className={`relative inline-flex h-9 w-[76px] items-center rounded-full border px-1 transition-colors ${
            isDark
              ? 'border-gray-700 bg-gray-800 text-yellow-300'
              : 'border-purple-200 bg-purple-50 text-brand-purple'
          }`}
        >
          <span
            className={`absolute h-7 w-7 rounded-full bg-white shadow-sm transition-transform ${
              isDark ? 'translate-x-9' : 'translate-x-0'
            }`}
          />
          <span className="relative z-10 flex w-full items-center justify-between">
            <Sun size={16} className={isDark ? 'text-gray-500' : 'text-amber-500'} />
            <Moon size={16} className={isDark ? 'text-brand-purple' : 'text-gray-400'} />
          </span>
        </button>

        {currentUser ? (
          <button
            onClick={() => {
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              window.location.href = '/login';
            }}
            className="text-brand-purple hover:bg-purple-50 dark:hover:bg-gray-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-brand-purple"
          >
            Logout
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="text-brand-purple hover:bg-purple-50 dark:hover:bg-gray-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-brand-purple"
            >
              Login
            </Link>
            <Link
              to="/create-account"
              className="bg-brand-purple hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Signup
            </Link>
          </div>
        )}

        <Link 
          to="/create-event"
          className="bg-brand-purple hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
        >
          Create Event
        </Link>
        
        <div className="flex items-center gap-3 ml-2 border-l border-gray-200 pl-4 dark:border-gray-700">
          
          {/* Linked the Grid Icon (the one right after Create Event) to /settings */}
          <Link to="/settings" className="group">
            <Grid size={20} className={`transition-colors cursor-pointer ${isDark ? 'text-gray-400 group-hover:text-brand-purple' : 'text-gray-600 group-hover:text-brand-purple'}`} />
          </Link>
          
          <Link to="/profile">
            <User size={20} className={isDark ? 'text-gray-400 hover:text-brand-purple' : 'text-gray-600 hover:text-brand-purple cursor-pointer transition-colors'} />
          </Link>
          
          <Link to="/notifications" className="relative cursor-pointer group">
            <Bell size={20} className={`transition-colors ${isDark ? 'text-gray-400 group-hover:text-brand-purple' : 'text-gray-600 group-hover:text-brand-purple'}`} />
            {unreadCount > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : null}
          </Link>
        </div>
      </div>
    </nav>
  );
}

function readStoredTheme() {
  try {
    const v = localStorage.getItem('theme');
    if (v === 'dark') return true;
    if (v === 'light') return false;
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export default function App() {
  const [isDark, setIsDark] = useState(() => readStoredTheme());

  useEffect(() => {
    try {
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDark]);

  return (
    <BrowserRouter>
      <div className={`min-h-screen flex flex-col transition-colors ${isDark ? 'dark bg-gray-900' : 'bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100'}`}>
        <Navbar toggleDark={() => setIsDark(!isDark)} isDark={isDark} />
        
        <div className="flex-1 w-full">
          <Routes>
            <Route path="/" element={<Volunteer />} />
            <Route path="/volunteer" element={<Volunteer />} />
            <Route path="/home" element={<Home />} />
            <Route path="/events" element={<Events />} /> 
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/map" element={<Map />} />
            <Route path="/communities" element={<Communities />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/create-account" element={<CreateAccount />} />
            <Route path="/login" element={<Login />} />
            <Route path="/create-event" element={<CreateEvent />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/create-communities" element={<CreateCommunities />} />
            <Route path="/about" element={<About />} />
            <Route path="/settings" element={<Settings />} /> {/* <-- Added Settings Route */}
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
