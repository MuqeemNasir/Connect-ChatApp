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
          <div className="message-timestamp" style={{display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '5px'}}>
            <span>{formatTime(msg.createdAt)}</span>
            {msg.sender === user.username && (
              <span style={{color: msg.status === 'read' ? '#53bdeb' : '#888', fontWeight: 'bold', fontSize: '0.85rem'}}>
                {msg.status === 'read' ? '✓✓' : '✓'}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default MessageList;
