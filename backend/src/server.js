"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const helmet_1 = __importDefault(require("helmet"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = Number(process.env.PORT) || 5000;
// Security middleware
app.use((0, helmet_1.default)());
// Allow requests from React frontend
app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
}));
// Parse JSON requests
app.use(express_1.default.json());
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
//# sourceMappingURL=server.js.map