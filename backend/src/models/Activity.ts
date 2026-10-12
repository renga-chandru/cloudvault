import mongoose, { Document, Schema } from 'mongoose';

export interface IActivity extends Document {
  user: mongoose.Types.ObjectId;
  type: string;
  file?: mongoose.Types.ObjectId;
  folder?: mongoose.Types.ObjectId;
  metadata?: any;
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true },
  file: { type: Schema.Types.ObjectId, ref: 'File' },
  folder: { type: Schema.Types.ObjectId, ref: 'Folder' },
  metadata: { type: Schema.Types.Mixed },
}, { timestamps: { createdAt: true, updatedAt: false } });

activitySchema.index({ user: 1, createdAt: -1 });

export const Activity = mongoose.model<IActivity>('Activity', activitySchema);
