import mongoose, { Document, Schema } from 'mongoose';

export interface IShare extends Document {
  resourceType: 'file' | 'folder';
  resourceId: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  sharedWith: mongoose.Types.ObjectId;
  permission: 'viewer' | 'editor';
  createdAt: Date;
  updatedAt: Date;
}

const shareSchema = new Schema<IShare>({
  resourceType: { type: String, enum: ['file', 'folder'], required: true },
  resourceId: { type: Schema.Types.ObjectId, required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sharedWith: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  permission: { type: String, enum: ['viewer', 'editor'], required: true }
}, { timestamps: true });

// Prevent duplicate shares for the same resource and user
shareSchema.index({ resourceType: 1, resourceId: 1, sharedWith: 1 }, { unique: true });
shareSchema.index({ sharedWith: 1 });
shareSchema.index({ owner: 1 });

export const Share = mongoose.model<IShare>('Share', shareSchema);
