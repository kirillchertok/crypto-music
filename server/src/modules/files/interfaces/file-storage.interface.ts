export interface UploadedFile {
  name: string;
  data: Buffer;
  mimetype: string;
}

export interface FileMetadata {
  path: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface IFileStorage {
  save(file: UploadedFile, destination: string): Promise<string>;
  delete(filePath: string): Promise<void>;
  exists(filePath: string): Promise<boolean>;
  findOrphaned(uploadsPath: string, dbFilePaths: string[]): Promise<string[]>;
}
