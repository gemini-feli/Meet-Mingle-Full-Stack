import React, { useEffect, useMemo, useState } from "react";
import { getApiBaseUrl, getApiRoot } from "../lib/api";
import profileImage from "../../profile.jpg";
import {
  Award,
  Calendar,
  Camera,
  Crown,
  Heart,
  MapPin,
  MessageSquare,
  Settings,
  ShieldCheck,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from "lucide-react";

const DEFAULT_ACTIVITY = {
  eventsJoined: 0,
  eventsHosted: 0,
  volunteerEvents: 0,
  communities: 0,
  messagesSent: 0,
  volunteerHours: 0,
  peopleHelped: 0,
  organizations: 0,
  points: 0,
  level: 1,
  levelProgressPercent: 0,
  nextLevelPoints: 1250,
  trustScore: 55,
  rating: "4.0",
  reviews: 0,
  streakDays: 1,
  monthlyVolunteerHours: [],
};

const ICONS = {
  Award,
  Calendar,
  Crown,
  Heart,
  MessageSquare,
  ShieldCheck,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Zap,
};

const BADGE_STYLES = {
  Legendary: {
    badge: "bg-orange-500",
    bg: "bg-orange-50 dark:bg-orange-900/20",
    icon: "text-orange-500",
  },
  Epic: {
    badge: "bg-brand-purple",
    bg: "bg-purple-50 dark:bg-purple-900/20",
    icon: "text-brand-purple",
  },
  Rare: {
    badge: "bg-blue-500",
    bg: "bg-blue-50 dark:bg-blue-900/20",
    icon: "text-blue-500",
  },
  Common: {
    badge: "bg-green-500",
    bg: "bg-green-50 dark:bg-green-900/20",
    icon: "text-green-500",
  },
};

function formatNumber(value) {
  return Number(value || 0).toLocaleString();
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "recently" : date.toLocaleDateString();
}

function formatRelative(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 60) return minutes < 2 ? "Just now" : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days} days ago`;
  return formatDate(value);
}

function resolveImage(src, apiRoot) {
  if (!src) return profileImage;
  return String(src).startsWith("/uploads") ? `${apiRoot}${src}` : src;
}

function BadgeCard({ achievement }) {
  const Icon = ICONS[achievement.iconName] || Award;
  const style = BADGE_STYLES[achievement.type] || BADGE_STYLES.Common;
  return (
    <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-xl border border-gray-100 dark:border-gray-700 text-center flex flex-col items-center hover:shadow-md transition-shadow">
      <div className={`w-16 h-16 rounded-full ${style.bg} flex items-center justify-center mb-3`}>
        <Icon size={28} className={style.icon} />
      </div>
      <h4 className="font-bold text-sm text-gray-900 dark:text-white mb-2">{achievement.title}</h4>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 min-h-[32px]">{achievement.description}</p>
      <span className={`px-3 py-1 ${style.badge} text-white text-[10px] font-bold rounded-full uppercase tracking-wider`}>
        {achievement.type}
      </span>
    </div>
  );
}

function AchievementRow({ achievement }) {
  const Icon = ICONS[achievement.iconName] || Award;
  const style = BADGE_STYLES[achievement.type] || BADGE_STYLES.Common;
  return (
    <div className="flex items-start gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg transition-colors border border-transparent hover:border-gray-100 dark:hover:border-gray-600">
      <div className={`w-10 h-10 rounded-full ${style.bg} flex items-center justify-center shrink-0`}>
        <Icon size={20} className={style.icon} />
      </div>
      <div>
        <h4 className="font-semibold text-gray-900 dark:text-white text-sm">{achievement.title}</h4>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatRelative(achievement.earnedAt)}</p>
      </div>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
      {children}
    </div>
  );
}

export default function Profile() {
  const [activeTab, setActiveTab] = useState("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState({ name: "", email: "", image: "", bio: "" });
  const [formData, setFormData] = useState(profile);
  const [joinedCommunities, setJoinedCommunities] = useState([]);
  const [joinedEvents, setJoinedEvents] = useState([]);
  const [activity, setActivity] = useState(DEFAULT_ACTIVITY);
  const [achievements, setAchievements] = useState([]);
  const [recentAchievements, setRecentAchievements] = useState([]);
  const apiBaseUrl = getApiBaseUrl();
  const apiRoot = getApiRoot();
  const tabs = ["Overview", "Impact", "Achievements", "Events", "About"];

  useEffect(() => {
    const syncProfile = async () => {
      const fallbackUser = JSON.parse(localStorage.getItem("user") || "{}");
      if (fallbackUser?._id) {
        setProfile((prev) => ({ ...prev, ...fallbackUser }));
        setFormData((prev) => ({ ...prev, ...fallbackUser }));
      }

      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const response = await fetch(`${apiBaseUrl}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load profile.");

        setProfile(data.user);
        setFormData(data.user);
        localStorage.setItem("user", JSON.stringify(data.user));

        const summaryResponse = await fetch(`${apiBaseUrl}/auth/me/summary`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const summaryData = await summaryResponse.json().catch(() => ({}));
        if (summaryResponse.ok) {
          setJoinedCommunities(summaryData.communities || []);
          setJoinedEvents(summaryData.events || []);
          setActivity({ ...DEFAULT_ACTIVITY, ...(summaryData.activity || {}) });
          setAchievements(summaryData.achievements || []);
          setRecentAchievements(summaryData.recentAchievements || []);
        }
      } catch (err) {
        setError(err.message);
      }
    };

    syncProfile();
  }, [apiBaseUrl]);

  const displayImage = useMemo(
    () => resolveImage((isEditing ? formData.image : profile.image) || profile.image, apiRoot),
    [apiRoot, formData.image, isEditing, profile.image],
  );

  const username = (profile.name || profile.email || "member")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);

  const monthlyHours = activity.monthlyVolunteerHours || [];
  const maxMonthlyHours = Math.max(1, ...monthlyHours.map((item) => Number(item.hours) || 0));

  const saveProfile = async () => {
    setIsSaving(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login first.");

      const response = await fetch(`${apiBaseUrl}/auth/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          image: formData.image,
          bio: formData.bio,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to update profile.");

      setProfile(data.user);
      setFormData(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));
      setIsEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");

    const reader = new FileReader();
    reader.onload = () => setFormData((prev) => ({ ...prev, image: reader.result }));
    reader.readAsDataURL(file);

    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please login first, then save your profile picture.");
      return;
    }

    const payload = new FormData();
    payload.append("avatar", file);
    setIsUploadingAvatar(true);
    try {
      const response = await fetch(`${apiBaseUrl}/auth/me/avatar`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: payload,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to upload profile picture.");
      setProfile(data.user);
      setFormData(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("meetmingle:notifications"));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploadingAvatar(false);
      event.target.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8 mb-8 relative">
          <button
            onClick={() => setIsEditing((prev) => !prev)}
            className="absolute top-6 right-6 flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
          >
            <Settings size={16} /> Edit Profile
          </button>

          <div className="flex flex-col md:flex-row items-start md:items-center gap-8">
            <div className="relative shrink-0">
              <img
                src={displayImage}
                alt="Profile"
                className="w-32 h-32 rounded-full border-4 border-white dark:border-gray-800 shadow-md object-cover bg-gray-100 dark:bg-gray-700"
              />
              <label
                htmlFor="profile-photo-upload"
                className="absolute bottom-1 right-1 w-10 h-10 rounded-full bg-brand-purple text-white border-2 border-white dark:border-gray-800 shadow-sm flex items-center justify-center cursor-pointer hover:bg-purple-700 transition-colors"
                title="Change profile picture"
              >
                <Camera size={18} />
              </label>
              <input
                id="profile-photo-upload"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              <div className="absolute -bottom-2 -left-2 bg-brand-purple text-white text-xs font-bold px-2 py-1 rounded-full border-2 border-white dark:border-gray-800 shadow-sm flex items-center gap-1">
                Level <span className="text-base">{activity.level}</span>
              </div>
            </div>

            <div className="flex-1 space-y-3 pr-0 md:pr-36">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {profile.name || "MeetMingle Member"}
                </h1>
                <span className="flex items-center gap-1 px-3 py-1 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded-full border border-green-200 dark:border-green-800">
                  <ShieldCheck size={14} /> Trust Score {activity.trustScore}
                </span>
                {isUploadingAvatar ? (
                  <span className="text-xs font-medium text-brand-purple">Uploading photo...</span>
                ) : null}
              </div>

              <p className="text-gray-500 dark:text-gray-400 text-base">@{username || "member"}</p>

              <div className="flex flex-wrap gap-4 text-gray-600 dark:text-gray-300 text-sm">
                <span className="flex items-center gap-1.5">
                  <MapPin size={16} className="text-gray-400" /> {profile.location?.address || "Location not set"}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar size={16} className="text-gray-400" /> Joined {formatDate(profile.createdAt)}
                </span>
                <span className="flex items-center gap-1.5 text-orange-500 font-medium">
                  <Zap size={16} fill="currentColor" /> {activity.streakDays} day streak
                </span>
              </div>

              <p className="text-gray-700 dark:text-gray-300 text-sm max-w-2xl mt-2 leading-relaxed">
                {profile.bio || "Add a short bio so other members can understand your interests and community activity."}
              </p>

              {isEditing ? (
                <div className="mt-4 space-y-3 bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                  <input
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Full name"
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  />
                  <input
                    value={formData.image || ""}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="Profile image URL"
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  />
                  <textarea
                    value={formData.bio || ""}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    placeholder="Bio"
                    rows={3}
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  />
                  {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
                  <button
                    onClick={saveProfile}
                    disabled={isSaving}
                    className="bg-brand-purple text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-60"
                  >
                    {isSaving ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              ) : error ? (
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              ) : null}

              <div className="mt-4 max-w-md">
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">
                  <span>Level {activity.level} Progress</span>
                  <span>
                    {formatNumber(activity.points)} / {formatNumber(activity.nextLevelPoints)} XP
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-brand-purple h-2 rounded-full"
                    style={{ width: `${Math.min(100, activity.levelProgressPercent || 0)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col justify-center">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">
              <ShieldCheck size={16} className="text-brand-purple" /> Trust & Verification
            </h3>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full border-4 border-green-500 flex items-center justify-center font-bold text-lg text-green-600">
                {activity.trustScore}
              </div>
              <div className="space-y-1">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((i) => (
                    <Star key={i} size={14} className="text-brand-purple fill-brand-purple" />
                  ))}
                  <Star size={14} className={Number(activity.rating) >= 4.8 ? "text-brand-purple fill-brand-purple" : "text-gray-300"} />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  {activity.rating} ({activity.reviews} activity points)
                </p>
              </div>
            </div>
          </div>

          {[
            { label: "Events Joined", value: activity.eventsJoined, color: "text-brand-purple" },
            { label: "Communities", value: activity.communities, color: "text-brand-purple" },
            { label: "Total Points", value: formatNumber(activity.points), color: "text-gray-900 dark:text-white" },
          ].map((stat) => (
            <div key={stat.label} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 text-center flex flex-col justify-center items-center">
              <h2 className={`text-3xl font-bold mb-2 ${stat.color}`}>{stat.value}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 mb-8 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab.toLowerCase())}
              className={`flex-1 min-w-[120px] px-6 py-3 text-sm font-semibold rounded-xl transition-all ${
                activeTab === tab.toLowerCase()
                  ? "bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                  : "text-gray-500 dark:text-gray-400 hover:bg-gray-50/50 dark:hover:bg-gray-700/50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "overview" ? (
          <div className="space-y-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="font-bold text-lg mb-6 flex items-center gap-2 text-gray-900 dark:text-white">
                <Trophy size={20} className="text-gray-400" /> Recent Achievements
              </h2>
              <div className="space-y-4">
                {recentAchievements.length ? (
                  recentAchievements.map((achievement) => <AchievementRow key={achievement.id} achievement={achievement} />)
                ) : (
                  <EmptyState>Join events, create communities, or send messages to start earning achievements.</EmptyState>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="font-bold text-lg mb-6 flex items-center gap-2 text-gray-900 dark:text-white">
                <Award size={20} className="text-gray-400" /> Badges & Achievements
              </h2>
              {achievements.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {achievements.map((achievement) => <BadgeCard key={achievement.id} achievement={achievement} />)}
                </div>
              ) : (
                <EmptyState>No achievements yet. Your badges will appear here as your activity grows.</EmptyState>
              )}
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="font-bold text-lg mb-4 text-gray-900 dark:text-white">Upcoming Events</h2>
              <div className="space-y-0">
                {joinedEvents.slice(0, 3).map((event) => (
                  <div key={event._id} className="flex justify-between items-center py-4 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white">{event.title}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
                        <Calendar size={14} /> {event.date ? formatDate(event.date) : "TBD"}
                        <span className="font-medium">{event.createdBy?._id === profile._id ? "Organizer" : "Attendee"}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                      <Users size={16} /> <span className="text-sm font-medium">{event.participants?.length || 0}</span>
                    </div>
                  </div>
                ))}
                {!joinedEvents.length ? (
                  <p className="py-4 text-sm text-gray-500 dark:text-gray-400">Join or create an event to see it here.</p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "impact" ? (
          <div className="space-y-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="font-bold text-lg mb-6 flex items-center gap-2 text-gray-900 dark:text-white">
                <Heart size={20} className="text-brand-purple fill-brand-purple" /> Impact Profile
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {[
                  { label: "Volunteer Hours", value: activity.volunteerHours, helper: `${activity.volunteerEvents} volunteer events` },
                  { label: "People Reached", value: activity.peopleHelped, helper: `${activity.eventsJoined} event activities` },
                  { label: "Organizations", value: activity.organizations, helper: `${activity.communities} communities` },
                ].map((item) => (
                  <div key={item.label} className="border border-gray-100 dark:border-gray-700 rounded-xl p-6 text-center">
                    <h3 className="text-4xl font-bold text-brand-purple mb-2">{formatNumber(item.value)}</h3>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{item.label}</p>
                    <p className="text-xs text-green-500 mt-2 flex items-center justify-center gap-1 font-medium">
                      <TrendingUp size={14} /> {item.helper}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-8">
                {profile.name || "This member"} has joined {activity.eventsJoined} events, contributed to {activity.volunteerEvents} volunteer opportunities, created {activity.eventsHosted} events, and sent {activity.messagesSent} chat messages across MeetMingle groups.
              </p>

              <h3 className="font-bold text-gray-900 dark:text-white mb-6">Monthly Volunteer Hours</h3>
              {monthlyHours.length ? (
                <div className="h-48 flex items-end gap-2 md:gap-4">
                  {monthlyHours.map((data) => (
                    <div key={data.month} className="flex flex-col items-center flex-1 h-full justify-end group">
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {data.hours}h
                      </span>
                      <div
                        className="w-full bg-brand-purple rounded-t-md hover:bg-purple-700 transition-colors"
                        style={{ height: `${Math.max(8, (Number(data.hours) / maxMonthlyHours) * 100)}%` }}
                      />
                      <span className="text-xs text-gray-500 dark:text-gray-400 mt-2">{data.month}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState>Volunteer activity by month will appear after you join or create volunteer events.</EmptyState>
              )}
            </div>
          </div>
        ) : null}

        {activeTab === "achievements" ? (
          <div className="space-y-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="font-bold text-lg mb-6 flex items-center gap-2 text-gray-900 dark:text-white">
                <Trophy size={20} className="text-gray-400" /> All Achievements
              </h2>
              {achievements.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {achievements.map((achievement) => <BadgeCard key={achievement.id} achievement={achievement} />)}
                </div>
              ) : (
                <EmptyState>No achievements yet.</EmptyState>
              )}
            </div>
          </div>
        ) : null}

        {activeTab === "events" ? (
          <div className="space-y-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="font-bold text-lg mb-4 text-gray-900 dark:text-white">Event History</h2>
              <div className="space-y-0">
                {joinedEvents.map((event) => (
                  <div key={event._id} className="flex justify-between items-center py-4 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-lg">{event.title}</h4>
                      <div className="flex flex-wrap items-center gap-4 mt-2">
                        <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                          <Calendar size={14} /> {event.date ? formatDate(event.date) : "TBD"}
                        </p>
                        <span className="text-sm text-gray-600 dark:text-gray-300 font-medium px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded-md">
                          {event.createdBy?._id === profile._id ? "Organizer" : "Attendee"}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{event.location?.address || "Location TBD"}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-brand-purple font-bold text-lg">
                      <Users size={20} /> {event.participants?.length || 0}
                    </div>
                  </div>
                ))}
                {!joinedEvents.length ? (
                  <p className="py-4 text-sm text-gray-500 dark:text-gray-400">No event activity yet.</p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "about" ? (
          <div className="space-y-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-6">
              <h2 className="font-bold text-lg text-gray-900 dark:text-white">About Me</h2>
              <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                {profile.bio || "Add a bio from your profile settings to tell the community more about you."}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 p-4">
                  <div className="font-semibold text-gray-900 dark:text-white">Messages Sent</div>
                  <div className="text-gray-500 dark:text-gray-400 mt-1">{formatNumber(activity.messagesSent)}</div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 p-4">
                  <div className="font-semibold text-gray-900 dark:text-white">Communities Joined</div>
                  <div className="text-gray-500 dark:text-gray-400 mt-1">{joinedCommunities.length}</div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
