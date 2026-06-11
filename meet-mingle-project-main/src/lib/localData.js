export const DEFAULT_USER = {
  _id: "local-user",
  name: "You",
  image: "https://i.pravatar.cc/150?u=meetmingle-local-user",
};

const EVENTS_KEY = "meetmingle.events";
const THREADS_KEY = "meetmingle.eventThreads";

const sampleEvents = [
  {
    _id: "evt-park-cleanup",
    title: "Park Cleanup Initiative",
    category: "Volunteer",
    description: "Help restore the city park, meet neighbors, and make the weekend greener.",
    date: "2026-06-20",
    time: "09:00",
    ticketType: "free",
    price: 0,
    image: "/Park Cleanup Initiative.jpg",
    location: {
      address: "Shivaji Park, Mumbai",
      latitude: 19.0269,
      longitude: 72.8397,
    },
    participants: [],
  },
  {
    _id: "evt-tech-spark",
    title: "Tech Spark Night",
    category: "Conference",
    description: "A practical founder and builder meetup with quick demos and community networking.",
    date: "2026-06-22",
    time: "18:30",
    ticketType: "free",
    price: 0,
    image: "/Tech Startup Pitch Night.avif",
    location: {
      address: "Jio World Convention Centre, Mumbai",
      latitude: 19.0544,
      longitude: 72.8508,
    },
    participants: [],
  },
  {
    _id: "evt-food-drive",
    title: "Food Bank Weekend Drive",
    category: "Volunteer",
    description: "Sort, pack, and distribute food kits for families across the city.",
    date: "2026-06-27",
    time: "10:00",
    ticketType: "free",
    price: 0,
    image: "/Food Bank Weekend Drive.jpg",
    location: {
      address: "Bandra Community Kitchen, Mumbai",
      latitude: 19.0607,
      longitude: 72.8362,
    },
    participants: [],
  },
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getCurrentUser() {
  const stored = readJson("user", null);
  return stored?._id ? stored : DEFAULT_USER;
}

export function getLocalEvents() {
  const stored = readJson(EVENTS_KEY, null);
  if (Array.isArray(stored) && stored.length) return stored;
  writeJson(EVENTS_KEY, sampleEvents);
  return sampleEvents;
}

export function saveLocalEvents(events) {
  writeJson(EVENTS_KEY, events);
}

export function normalizeEvent(event) {
  const loc = event.location || {};
  return {
    ...event,
    _id: event._id || event.id || `evt-${Date.now()}`,
    participants: Array.isArray(event.participants) ? event.participants : [],
    location: {
      address: loc.address || event.locationAddress || "",
      latitude: typeof loc.latitude === "number" ? loc.latitude : Number(loc.latitude),
      longitude: typeof loc.longitude === "number" ? loc.longitude : Number(loc.longitude),
    },
  };
}

export function getEventById(eventId) {
  return getLocalEvents().find((event) => event._id === eventId) || null;
}

export function getEventThreads() {
  return readJson(THREADS_KEY, []);
}

export function saveEventThreads(threads) {
  writeJson(THREADS_KEY, threads);
  window.dispatchEvent(new Event("meetmingle:eventThreads"));
}

export function createOrUpdateEventThread(event, user = getCurrentUser()) {
  const threads = getEventThreads();
  const threadId = `event-${event._id}`;
  const existing = threads.find((thread) => thread._id === threadId);
  const participants = mergeParticipants(existing?.participants || [], [
    user,
    ...(event.participants || []),
  ]);

  const baseThread = {
    _id: threadId,
    type: "event",
    eventId: event._id,
    name: `${event.title} WhatsApp Group`,
    participants,
    messages: existing?.messages?.length
      ? existing.messages
      : [
          {
            _id: `${threadId}-welcome`,
            sender: { _id: "system", name: "MeetMingle" },
            text: `Welcome to ${event.title}. This is your event group chat.`,
            createdAt: new Date().toISOString(),
            isBot: true,
          },
        ],
    updatedAt: new Date().toISOString(),
  };

  const nextThreads = existing
    ? threads.map((thread) => (thread._id === threadId ? baseThread : thread))
    : [baseThread, ...threads];
  saveEventThreads(nextThreads);
  return baseThread;
}

export function joinLocalEvent(eventId, user = getCurrentUser()) {
  const events = getLocalEvents();
  let joinedEvent = null;
  const nextEvents = events.map((event) => {
    if (event._id !== eventId) return event;
    const participants = mergeParticipants(event.participants || [], [user]);
    joinedEvent = { ...event, participants };
    return joinedEvent;
  });
  saveLocalEvents(nextEvents);
  if (joinedEvent) createOrUpdateEventThread(joinedEvent, user);
  return joinedEvent;
}

export function addMessageToEventThread(threadId, text, user = getCurrentUser()) {
  const threads = getEventThreads();
  const nextMessage = {
    _id: `${threadId}-${Date.now()}`,
    sender: user,
    text,
    createdAt: new Date().toISOString(),
  };
  const nextThreads = threads.map((thread) =>
    thread._id === threadId
      ? {
          ...thread,
          messages: [...(thread.messages || []), nextMessage],
          participants: mergeParticipants(thread.participants || [], [user]),
          updatedAt: nextMessage.createdAt,
        }
      : thread,
  );
  saveEventThreads(nextThreads);
  return nextThreads.find((thread) => thread._id === threadId);
}

function mergeParticipants(existing, incoming) {
  const seen = new Set();
  return [...existing, ...incoming]
    .filter(Boolean)
    .map((participant) =>
      typeof participant === "string" ? { _id: participant, name: "Member" } : participant,
    )
    .filter((participant) => {
      if (!participant?._id || seen.has(participant._id)) return false;
      seen.add(participant._id);
      return true;
    });
}
