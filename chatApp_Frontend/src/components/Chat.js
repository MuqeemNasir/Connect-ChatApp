import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import MessageList from "./MessageList";
import "./chat.css";

const socket = io("http://localhost:5001");

export const Chat = ({ user }) => {
  const [users, setUsers] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [typingUser, setTypingUser] = useState("")

  const typingTimeoutRef = useRef(null)

  useEffect(() => {
    // Fetch all users excluding the current user
    const fetchUsers = async () => {
      try {
        const { data } = await axios.get("http://localhost:5001/users", {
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
      }
    });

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
      socket.off("display_typing");
      socket.off("hide_typing");
    };
  }, [currentChat, user.username]);

  const fetchMessages = async (receiver) => {
    try {
      const { data } = await axios.get("http://localhost:5001/messages", {
        params: { sender: user.username, receiver },
      });
      setMessages(data);
      setCurrentChat(receiver);
      setTypingUser("")
    } catch (error) {
      console.error("Error fetching messages", error);
    }
  };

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
    };
    socket.emit("send_message", messageData);
    setMessages((prev) => [...prev, messageData]);
    setCurrentMessage("");

    if(typingTimeoutRef.current){
      clearTimeout(typingTimeoutRef.current)
    }

    socket.emit("stop_typing", { sender: user.username, receiver: currentChat })
  };

  return (
    <div className="chat-container">
      <h2>Welcome, {user.username}</h2>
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
          <div className="message-field">
            <input
              type="text"
              placeholder="Type a message..."
              value={currentMessage}
              style={{ minWidth: "400px" }}
              onChange={handleTyping}
            />
            <button className="btn-prime" onClick={sendMessage}>
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
