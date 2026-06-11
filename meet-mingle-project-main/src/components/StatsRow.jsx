import React, { useEffect, useState } from "react";
import { apiJson } from "../lib/api";

export default function StatsRow({ className = "" }) {
  const [stats, setStats] = useState({ totalEvents: 0, totalCommunities: 0, totalMembers: 0 });
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const data = await apiJson("/stats/summary");
        if (!alive) return;
        setStats({
          totalEvents: data.totalEvents || 0,
          totalCommunities: data.totalCommunities || 0,
          totalMembers: data.totalMembers || 0,
        });
      } catch (e) {
        if (!alive) return;
        setError(e.message === "Failed to fetch" || e.message === "Request failed." ? "" : e.message);
      }
    };
    load();
    const id = setInterval(load, 15000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 ${className}`}>
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 text-center">
        <div className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalCommunities}</div>
        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">Active Communities</div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 text-center">
        <div className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalMembers}</div>
        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">Total Members</div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 text-center">
        <div className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalEvents}</div>
        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">Total Events</div>
      </div>
      {error ? <div className="sm:col-span-3 text-xs text-red-600">{error}</div> : null}
    </div>
  );
}
