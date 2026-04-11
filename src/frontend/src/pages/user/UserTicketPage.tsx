import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';

interface SignatureResponse {
  cloud_name: string;
  api_key: string;
  folder: string;
  timestamp: number;
  signature: string;
}

export function UserTicketPage() {
  const { session, signOut } = useAuth();
  const jwtToken = session?.access_token || '';
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const uploadToCloudinary = async (): Promise<{ imageUrl: string; publicId: string } | null> => {
    if (!file) return null;

    const signatureRes = await fetch(`${baseUrl}/community/cloudinary-signature`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ folder: 'tickets' }),
    });

    if (!signatureRes.ok) {
      throw new Error('Image signature generation failed. Ask admin to configure Cloudinary env vars.');
    }

    const signature = (await signatureRes.json()) as SignatureResponse;
    const form = new FormData();
    form.append('file', file);
    form.append('api_key', signature.api_key);
    form.append('timestamp', String(signature.timestamp));
    form.append('folder', signature.folder);
    form.append('signature', signature.signature);

    const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloud_name}/image/upload`, {
      method: 'POST',
      body: form,
    });

    if (!uploadRes.ok) {
      throw new Error('Cloudinary upload failed');
    }

    const uploadData = await uploadRes.json();
    return {
      imageUrl: uploadData.secure_url,
      publicId: uploadData.public_id,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    try {
      const uploaded = await uploadToCloudinary();

      const payload = {
        title,
        description,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        image_url: uploaded?.imageUrl ?? null,
        image_public_id: uploaded?.publicId ?? null,
      };

      const res = await fetch(`${baseUrl}/community/tickets`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${jwtToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Ticket creation failed');
      }

      setTitle('');
      setDescription('');
      setLatitude('');
      setLongitude('');
      setFile(null);
      setMessage(`Ticket submitted. Moderation: ${data.moderation_label} (${(data.moderation_confidence || 0).toFixed(1)}%)`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white font-black text-xl">PG</div>
            <div>
              <h1 className="text-xl font-bold text-white">Generate Ticket</h1>
              <p className="text-xs text-slate-400">Share local observations for company ground validation</p>
            </div>
          </div>

          <nav className="flex items-center gap-2">
            <Link className="px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-indigo-500/50" to="/user/home">Home</Link>
            <Link className="px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-indigo-500/50" to="/user/map">Map</Link>
            <Link className="px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-indigo-500/50" to="/user/tickets">Tickets</Link>
            <button onClick={() => signOut()} className="ml-2 px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-red-500/50 flex items-center gap-2">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6">
        <form onSubmit={handleSubmit} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Ticket title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-1">Details for LLM analysis</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full h-36 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
              placeholder="Describe what you observed near this area."
            />
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Latitude (optional)</label>
              <input
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Longitude (optional)</label>
              <input
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-1">Optional image upload</label>
            <label className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-600 rounded-xl cursor-pointer hover:border-indigo-500/60 text-sm text-slate-300">
              <Upload className="w-4 h-4" />
              {file ? file.name : 'Choose image'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold disabled:opacity-50"
          >
            {submitting ? 'Submitting ticket...' : 'Submit ticket'}
          </button>

          {message && <p className="text-sm text-slate-300">{message}</p>}
        </form>
      </main>
    </div>
  );
}
