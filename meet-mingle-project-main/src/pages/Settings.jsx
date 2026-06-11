import React, { useEffect, useState } from 'react';
import { User, Bell, Shield, CreditCard } from 'lucide-react';
import { getApiBaseUrl } from '../lib/api';

// Reusable Toggle Component
function Toggle({ label, description, isToggled, onChange }) {
  return (
    <div className="flex items-center justify-between py-4">
      <div>
        <p className="font-medium text-gray-900 dark:text-white">{label}</p>
        {description && <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>}
      </div>
      <button
        type="button"
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
          isToggled ? 'bg-[#8b3dff]' : 'bg-gray-200 dark:bg-gray-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            isToggled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

// Reusable Input Component
function FormInput({ label, type = "text", defaultValue }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </label>
      <input
        type={type}
        defaultValue={defaultValue}
        className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b3dff] focus:border-transparent text-gray-900 dark:text-white transition-colors"
      />
    </div>
  );
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({ name: '', email: '', location: '', bio: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const apiBaseUrl = getApiBaseUrl();

  // Dummy state for the toggles so they actually click back and forth
  const [toggles, setToggles] = useState({
    eventReminders: true,
    newMessages: true,
    eventUpdates: true,
    volunteerOps: false,
    publicProfile: true,
    showVolunteerHours: true
  });

  const handleToggle = (key) => {
    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const response = await fetch(`${apiBaseUrl}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load profile.');
        setProfileForm({
          name: data.user.name || '',
          email: data.user.email || '',
          location: data.user.location?.address || '',
          bio: data.user.bio || '',
        });
      } catch (err) {
        setError(err.message);
      }
    };
    fetchProfile();
  }, [apiBaseUrl]);

  const saveProfile = async () => {
    setError('');
    setStatus('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiBaseUrl}/auth/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profileForm.name,
          bio: profileForm.bio,
          locationAddress: profileForm.location,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to update profile.');
      localStorage.setItem('user', JSON.stringify(data.user));
      setStatus('Profile updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const savePassword = async () => {
    setError('');
    setStatus('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiBaseUrl}/auth/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(passwordForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to update password.');
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setStatus('Password updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'privacy', label: 'Privacy' },
    { id: 'billing', label: 'Billing' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Settings</h1>
      <p className="text-gray-500 dark:text-gray-400 mb-8">Manage your account settings and preferences</p>

      {/* Tabs */}
      <div className="flex space-x-6 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-2 font-medium transition-colors relative ${
              activeTab === tab.id
                ? 'text-gray-900 dark:text-white'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Settings Container */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 border border-gray-100 dark:border-gray-700 shadow-sm">
        
        {/* === PROFILE TAB === */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-900 dark:text-white mb-6">
              <User size={20} /> Profile Information
            </h2>
            <div className="max-w-2xl space-y-4">
              <input value={profileForm.name} onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b3dff] focus:border-transparent text-gray-900 dark:text-white transition-colors" placeholder="Full Name" />
              <input value={profileForm.email} readOnly className="w-full px-4 py-2.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300" placeholder="Email" />
              <input value={profileForm.location} onChange={(e) => setProfileForm((prev) => ({ ...prev, location: e.target.value }))} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b3dff] focus:border-transparent text-gray-900 dark:text-white transition-colors" placeholder="Location" />
              <input value={profileForm.bio} onChange={(e) => setProfileForm((prev) => ({ ...prev, bio: e.target.value }))} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b3dff] focus:border-transparent text-gray-900 dark:text-white transition-colors" placeholder="Bio" />
              
              <button onClick={saveProfile} className="mt-6 px-6 py-2.5 bg-[#8b3dff] hover:bg-purple-700 text-white rounded-lg font-medium transition-colors">
                Save Changes
              </button>
            </div>
          </div>
        )}

        {/* === NOTIFICATIONS TAB === */}
        {activeTab === 'notifications' && (
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-900 dark:text-white mb-6">
              <Bell size={20} /> Notification Preferences
            </h2>
            <div className="max-w-2xl divide-y divide-gray-100 dark:divide-gray-700">
              <Toggle 
                label="Event Reminders" 
                description="Get notified about upcoming events"
                isToggled={toggles.eventReminders}
                onChange={() => handleToggle('eventReminders')}
              />
              <Toggle 
                label="New Messages" 
                description="Receive notifications for new messages"
                isToggled={toggles.newMessages}
                onChange={() => handleToggle('newMessages')}
              />
              <Toggle 
                label="Event Updates" 
                description="Updates about events you're attending"
                isToggled={toggles.eventUpdates}
                onChange={() => handleToggle('eventUpdates')}
              />
              <Toggle 
                label="Volunteer Opportunities" 
                description="New volunteer opportunities near you"
                isToggled={toggles.volunteerOps}
                onChange={() => handleToggle('volunteerOps')}
              />
            </div>
          </div>
        )}

        {/* === PRIVACY TAB === */}
        {activeTab === 'privacy' && (
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-900 dark:text-white mb-6">
              <Shield size={20} /> Privacy & Security
            </h2>
            <div className="max-w-2xl divide-y divide-gray-100 dark:divide-gray-700 mb-8">
              <Toggle 
                label="Public Profile" 
                description="Make your profile visible to others"
                isToggled={toggles.publicProfile}
                onChange={() => handleToggle('publicProfile')}
              />
              <Toggle 
                label="Show Volunteer Hours" 
                description="Display your volunteer hours publicly"
                isToggled={toggles.showVolunteerHours}
                onChange={() => handleToggle('showVolunteerHours')}
              />
            </div>

            <div className="max-w-2xl border-t border-gray-100 dark:border-gray-700 pt-8 space-y-4">
              <input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))} placeholder="Current Password" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b3dff] focus:border-transparent text-gray-900 dark:text-white transition-colors" />
              <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))} placeholder="New Password" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b3dff] focus:border-transparent text-gray-900 dark:text-white transition-colors" />
              <button onClick={savePassword} className="mt-6 px-6 py-2.5 bg-[#8b3dff] hover:bg-purple-700 text-white rounded-lg font-medium transition-colors">
                Update Password
              </button>
            </div>
          </div>
        )}

        {/* === BILLING TAB === */}
        {activeTab === 'billing' && (
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-900 dark:text-white mb-6">
              <CreditCard size={20} /> Billing & Payments
            </h2>
            <div className="max-w-2xl">
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Manage your payment methods and billing information for paid events.
              </p>
              
              <button className="px-6 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg font-medium transition-colors border border-gray-200 dark:border-gray-600">
                Add Payment Method
              </button>
            </div>
          </div>
        )}

        {(status || error) && (
          <p className={`mt-6 text-sm ${error ? 'text-red-600' : 'text-green-600'}`}>
            {error || status}
          </p>
        )}
      </div>
    </div>
  );
}
