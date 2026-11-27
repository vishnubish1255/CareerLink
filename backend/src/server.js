require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./app");
const connectToDatabase = require("./config/database");

const port = Number(process.env.PORT) || 8080;

async function startServer() {
  
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }

  // Start accepting requests only after MongoDB is ready.
  await connectToDatabase();
  const server = app.listen(port, () => {
    console.log(`CareerLink API listening at http://localhost:${port}`);
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    });
  }
}

startServer().catch((error) => {
  console.error("Could not start the CareerLink API:", error.message);
  process.exitCode = 1;
});
