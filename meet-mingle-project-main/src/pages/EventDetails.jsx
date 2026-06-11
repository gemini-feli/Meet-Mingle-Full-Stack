import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Calendar, Clock, MapPin, MessageSquare, Trash2, Users } from "lucide-react";
import { apiJson, getApiBaseUrl, getApiRoot } from "../lib/api";
import LocationMap from "../components/LocationMap";
import StatsRow from "../components/StatsRow";
import { getCurrentUser, getEventById, getEventThreads, getLocalEvents, joinLocalEvent, normalizeEvent, saveEventThreads, saveLocalEvents } from "../lib/localData";
import { isCreatedByCurrentUser } from "../lib/eventUtils";

export default function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const currentUser = getCurrentUser();

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const data = await apiJson(`/events/${id}`);
        if (!alive) return;
        const normalized = normalizeEvent(data.event);
        setEvent(normalized);
        saveLocalEvents(getLocalEvents().map((item) => (item._id === normalized._id ? normalized : item)));
      } catch (e) {
        if (!alive) return;
        const localEvent = getEventById(id);
        if (localEvent) {
          setEvent(localEvent);
          setError("");
        } else {
          setError(e.message);
        }
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, [id]);

  const isJoined = useMemo(() => {
    if (!event) return false;
    return (event.participants || []).some((p) => (p?._id || p) === currentUser?._id);
  }, [event, currentUser?._id]);

  const join = async () => {
    setError("");
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }
      setJoining(true);
      const res = await fetch(`${getApiBaseUrl()}/events/${event._id}/join`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
        return;
      }
      if (!res.ok) throw new Error(data.message || "Unable to join event.");
      const normalized = normalizeEvent(data.event);
      setEvent(normalized);
      joinLocalEvent(normalized._id, currentUser);
    } catch (e) {
      const joinedEvent = joinLocalEvent(event._id, currentUser);
      if (joinedEvent) {
        setEvent(joinedEvent);
      } else {
        setError(e.message);
      }
    } finally {
      setJoining(false);
    }
  };

  const deleteEvent = async () => {
    setError("");
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }
      setDeleting(true);
      const res = await fetch(`${getApiBaseUrl()}/events/${event._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
        return;
      }
      if (!res.ok) throw new Error(data.message || "Unable to delete event.");
      saveLocalEvents(getLocalEvents().filter((item) => item._id !== event._id));
      saveEventThreads(getEventThreads().filter((thread) => thread._id !== `event-${event._id}`));
      window.dispatchEvent(new Event("meetmingle:eventThreads"));
      window.dispatchEvent(new Event("meetmingle:notifications"));
      navigate(event.category === "Volunteer" || event.volunteers ? "/volunteer" : "/events");
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
    }
  };

  if (!event) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 mt-16">
        {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : <p className="text-sm text-gray-600 dark:text-gray-400">Loading...</p>}
      </div>
    );
  }

  const loc = event.location || {};
  const isCreator = isCreatedByCurrentUser(event, currentUser);
  const root = getApiRoot();
  const imageSrc = event.image
    ? event.image.startsWith("/uploads")
      ? `${root}${event.image}`
      : event.image
    : "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1200&auto=format&fit=crop";

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 mt-16 min-h-[calc(100vh-4rem)]">
      <div className="mb-8">
        <StatsRow />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="h-56 bg-gray-200">
          <img src={imageSrc} alt={event.title} className="w-full h-full object-cover" />
        </div>

        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{event.title}</h1>
          <p className="text-gray-500 dark:text-gray-300 mt-2">{event.description || ""}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 text-sm text-gray-700 dark:text-gray-200">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-brand-purple" />
              <span>{new Date(event.date).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-brand-purple" />
              <span>{event.time}</span>
            </div>
            <div className="flex items-center gap-2 md:col-span-2">
              <MapPin size={16} className="text-brand-purple" />
              <span>{loc.address || "—"}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users size={16} className="text-gray-500" />
              <span>{event.participants?.length || 0} attending</span>
            </div>
          </div>

          <div className="mt-6">
            <LocationMap
              latitude={typeof loc.latitude === "number" ? loc.latitude : null}
              longitude={typeof loc.longitude === "number" ? loc.longitude : null}
              address={loc.address || ""}
              height={300}
            />
          </div>

          {error ? <p className="text-sm text-red-600 mt-4">{error}</p> : null}

          <div className="mt-6 flex flex-col sm:flex-row justify-end gap-3">
            {isJoined ? (
              <Link
                to={`/messages?thread=event-${event._id}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg border border-brand-purple text-brand-purple dark:text-purple-300 font-semibold hover:bg-purple-50 dark:hover:bg-gray-700"
              >
                <MessageSquare size={16} />
                Open Group Chat
              </Link>
            ) : null}
            <button
              onClick={join}
              disabled={isJoined || joining}
              className={`px-5 py-2 rounded-lg text-white font-semibold ${
                isJoined || joining ? "bg-gray-400 cursor-not-allowed" : "bg-brand-purple hover:bg-purple-700"
              }`}
            >
              {isJoined ? "Joined" : joining ? "Joining..." : "Join Event"}
            </button>
            {isCreator ? (
              <button
                onClick={deleteEvent}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg border border-red-200 bg-red-50 text-red-600 font-semibold hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50 disabled:opacity-60"
              >
                <Trash2 size={16} /> {deleting ? "Deleting..." : "Delete Event"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
