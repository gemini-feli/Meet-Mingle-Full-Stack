import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Calendar, Heart, MapPin, Map, CalendarPlus, Shield, MessageSquare } from 'lucide-react';

export default function About() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 pb-20">
      {/* Header Section */}
      <div className="max-w-4xl mx-auto text-center pt-16 px-6">
        <h3 className="text-brand-purple font-semibold mb-4">About MeetMingle</h3>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
          Building Communities, <span className="text-brand-purple">One Connection at a Time</span>
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-300 mb-12 max-w-3xl mx-auto leading-relaxed">
          MeetMingle is a community-centric platform connecting individuals through events, 
          volunteering, and paid assistance services. We're on a mission to lower the barrier for event 
          organization and maximize local engagement via real-time discovery and communication.
        </p>

        {/* Hero Image Placeholder (You can replace the src with your actual image) */}
        <div className="w-full h-64 md:h-96 bg-gray-200 dark:bg-gray-800 rounded-2xl overflow-hidden mb-16 object-cover">
           <img 
             src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80" 
             alt="Hands clasped together" 
             className="w-full h-full object-cover"
           />
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-6xl mx-auto px-6 mb-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 bg-purple-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-brand-purple mb-4">
              <Users size={24} />
            </div>
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">125K+</h3>
            <p className="text-gray-500 dark:text-gray-400">Active Users</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 bg-purple-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-brand-purple mb-4">
              <Calendar size={24} />
            </div>
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">2,450+</h3>
            <p className="text-gray-500 dark:text-gray-400">Events Monthly</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 bg-purple-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-brand-purple mb-4">
              <Heart size={24} />
            </div>
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">50K+</h3>
            <p className="text-gray-500 dark:text-gray-400">Volunteer Hours</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 bg-purple-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-brand-purple mb-4">
              <MapPin size={24} />
            </div>
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">150+</h3>
            <p className="text-gray-500 dark:text-gray-400">Cities</p>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-6xl mx-auto px-6 mb-24">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2">Platform Features</h2>
        <p className="text-center text-gray-500 dark:text-gray-400 mb-10">
          Everything you need to discover events, connect with your community, and make a meaningful impact.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard 
            icon={<Map size={24} />} title="Location-Based Discovery" 
            desc="Find events and opportunities near you with intelligent location-based search and real-time updates." 
          />
          <FeatureCard 
            icon={<CalendarPlus size={24} />} title="Event Creation Made Easy" 
            desc="Lower the barrier to event organization with our intuitive Event Studio for all skill levels." 
          />
          <FeatureCard 
            icon={<Users size={24} />} title="Community-Centric" 
            desc="Connect with like-minded individuals and build meaningful relationships in your local area." 
          />
          <FeatureCard 
            icon={<Heart size={24} />} title="Volunteer Opportunities" 
            desc="Make a difference with curated volunteer opportunities and track your community impact." 
          />
          <FeatureCard 
            icon={<Shield size={24} />} title="Trust & Safety" 
            desc="Verified users, secure payments, and community guidelines ensure a safe environment for all." 
          />
          <FeatureCard 
            icon={<MessageSquare size={24} />} title="Real-Time Communication" 
            desc="Stay connected with event organizers and participants through our integrated messaging system." 
          />
        </div>
      </div>

      {/* Bottom CTA Banner */}
      <div className="max-w-5xl mx-auto px-6">
        <div className="bg-[#8b3dff] rounded-3xl p-12 text-center text-white shadow-lg">
          <h2 className="text-3xl font-bold mb-4">Join Our Growing Community</h2>
          <p className="mb-8 text-purple-100 max-w-2xl mx-auto">
            Be part of a movement that's transforming how communities connect and engage. Start your journey today.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {/* Redirects to CreateAccount.jsx */}
            <Link 
              to="/create-account" 
              className="bg-white text-[#8b3dff] font-semibold py-3 px-8 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Get Started Free
            </Link>
            
            {/* Redirects to Events.jsx */}
            <Link 
              to="/events" 
              className="bg-transparent border border-white text-white font-semibold py-3 px-8 rounded-lg hover:bg-white/10 transition-colors"
            >
              Explore Events
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// Reusable card component for the features grid
function FeatureCard({ icon, title, desc }) {
  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
      <div className="text-brand-purple mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
      <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}
