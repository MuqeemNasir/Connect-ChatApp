import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import MessageList from "./MessageList";
import EmojiPicker from 'emoji-picker-react'
import "./chat.css";

const BACKEND_URL = process.env.NODE_ENV === "production" 
  ? "https://connect-chatapp-backend.onrender.com" 
  : "http://localhost:5001";
const socket = io(BACKEND_URL);

export const Chat = ({ user }) => {
  const [users, setUsers] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [typingUser, setTypingUser] = useState("")
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  const typingTimeoutRef = useRef(null)

  useEffect(() => {
    // Fetch all users excluding the current user
    const fetchUsers = async () => {
      try {
        const { data } = await axios.get(`${BACKEND_URL}/users`, {
          params: { currentUser: user.username },
        });
        setUsers(data);
      } catch (error) {
        console.error("Error fetching users", error);
      }
    };

    fetchUsers();

    // Listen for incoming messages
    socket.on("receive_message", (data) => {
      if (data.sender === currentChat || data.receiver === currentChat) {
        setMessages((prev) => [...prev, data]);

        if (data.sender === currentChat) {
          socket.emit("mark_read", { sender: data.sender, receiver: user.username })
        }
      }
    });

    socket.on("message_read", (data) => {
      setMessages((prev) => 
        prev.map((msg) => 
          msg.sender === data.sender && msg.receiver === data.receiver 
            ? { ...msg, status: "read" } 
            : msg
        )
      )
    })

    socket.on("display_typing", (data) => {
      if (data.sender === currentChat && data.receiver === user.username) {
        setTypingUser(data.sender)
      }
    })

    socket.on("hide_typing", (data) => {
      if (data.sender === currentChat && data.receiver === user.username) {
        setTypingUser("")
      }
    })

    return () => {
      socket.off("receive_message");
      socket.off("message_read");
      socket.off("display_typing");
      socket.off("hide_typing");
    };
  }, [currentChat, user.username]);

  const fetchMessages = async (receiver) => {
    try {
      const { data } = await axios.get(`${BACKEND_URL}/messages`, {
        params: { sender: user.username, receiver },
      });
      setMessages(data);
      setCurrentChat(receiver);
      setTypingUser("")
      socket.emit("mark_read", {sender: receiver, receiver: user.username})
    } catch (error) {
      console.error("Error fetching messages", error);
    }
  };

  const handleEmojiClick = (emojiObject) => {
    setCurrentMessage((prev) => prev + emojiObject.emoji)

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    socket.emit("typing", { sender: user.username, receiver: currentChat })

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop_typing", { sender: user.username, receiver: currentChat })
    }, 1500)
  }

  const handleTyping = (e) => {
    setCurrentMessage(e.target.value)

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    if (e.target.value.trim() === "") {
      socket.emit("stop_typing", { sender: user.username, receiver: currentChat })
      return
    }

    socket.emit("typing", { sender: user.username, receiver: currentChat })

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop_typing", { sender: user.username, receiver: currentChat })
    }, 1500)
  }

  const sendMessage = () => {
    if (!currentMessage.trim()) return

    const messageData = {
      sender: user.username,
      receiver: currentChat,
      message: currentMessage,
      createdAt: new Date().toISOString(),
      status: 'sent',
    };
    socket.emit("send_message", messageData);
    setMessages((prev) => [...prev, messageData]);
    setCurrentMessage("");

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    socket.emit("stop_typing", { sender: user.username, receiver: currentChat })
  };

  return (
    <div className="chat-container">
      <h2>Welcome, {user.username}</h2>

      <div className="chat-content-wrapper">

        <div className="chat-list">
          <h3>Chats</h3>
          {users.map((u) => (
            <div
              key={u._id}
              className={`chat-user ${currentChat === u.username ? "active" : ""
                }`}
              onClick={() => fetchMessages(u.username)}
            >
              {u.username}
            </div>
          ))}
        </div>
        {currentChat && (
          <div className="chat-window">
            <h5>You are chatting with {currentChat}</h5>
            <MessageList messages={messages} user={user} />

            {/* Typing Indicator UI */}
            <div className="typing-indicator">
              {typingUser ? `typing...` : <>&nbsp;</>}
            </div>
            <div className="message-field" style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%', marginTop: '5px' }}>
              {showEmojiPicker && (
                <div style={{ position: 'absolute', bottom: '60px', left: '0', zIndex: 1000 }}>
                  <EmojiPicker onEmojiClick={handleEmojiClick} />
                </div>
              )}
              <button className="btn-prime" style={{ marginRight: '10px', padding: '5px 10px', fontSize: '1.2rem', cursor: 'pointer', border: 'none', background: 'none' }} onClick={() => setShowEmojiPicker((prev) => !prev)}>
                😀
              </button>
              <input
                type="text"
                placeholder="Type a message..."
                value={currentMessage}
                style={{ flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
                onChange={handleTyping}
              />
              <button className="btn-prime" onClick={sendMessage} style={{ marginLeft: '10px', padding: '10px 20px' }}>
                Send
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
