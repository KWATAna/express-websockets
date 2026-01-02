import express from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import { connectionManager } from "./connection-manager.js";

const app = express();
const server = createServer(app);

app.use(express.static("public"));

const PORT = process.env.PORT || 3000;

const wss = new WebSocketServer({
  server,
  clientTracking: true,
});

wss.on("connection", function connection(ws, request) {
  const clientIP = request.socket.remoteAddress;
  console.log(`New client connected from ${clientIP}`);

  ws.send("Welcome to the WebSocket server!");

  connectionManager.addClient(ws);
  ws.send(
    `Welcome! There are ${connectionManager.getClientCount()} clients connected.`
  );

  connectionManager.broadcast(`A new user joined the chat!`, ws);

  ws.on("message", function message(data) {
    try {
      const messageText = data.toString();
      console.log("Received:", messageText);
      ws.send(`Me: ${messageText}`, ws);
      connectionManager.broadcast(`User says: ${messageText}`, ws);
    } catch (error) {
      console.error("Error processing message:", error);
    }
  });

  ws.on("close", function close(code, reason) {
    connectionManager.removeClient(ws);
    connectionManager.broadcast(`A user left the chat.`);
  });

  ws.on("error", function error(err) {
    console.error("WebSocket error:", err);
  });

  ws.on("pong", function heartbeat() {
    ws.isAlive = true;
  });

  ws.isAlive = true;
});

const interval = setInterval(function ping() {
  wss.clients.forEach(function each(ws) {
    if (ws.isAlive === false) {
      return ws.terminate();
    }

    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

wss.on("close", function close() {
  clearInterval(interval);
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
