import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, Map, Calendar, Clock, MapPin, Users, Sparkles, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatsRow from '../components/StatsRow';
import { getApiBaseUrl, getApiRoot } from '../lib/api';
import { getCurrentUser, getEventThreads, getLocalEvents, joinLocalEvent, normalizeEvent, saveEventThreads, saveLocalEvents } from '../lib/localData';
import { isCreatedByCurrentUser, isMainEvent, sortEventsByCurrentDate } from '../lib/eventUtils';

export default function Events() {
  const [eventsData, setEventsData] = useState([]);
  const [error, setError] = useState('');
  const [joiningId, setJoiningId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [searchText, setSearchText] = useState('');
  const apiBaseUrl = getApiBaseUrl();
  const apiRoot = getApiRoot();
  const currentUser = getCurrentUser();

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/events`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.message || 'Unable to load events.');
        }
        const events = sortEventsByCurrentDate((data.events || []).map(normalizeEvent).filter(isMainEvent));
        setEventsData(events);
        if (events.length) saveLocalEvents(events);
      } catch (err) {
        setEventsData(sortEventsByCurrentDate(getLocalEvents().filter(isMainEvent)));
        setError(['Failed to fetch', 'Unable to load events.'].includes(err.message) ? '' : err.message);
      }
    };

    fetchEvents();
  }, [apiBaseUrl]);

  const joinEvent = async (eventId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please login before joining an event.');
      return;
    }

    try {
      setJoiningId(eventId);
      const response = await fetch(`${apiBaseUrl}/events/${eventId}/join`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || 'Unable to join event.');
      }
      setEventsData((prev) =>
        prev.map((event) =>
          event._id === eventId ? { ...event, participants: data.event.participants } : event,
        ),
      );
      joinLocalEvent(eventId, currentUser);
    } catch (err) {
      const event = joinLocalEvent(eventId, currentUser);
      if (event) {
        setEventsData((prev) => prev.map((item) => (item._id === eventId ? event : item)));
        setError('');
      } else {
        setError(err.message);
      }
    } finally {
      setJoiningId('');
    }
  };

  const deleteEvent = async (eventId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please login before deleting an event.');
      return;
    }

    setDeletingId(eventId);
    setError('');
    try {
      const response = await fetch(`${apiBaseUrl}/events/${eventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to delete event.');
      setEventsData((prev) => {
        const next = prev.filter((event) => event._id !== eventId);
        saveLocalEvents(next);
        saveEventThreads(getEventThreads().filter((thread) => thread._id !== `event-${eventId}`));
        return next;
      });
      window.dispatchEvent(new Event('meetmingle:eventThreads'));
      window.dispatchEvent(new Event('meetmingle:notifications'));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 mt-16 font-sans min-h-[calc(100vh-4rem)]">
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Discover Events</h1>
        <p className="text-gray-500 dark:text-gray-400">Find events that match your interests and location</p>
      </div>

      <div className="mb-8">
        <StatsRow />
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-grow">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="block w-full pl-10 pr-3 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm placeholder:text-gray-400"
            placeholder="Search events by name or location..."
          />
        </div>
        <div className="flex gap-4">
          <button className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 shadow-sm font-medium">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
          <Link to="/map" className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 shadow-sm font-medium">
            <Map className="h-4 w-4" />
            Map View
          </Link>
        </div>
      </div>

      <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">Showing {eventsData.length} events</p>
      {error && <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>}

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {eventsData
          .filter((event) => {
            const q = searchText.trim().toLowerCase();
            if (!q) return true;
            return (
              event.title?.toLowerCase().includes(q) ||
              event.location?.address?.toLowerCase().includes(q) ||
              event.category?.toLowerCase().includes(q)
            );
          })
          .map((event) => {
          const isJoined = (event.participants || []).some((participant) => {
            const participantId = typeof participant === 'string' ? participant : participant?._id;
            return participantId === currentUser?._id;
          });
          const isCreator = isCreatedByCurrentUser(event, currentUser);
          return (
          <Link to={`/events/${event._id}`} key={event._id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow duration-200 flex flex-col">
            
            {/* Image Container */}
            <div className="relative h-48 overflow-hidden">
              <img
                src={
                  event.image
                    ? event.image.startsWith('/uploads')
                      ? `${apiRoot}${event.image}`
                      : event.image
                    : 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=600&auto=format&fit=crop'
                }
                alt={event.title}
                className="w-full h-full object-cover"
              />
              
              {/* Top Badges */}
              <div className="absolute top-3 left-3 flex gap-2">
                <span className="bg-gray-900/70 text-white px-2 py-1 rounded text-xs font-medium backdrop-blur-sm">
                  {event.category || 'General'}
                </span>
              </div>
              
              {event.participants?.length >= 100 && (
                <div className="absolute top-3 right-3">
                  <span className="flex items-center gap-1 bg-purple-600/90 text-white px-2 py-1 rounded text-xs font-medium backdrop-blur-sm">
                    <Sparkles className="h-3 w-3" />
                    Trending
                  </span>
                </div>
              )}

              {/* Price Badge */}
              <div className="absolute bottom-3 right-3">
                <span className="bg-white text-gray-900 px-3 py-1 rounded-full text-sm font-bold shadow-sm">
                  {event.ticketType === 'paid' ? `$${event.price || 0}` : 'Free'}
                </span>
              </div>
            </div>

            {/* Content Container */}
            <div className="p-5 flex-grow flex flex-col">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 line-clamp-2">{event.title}</h3>
              
              <div className="space-y-3 mt-auto text-sm text-gray-600 dark:text-gray-300">
                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 mt-0.5 text-purple-600 shrink-0" />
                  <span>{new Date(event.date).toLocaleDateString()}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-4 w-4 mt-0.5 text-purple-600 shrink-0" />
                  <span>{event.time}</span>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 mt-0.5 text-purple-600 shrink-0" />
                  <span>{event.location?.address || ''}</span>
                </div>
                <div className="flex items-start gap-3 font-medium text-gray-900 dark:text-white pt-1">
                  <Users className="h-4 w-4 mt-0.5 text-gray-500 dark:text-gray-400 shrink-0" />
                  <span>{event.participants?.length || 0} attending</span>
                </div>
              </div>

              <div className={`mt-4 grid gap-2 ${isCreator ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    joinEvent(event._id);
                  }}
                  disabled={isJoined || joiningId === event._id}
                  className={`text-white font-semibold py-2 px-3 rounded-lg transition-colors ${
                    isJoined || joiningId === event._id
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-brand-purple hover:bg-purple-700'
                  }`}
                >
                  {isJoined ? 'Joined' : joiningId === event._id ? 'Joining...' : 'Join Event'}
                </button>
                {isCreator ? (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      deleteEvent(event._id);
                    }}
                    disabled={deletingId === event._id}
                    className="inline-flex items-center justify-center gap-2 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50 font-semibold py-2 px-3 rounded-lg transition-colors disabled:opacity-60"
                  >
                    <Trash2 size={16} /> {deletingId === event._id ? 'Deleting...' : 'Delete'}
                  </button>
                ) : null}
              </div>
            </div>
            
          </Link>
          );
        })}
      </div>
    </div>
  );
}
