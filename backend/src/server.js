const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

const app = require("./app");
const pool = require("../database/databasePG");
const { getJwtSecret } = require("./middleware/auth");

const PORT = process.env.BACKEND_PORT || 5000;
const HOST = process.env.BACKEND_HOST || "127.0.0.1";

async function startServer() {
  try {
    getJwtSecret();
    await pool.query("SELECT 1");
    console.log("Connected to PostgreSQL");

    app.listen(PORT, HOST, () => {
      console.log(`Server running at http://${HOST}:${PORT}`);
    });
  } catch (error) {
    console.error("Could not connect to PostgreSQL:", error.message);
    process.exitCode = 1;
    await pool.end();
  }
}

startServer();
