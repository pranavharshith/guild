import React, { useEffect, useRef, useState } from 'react';
import { Radio, Send, Users } from 'lucide-react';
import { useGuild } from '../../context/GuildContext';
import { getSupabaseClient } from '../../lib/supabase';
import { sanitizePlainText } from '../../lib/security';

interface RoomMessage {
  id: string;
  sender: string;
  flag: string;
  text: string;
  time: string;
}

interface RealtimeRoomChatProps {
  roomId: string;
  title: string;
  subtitle?: string;
}

export const RealtimeRoomChat: React.FC<RealtimeRoomChatProps> = ({ roomId, title, subtitle }) => {
  const { currentUser, supabaseConnected } = useGuild();
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [peersOnline, setPeersOnline] = useState(1);
  const channelRef = useRef<ReturnType<NonNullable<ReturnType<typeof getSupabaseClient>>['channel']> | null>(null);

  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) return;

    const key = currentUser?.username || `guest-${Math.random().toString(36).slice(2, 6)}`;
    const ch = sb.channel(`room-${roomId}`, {
      config: {
        broadcast: { self: true },
        presence: { key },
      },
    });

    ch.on('broadcast', { event: 'chat' }, ({ payload }) => {
      const msg = payload as RoomMessage;
      if (msg?.text) {
        setMessages((prev) => [...prev.slice(-49), msg]);
      }
    })
      .on('presence', { event: 'sync' }, () => {
        const count = Object.keys(ch.presenceState()).length;
        setPeersOnline(Math.max(1, count));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await ch.track({ user: key });
        }
      });

    channelRef.current = ch;
    return () => {
      channelRef.current = null;
      sb.removeChannel(ch);
    };
  }, [roomId, currentUser?.username, supabaseConnected]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizePlainText(draft, 500);
    if (!clean || !currentUser) return;

    const msg: RoomMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: currentUser.username,
      flag: currentUser.flag,
      text: clean,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if (channelRef.current) {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'chat',
        payload: msg,
      });
    } else {
      setMessages((prev) => [...prev, msg]);
    }
    setDraft('');
  };

  return (
    <div className="rounded-2xl border-2 border-[#DCE4F0] bg-[#F8FAFC] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-display font-extrabold text-sm text-[#162447] flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-[#22C55E]" /> {title}
          </div>
          {subtitle && <p className="text-[11px] text-[#64748B]">{subtitle}</p>}
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-extrabold">
          <Users className="w-3 h-3" /> {peersOnline} in room
        </span>
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] p-3 h-48 overflow-y-auto space-y-2">
        {messages.length === 0 ? (
          <p className="text-xs text-[#94A3B8] text-center py-12">
            Live room connected — say hello! Messages stream in real time while teammates are in this room.
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="text-xs bg-[#FDF6E9] rounded-xl px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#162447]">
                  {m.flag} {m.sender}
                </span>
                <span className="text-[10px] text-[#94A3B8]">{m.time}</span>
              </div>
              <p className="text-[#334155] mt-0.5">{m.text}</p>
            </div>
          ))
        )}
      </div>

      {currentUser ? (
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Send a live message to the room..."
            className="flex-1 px-3 py-2 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-xs bg-white"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="guild-pill-btn bg-[#185ADB] disabled:opacity-50 text-white px-4 py-2 text-xs border border-[#162447]"
          >
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </form>
      ) : (
        <p className="text-xs font-semibold text-[#64748B]">
          Sign in to chat live with teammates in this room.
        </p>
      )}
    </div>
  );
};
