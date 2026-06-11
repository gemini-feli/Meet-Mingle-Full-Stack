import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calendar, List, MapPin, Navigation, Search, Users } from "lucide-react";
import LocationMap from "../components/LocationMap";
import { getApiBaseUrl } from "../lib/api";
import { getLocalEvents, normalizeEvent, saveLocalEvents } from "../lib/localData";
import { sortEventsByCurrentDate } from "../lib/eventUtils";

function hasCoordinates(event) {
  return Number.isFinite(event?.location?.latitude) && Number.isFinite(event?.location?.longitude);
}

function googleMapsDirectionsUrl(event) {
  if (!hasCoordinates(event)) return "";
  const destination = `${event.location.latitude},${event.location.longitude}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export default function Map() {
  const navigate = useNavigate();
  const [events, setEvents] = useState(() => sortEventsByCurrentDate(getLocalEvents()));
  const [selectedEventId, setSelectedEventId] = useState("");
  const [mapQuery, setMapQuery] = useState("");
  const [error, setError] = useState("");
  const apiBaseUrl = getApiBaseUrl();

  useEffect(() => {
    let alive = true;
    const addMissingCoordinates = async (event) => {
      if (hasCoordinates(event) || !event.location?.address) return event;
      try {
        const response = await fetch(`${apiBaseUrl}/geocode?q=${encodeURIComponent(event.location.address)}&limit=1`);
        const data = await response.json().catch(() => ({}));
        const [geo] = data.results || [];
        if (!response.ok || !geo) return event;
        return {
          ...event,
          location: {
            ...event.location,
            latitude: Number(geo.latitude),
            longitude: Number(geo.longitude),
          },
        };
      } catch {
        return event;
      }
    };
    const loadEvents = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/events`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load events.");
        const normalized = sortEventsByCurrentDate(
          await Promise.all((data.events || []).map(normalizeEvent).map(addMissingCoordinates)),
        );
        if (!alive) return;
        setEvents(normalized.length ? normalized : getLocalEvents());
        if (normalized.length) saveLocalEvents(normalized);
      } catch (err) {
        if (!alive) return;
        setEvents(sortEventsByCurrentDate(getLocalEvents()));
        setError(["Failed to fetch", "Unable to load events."].includes(err.message) ? "" : err.message);
      }
    };
    loadEvents();
    return () => {
      alive = false;
    };
  }, [apiBaseUrl]);

  const filteredEvents = useMemo(() => {
    const q = mapQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (event) =>
        event.title?.toLowerCase().includes(q) ||
        event.category?.toLowerCase().includes(q) ||
        event.location?.address?.toLowerCase().includes(q),
    );
  }, [events, mapQuery]);

  const selectedEvent = selectedEventId ? filteredEvents.find((event) => event._id === selectedEventId) : null;
  const mappedEvents = selectedEvent ? [selectedEvent] : filteredEvents;
  const selectedDirectionsUrl = selectedEvent ? googleMapsDirectionsUrl(selectedEvent) : "";

  const useMyLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const token = localStorage.getItem("token");
        if (token) {
          fetch(`${apiBaseUrl}/auth/me`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              locationAddress: "Current location",
              locationLatitude: position.coords.latitude,
              locationLongitude: position.coords.longitude,
            }),
          }).catch(() => {});
        }
        const localEvent = {
          _id: "my-location",
          title: "My Location",
          category: "Current",
          location: {
            address: "Your current location",
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
          participants: [],
        };
        setSelectedEventId(localEvent._id);
        setEvents((prev) => [localEvent, ...prev.filter((event) => event._id !== localEvent._id)]);
      },
      () => setError("Unable to fetch your location. Please allow location permissions."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="min-h-[calc(100vh-70px)] bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-4">
        <div className="max-w-7xl mx-auto flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Event Map</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Explore events by their saved locations.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative min-w-[260px]">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search event or location"
                value={mapQuery}
                onChange={(e) => {
                  setMapQuery(e.target.value);
                  setSelectedEventId("");
                }}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple text-gray-900 dark:text-white"
              />
            </div>
            <button onClick={useMyLocation} className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-brand-purple text-white rounded-lg hover:bg-purple-700 transition-colors font-medium">
              <Navigation size={18} /> Use My Location
            </button>
            <button onClick={() => navigate("/events")} className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              <List size={18} /> List View
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-5 px-4 py-5">
        <aside className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <span className="font-semibold text-gray-900 dark:text-white">{filteredEvents.length} events</span>
            <button onClick={() => setSelectedEventId("")} className="text-sm text-brand-purple font-medium">Show all</button>
          </div>
          <div className="max-h-[640px] overflow-y-auto">
            {filteredEvents.map((event) => (
              <button
                key={event._id}
                onClick={() => setSelectedEventId(event._id)}
                className={`w-full text-left p-4 border-b border-gray-100 dark:border-gray-800 hover:bg-purple-50 dark:hover:bg-gray-800 transition-colors ${
                  selectedEvent?._id === event._id ? "bg-purple-50 dark:bg-gray-800" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1 w-9 h-9 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-brand-purple flex items-center justify-center shrink-0">
                    <MapPin size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-gray-900 dark:text-white truncate">{event.title}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{event.location?.address || "Location not added"}</div>
                    <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1"><Calendar size={14} /> {new Date(event.date).toLocaleDateString()}</span>
                      <span className="inline-flex items-center gap-1"><Users size={14} /> {event.participants?.length || 0}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <main className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
          <div className="h-[650px]">
            <LocationMap events={mappedEvents} height={650} />
          </div>
          {error ? <p className="px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</p> : null}
          {selectedEvent ? (
            <div className="px-4 py-4 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="font-semibold text-gray-900 dark:text-white">{selectedEvent.title}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{selectedEvent.location?.address}</div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                {selectedDirectionsUrl ? (
                  <a
                    href={selectedDirectionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <Navigation size={17} /> Google Maps
                  </a>
                ) : null}
                <Link to={`/events/${selectedEvent._id}`} className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-brand-purple text-white font-medium hover:bg-purple-700">
                  View Event
                </Link>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
