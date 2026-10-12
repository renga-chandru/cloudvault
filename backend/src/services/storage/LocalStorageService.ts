import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { IStorageService, UploadParams, UploadResult } from './storage.types';

export class LocalStorageService implements IStorageService {
  private storageRoot: string;

  constructor() {
    // Determine storage root from environment or fallback to project-relative local uploads directory
    this.storageRoot = process.env.STORAGE_ROOT || path.resolve(process.cwd(), 'uploads');
    
    // Ensure the root storage directory exists
    if (!fs.existsSync(this.storageRoot)) {
      fs.mkdirSync(this.storageRoot, { recursive: true });
    }
  }

  async uploadFile({ userId, originalName, mimeType, buffer }: UploadParams): Promise<UploadResult> {
    const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const uniqueId = uuidv4();
    
    // Generate safe user directory and file name
    const userDir = path.join(this.storageRoot, userId);
    
    // Ensure user directory exists
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    const fileName = `${uniqueId}${ext}`;
    const filePath = path.join(userDir, fileName);
    
    // Relative path to store in database (to avoid absolute path issues across environments)
    const storagePath = path.posix.join(userId, fileName);

    await fs.promises.writeFile(filePath, buffer);

    return {
      storagePath,
      size: buffer.length
    };
  }

  async deleteFile(storagePath: string): Promise<void> {
    if (!storagePath) return;
    // Sanitize storage path to prevent path traversal
    const safePath = path.normalize(storagePath).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = path.join(this.storageRoot, safePath);
    
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }

  async getFileStream(storagePath: string): Promise<NodeJS.ReadableStream> {
    // Sanitize storage path to prevent path traversal
    const safePath = path.normalize(storagePath).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = path.join(this.storageRoot, safePath);

    if (!fs.existsSync(filePath)) {
      throw new Error('File not found in local storage');
    }

    return fs.createReadStream(filePath);
  }
}

export const storageService = new LocalStorageService();
