const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "Missing DATABASE_URL. Copy a Supabase Postgres connection string into the root .env file.",
  );
}

// Use the complete connection string supplied by Supabase. It contains the
// database host, port, user, password, and SSL settings needed by node-postgres.
const pool = new Pool({
  connectionString,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

module.exports = pool;
