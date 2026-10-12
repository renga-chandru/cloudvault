import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import authRoutes from './routes/authRoutes';
import folderRoutes from './routes/folderRoutes';
import fileRoutes from './routes/fileRoutes';
import activityRoutes from './routes/activityRoutes';
import storageRoutes from './routes/storageRoutes';
import searchRoutes from './routes/searchRoutes';
import trashRoutes from './routes/trashRoutes';
import shareRoutes from './routes/shareRoutes';
import analyticsRoutes from './routes/analyticsRoutes';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Connect to database
connectDB();

app.use(cors({
  exposedHeaders: ['Content-Length', 'Content-Disposition']
}));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/folders', folderRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/trash', trashRoutes);
app.use('/api/shares', shareRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'CloudVault API' });
});

app.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
});
