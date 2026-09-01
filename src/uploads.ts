import { api } from "./api";

type SignedUpload = { cloudName: string; apiKey: string; folder: string; resourceType: string; type: string; overwrite: boolean; uniqueFilename: boolean; timestamp: number; signature: string; context: Record<string, string> };
export type UploadedImage = { publicId: string; secureUrl: string };

async function uploadImage(uri: string, purpose: "meal" | "report" | "avatar"): Promise<UploadedImage> {
  const signed = await api.post<SignedUpload>("/uploads/cloudinary/signature", { purpose });
  const form = new FormData();
  form.append("file", { uri, type: "image/jpeg", name: `${purpose}-${Date.now()}.jpg` } as any);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("signature", signed.signature);
  form.append("folder", signed.folder);
  form.append("type", signed.type);
  form.append("overwrite", String(signed.overwrite));
  form.append("unique_filename", String(signed.uniqueFilename));
  form.append("context", Object.entries(signed.context || {}).map(([key, value]) => `${key}=${value}`).join("|"));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/${signed.resourceType}/upload`, { method: "POST", body: form, signal: controller.signal });
    const body = await response.json();
    if (!response.ok || !body.public_id || !body.secure_url) throw new Error(body.error?.message || `${purpose} image upload failed`);
    return { publicId: body.public_id, secureUrl: body.secure_url };
  } finally { clearTimeout(timeout); }
}

export const uploadMealPhoto = (uri: string) => uploadImage(uri, "meal");
export const uploadReportPhoto = (uri: string) => uploadImage(uri, "report");
export const uploadAvatarPhoto = (uri: string) => uploadImage(uri, "avatar");
