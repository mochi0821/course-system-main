const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const app = express();
const PORT = Number.parseInt(process.env.PORT, 10) || 3000;

app.use(helmet());
app.use(express.json({ limit: '1mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

const mongoURI = process.env.MONGODB_URI;
if (mongoURI) {
  mongoose
    .connect(mongoURI)
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error('MongoDB connection failed:', err.message));
}

const orderSchema = new mongoose.Schema({
  customerName: String,
  courseName: String,
  orderDate: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', orderSchema);

app.get('/', (_req, res) => {
  res.send('Course System API running');
});

app.post('/api/orders', async (req, res) => {
  try {
    const newOrder = new Order({
      customerName: String(req.body?.name || '').trim(),
      courseName: String(req.body?.course || '').trim()
    });
    await newOrder.save();
    res.status(201).json({ message: 'Order saved', order: newOrder });
  } catch {
    res.status(500).json({ message: 'Failed to save order' });
  }
});

app.get('/api/orders', async (_req, res) => {
  try {
    const orders = await Order.find();
    res.json(orders);
  } catch {
    res.status(500).json({ message: 'Failed to load orders' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
