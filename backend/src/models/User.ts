import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  avatarInitials: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  avatarInitials: { type: String },
}, { timestamps: true });

// Auto-generate initials before save if not present
userSchema.pre('save', function (this: any) {
  if (this.isModified('name') || !this.avatarInitials) {
    const names = this.name.trim().split(' ');
    let initials = names[0].charAt(0).toUpperCase();
    if (names.length > 1) {
      initials += names[names.length - 1].charAt(0).toUpperCase();
    }
    this.avatarInitials = initials;
  }
});

export const User = mongoose.model<IUser>('User', userSchema);
