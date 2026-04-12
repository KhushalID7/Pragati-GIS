import { useState } from 'react';
import type { FormEvent } from 'react';
import { Upload, Ticket, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { UserShell } from '../../components/UserShell.tsx';
import { motion, AnimatePresence } from 'framer-motion';

interface SignatureResponse {
  cloud_name: string;
  api_key: string;
  folder: string;
  timestamp: number;
  signature: string;
}

export function UserTicketPage() {
  const { session } = useAuth();
  const jwtToken = session?.access_token || '';
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // ... (uploadToCloudinary logic remains the same) ...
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
      throw new Error('Image synchronization failed. Environmental variables missing.');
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
      throw new Error('Node transmission failure during upload');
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
    setSuccess(false);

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
        throw new Error(data.detail || 'Protocol violation: Ticket creation failed');
      }

      setSuccess(true);
      setTitle('');
      setDescription('');
      setLatitude('');
      setLongitude('');
      setFile(null);
      setMessage(`Intelligence unit deployed. Moderation status: ${data.moderation_label}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unexpected system error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UserShell>
      <div className="max-w-4xl mx-auto space-y-12 py-12">
        {/* Page Header */}
        <section className="text-center space-y-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-16 h-16 bg-[#4ade80]/10 rounded-3xl flex items-center justify-center text-[#4ade80] mx-auto mb-6 shadow-glow"
          >
            <Ticket size={32} strokeWidth={2.5} />
          </motion.div>
          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">
            Generate <span className="text-[#4ade80]">Ticket</span>
          </h2>
          <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-xs">
            Ground Truth Operations · Environmental Intelligence
          </p>
        </section>

        {/* Success/Error Message */}
        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`p-6 rounded-[2rem] border flex items-center gap-4 ${success ? 'bg-[#4ade80]/10 border-[#4ade80]/30 text-[#4ade80]' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}
            >
              {success ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
              <p className="text-sm font-black uppercase tracking-widest">{message}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-12 space-y-8 shadow-2xl relative overflow-hidden">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-2">Node Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="e.g. Broken Charging Station, New Retail Area"
                  className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-[#4ade80]/40 focus:bg-white/10 transition-all shadow-inner"
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-2">Observation Details</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full h-48 bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-[#4ade80]/40 focus:bg-white/10 transition-all resize-none shadow-inner"
                  placeholder="Describe your observation for neural analysis..."
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-2">Latitude</label>
                  <input
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="23.0225"
                    className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-[#4ade80]/40 focus:bg-white/10 transition-all opacity-80"
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-2">Longitude</label>
                  <input
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="72.5714"
                    className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-[#4ade80]/40 focus:bg-white/10 transition-all opacity-80"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-2">Evidence Capture</label>
                <label className="w-full group h-48 flex flex-col items-center justify-center gap-4 bg-white/[0.03] border-2 border-dashed border-white/10 rounded-[2rem] cursor-pointer hover:border-[#4ade80]/40 hover:bg-[#4ade80]/5 transition-all">
                  <div className={`p-4 rounded-2xl transition-all ${file ? 'bg-[#4ade80] text-black' : 'bg-white/5 text-slate-500 group-hover:bg-[#4ade80]/10 group-hover:text-[#4ade80]'}`}>
                    <Upload size={24} strokeWidth={2.5} />
                  </div>
                  <div className="text-center">
                    <p className={`text-xs font-black uppercase tracking-widest ${file ? 'text-white' : 'text-slate-500'}`}>
                      {file ? file.name : 'Upload Observation Image'}
                    </p>
                    <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest mt-1">Direct Sensor Input</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/5">
            <button
              type="submit"
              disabled={submitting}
              className="w-full group relative py-6 rounded-3xl bg-white text-black text-xs font-black uppercase tracking-[0.4em] overflow-hidden transition-all hover:bg-[#4ade80] active:scale-[0.98] shadow-2xl disabled:opacity-50"
            >
              <div className="relative z-10 flex items-center justify-center gap-4">
                {submitting ? 'Transmitting Data...' : (
                  <>
                    Initialize Deployment
                    <Send size={18} className="group-hover:translate-x-2 group-hover:-translate-y-1 transition-transform" />
                  </>
                )}
              </div>
            </button>
          </div>
          
          {/* Decorative background glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#4ade80]/5 blur-[60px] rounded-full pointer-events-none" />
        </form>
      </div>
    </UserShell>
  );
}
