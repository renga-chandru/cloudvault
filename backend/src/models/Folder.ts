import mongoose, { Document, Schema } from 'mongoose';

export interface IFolder extends Document {
  name: string;
  owner: mongoose.Types.ObjectId;
  parentFolder: mongoose.Types.ObjectId | null;
  isTrashed: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const folderSchema = new Schema<IFolder>({
  name: { type: String, required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  parentFolder: { type: Schema.Types.ObjectId, ref: 'Folder', default: null },
  isTrashed: { type: Boolean, default: false },
  deletedAt: { type: Date }
}, { timestamps: true });

folderSchema.index({ owner: 1, parentFolder: 1 });
folderSchema.index({ owner: 1, isTrashed: 1 });

export const Folder = mongoose.model<IFolder>('Folder', folderSchema);
