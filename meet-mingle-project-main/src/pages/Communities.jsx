import React, { useEffect, useState } from 'react';
import { Users, Search, ChevronRight, Lock, Unlock, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom'; // <-- Added Link import
import StatsRow from '../components/StatsRow';
import { getApiBaseUrl, getApiRoot } from '../lib/api';
import { getCurrentUser } from '../lib/localData';

export default function Communities() {
  const [communities, setCommunities] = useState([]);
  const [error, setError] = useState('');
  const [leavingId, setLeavingId] = useState('');
  const apiBaseUrl = getApiBaseUrl();
  const apiRoot = getApiRoot();
  const currentUser = getCurrentUser();

  useEffect(() => {
    const fetchCommunities = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/communities`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Unable to load communities.');
        setCommunities(data.communities || []);
      } catch (err) {
        setError(err.message === 'Failed to fetch' ? '' : err.message);
      }
    };
    fetchCommunities();
  }, [apiBaseUrl]);

  const joinCommunity = async (communityId) => {
    setError('');
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Please create/login account first.');
      const response = await fetch(`${apiBaseUrl}/communities/${communityId}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not join community.');
      setCommunities((prev) =>
        prev.map((c) => (c._id === communityId ? data.community : c)),
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const leaveCommunity = async (communityId) => {
    setError('');
    setLeavingId(communityId);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Please login before exiting a community.');
      const response = await fetch(`${apiBaseUrl}/communities/${communityId}/leave`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not exit community.');
      setCommunities((prev) =>
        prev.map((community) => (community._id === communityId ? data.community : community)),
      );
      window.dispatchEvent(new Event('meetmingle:notifications'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLeavingId('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 pb-20">
      
      {/* HERO SECTION */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-20 px-4 text-center relative overflow-hidden">
        {/* Decorative background shapes */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-black/10 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2"></div>

        <div className="max-w-4xl mx-auto relative z-10 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/20 rounded-full text-sm font-medium mb-6 backdrop-blur-sm border border-white/20">
            <Users size={16} /> Connect & Grow
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Discover Communities</h1>
          <p className="text-purple-100 text-lg mb-8 max-w-2xl">
            Join groups of like-minded individuals and participate in events tailored to your interests.
          </p>

          <div className="w-full max-w-2xl relative">
            <input 
              type="text" 
              placeholder="Search communities by name, category, or interest..." 
              className="w-full pl-6 pr-12 py-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/30 text-white placeholder-purple-200 focus:outline-none focus:bg-white/20 transition-all"
            />
          </div>
        </div>
      </div>

      {/* STATS ROW */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 mb-16">
        <StatsRow />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* TRENDING COMMUNITIES */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              📈 Trending Communities
            </h2>
          </div>
          <p className="text-gray-500 dark:text-gray-400 -mt-4 mb-6">Most active communities this week</p>

          {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {communities.map((comm) => {
              const isJoined = (comm.members || []).some((m) => (m._id || m) === currentUser._id);
              return (
              <div key={comm._id} className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all flex flex-col">
                <div className="h-32 bg-gray-200 relative">
                  <img
                    src={
                      comm.bannerImageUrl
                        ? comm.bannerImageUrl.startsWith('/uploads')
                          ? `${apiRoot}${comm.bannerImageUrl}`
                          : comm.bannerImageUrl
                        : 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?q=80&w=1200&auto=format&fit=crop'
                    }
                    alt={comm.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1">
                    {comm.type === 'Private' ? <Lock size={12} /> : <Unlock size={12} />} {comm.type}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{comm.name}</h3>
                  </div>
                  <span className="text-xs font-semibold text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300 px-2 py-1 rounded w-fit mb-3">{comm.category}</span>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 flex-1">
                    {comm.description}
                  </p>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <span className="flex items-center gap-1"><Users size={14} /> {(comm.members || []).length} members</span>
                    <span>{comm.eventsCount || 0} events</span>
                    <span>Created by {comm.createdBy?.name || 'User'}</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {isJoined ? (
                      <button
                        onClick={() => leaveCommunity(comm._id)}
                        disabled={leavingId === comm._id}
                        className="w-full py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50 disabled:opacity-60"
                      >
                        <LogOut size={16} /> {leavingId === comm._id ? 'Exiting...' : 'Exit Community'}
                      </button>
                    ) : (
                      <button onClick={() => joinCommunity(comm._id)} className="w-full py-2.5 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2 bg-brand-purple hover:bg-purple-700">
                        Join Community <ChevronRight size={16} />
                      </button>
                    )}
                    {isJoined && (
                      <Link to={`/messages?thread=community-${comm._id}`} className="w-full py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 border border-brand-purple text-brand-purple dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-gray-700">
                        Open Community Chat
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )})}
          </div>
        </section>

        {/* BOTTOM CTA */}
        <section className="bg-brand-purple rounded-3xl p-12 text-center text-white relative overflow-hidden">
           <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
           <div className="relative z-10 flex flex-col items-center">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-6 backdrop-blur-md">
                <Users size={32} />
              </div>
              <h2 className="text-3xl font-bold mb-4">Create Your Own Community</h2>
              <p className="text-purple-100 mb-8 max-w-lg">
                Have a passion or interest? Start your own community and connect with others who share it.
              </p>
              <div className="flex gap-4">
                
                {/* <-- Changed from button to Link --> */}
                <Link 
                  to="/create-communities" 
                  className="px-6 py-3 bg-white text-brand-purple font-bold rounded-xl hover:bg-gray-50 transition-colors"
                >
                  ✨ Create Community
                </Link>
                
                <Link 
                  to="/about" 
                  className="bg-transparent border border-white text-white font-semibold py-3 px-8 rounded-lg hover:bg-white/10 transition-colors"
                >
                Learn More
              </Link>
              </div>
           </div>
        </section>

      </div>
    </div>
  );
}
