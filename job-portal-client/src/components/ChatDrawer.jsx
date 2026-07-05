import React, { useState, useEffect, useRef, useCallback } from "react";
import { FiX, FiSend } from "react-icons/fi";
import { getApiUrl } from "../utils/api";

const ChatDrawer = ({ isOpen, onClose, applicationId, senderEmail, senderName, chatTitle }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = useCallback(() => {
    if (!applicationId) return;
    fetch(getApiUrl(`/messages/${applicationId}`))
      .then((res) => res.json())
      .then((data) => {
        setMessages(data);
      })
      .catch((err) => console.error("Error fetching messages:", err));
  }, [applicationId]);

  useEffect(() => {
    if (isOpen && applicationId) {
      setLoading(true);
      fetchMessages();
      setLoading(false);

      // Simple polling every 3 seconds for live message update
      const interval = setInterval(() => {
        fetchMessages();
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [isOpen, applicationId, fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const messageData = {
      applicationId,
      senderEmail,
      senderName,
      messageText: newMessage.trim(),
    };

    fetch(getApiUrl("/messages"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(messageData),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.insertedId) {
          setNewMessage("");
          // Refetch messages immediately
          fetchMessages();
        }
      })
      .catch((err) => console.error("Error sending message:", err));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[450px] bg-white shadow-2xl z-50 flex flex-col border-l border-slate-100 animate-slide-in">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-blue to-[#4d86eb] text-white flex justify-between items-center">
        <div>
          <h3 className="font-bold text-lg">{chatTitle || "Application Chat"}</h3>
          <p className="text-xs text-white/80">Connecting Candidate & Recruiter</p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors"
        >
          <FiX size={20} />
        </button>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-3">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <p className="text-sm text-gray-500">Loading chat...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-full text-center p-6">
            <div className="w-12 h-12 rounded-full bg-blue/5 flex items-center justify-center text-blue text-lg mb-2">
              💬
            </div>
            <p className="text-sm font-semibold text-gray-600">No messages yet</p>
            <p className="text-xs text-gray-400 mt-1">Start the conversation by sending a message below.</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.senderEmail === senderEmail;
            return (
              <div
                key={msg._id || index}
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                <span className="text-[10px] text-gray-400 mb-0.5 px-1">
                  {msg.senderName} • {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just now"}
                </span>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm leading-relaxed ${
                    isMe
                      ? "bg-blue text-white rounded-tr-none"
                      : "bg-white text-gray-800 border border-gray-100 rounded-tl-none"
                  }`}
                >
                  {msg.messageText}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-100 flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 px-4 py-2.5 border border-slate-200 rounded-full focus:ring-2 focus:ring-blue/20 focus:border-blue outline-none transition-all text-sm placeholder:text-gray-400"
        />
        <button
          type="submit"
          className="bg-blue hover:bg-blue/90 text-white p-2.5 rounded-full shadow-md shadow-blue/10 hover:shadow-blue/20 active:scale-95 transition-all"
        >
          <FiSend size={18} />
        </button>
      </form>
    </div>
  );
};

export default ChatDrawer;
