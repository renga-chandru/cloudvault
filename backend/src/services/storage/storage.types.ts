export interface UploadParams {
  userId: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

export interface UploadResult {
  storagePath: string;
  size: number;
}

export interface IStorageService {
  uploadFile(params: UploadParams): Promise<UploadResult>;
  deleteFile(storagePath: string): Promise<void>;
  getFileStream(storagePath: string): Promise<NodeJS.ReadableStream>;
}
