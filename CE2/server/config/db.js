const dns = require("dns");
const net = require("net");
const mongoose = require("mongoose");

function isValidDnsServerEntry(entry) {
  const bracketed = /^\[([^\]]+)\](?::(\d+))?$/.exec(entry);
  if (bracketed) {
    const port = bracketed[2] ? Number(bracketed[2]) : null;
    return (
      net.isIPv6(bracketed[1]) &&
      (port === null || (port >= 1 && port <= 65535))
    );
  }

  if (net.isIP(entry) !== 0) return true;

  const ipv4Port = /^([^:]+):(\d+)$/.exec(entry);
  if (ipv4Port) {
    const port = Number(ipv4Port[2]);
    return net.isIPv4(ipv4Port[1]) && port >= 1 && port <= 65535;
  }

  return false;
}

/**
 * Optionally configure custom DNS servers for mongodb+srv:// lookups when
 * MONGODB_DNS_SERVERS is explicitly provided (comma-separated IPs).
 */
function configureMongoDns(mongoUri) {
  const rawServers = process.env.MONGODB_DNS_SERVERS;
  if (rawServers === undefined) return;

  const trimmedRaw = rawServers.trim();
  if (!trimmedRaw) {
    console.warn(
      "⚠ MONGODB_DNS_SERVERS is set but empty; keeping system default DNS servers."
    );
    return;
  }

  if (!mongoUri.startsWith("mongodb+srv://")) {
    return;
  }

  const servers = trimmedRaw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (servers.length === 0) {
    console.warn(
      "⚠ MONGODB_DNS_SERVERS contains no valid entries; keeping system default DNS servers."
    );
    return;
  }

  const invalidEntries = servers.filter((entry) => !isValidDnsServerEntry(entry));
  if (invalidEntries.length > 0) {
    console.error(
      `⚠ Invalid MONGODB_DNS_SERVERS entry (${invalidEntries.join(", ")}); expected comma-separated IPv4/IPv6 addresses. Keeping system default DNS servers.`
    );
    return;
  }

  try {
    dns.setServers(servers);
    console.log(
      `✓ Configured custom DNS servers for MongoDB SRV lookup (${servers.join(", ")}).`
    );
  } catch (dnsError) {
    console.error("⚠ Failed to apply MONGODB_DNS_SERVERS:", dnsError.message);
  }
}

/**
 * Connect Mongoose to MongoDB Atlas using environment configuration.
 */
async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.includes("YOUR_DB_USER")) {
    console.warn(
      "⚠ MONGODB_URI not configured in .env (or contains placeholder). Using offline fallback state for local development."
    );
    return false;
  }

  try {
    console.log("Connecting to MongoDB Atlas...");
    configureMongoDns(mongoUri);
    await mongoose.connect(mongoUri, {
      family: 4,
      serverSelectionTimeoutMS: 10000,
    });
    console.log("✓ Connected to MongoDB Atlas database successfully.");
    return true;
  } catch (dbError) {
    console.error("⚠ MongoDB Atlas connection failed:", dbError.message);
    console.error(
      "Make sure your MONGODB_URI in .env is correct and IP access is allowed in MongoDB Atlas Network Access."
    );
    return false;
  }
}

/**
 * Gracefully close an active Mongoose database connection.
 */
async function closeDB() {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.close();
  }
}

module.exports = {
  connectDB,
  closeDB,
  configureMongoDns,
};
