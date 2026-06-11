import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  MapPin,
  Heart,
  Search,
  Clock,
} from "lucide-react";
import StatsRow from "../components/StatsRow";
import { getApiBaseUrl, getApiRoot } from "../lib/api";
import { eventDateLabel, eventImageSrc, isMainEvent, isVolunteerEvent, remainingSpots, sortEventsByCurrentDate } from "../lib/eventUtils";

export default function Home() {
  // This hook lets us navigate between pages
  const navigate = useNavigate();
  const [searchLocation, setSearchLocation] = useState('');
  const [events, setEvents] = useState([]);
  const [volunteerEvents, setVolunteerEvents] = useState([]);
  const apiBaseUrl = getApiBaseUrl();
  const apiRoot = getApiRoot();

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/events`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load events.");
        const loadedEvents = sortEventsByCurrentDate(data.events || []);
        setEvents(loadedEvents.filter(isMainEvent));
        setVolunteerEvents(loadedEvents.filter(isVolunteerEvent));
      } catch {
        setEvents([]);
        setVolunteerEvents([]);
      }
    };
    loadEvents();
  }, [apiBaseUrl]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-20 min-h-[calc(100vh-4rem)]">
      <StatsRow />
      
      {/* HERO SECTION */}
      <section className="flex flex-col lg:flex-row items-center gap-12 pt-8">
        <div className="flex-1 space-y-6">
          <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-sm font-semibold">
            ✨ Building Community Together
          </span>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 dark:text-white leading-tight">
            Discover and Engage <br />
            with <span className="text-brand-purple dark:text-purple-400">MeetMingle</span> Events
          </h1>

          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-lg">
            Explore local events, connect with like-minded people, and make a real impact in your neighborhood.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            {/* Added onClick redirect here */}
            <button 
              onClick={() => navigate('/create-account')}
              className="px-6 py-3 bg-brand-purple hover:bg-purple-700 text-white rounded-xl font-medium transition-colors shadow-lg shadow-purple-500/30"
            >
              Get Started →
            </button>
            <Link 
            to="/events"
            className="inline-block px-6 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-medium transition-colors text-center"
          >
            Explore Events
          </Link>
          </div>
        </div>

        <div className="flex-1 relative w-full">
          {/* Decorative glow behind image */}
          <div className="absolute inset-0 bg-gradient-to-tr from-purple-500 to-pink-500 rounded-3xl blur-3xl opacity-20 dark:opacity-40"></div>
          <img 
            src="/hero.jpg" 
            alt="Community gathering" 
            className="relative w-full h-[400px] object-cover rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800"
          />
        </div>
      </section>

      {/* 🔍 FIND EVENTS */}
      <section className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 max-w-3xl mx-auto -mt-10 relative z-10">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 text-center">Find Events Near You</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
            <input 
              type="text"
              placeholder="Search city or location..." 
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-transparent focus:border-brand-purple focus:ring-1 focus:ring-brand-purple rounded-xl outline-none text-gray-900 dark:text-white"
            />
          </div>
          <button
            onClick={() => navigate(`/events?search=${encodeURIComponent(searchLocation)}`)}
            className="px-8 py-3 bg-brand-purple hover:bg-purple-700 text-white rounded-xl font-medium transition-colors"
          >
            Search
          </button>
        </div>
      </section>

      {/* 📊 STATS */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          { icon: Calendar, count: "2,450+", label: "Active Events", color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30" },
          { icon: Users, count: "125K+", label: "Members", color: "text-green-500", bg: "bg-green-100 dark:bg-green-900/30" },
          { icon: Heart, count: "50K+", label: "Volunteer Hours", color: "text-red-500", bg: "bg-red-100 dark:bg-red-900/30" },
          { icon: MapPin, count: "150+", label: "Cities", color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-900/30" }
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center">
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center mb-4`}>
              <stat.icon size={24} />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stat.count}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{stat.label}</p>
          </div>
        ))}
      </section>

      {/* EVENTS */}
      <section>
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Upcoming Events Near You</h2>
            <p className="text-gray-500 dark:text-gray-400 mt-2">Discover what's happening in your community</p>
          </div>
          <button onClick={() => navigate('/events')} className="text-brand-purple font-medium hover:underline hidden sm:block">View all</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {(events.length ? events.slice(0, 3) : [
            { _id: "local-1", title: "Community Gathering 1", image: "/event1.jpg", date: "2026-03-28", participants: Array(45).fill(null) },
            { _id: "local-2", title: "Community Gathering 2", image: "/event2.jpg", date: "2026-03-28", participants: Array(45).fill(null) },
            { _id: "local-3", title: "Community Gathering 3", image: "/event3.jpg", date: "2026-03-28", participants: Array(45).fill(null) },
          ]).map((event) => {
            const imgSrc = eventImageSrc(event, apiRoot, "/event1.jpg");
            return (
            <div key={event._id} onClick={() => event._id.startsWith("local-") ? navigate('/events') : navigate(`/events/${event._id}`)} className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow group cursor-pointer">
              <div className="h-48 overflow-hidden">
                <img src={imgSrc} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 group-hover:text-brand-purple transition-colors">{event.title}</h3>
                <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1.5"><Calendar size={16} className="text-brand-purple"/> {event.date ? new Date(event.date).toLocaleDateString() : "TBD"}</span>
                  <span className="flex items-center gap-1.5"><Clock size={16} className="text-brand-purple"/> {event.time || "TBD"}</span>
                  <span className="flex items-center gap-1.5"><Users size={16} className="text-brand-purple"/> {event.participants?.length || 0}</span>
                </div>
              </div>
            </div>
          )})}
        </div>
      </section>

      {/* ❤️ VOLUNTEER */}
      <section className="bg-purple-50 dark:bg-gray-800/50 rounded-3xl p-8 md:p-12 border border-purple-100 dark:border-gray-700">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 flex items-center gap-3">
          <Heart className="text-red-500" fill="currentColor" /> Volunteer Opportunities
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {volunteerEvents.slice(0, 2).map((event) => {
            const spots = remainingSpots(event);
            return (
              <div
                key={event._id}
                onClick={() => navigate(`/events/${event._id}`)}
                className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm flex flex-col sm:flex-row justify-between gap-4 border border-transparent hover:border-purple-200 dark:hover:border-gray-600 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white truncate">{event.title}</h3>
                  <p className="text-gray-500 dark:text-gray-400 mt-2 flex items-center gap-2">
                    <MapPin size={16} className="text-brand-purple" />
                    <span className="truncate">{event.location?.address || "Location TBD"}</span>
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={15} className="text-brand-purple" /> {eventDateLabel(event)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users size={15} className="text-brand-purple" />
                      {spots === null ? `${event.participants?.length || 0} joined` : `${spots} spots left`}
                    </span>
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/events/${event._id}`);
                  }}
                  className="self-start sm:self-center px-4 py-2 bg-purple-100 dark:bg-gray-700 text-purple-700 dark:text-purple-300 rounded-lg font-medium text-sm"
                >
                  Join
                </button>
              </div>
            );
          })}
          {!volunteerEvents.length && (
            <div className="md:col-span-2 bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-dashed border-purple-200 dark:border-gray-600 text-center">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">No volunteer opportunities yet</h3>
              <p className="text-gray-500 dark:text-gray-400 mt-2">Create a volunteer event and it will appear here automatically.</p>
              <button onClick={() => navigate('/create-event')} className="mt-4 px-5 py-2 bg-brand-purple text-white rounded-lg font-medium hover:bg-purple-700 transition-colors">
                Create Volunteer Event
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 🔥 CTA */}
      <section className="relative bg-brand-purple text-white rounded-3xl p-12 overflow-hidden text-center mb-12">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2"></div>
        
        <div className="relative z-10 max-w-2xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Make an Impact?</h2>
          <p className="text-purple-100 text-lg mb-8">Join thousands of people today and be part of something bigger than yourself.</p>

          <div className="flex flex-col sm:flex-row justify-center gap-4">
            {/* Added onClick redirect here */}
            <button 
              onClick={() => navigate('/create-account')}
              className="px-8 py-3 bg-white text-brand-purple rounded-xl font-bold hover:bg-gray-50 transition-colors shadow-lg"
            >
              Join Now for Free
            </button>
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
  );
}
