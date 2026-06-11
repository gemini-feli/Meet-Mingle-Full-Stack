import React, { useEffect, useState } from "react";
import {
  Award,
  Bell,
  Calendar,
  CheckCheck,
  Heart,
  MapPin,
  MessageSquare,
  Settings,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { getApiBaseUrl } from "../lib/api";

const ICON_MAP = { Award, Bell, Calendar, Heart, MapPin, MessageSquare, Sparkles, Users };

export default function Notifications() {
  const [activeTab, setActiveTab] = useState("all");
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [now] = useState(() => Date.now());
  const apiBaseUrl = getApiBaseUrl();

  useEffect(() => {
    let alive = true;
    const loadNotifications = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        if (alive) {
          setNotifications([]);
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      setError("");
      try {
        const response = await fetch(`${apiBaseUrl}/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load notifications.");
        if (!alive) return;
        setNotifications(
          (data.notifications || []).map((notification) => ({
            ...notification,
            icon: ICON_MAP[notification.iconName] || Bell,
          })),
        );
      } catch (err) {
        if (!alive) return;
        setNotifications([]);
        setError(err.message === "Failed to fetch" ? "" : err.message);
      } finally {
        if (alive) setIsLoading(false);
      }
    };

    loadNotifications();
    window.addEventListener("meetmingle:notifications", loadNotifications);
    return () => {
      alive = false;
      window.removeEventListener("meetmingle:notifications", loadNotifications);
    };
  }, [apiBaseUrl]);

  const unreadCount = notifications.filter((notification) => notification.unread).length;

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((notification) => ({ ...notification, unread: false })));
    const token = localStorage.getItem("token");
    if (token) {
      await fetch(`${apiBaseUrl}/notifications/mark-read`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    window.dispatchEvent(new Event("meetmingle:notifications"));
  };

  const deleteNotification = async (id) => {
    setNotifications((prev) => prev.filter((notification) => notification.id !== id));
    const token = localStorage.getItem("token");
    if (token) {
      await fetch(`${apiBaseUrl}/notifications/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    window.dispatchEvent(new Event("meetmingle:notifications"));
  };

  const formatTime = (value) => {
    if (!value) return "Just now";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Just now";
    const minutes = Math.max(0, Math.round((now - date.getTime()) / 60000));
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minutes ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;
    return `${Math.round(hours / 24)} days ago`;
  };

  const filteredNotifications = notifications.filter((notification) =>
    activeTab === "all" ? true : notification.category === activeTab,
  );

  const tabs = [
    { id: "all", label: "All" },
    { id: "events", label: "Events", icon: Calendar },
    { id: "social", label: "Social", icon: Users },
    { id: "messages", label: "Messages", icon: MessageSquare },
  ];

  const emptyText =
    activeTab === "all"
      ? "No notifications yet."
      : `No ${tabs.find((tab) => tab.id === activeTab)?.label.toLowerCase()} notifications yet.`;

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex justify-between items-start gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand-purple rounded-full flex items-center justify-center text-white shrink-0 shadow-sm">
              <Bell size={24} fill="currentColor" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Notifications</h1>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                {unreadCount} unread notifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-2">
            <button
              onClick={markAllRead}
              disabled={!notifications.length}
              className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:hover:text-gray-600 dark:text-gray-400 dark:hover:text-white transition-colors"
            >
              <CheckCheck size={18} />
              Mark All Read
            </button>
            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
              <Settings size={20} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-8 border-b border-gray-200 dark:border-gray-700 mb-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 pb-4 text-sm font-medium transition-all relative border-b-2 ${
                activeTab === tab.id
                  ? "text-brand-purple border-brand-purple"
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 border-transparent"
              }`}
            >
              {tab.icon ? <tab.icon size={18} /> : null}
              {tab.label}
              {tab.id === "all" && unreadCount > 0 ? (
                <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-brand-purple text-white">
                  {unreadCount}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {error ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        ) : null}

        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">Loading notifications...</div>
          ) : filteredNotifications.length > 0 ? (
            filteredNotifications.map((notification) => {
              const Icon = notification.icon || Bell;
              return (
                <div
                  key={notification.id}
                  className={`group relative flex items-start gap-4 p-5 rounded-2xl border transition-all ${
                    notification.unread
                      ? "bg-purple-50/70 border-purple-100 dark:bg-purple-900/10 dark:border-purple-900/30"
                      : "bg-white border-gray-100 dark:bg-gray-800 dark:border-gray-700"
                  }`}
                >
                  <div className="shrink-0 mt-1">
                    {notification.type === "avatar" && notification.avatarUrl ? (
                      <img src={notification.avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className={notification.iconColor || "text-brand-purple"}>
                        <Icon size={24} strokeWidth={1.5} />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 pr-12">
                    <h3
                      className={`text-base ${
                        notification.unread
                          ? "font-semibold text-gray-900 dark:text-white"
                          : "font-medium text-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {notification.title}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{notification.description}</p>
                    <span className="text-xs font-medium text-gray-400 mt-2 block">
                      {formatTime(notification.time || notification.createdAt)}
                    </span>
                  </div>

                  {notification.unread ? (
                    <div className="absolute top-6 right-6 w-2.5 h-2.5 bg-brand-purple rounded-full" />
                  ) : null}

                  {String(notification.id).startsWith("achievement-") ||
                  String(notification.id).startsWith("upcoming-") ||
                  String(notification.id).startsWith("nearby-") ? null : (
                    <button
                      onClick={() => deleteNotification(notification.id)}
                      className="absolute bottom-5 right-5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                      title="Delete notification"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl text-center py-12 text-gray-500 dark:text-gray-400">
              {emptyText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
