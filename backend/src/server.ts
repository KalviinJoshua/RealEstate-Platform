import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Security middleware
app.use(helmet());

// Allow requests from React frontend
app.use(
    cors({
        origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    })
);

// Parse JSON requests
app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "RealEstate API is running successfully",
        timestamp: new Date().toISOString(),
    });
});

// Start Express server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});