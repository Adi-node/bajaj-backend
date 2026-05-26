require('dotenv').config();
const { createApp, connectDB } = require('./app');

const app = createApp();
const port = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
  app.listen(port, () => {
    console.log(`DeskFlow API listening on http://localhost:${port}`);
  });
}

start();
