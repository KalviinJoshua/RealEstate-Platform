import dns from "node:dns";
import { isIP } from "node:net";
import mongoose from "mongoose";

const configureDevelopmentDns = (): void => {
  const isDevelopment =
    (process.env.NODE_ENV ?? "development").trim() === "development";
  const rawServers = process.env.MONGODB_DNS_SERVERS?.trim();

  if (!isDevelopment || !rawServers) {
    return;
  }

  const parsedServers = rawServers
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  const validServers = parsedServers.filter((entry) => isIP(entry) !== 0);

  if (validServers.length !== parsedServers.length) {
    console.warn(
      "Ignoring invalid IP entries in MONGODB_DNS_SERVERS."
    );
  }

  if (validServers.length > 0) {
    dns.setServers(validServers);
  }
};

export const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error("MONGODB_URI is missing");
    }

    configureDevelopmentDns();

    const connection = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB connected successfully");
    console.log(`Database: ${connection.connection.name}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  }
};