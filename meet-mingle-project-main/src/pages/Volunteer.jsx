import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  CheckCircle2,
  Clock,
  Filter,
  Heart,
  MapPin,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import LocationMap from "../components/LocationMap";
import StatsRow from "../components/StatsRow";
import { getApiBaseUrl, getApiRoot } from "../lib/api";
import { eventDateLabel, eventImageSrc, isCreatedByCurrentUser, isVolunteerEvent, remainingSpots, sortEventsByCurrentDate } from "../lib/eventUtils";
import { getCurrentUser, getEventThreads, normalizeEvent, saveEventThreads } from "../lib/localData";

const fallbackVolunteerEvents = [
  {
    _id: "fallback-food-bank",
    title: "Food Bank Weekend Drive",
    category: "Volunteer",
    description: "Help sort and pack food kits for local families.",
    date: "2026-06-27",
    time: "10:00",
    image: "/Food Bank Weekend Drive.jpg",
    volunteers: true,
    volunteersNeeded: 5,
    participants: [],
    location: { address: "Bandra Community Kitchen, Mumbai", latitude: 19.0607, longitude: 72.8362 },
  },
  {
    _id: "fallback-mentorship",
    title: "Youth Mentorship Program",
    category: "Volunteer",
    description: "Mentor students with coaching, communication, and career basics.",
    date: "2026-06-30",
    time: "16:00",
    image: "/Youth Mentorship Program.jpg",
    volunteers: true,
    volunteersNeeded: 10,
    participants: [],
    location: { address: "Central High School", latitude: 19.076, longitude: 72.8777 },
  },
];

export default function Volunteer() {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [joiningId, setJoiningId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const apiBaseUrl = getApiBaseUrl();
  const apiRoot = getApiRoot();
  const currentUser = getCurrentUser();

  useEffect(() => {
    const loadVolunteerEvents = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/events`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load volunteer events.");
        const volunteerEvents = sortEventsByCurrentDate((data.events || []).map(normalizeEvent).filter(isVolunteerEvent));
        setEvents(volunteerEvents);
        setSelectedEvent((prev) => prev || volunteerEvents[0] || null);
        setError("");
      } catch (err) {
        setEvents(sortEventsByCurrentDate(fallbackVolunteerEvents));
        setSelectedEvent((prev) => prev || fallbackVolunteerEvents[0]);
        setError(err.message === "Failed to fetch" ? "" : err.message);
      }
    };
    loadVolunteerEvents();
  }, [apiBaseUrl]);

  const filteredEvents = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return events;
    return events.filter((event) =>
      [event.title, event.description, event.category, event.location?.address]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(q)),
    );
  }, [events, searchText]);

  const applyNow = async (event) => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please login before applying for a volunteer opportunity.");
      return;
    }
    setJoiningId(event._id);
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/events/${event._id}/join`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to apply.");
      const updated = normalizeEvent(data.event);
      setEvents((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      setSelectedEvent(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setJoiningId("");
    }
  };

  const deleteVolunteerEvent = async (event) => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please login before deleting a volunteer event.");
      return;
    }
    setDeletingId(event._id);
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/events/${event._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to delete volunteer event.");
      setEvents((prev) => {
        const next = prev.filter((item) => item._id !== event._id);
        setSelectedEvent((selected) => (selected?._id === event._id ? next[0] || null : selected));
        return next;
      });
      saveEventThreads(getEventThreads().filter((thread) => thread._id !== `event-${event._id}`));
      window.dispatchEvent(new Event("meetmingle:eventThreads"));
      window.dispatchEvent(new Event("meetmingle:notifications"));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="pb-0 bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 min-h-[calc(100vh-4rem)]">
      <div className="bg-gradient-to-r from-[#9b2cdd] to-[#e52d88] pt-16 pb-36 px-8 text-center text-white relative">
        <div className="max-w-4xl mx-auto flex flex-col items-center">
          <div className="flex items-center gap-2 bg-white/20 px-4 py-1.5 rounded-full text-sm font-medium mb-6 backdrop-blur-sm">
            <Heart size={16} /> Make a Difference
          </div>
          <h1 className="text-5xl font-bold mb-4">Volunteer Opportunities</h1>
          <p className="text-lg text-white/90 mb-8 max-w-2xl">
            Volunteer events created from MeetMingle appear here automatically.
          </p>

          <div className="w-full max-w-3xl relative">
            <input
              type="text"
              placeholder="Search by cause, event, or location..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full py-4 pl-6 pr-12 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 backdrop-blur-md"
            />
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70" size={20} />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 -mt-16 relative z-10 mb-10">
        <StatsRow />
      </div>

      <div className="max-w-7xl mx-auto px-6 mb-10">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between gap-4">
            <div>
              <div className="font-bold text-gray-900 dark:text-white">Volunteer location preview</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {selectedEvent?.location?.address ? `Selected: ${selectedEvent.location.address}` : "Select an opportunity to preview its location"}
              </div>
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">Powered by OpenStreetMap</div>
          </div>
          <div className="p-4">
            <LocationMap
              latitude={selectedEvent?.location?.latitude ?? null}
              longitude={selectedEvent?.location?.longitude ?? null}
              address={selectedEvent?.location?.address || ""}
              height={280}
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-20">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Sparkles className="text-brand-purple" size={28} /> Available Opportunities
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Showing {filteredEvents.length} volunteer events</p>
          </div>
          <button className="flex items-center gap-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 shadow-sm">
            <Filter size={16} /> Filters
          </button>
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>}

        {filteredEvents.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => {
              const isJoined = (event.participants || []).some((participant) => {
                const participantId = typeof participant === "string" ? participant : participant?._id;
                return participantId === currentUser?._id;
              });
              const isCreator = isCreatedByCurrentUser(event, currentUser);
              const spots = remainingSpots(event);
              return (
                <div key={event._id} onMouseEnter={() => setSelectedEvent(event)} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col">
                  <Link to={`/events/${event._id}`} className="h-48 relative bg-gray-200 block">
                    <img
                      src={eventImageSrc(event, apiRoot, "/Food Bank Weekend Drive.jpg")}
                      alt={event.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = "/Food Bank Weekend Drive.jpg";
                      }}
                    />
                    <div className="absolute top-3 w-full px-3 flex justify-between">
                      <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded shadow-sm">
                        Volunteer
                      </span>
                      <span className="bg-[#12b76a] text-white text-xs font-bold px-2 py-1 rounded flex items-center gap-1 shadow-sm">
                        <CheckCircle2 size={12} /> Verified
                      </span>
                    </div>
                    {spots !== null && (
                      <div className="absolute bottom-[-15px] right-4 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-center rounded-lg p-2 shadow-md border border-gray-100 dark:border-gray-600 min-w-[60px]">
                        <div className="text-xl font-bold text-brand-purple leading-none">{spots}</div>
                        <div className="text-[10px] text-gray-500">spots left</div>
                      </div>
                    )}
                  </Link>

                  <div className="p-6 pb-0 flex-1 flex flex-col">
                    <h3 className="font-bold text-xl mb-1 text-gray-900 dark:text-white">{event.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{event.category || "Volunteer"}</p>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <Clock size={16} className="text-brand-purple" /> {eventDateLabel(event)} at {event.time || "TBD"}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <MapPin size={16} className="text-brand-purple" /> {event.location?.address || "Location TBD"}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-900 dark:text-white font-medium pt-1">
                        <Heart size={16} className="text-brand-pink" /> {event.description || "Join this volunteer opportunity."}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <Users size={16} className="text-brand-purple" /> {event.participants?.length || 0} volunteers joined
                      </div>
                    </div>
                  </div>

                  <div className={`px-6 pb-6 mt-auto grid gap-2 ${isCreator ? "grid-cols-2" : "grid-cols-1"}`}>
                    <button
                      onClick={() => applyNow(event)}
                      disabled={isJoined || joiningId === event._id || event._id.startsWith("fallback-")}
                      className={`w-full text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-opacity ${
                        isJoined || joiningId === event._id || event._id.startsWith("fallback-")
                          ? "bg-gray-400 cursor-not-allowed"
                          : "bg-gradient-to-r from-[#9b2cdd] to-[#e52d88] hover:opacity-90"
                      }`}
                    >
                      {isJoined ? "Applied" : joiningId === event._id ? "Applying..." : "Apply Now"}
                    </button>
                    {isCreator ? (
                      <button
                        onClick={() => deleteVolunteerEvent(event)}
                        disabled={deletingId === event._id}
                        className="inline-flex items-center justify-center gap-2 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50 font-bold py-3 rounded-lg transition-colors disabled:opacity-60"
                      >
                        <Trash2 size={16} /> {deletingId === event._id ? "Deleting..." : "Delete"}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-10 text-center">
            <Heart className="mx-auto text-brand-purple mb-4" size={36} />
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">No volunteer events yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mt-2">Create an event with category Volunteer or enable “Need Volunteers”.</p>
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-[#9b2cdd] via-[#d62ba1] to-[#e52d88] py-16 text-center text-white">
        <div className="flex justify-center mb-4">
          <Award size={48} />
        </div>
        <h2 className="text-4xl font-bold mb-3">Track Your Volunteer Impact</h2>
        <p className="text-lg text-white/90 mb-8">
          Sign up to log your volunteer activity, join event groups, and see the difference you are making.
        </p>
        <div className="flex justify-center gap-4">
          <Link to="/create-event" className="bg-white text-brand-purple font-bold px-6 py-3 rounded-lg flex items-center gap-2 hover:bg-gray-50 transition-colors">
            <Sparkles size={18} /> Create Volunteer Event
          </Link>
          <Link to="/profile" className="inline-flex border-2 border-white/30 hover:border-white text-white font-bold px-6 py-3 rounded-lg items-center gap-2 transition-colors">
            View Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
