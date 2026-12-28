import { useEffect, useState } from 'react';
import { Music, Send } from 'lucide-react';
import { apiFetch } from '../api/client';

interface Song {
  id: string;
  title: string;
  requestedBy: string;
  createdAt: string;
}

export default function Songs() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [title, setTitle] = useState('');
  const [requestedBy, setRequestedBy] = useState('');

  const load = () => apiFetch<Song[]>('/api/songs').then(setSongs).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await apiFetch('/api/songs', {
      method: 'POST',
      body: JSON.stringify({ title: title.trim(), requestedBy: requestedBy.trim() || 'Guest' }),
    });
    setTitle('');
    load();
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4">
      <div className="mx-auto max-w-lg space-y-5">
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Music className="h-5 w-5 text-[#C26D2D]" />
            <h1 className="text-lg font-extrabold">In-Cafe Song Request Queue</h1>
          </div>
          <p className="mt-1 text-xs text-slate-500">Request your favorite track for the cafe speakers!</p>

          <form onSubmit={submit} className="mt-4 space-y-2.5">
            <input
              type="text"
              placeholder="Song Name & Artist"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[#E3E6ED] px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="Your Name or Table (e.g. Table 3)"
              value={requestedBy}
              onChange={(e) => setRequestedBy(e.target.value)}
              className="w-full rounded-xl border border-[#E3E6ED] px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6E56CF] py-2.5 text-xs font-bold text-white"
            >
              <Send className="h-3.5 w-3.5" /> Add to Queue
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold">Up Next</h2>
          <div className="mt-3 divide-y divide-[#E3E6ED] text-xs">
            {songs.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2.5">
                <span className="font-bold text-[#141824]">{s.title}</span>
                <span className="text-slate-500">{s.requestedBy}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
