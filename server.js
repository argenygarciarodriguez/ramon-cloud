const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const jwt = require("jsonwebtoken");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "secreto-super-seguro-cambia-lo";

app.use(express.json());

// 🗄️ Memoria simple en la nube (se reinicia si se apaga)
const userMemory = new Map();

// 🔐 Login súper fácil
app.post("/auth/login", (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Falta email" });
  
  const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "30d" });
  userMemory.set(email, { memories: [], context: {} });
  
  console.log(`🔑 ${email} se conectó`);
  res.json({ ok: true, token, email });
});

// 💾 Guardar memoria
app.post("/sync/push", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Sin token" });
  
  try {
    const user = jwt.verify(token, JWT_SECRET);
    const { memories = [], context = {} } = req.body;
    
    if (!userMemory.has(user.email)) {
      userMemory.set(user.email, { memories: [], context: {} });
    }
    
    const userData = userMemory.get(user.email);
    if (memories.length) userData.memories.push(...memories);
    userData.context = { ...userData.context, ...context, lastSync: Date.now() };
    
    console.log(`💾 ${user.email} sincronizó ${memories.length} recuerdos`);
    res.json({ ok: true, synced: memories.length });
  } catch {
    res.status(401).json({ error: "Token inválido" });
  }
});

// 📥 Obtener memoria
app.get("/sync/pull", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Sin token" });
  
  try {
    const user = jwt.verify(token, JWT_SECRET);
    const data = userMemory.get(user.email) || { memories: [], context: {} };
    res.json({ ok: true, memories: data.memories.slice(-50), context: data.context });
  } catch {
    res.status(401).json({ error: "Token inválido" });
  }
});

// 🧠 Procesar en la nube (eco inteligente)
app.post("/brain/process", (req, res) => {
  const { input } = req.body;
  const response = `☁️ RAMÓN Cloud dice: "${input?.slice(0, 100)}..."`;
  res.json({ ok: true, response, source: "cloud" });
});

// 📡 WebSocket para tiempo real
wss.on("connection", (ws) => {
  console.log("🔌 Nuevo dispositivo conectado");
  
  ws.on("message", (msg) => {
    try {
      const data = JSON.parse(msg);
      if (data.type === "ping") ws.send(JSON.stringify({ type: "pong" }));
    } catch (e) {
      console.error("Error WS:", e);
    }
  });
});

server.listen(PORT, () => {
  console.log(`🌐 RAMÓN Cloud corriendo en puerto ${PORT}`);
  console.log(`🔗 URL: http://localhost:${PORT}`);
});