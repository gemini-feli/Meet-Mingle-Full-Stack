import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LogOut, Search, Send, Users } from 'lucide-react';
import StatsRow from '../components/StatsRow';
import { getApiBaseUrl } from '../lib/api';
import { addMessageToEventThread, getCurrentUser, getEventThreads, saveEventThreads } from '../lib/localData';

export default function Messages() {
  const [threads, setThreads] = useState([]);
  const [selectedThreadId, setSelectedThreadId] = useState('');
  const [messageText, setMessageText] = useState('');
  const [leavingThreadId, setLeavingThreadId] = useState('');
  const [error, setError] = useState('');
  const apiBaseUrl = getApiBaseUrl();
  const currentUser = getCurrentUser();
  const location = useLocation();

  useEffect(() => {
    const mergeThreads = (remoteThreads = []) => {
      const eventThreads = getEventThreads();
      const byId = new Map([...eventThreads, ...remoteThreads].map((thread) => [thread._id, thread]));
      const nextThreads = Array.from(byId.values()).sort(
        (a, b) => new Date(b.updatedAt || b.messages?.at(-1)?.createdAt || 0) - new Date(a.updatedAt || a.messages?.at(-1)?.createdAt || 0),
      );
      setThreads(nextThreads);
      const requestedThread = new URLSearchParams(location.search).get('thread');
      if (requestedThread && nextThreads.some((thread) => thread._id === requestedThread)) {
        setSelectedThreadId(requestedThread);
      } else if (!selectedThreadId && nextThreads[0]?._id) {
        setSelectedThreadId(nextThreads[0]._id);
      }
    };

    const fetchThreads = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          mergeThreads();
          return;
        }
        const response = await fetch(`${apiBaseUrl}/messages/threads`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json().catch(() => ({}));
        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
          return;
        }
        if (!response.ok) throw new Error(data.message || 'Unable to load messages.');
        mergeThreads(data.threads || []);
        fetch(`${apiBaseUrl}/notifications/mark-read`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ category: 'messages' }),
        })
          .then(() => window.dispatchEvent(new Event('meetmingle:notifications')))
          .catch(() => {});
      } catch (err) {
        mergeThreads();
        setError(['Failed to fetch', 'Unable to load messages.'].includes(err.message) ? '' : err.message);
      }
    };
    fetchThreads();
    window.addEventListener('meetmingle:eventThreads', fetchThreads);
    return () => window.removeEventListener('meetmingle:eventThreads', fetchThreads);
  }, [apiBaseUrl, location.search, selectedThreadId]);

  const selectedThread = useMemo(
    () => threads.find((thread) => thread._id === selectedThreadId),
    [threads, selectedThreadId],
  );

  const selectedOtherUser = useMemo(() => {
    if (!selectedThread) return null;
    if (selectedThread.type === 'event' || selectedThread.type === 'community') {
      return {
        name: selectedThread.name,
        image: '',
      };
    }
    return selectedThread.participants.find((p) => p._id !== currentUser._id) || null;
  }, [selectedThread, currentUser._id]);

  const sendMessage = async () => {
    if (!messageText.trim()) return;
    const token = localStorage.getItem('token');
    if (!token && selectedThread?.type === 'event') {
      const updatedThread = addMessageToEventThread(selectedThread._id, messageText.trim(), currentUser);
      setThreads((prev) => prev.map((thread) => (thread._id === updatedThread._id ? updatedThread : thread)));
      setMessageText('');
      setError('');
      return;
    }
    if (!token) {
      setError('Please login before sending messages.');
      return;
    }
    try {
      const response = await fetch(`${apiBaseUrl}/messages/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          selectedThreadId
            ? { threadId: selectedThreadId, text: messageText.trim() }
            : { recipientId: currentUser._id, text: messageText.trim() },
        ),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
        return;
      }
      if (!response.ok) throw new Error(data.message || 'Unable to send message.');
      setThreads((prev) => {
        const exists = prev.some((thread) => thread._id === data.thread._id);
        if (!exists) return [data.thread, ...prev];
        return prev.map((thread) => (thread._id === data.thread._id ? data.thread : thread));
      });
      setSelectedThreadId(data.thread._id);
      setMessageText('');
    } catch (err) {
      setError(err.message);
    }
  };

  const leaveGroup = async () => {
    if (!selectedThread || !['event', 'community'].includes(selectedThread.type)) return;
    const token = localStorage.getItem('token');
    setLeavingThreadId(selectedThread._id);
    setError('');
    try {
      if (token) {
        const response = await fetch(`${apiBaseUrl}/messages/threads/${selectedThread._id}/leave`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Unable to exit group.');
      } else {
        saveEventThreads(getEventThreads().filter((thread) => thread._id !== selectedThread._id));
      }
      setThreads((prev) => {
        const next = prev.filter((thread) => thread._id !== selectedThread._id);
        setSelectedThreadId(next[0]?._id || '');
        return next;
      });
      window.dispatchEvent(new Event('meetmingle:notifications'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLeavingThreadId('');
    }
  };

  return (
    <div className="flex h-[calc(100vh-70px)] bg-gradient-to-br from-purple-200 via-violet-100 to-fuchsia-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 w-full">
      {/* Left Sidebar - Chat List */}
      <div className="w-[350px] border-r border-purple-100 dark:border-gray-800 flex flex-col bg-white/90 dark:bg-gray-900 flex-shrink-0">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Messages</h2>
          <div className="mb-4">
            <StatsRow className="sm:grid-cols-1" />
          </div>
          <div className="relative">
            <input 
              type="text" 
              placeholder="Search conversations..." 
              className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-transparent rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple dark:text-white"
            />
            <Search className="absolute left-3 top-3 text-gray-400" size={16} />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {threads.map((thread) => {
            const isGroup = thread.type === 'event' || thread.type === 'community';
            const other = isGroup
              ? { name: thread.name, image: '' }
              : thread.participants.find((p) => p._id !== currentUser._id);
            const lastMessage = thread.messages?.[thread.messages.length - 1];
            return (
              <div
                key={thread._id}
                onClick={() => setSelectedThreadId(thread._id)}
                className={`p-4 border-b border-gray-50 dark:border-gray-800 cursor-pointer flex items-center gap-3 ${
                  selectedThreadId === thread._id
                    ? 'border-l-4 border-brand-purple bg-purple-50/50 dark:bg-gray-800/50'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <div className="relative">
                  {isGroup ? (
                    <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/40 text-brand-purple flex items-center justify-center">
                      <Users size={22} />
                    </div>
                  ) : (
                    <img src={other?.image || 'https://i.pravatar.cc/150?u=default'} alt="avatar" className="w-12 h-12 rounded-full" />
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="flex justify-between items-baseline mb-1">
                    <h4 className="font-semibold text-gray-900 dark:text-white truncate">{other?.name || 'Conversation'}</h4>
                    <span className="text-xs text-gray-500">{lastMessage ? new Date(lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                  </div>
                  <p className="text-sm text-gray-500 truncate">{lastMessage?.text || 'No messages yet'}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Side - Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white/80 dark:bg-gray-900 h-full">
        {/* Chat Header */}
        <div className="h-16 px-6 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 flex-shrink-0">
          {selectedThread?.type === 'event' || selectedThread?.type === 'community' ? (
            <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/40 text-brand-purple flex items-center justify-center">
              <Users size={20} />
            </div>
          ) : (
            <img src={selectedOtherUser?.image || 'https://i.pravatar.cc/150?u=default'} alt="avatar" className="w-10 h-10 rounded-full" />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-gray-900 dark:text-white">{selectedOtherUser?.name || 'Select a conversation'}</h3>
            <p className="text-xs text-green-500 font-medium">
              {selectedThread?.type === 'event' || selectedThread?.type === 'community'
                ? `${selectedThread.participants?.length || 0} group members`
                : 'Active now'}
            </p>
          </div>
          {selectedThread?.type === 'event' || selectedThread?.type === 'community' ? (
            <button
              onClick={leaveGroup}
              disabled={leavingThreadId === selectedThread._id}
              className="ml-auto inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-600 text-sm font-semibold hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50 disabled:opacity-60"
            >
              <LogOut size={16} /> {leavingThreadId === selectedThread._id ? 'Exiting...' : 'Exit Group'}
            </button>
          ) : null}
        </div>

        {/* Chat Messages */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {selectedThread?.messages?.map((message, idx) => {
            const mine = !message.isBot && (message.sender?._id || message.sender) === currentUser._id;
            const isGroup = selectedThread?.type === 'event' || selectedThread?.type === 'community';
            return (
              <div key={`${message._id || idx}`} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div>
                  {!mine && isGroup ? (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{message.sender?.name || 'Member'}</p>
                  ) : null}
                  <div className={`${mine ? 'bg-brand-purple text-white rounded-tr-sm' : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tl-sm'} p-4 rounded-2xl max-w-lg text-[15px]`}>
                    {message.text}
                  </div>
                  <p className={`text-xs text-gray-400 mt-1 ${mine ? 'text-right' : 'text-left'}`}>
                    {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white/90 dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-2 max-w-4xl mx-auto">
            <input 
              type="text" 
              placeholder="Type your message..." 
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              className="flex-1 bg-gray-50 dark:bg-gray-800 border border-transparent py-3.5 px-4 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple dark:text-white"
            />
            <button disabled={!currentUser?._id} onClick={sendMessage} className={`w-12 h-12 rounded-xl flex items-center justify-center text-white transition-colors flex-shrink-0 ${currentUser?._id ? 'bg-brand-purple hover:bg-purple-700' : 'bg-gray-400 cursor-not-allowed'}`}>
              <Send size={20} className="ml-1" />
            </button>
          </div>
          {!selectedThreadId && (
            <p className="text-xs text-gray-500 mt-2">
              No conversation selected yet. Send a message to start your personal thread.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
