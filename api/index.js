const { createApp, connectDB } = require('../src/app');

const app = createApp();

module.exports = async (req, res) => {
  try {
    await connectDB(process.env.MONGODB_URI);
  } catch (err) {
    console.error('DB connect error:', err.message);
    res.status(500).json({ error: 'Database connection failed' });
    return;
  }
  return app(req, res);
};
