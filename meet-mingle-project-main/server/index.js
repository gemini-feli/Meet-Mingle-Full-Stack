import bcrypt from "bcryptjs";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from "node:fs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const uploadsDir = path.join(projectRoot, "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/meetmingle";
const JWT_SECRET = process.env.JWT_SECRET || "meetmingle-dev-secret-change-me";

app.use(cors({ origin: process.env.CLIENT_ORIGIN || true, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    const safeBase = path
      .basename(file.originalname || "upload", ext)
      .replace(/[^a-z0-9-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase();
    cb(null, `${Date.now()}-${safeBase || "upload"}${ext}`);
  },
});
const upload = multer({ storage });

const objectId = mongoose.Schema.Types.ObjectId;

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, default: "" },
    latitude: Number,
    longitude: Number,
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    image: { type: String, default: "" },
    bio: { type: String, default: "" },
    location: { type: locationSchema, default: () => ({}) },
  },
  { timestamps: true },
);

const communitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "General" },
    description: { type: String, default: "" },
    type: { type: String, enum: ["Public", "Private"], default: "Public" },
    bannerImageUrl: { type: String, default: "" },
    createdBy: { type: objectId, ref: "User", required: true },
    members: [{ type: objectId, ref: "User" }],
    memberContacts: [
      {
        name: String,
        email: String,
        phone: String,
      },
    ],
  },
  { timestamps: true },
);

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, default: "General" },
    type: { type: String, enum: ["public", "private"], default: "public" },
    description: { type: String, default: "" },
    date: { type: Date, required: true },
    time: { type: String, default: "" },
    location: { type: locationSchema, default: () => ({}) },
    community: { type: objectId, ref: "Community" },
    capacity: { type: Number, default: 0 },
    volunteers: { type: Boolean, default: false },
    volunteersNeeded: { type: Number, default: 0 },
    ticketType: { type: String, enum: ["free", "paid"], default: "free" },
    price: { type: Number, default: 0 },
    image: { type: String, default: "" },
    createdBy: { type: objectId, ref: "User", required: true },
    participants: [{ type: objectId, ref: "User" }],
  },
  { timestamps: true },
);

const messageSchema = new mongoose.Schema(
  {
    sender: { type: objectId, ref: "User" },
    senderName: { type: String, default: "MeetMingle" },
    text: { type: String, required: true },
    isBot: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const threadSchema = new mongoose.Schema(
  {
    _id: String,
    type: { type: String, enum: ["direct", "event", "community"], default: "direct" },
    name: { type: String, default: "Conversation" },
    event: { type: objectId, ref: "Event" },
    community: { type: objectId, ref: "Community" },
    participants: [{ type: objectId, ref: "User" }],
    hiddenFor: [{ type: objectId, ref: "User" }],
    messages: [messageSchema],
  },
  { timestamps: true },
);

const notificationSchema = new mongoose.Schema(
  {
    user: { type: objectId, ref: "User", required: true },
    category: { type: String, enum: ["events", "messages", "social"], default: "events" },
    type: { type: String, enum: ["icon", "avatar"], default: "icon" },
    iconName: { type: String, default: "Bell" },
    iconColor: { type: String, default: "text-brand-purple" },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    unread: { type: Boolean, default: true },
    link: { type: String, default: "" },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);
const Community = mongoose.model("Community", communitySchema);
const Event = mongoose.model("Event", eventSchema);
const MessageThread = mongoose.model("MessageThread", threadSchema);
const Notification = mongoose.model("Notification", notificationSchema);

function signToken(user) {
  return jwt.sign({ userId: String(user._id) }, JWT_SECRET, { expiresIn: "7d" });
}

function publicUser(user) {
  if (!user) return null;
  return {
    _id: String(user._id),
    name: user.name || "Member",
    email: user.email || "",
    image: user.image || "",
    bio: user.bio || "",
    location: user.location || {},
    createdAt: user.createdAt,
  };
}

function uniqueIds(ids) {
  return [...new Set(ids.filter(Boolean).map((id) => String(id)))];
}

function numberOrUndefined(value) {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function serializeEvent(event) {
  return {
    _id: String(event._id),
    title: event.title,
    category: event.category,
    type: event.type,
    description: event.description,
    date: event.date,
    time: event.time,
    location: event.location || {},
    community: event.community,
    capacity: event.capacity,
    volunteers: event.volunteers,
    volunteersNeeded: event.volunteersNeeded,
    ticketType: event.ticketType,
    price: event.price,
    image: event.image,
    createdBy: publicUser(event.createdBy),
    participants: (event.participants || []).map((p) => publicUser(p) || String(p)),
    createdAt: event.createdAt,
  };
}

async function serializeCommunity(community) {
  const eventsCount = await Event.countDocuments({ community: community._id });
  return {
    _id: String(community._id),
    name: community.name,
    category: community.category,
    description: community.description,
    type: community.type,
    bannerImageUrl: community.bannerImageUrl,
    createdBy: publicUser(community.createdBy),
    members: (community.members || []).map((m) => publicUser(m) || String(m)),
    memberContacts: community.memberContacts || [],
    eventsCount,
    createdAt: community.createdAt,
  };
}

function serializeThread(thread) {
  return {
    _id: thread._id,
    type: thread.type,
    name: thread.name,
    eventId: thread.event ? String(thread.event._id || thread.event) : "",
    communityId: thread.community ? String(thread.community._id || thread.community) : "",
    participants: (thread.participants || []).map((p) => publicUser(p) || { _id: String(p), name: "Member" }),
    messages: (thread.messages || []).map((message) => ({
      _id: String(message._id),
      sender: message.sender
        ? publicUser(message.sender) || { _id: String(message.sender), name: message.senderName || "Member" }
        : { _id: "system", name: message.senderName || "MeetMingle" },
      text: message.text,
      isBot: message.isBot,
      createdAt: message.createdAt,
    })),
    updatedAt: thread.updatedAt,
  };
}

function serializeNotification(notification) {
  return {
    id: String(notification._id),
    _id: String(notification._id),
    category: notification.category,
    type: notification.type,
    iconName: notification.iconName,
    iconColor: notification.iconColor,
    title: notification.title,
    description: notification.description,
    unread: notification.unread,
    link: notification.link,
    time: notification.createdAt,
    createdAt: notification.createdAt,
  };
}

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ message: "Authentication required." });
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.userId);
    if (!user) return res.status(401).json({ message: "User not found." });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token." });
  }
}

async function createNotification(userId, notification) {
  if (!userId) return null;
  return Notification.create({
    user: userId,
    ...notification,
  });
}

async function notifyUsers(userIds, notification, exceptUserId = "") {
  const ids = uniqueIds(userIds).filter((id) => id !== String(exceptUserId));
  if (!ids.length) return;
  await Notification.insertMany(ids.map((user) => ({ user, ...notification })));
}

async function populateThread(thread) {
  return thread.populate(["participants", "messages.sender", "event", "community"]);
}

async function ensureEventThread(event) {
  const threadId = `event-${event._id}`;
  const participantIds = uniqueIds([event.createdBy, ...(event.participants || [])]);
  let thread = await MessageThread.findById(threadId);
  if (!thread) {
    thread = await MessageThread.create({
      _id: threadId,
      type: "event",
      name: `${event.title} WhatsApp Group`,
      event: event._id,
      participants: participantIds,
      messages: [
        {
          senderName: "MeetMingle",
          text: `Welcome to ${event.title}. This is your event group chat.`,
          isBot: true,
        },
      ],
    });
  } else {
    thread.name = `${event.title} WhatsApp Group`;
    thread.event = event._id;
    thread.participants = uniqueIds([...(thread.participants || []), ...participantIds]);
    await thread.save();
  }
  return populateThread(thread);
}

async function ensureCommunityThread(community) {
  const threadId = `community-${community._id}`;
  const participantIds = uniqueIds([community.createdBy, ...(community.members || [])]);
  let thread = await MessageThread.findById(threadId);
  if (!thread) {
    thread = await MessageThread.create({
      _id: threadId,
      type: "community",
      name: `${community.name} Community Group`,
      community: community._id,
      participants: participantIds,
      messages: [
        {
          senderName: "MeetMingle",
          text: `Welcome to ${community.name}. This is your community group chat.`,
          isBot: true,
        },
      ],
    });
  } else {
    thread.name = `${community.name} Community Group`;
    thread.community = community._id;
    thread.participants = uniqueIds([...(thread.participants || []), ...participantIds]);
    await thread.save();
  }
  return populateThread(thread);
}

function distanceKm(a, b) {
  if (!a?.latitude || !a?.longitude || !b?.latitude || !b?.longitude) return Infinity;
  const toRad = (v) => (Number(v) * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function sortEventsByCurrentDate(events) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayTime = startOfToday.getTime();
  const eventTime = (event) => {
    const date = new Date(event.date || 0);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
  };
  return [...events].sort((a, b) => {
    const aTime = eventTime(a);
    const bTime = eventTime(b);
    const aPast = aTime < todayTime;
    const bPast = bTime < todayTime;
    if (aPast !== bPast) return aPast ? 1 : -1;
    return aPast ? bTime - aTime : aTime - bTime;
  });
}

const knownCityCoordinates = new Map(
  [
    ["katraj", { latitude: 18.4529, longitude: 73.8652, address: "Katraj, Pune, Maharashtra, India" }],
    ["yerwada", { latitude: 18.5522, longitude: 73.8997, address: "Yerwada, Pune, Maharashtra, India" }],
    ["dhanori", { latitude: 18.5784, longitude: 73.8943, address: "Dhanori, Pune, Maharashtra, India" }],
    ["pune", { latitude: 18.5214, longitude: 73.8545, address: "Pune, Maharashtra, India" }],
    ["mumbai", { latitude: 19.076, longitude: 72.8777, address: "Mumbai, Maharashtra, India" }],
    ["delhi", { latitude: 28.6139, longitude: 77.209, address: "Delhi, India" }],
    ["bengaluru", { latitude: 12.9716, longitude: 77.5946, address: "Bengaluru, Karnataka, India" }],
    ["bangalore", { latitude: 12.9716, longitude: 77.5946, address: "Bengaluru, Karnataka, India" }],
    ["chennai", { latitude: 13.0827, longitude: 80.2707, address: "Chennai, Tamil Nadu, India" }],
    ["kolkata", { latitude: 22.5726, longitude: 88.3639, address: "Kolkata, West Bengal, India" }],
    ["hyderabad", { latitude: 17.385, longitude: 78.4867, address: "Hyderabad, Telangana, India" }],
    ["london", { latitude: 51.5072, longitude: -0.1276, address: "London, England, United Kingdom" }],
    ["new york", { latitude: 40.7128, longitude: -74.006, address: "New York, NY, United States" }],
    ["san francisco", { latitude: 37.7749, longitude: -122.4194, address: "San Francisco, CA, United States" }],
    ["paris", { latitude: 48.8566, longitude: 2.3522, address: "Paris, France" }],
    ["tokyo", { latitude: 35.6762, longitude: 139.6503, address: "Tokyo, Japan" }],
    ["singapore", { latitude: 1.3521, longitude: 103.8198, address: "Singapore" }],
    ["dubai", { latitude: 25.2048, longitude: 55.2708, address: "Dubai, United Arab Emirates" }],
    ["sydney", { latitude: -33.8688, longitude: 151.2093, address: "Sydney, NSW, Australia" }],
  ].map(([key, value]) => [key, value]),
);

function fallbackGeocode(query) {
  const normalized = String(query || "").toLowerCase();
  const exact = knownCityCoordinates.get(normalized.trim());
  if (exact) return [{ ...exact, label: exact.address }];
  const match = [...knownCityCoordinates.entries()]
    .sort(([a], [b]) => b.length - a.length)
    .find(([name]) => normalized.includes(name));
  return match ? [{ ...match[1], label: match[1].address }] : [];
}

function isVolunteerEvent(event) {
  return String(event?.category || "").trim().toLowerCase() === "volunteer" || event?.volunteers === true;
}

function buildMonthlyVolunteerHours(events) {
  const buckets = new Map();
  for (const event of events.filter(isVolunteerEvent)) {
    const date = new Date(event.date || event.createdAt || Date.now());
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = date.toLocaleString("en-US", { month: "short" });
    const current = buckets.get(key) || { month: label, hours: 0 };
    current.hours += 3;
    buckets.set(key, current);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([, value]) => value);
}

function buildAchievements({ user, events, communities, messagesSent, points, eventsHosted, volunteerEvents, communitiesCreated }) {
  const firstEvent = events[0];
  const firstCommunity = communities[0];
  const now = user.updatedAt || user.createdAt || new Date();
  const definitions = [
    {
      id: "profile-ready",
      title: "Profile Ready",
      description: "Added profile details for the community.",
      type: "Common",
      iconName: "ShieldCheck",
      condition: Boolean(user.image || user.bio),
      earnedAt: now,
    },
    {
      id: "first-event",
      title: "First Event Joined",
      description: "Joined or created the first event.",
      type: "Common",
      iconName: "Calendar",
      condition: events.length >= 1,
      earnedAt: firstEvent?.createdAt || firstEvent?.date || now,
    },
    {
      id: "event-host",
      title: eventsHosted >= 5 ? "Super Host" : "Event Host",
      description: "Created an event for other members.",
      type: eventsHosted >= 5 ? "Legendary" : "Rare",
      iconName: "Trophy",
      condition: eventsHosted >= 1,
      earnedAt: events.find((event) => String(event.createdBy?._id || event.createdBy) === String(user._id))?.createdAt || now,
    },
    {
      id: "volunteer-starter",
      title: volunteerEvents >= 3 ? "Verified Volunteer" : "Volunteer Starter",
      description: "Participated in volunteer opportunities.",
      type: volunteerEvents >= 3 ? "Epic" : "Rare",
      iconName: "Heart",
      condition: volunteerEvents >= 1,
      earnedAt: events.find(isVolunteerEvent)?.createdAt || now,
    },
    {
      id: "community-member",
      title: communitiesCreated >= 1 ? "Community Leader" : "Community Member",
      description: "Joined or created a community.",
      type: communitiesCreated >= 1 ? "Epic" : "Common",
      iconName: "Users",
      condition: communities.length >= 1,
      earnedAt: firstCommunity?.createdAt || now,
    },
    {
      id: "conversation-starter",
      title: "Conversation Starter",
      description: "Sent messages in event or community chats.",
      type: "Rare",
      iconName: "MessageSquare",
      condition: messagesSent >= 1,
      earnedAt: now,
    },
    {
      id: "rising-star",
      title: "Rising Star",
      description: "Built momentum through events, messages, and communities.",
      type: points >= 5000 ? "Epic" : "Rare",
      iconName: "TrendingUp",
      condition: points >= 1000,
      earnedAt: now,
    },
    {
      id: "event-master",
      title: "Event Master",
      description: "Hosted several active events.",
      type: "Legendary",
      iconName: "Crown",
      condition: eventsHosted >= 10,
      earnedAt: now,
    },
  ];

  return definitions
    .filter((achievement) => achievement.condition)
    .map((achievement) => ({
      id: achievement.id,
      title: achievement.title,
      description: achievement.description,
      type: achievement.type,
      iconName: achievement.iconName,
      earnedAt: achievement.earnedAt,
    }))
    .sort((a, b) => new Date(b.earnedAt).getTime() - new Date(a.earnedAt).getTime());
}

async function getUserSummary(user) {
  const [events, communities, communitiesCreated, threads] = await Promise.all([
    Event.find({ $or: [{ participants: user._id }, { createdBy: user._id }] })
      .sort({ date: 1 })
      .populate(["createdBy", "participants"]),
    Community.find({ members: user._id }).sort({ createdAt: -1 }).populate(["createdBy", "members"]),
    Community.countDocuments({ createdBy: user._id }),
    MessageThread.find({ participants: user._id }).select("messages"),
  ]);

  const userId = String(user._id);
  const messagesSent = threads.reduce(
    (total, thread) =>
      total + (thread.messages || []).filter((message) => String(message.sender || "") === userId).length,
    0,
  );
  const eventsHosted = events.filter((event) => String(event.createdBy?._id || event.createdBy) === userId).length;
  const volunteerEvents = events.filter(isVolunteerEvent).length;
  const participantReach = events.reduce((total, event) => total + (event.participants?.length || 0), 0);
  const points =
    events.length * 450 +
    eventsHosted * 750 +
    volunteerEvents * 650 +
    communities.length * 300 +
    messagesSent * 35 +
    (user.image ? 250 : 0) +
    (user.bio ? 150 : 0);
  const level = Math.max(1, Math.floor(points / 1250) + 1);
  const levelFloor = (level - 1) * 1250;
  const nextLevelPoints = level * 1250;
  const levelProgress = Math.max(0, points - levelFloor);
  const trustScore = Math.min(
    100,
    55 + events.length * 5 + communities.length * 4 + messagesSent * 2 + (user.image ? 10 : 0) + (user.bio ? 6 : 0),
  );
  const activity = {
    eventsJoined: events.length,
    eventsHosted,
    volunteerEvents,
    communities: communities.length,
    communitiesCreated,
    messagesSent,
    volunteerHours: volunteerEvents * 3,
    peopleHelped: Math.max(participantReach * 5, volunteerEvents * 20),
    organizations: Math.max(
      communities.length,
      new Set(events.map((event) => String(event.community || "")).filter(Boolean)).size,
    ),
    points,
    level,
    levelProgress,
    nextLevelPoints,
    levelProgressPercent: nextLevelPoints ? Math.round((levelProgress / 1250) * 100) : 0,
    trustScore,
    rating: Math.min(5, 4 + Math.min(0.9, events.length * 0.08)).toFixed(1),
    reviews: events.length + communities.length + messagesSent,
    streakDays: Math.max(1, events.length + communities.length + Math.min(messagesSent, 30)),
    monthlyVolunteerHours: buildMonthlyVolunteerHours(events),
  };
  const achievements = buildAchievements({
    user,
    events,
    communities,
    messagesSent,
    points,
    eventsHosted,
    volunteerEvents,
    communitiesCreated,
  });

  return {
    events: sortEventsByCurrentDate(events),
    communities,
    activity,
    achievements,
    recentAchievements: achievements.slice(0, 3),
  };
}

async function geocodeAddress(query, limit = 5) {
  const q = String(query || "").trim();
  if (!q) return [];
  const fallback = fallbackGeocode(q);
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", q);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", String(limit));
    const response = await fetch(url, {
      headers: {
        "User-Agent": "MeetMingle/1.0 local development app",
        Accept: "application/json",
      },
    });
    if (!response.ok) return fallback;
    const results = await response.json();
    return (Array.isArray(results) ? results : [])
      .map((item) => ({
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        address: item.display_name || q,
        label: item.display_name || q,
      }))
      .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude));
  } catch {
    return fallback;
  }
}

async function hydrateMissingEventLocations(events) {
  const hydrated = [];
  for (const event of events) {
    const loc = event.location || {};
    const hasCoords = Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude);
    if (!hasCoords && loc.address) {
      const [geo] = await geocodeAddress(loc.address, 1);
      if (geo) {
        event.location = {
          address: loc.address || geo.address,
          latitude: geo.latitude,
          longitude: geo.longitude,
        };
        await event.save();
      }
    }
    hydrated.push(event);
  }
  return hydrated;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.get("/api/geocode", async (req, res) => {
  const results = await geocodeAddress(req.query.q, Number(req.query.limit) || 5);
  res.json({ results });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }
    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) return res.status(409).json({ message: "An account with this email already exists." });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    await createNotification(user._id, {
      category: "social",
      iconName: "Sparkles",
      iconColor: "text-brand-purple",
      title: "Welcome to MeetMingle",
      description: "Your account is ready. Join events and communities to get started.",
      link: "/events",
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to create account." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || "").toLowerCase() }).select("+passwordHash");
    if (!user) return res.status(401).json({ message: "Invalid email or password." });
    const ok = await bcrypt.compare(password || "", user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid email or password." });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message || "Login failed." });
  }
});

app.get("/api/auth/me", auth, async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.put("/api/auth/me", auth, async (req, res) => {
  const { name, image, bio, locationAddress, locationLatitude, locationLongitude } = req.body;
  if (name !== undefined) req.user.name = name;
  if (image !== undefined) req.user.image = image;
  if (bio !== undefined) req.user.bio = bio;
  if (locationAddress !== undefined || locationLatitude !== undefined || locationLongitude !== undefined) {
    req.user.location = {
      address: locationAddress ?? req.user.location?.address ?? "",
      latitude: numberOrUndefined(locationLatitude) ?? req.user.location?.latitude,
      longitude: numberOrUndefined(locationLongitude) ?? req.user.location?.longitude,
    };
  }
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

app.post("/api/auth/me/avatar", auth, upload.single("avatar"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Profile picture is required." });
  req.user.image = `/uploads/${req.file.filename}`;
  await req.user.save();
  await createNotification(req.user._id, {
    category: "social",
    iconName: "ShieldCheck",
    iconColor: "text-green-500",
    title: "Profile Picture Updated",
    description: "Your profile picture is now visible on your profile.",
    unread: false,
    link: "/profile",
  });
  res.json({ user: publicUser(req.user) });
});

app.put("/api/auth/password", auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+passwordHash");
  const ok = await bcrypt.compare(currentPassword || "", user.passwordHash);
  if (!ok) return res.status(400).json({ message: "Current password is incorrect." });
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ message: "New password must be at least 6 characters." });
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: "Password updated." });
});

app.get("/api/auth/me/summary", auth, async (req, res) => {
  const summary = await getUserSummary(req.user);
  res.json({
    events: summary.events.map(serializeEvent),
    communities: await Promise.all(summary.communities.map(serializeCommunity)),
    activity: summary.activity,
    achievements: summary.achievements,
    recentAchievements: summary.recentAchievements,
  });
});

app.get("/api/stats/summary", async (_req, res) => {
  const [totalEvents, totalCommunities, totalMembers] = await Promise.all([
    Event.countDocuments(),
    Community.countDocuments(),
    User.countDocuments(),
  ]);
  res.json({ totalEvents, totalCommunities, totalMembers });
});

app.get("/api/events", async (_req, res) => {
  let events = await Event.find().sort({ date: 1, createdAt: -1 }).populate(["createdBy", "participants"]);
  events = await hydrateMissingEventLocations(events);
  res.json({ events: sortEventsByCurrentDate(events).map(serializeEvent) });
});

app.get("/api/events/:id", async (req, res) => {
  const event = await Event.findById(req.params.id).populate(["createdBy", "participants"]);
  if (!event) return res.status(404).json({ message: "Event not found." });
  await hydrateMissingEventLocations([event]);
  res.json({ event: serializeEvent(event) });
});

app.post("/api/events", auth, upload.single("imageFile"), async (req, res) => {
  const latitude = numberOrUndefined(req.body.locationLatitude);
  const longitude = numberOrUndefined(req.body.locationLongitude);
  const [geocoded] =
    latitude === undefined || longitude === undefined
      ? await geocodeAddress(req.body.locationAddress, 1)
      : [];
  const event = await Event.create({
    title: req.body.title,
    category: req.body.category || "General",
    type: req.body.type || "public",
    description: req.body.description || "",
    date: req.body.date,
    time: req.body.time || "",
    location: {
      address: req.body.locationAddress || geocoded?.address || "",
      latitude: latitude ?? geocoded?.latitude,
      longitude: longitude ?? geocoded?.longitude,
    },
    community: req.body.community || undefined,
    capacity: Number(req.body.capacity) || 0,
    volunteers: req.body.volunteers === "true",
    volunteersNeeded: Number(req.body.volunteersNeeded) || 0,
    ticketType: req.body.ticketType || "free",
    price: Number(req.body.price) || 0,
    image: req.file ? `/uploads/${req.file.filename}` : "",
    createdBy: req.user._id,
    participants: [req.user._id],
  });
  await ensureEventThread(event);
  const users = await User.find({ _id: { $ne: req.user._id } }).select("_id");
  await notifyUsers(
    users.map((u) => u._id),
    {
      category: "events",
      iconName: "Calendar",
      iconColor: "text-blue-500",
      title: "New Upcoming Event",
      description: `${event.title} was just created.`,
      link: `/events/${event._id}`,
    },
    req.user._id,
  );
  const populated = await Event.findById(event._id).populate(["createdBy", "participants"]);
  res.status(201).json({ event: serializeEvent(populated) });
});

app.post("/api/events/:id/join", auth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found." });
  event.participants = uniqueIds([...(event.participants || []), req.user._id]);
  await event.save();
  const thread = await ensureEventThread(event);
  await MessageThread.updateOne({ _id: thread._id }, { $pull: { hiddenFor: req.user._id } });
  await createNotification(req.user._id, {
    category: "events",
    iconName: "Calendar",
    iconColor: "text-blue-500",
    title: "Event Joined",
    description: `You joined ${event.title}. The event group chat is ready.`,
    link: `/messages?thread=${thread._id}`,
  });
  await notifyUsers(event.participants, {
    category: "social",
    iconName: "Users",
    iconColor: "text-green-500",
    title: "New Event Member",
    description: `${req.user.name} joined ${event.title}.`,
    link: `/messages?thread=${thread._id}`,
  }, req.user._id);
  const populated = await Event.findById(event._id).populate(["createdBy", "participants"]);
  res.json({ event: serializeEvent(populated), thread: serializeThread(thread) });
});

app.delete("/api/events/:id", auth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found." });
  if (String(event.createdBy) !== String(req.user._id)) {
    return res.status(403).json({ message: "Only the event creator can delete this event." });
  }

  const threadId = `event-${event._id}`;
  await Promise.all([
    Event.deleteOne({ _id: event._id }),
    MessageThread.deleteOne({ _id: threadId }),
    Notification.deleteMany({
      $or: [
        { link: `/events/${event._id}` },
        { link: `/messages?thread=${threadId}` },
      ],
    }),
  ]);
  res.json({ ok: true, deletedId: String(event._id) });
});

app.get("/api/communities", async (_req, res) => {
  const communities = await Community.find().sort({ createdAt: -1 }).populate(["createdBy", "members"]);
  res.json({ communities: await Promise.all(communities.map(serializeCommunity)) });
});

app.post("/api/communities", auth, upload.single("bannerFile"), async (req, res) => {
  let memberContacts = [];
  try {
    memberContacts = JSON.parse(req.body.memberContacts || "[]");
  } catch {
    memberContacts = [];
  }
  const community = await Community.create({
    name: req.body.name,
    category: req.body.category || "General",
    description: req.body.description || "",
    type: req.body.type || "Public",
    bannerImageUrl: req.file ? `/uploads/${req.file.filename}` : "",
    createdBy: req.user._id,
    members: [req.user._id],
    memberContacts,
  });
  const thread = await ensureCommunityThread(community);
  await createNotification(req.user._id, {
    category: "social",
    iconName: "Users",
    iconColor: "text-brand-purple",
    title: "Community Created",
    description: `${community.name} is live and the community group chat is ready.`,
    link: `/messages?thread=${thread._id}`,
  });
  const populated = await Community.findById(community._id).populate(["createdBy", "members"]);
  res.status(201).json({ community: await serializeCommunity(populated), thread: serializeThread(thread) });
});

app.post("/api/communities/:id/join", auth, async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) return res.status(404).json({ message: "Community not found." });
  community.members = uniqueIds([...(community.members || []), req.user._id]);
  await community.save();
  const thread = await ensureCommunityThread(community);
  await MessageThread.updateOne({ _id: thread._id }, { $pull: { hiddenFor: req.user._id } });
  await notifyUsers(community.members, {
    category: "social",
    iconName: "Users",
    iconColor: "text-green-500",
    title: "New Community Member",
    description: `${req.user.name} joined ${community.name}.`,
    link: `/messages?thread=${thread._id}`,
  }, req.user._id);
  const populated = await Community.findById(community._id).populate(["createdBy", "members"]);
  res.json({ community: await serializeCommunity(populated), thread: serializeThread(thread) });
});

app.post("/api/communities/:id/leave", auth, async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) return res.status(404).json({ message: "Community not found." });
  const userId = String(req.user._id);
  community.members = (community.members || []).filter((member) => String(member._id || member) !== userId);
  await community.save();

  const thread = await MessageThread.findById(`community-${community._id}`);
  if (thread) {
    thread.participants = (thread.participants || []).filter((participant) => String(participant) !== userId);
    thread.hiddenFor = uniqueIds([...(thread.hiddenFor || []), req.user._id]);
    await thread.save();
  }

  const populated = await Community.findById(community._id).populate(["createdBy", "members"]);
  res.json({ community: await serializeCommunity(populated) });
});

app.get("/api/messages/threads", auth, async (req, res) => {
  const joinedEvents = await Event.find({ participants: req.user._id });
  const joinedCommunities = await Community.find({ members: req.user._id });
  await Promise.all([
    ...joinedEvents.map(ensureEventThread),
    ...joinedCommunities.map(ensureCommunityThread),
  ]);
  const threads = await MessageThread.find({ participants: req.user._id })
    .where("hiddenFor")
    .ne(req.user._id)
    .sort({ updatedAt: -1 })
    .populate(["participants", "messages.sender", "event", "community"]);
  res.json({ threads: threads.map(serializeThread) });
});

app.post("/api/messages/threads/:id/leave", auth, async (req, res) => {
  const thread = await MessageThread.findById(req.params.id);
  if (!thread) return res.status(404).json({ message: "Conversation not found." });
  if (!["event", "community"].includes(thread.type)) {
    return res.status(400).json({ message: "Only group conversations can be exited." });
  }
  if (!thread.participants.map(String).includes(String(req.user._id))) {
    return res.status(403).json({ message: "You are not a member of this group." });
  }

  thread.hiddenFor = uniqueIds([...(thread.hiddenFor || []), req.user._id]);
  await thread.save();
  res.json({ ok: true, threadId: thread._id });
});

app.post("/api/messages/send", auth, async (req, res) => {
  const { threadId, recipientId, text } = req.body;
  const trimmed = String(text || "").trim();
  if (!trimmed) return res.status(400).json({ message: "Message text is required." });

  let thread;
  if (threadId) {
    thread = await MessageThread.findById(threadId);
    if (!thread) return res.status(404).json({ message: "Conversation not found." });
    if (!thread.participants.map(String).includes(String(req.user._id))) {
      return res.status(403).json({ message: "You are not a member of this conversation." });
    }
  } else if (recipientId) {
    const ids = uniqueIds([req.user._id, recipientId]).sort();
    thread = await MessageThread.findById(`direct-${ids.join("-")}`);
    if (!thread) {
      const recipient = await User.findById(recipientId);
      if (!recipient) return res.status(404).json({ message: "Recipient not found." });
      thread = await MessageThread.create({
        _id: `direct-${ids.join("-")}`,
        type: "direct",
        name: `${req.user.name}, ${recipient.name}`,
        participants: ids,
        messages: [],
      });
    }
  } else {
    return res.status(400).json({ message: "threadId or recipientId is required." });
  }

  thread.messages.push({
    sender: req.user._id,
    senderName: req.user.name,
    text: trimmed,
  });
  await thread.save();
  await notifyUsers(thread.participants, {
    category: "messages",
    type: "avatar",
    iconName: "MessageSquare",
    iconColor: "text-brand-purple",
    title: `New message from ${req.user.name}`,
    description: trimmed,
    link: `/messages?thread=${thread._id}`,
  }, req.user._id);
  await populateThread(thread);
  res.json({ thread: serializeThread(thread) });
});

app.get("/api/notifications", auth, async (req, res) => {
  const stored = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  const now = new Date();
  const upcomingEvents = await Event.find({ date: { $gte: now } }).sort({ date: 1 }).limit(5);
  const summary = await getUserSummary(req.user);
  const dynamic = upcomingEvents.flatMap((event) => {
    const items = [
      {
        id: `upcoming-${event._id}`,
        category: "events",
        type: "icon",
        iconName: "Calendar",
        iconColor: "text-blue-500",
        title: "Upcoming Event",
        description: `${event.title} is scheduled for ${event.date.toLocaleDateString()}.`,
        unread: false,
        link: `/events/${event._id}`,
        time: event.date,
        createdAt: event.date,
      },
    ];
    const km = distanceKm(req.user.location, event.location);
    if (km <= 50) {
      items.push({
        id: `nearby-${event._id}`,
        category: "events",
        type: "icon",
        iconName: "MapPin",
        iconColor: "text-purple-500",
        title: "Nearby Event",
        description: `${event.title} is about ${Math.round(km)} km from your saved location.`,
        unread: false,
        link: `/events/${event._id}`,
        time: event.createdAt,
        createdAt: event.createdAt,
      });
    }
    return items;
  });
  const achievementNotifications = summary.recentAchievements.map((achievement) => ({
    id: `achievement-${achievement.id}`,
    category: "social",
    type: "icon",
    iconName: achievement.iconName,
    iconColor: "text-brand-purple",
    title: "Achievement Unlocked",
    description: achievement.title,
    unread: false,
    link: "/profile",
    time: achievement.earnedAt,
    createdAt: achievement.earnedAt,
  }));
  res.json({ notifications: [...stored.map(serializeNotification), ...achievementNotifications, ...dynamic] });
});

app.post("/api/notifications/mark-read", auth, async (_req, res) => {
  const filter = { user: _req.user._id };
  if (["events", "messages", "social"].includes(_req.body?.category)) filter.category = _req.body.category;
  await Notification.updateMany(filter, { unread: false });
  res.json({ ok: true });
});

app.delete("/api/notifications/:id", auth, async (req, res) => {
  if (mongoose.Types.ObjectId.isValid(req.params.id)) {
    await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
  }
  res.json({ ok: true });
});

const distDir = path.join(projectRoot, "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(distDir, "index.html")));
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`MeetMingle API running on http://localhost:${PORT}`);
      console.log(`MongoDB connected: ${MONGODB_URI}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed.");
    console.error(err.message);
    process.exit(1);
  });
