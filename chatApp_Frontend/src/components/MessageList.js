import React from "react";

const MessageList = ({ messages, user }) => {
  const formatTime = (timestamp) => {
    if (!timestamp) return ""
    const date = new Date(timestamp)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="message-list">
      {messages.map((msg, index) => (
        <div
          key={index}
          className={`message ${msg.sender === user.username ? "sent" : "received"
            }`}
        >
          <div className="message-content">
            <strong>{msg.sender}: </strong>
            {msg.message}
          </div>
          <div className="message-timestamp">
            {formatTime(msg.createdAt)}
          </div>
        </div>
      ))}
    </div>
  );
};

export default MessageList;
