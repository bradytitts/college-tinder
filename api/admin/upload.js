// POST /api/admin/upload: lets the admin page upload a video straight from
// the browser to Vercel Blob storage (videos are too big to pass through a
// function). Instagram then downloads the video from its public Blob link.
// Needs a Blob store connected in Vercel (that adds BLOB_READ_WRITE_TOKEN).
import { handleUpload } from '@vercel/blob/client';
import { readJson, send } from '../_stripe.js';
import { isAdmin } from '../_admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return send(res, 503, { error: 'Connect a Blob store in Vercel → Storage first' });
  const body = await readJson(req);
  // Asking for an upload token needs the admin cookie. Vercel's own
  // "upload finished" callback is checked by handleUpload's signature check.
  if (body?.type === 'blob.generate-client-token' && !isAdmin(req)) return send(res, 401, { error: 'Log in as admin first' });
  try {
    const out = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^ads\/[\w.-]+\.(mp4|mov)$/i.test(pathname)) throw new Error('Upload an .mp4 or .mov video');
        return {
          allowedContentTypes: ['video/mp4', 'video/quicktime'],
          maximumSizeInBytes: 300 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return send(res, 200, out);
  } catch (e) {
    return send(res, 400, { error: e instanceof Error ? e.message : 'Upload failed' });
  }
}
