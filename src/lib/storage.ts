import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function uploadProductMedia(file: File): Promise<{ url: string; provider: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, and AVIF images are allowed.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Image exceeds the 8MB maximum upload limit.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  // S3 / Cloudinary integration hooks
  if (process.env.STORAGE_PROVIDER === 'cloudinary' && process.env.CLOUDINARY_CLOUD_NAME) {
    // Configure unsigned or signed upload preset in production
    throw new Error('Configure CLOUDINARY_API_KEY & CLOUDINARY_API_SECRET for direct Cloudinary uploads.');
  }

  // Local fallback writes to /public/uploads
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(path.join(uploadsDir, filename), buffer);

  return { url: `/uploads/${filename}`, provider: 'local' };
}
