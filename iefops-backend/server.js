require("dotenv").config();

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const connectDB = require("./config/db");
const taskRoutes = require("./routes/task.routes");
const volunteerRoutes = require("./routes/volunteer.routes");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json({ limit: "1mb" }));
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

app.get("/", (req, res) => {
  res.json({
    name: "IEFOps Disaster Relief Backend",
    status: "ok",
    version: "1.0.0",
    endpoints: {
      tasks: "/api/tasks",
      volunteers: "/api/volunteers",
      health: "/api/health"
    }
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

app.use("/api/tasks", taskRoutes);
app.use("/api/volunteers", volunteerRoutes);

app.use(notFound);
app.use(errorHandler);

(async function bootstrap() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`IEFOps backend listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
})();
