import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { Activity } from '../models/Activity';

export const getActivity = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const activities = await Activity.find({ user: userId }).sort({ createdAt: -1 }).limit(20);
    res.json(activities);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
