import mongoose, { Document, Schema } from 'mongoose';

export interface IFile extends Document {
  name: string;
  owner: mongoose.Types.ObjectId;
  folder: mongoose.Types.ObjectId | null;
  size: number;
  mimeType: string;
  storagePath: string;
  isFavorite: boolean;
  isTrashed: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const fileSchema = new Schema<IFile>({
  name: { type: String, required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  folder: { type: Schema.Types.ObjectId, ref: 'Folder', default: null },
  size: { type: Number, required: true },
  mimeType: { type: String, required: true },
  storagePath: { type: String, required: true, select: false }, // Hidden from frontend
  isFavorite: { type: Boolean, default: false },
  isTrashed: { type: Boolean, default: false },
  deletedAt: { type: Date }
}, { timestamps: true });

fileSchema.index({ owner: 1 });
fileSchema.index({ owner: 1, folder: 1 });
fileSchema.index({ owner: 1, isTrashed: 1 });

export const File = mongoose.model<IFile>('File', fileSchema);
