const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const dns = require("dns");

const connectDB = require("./config/db");
const schedulerRoutes = require("./routes/scheduler.routes");

// Use Cloudflare and Google DNS
dns.setServers(["1.1.1.1", "8.8.8.8"]);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 18080;

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL,
  })
);

app.use(express.json());

// Health Check Route
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "CPU Scheduler API is live 🚀",
  });
});

// API Routes
app.use("/api", schedulerRoutes);

// Connect Database & Start Server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
  });
});