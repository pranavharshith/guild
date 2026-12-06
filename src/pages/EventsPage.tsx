import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Globe2,
  Hourglass,
  Plus,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { generateEventIcs, generateGoogleCalendarUrl } from '../lib/guildUtils';
import { GuildEvent } from '../types/guild';
import { EventsCalendarArt } from '../components/illustrations/GuildArtwork';
import {
  GuildLoadingCard,
  GuildStarSpinner,
  GuildWidgetProgress,
  WidgetSyncPhase,
} from '../components/ui/GuildLoaders';
import { Modal } from '../components/ui/Modal';
import { getGuildPermissions } from '../lib/permissions';

type EventsTab = 'Upcoming' | 'Past Events' | 'Global Calendar';

const TIMEZONE_CHOICES = [
  { label: 'Auto (Your Local Timezone)', value: 'auto' },
  { label: 'India (Asia/Kolkata)', value: 'Asia/Kolkata' },
  { label: 'Canada — Toronto (America/Toronto)', value: 'America/Toronto' },
  { label: 'UK — London (Europe/London)', value: 'Europe/London' },
  { label: 'Japan — Tokyo (Asia/Tokyo)', value: 'Asia/Tokyo' },
  { label: 'Brazil — São Paulo (America/Sao_Paulo)', value: 'America/Sao_Paulo' },
];

export const EventsPage: React.FC = () => {
  const {
    currentUser,
    initialHydrated,
    events,
    registeredEventIds,
    eventRsvpStatuses,
    eventReminders,
    toggleEventRegistration,
    toggleEventReminder,
    createGuildEvent,
    pushToast,
  } = useGuild();
  const perms = useMemo(() => getGuildPermissions(currentUser), [currentUser]);
  const [activeTab, setActiveTab] = useState<EventsTab>('Upcoming');
  const [selectedTz, setSelectedTz] = useState<string>('auto');
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [busyReminderId, setBusyReminderId] = useState<string | null>(null);
  const [eventPhaseById, setEventPhaseById] = useState<Record<string, WidgetSyncPhase>>({});

  // Official event creation (Guildmaster / Submaster)
  const [createOpen, setCreateOpen] = useState(false);
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [evtDateLocal, setEvtDateLocal] = useState('');
  const [evtDuration, setEvtDuration] = useState(60);
  const [evtFormat, setEvtFormat] = useState<GuildEvent['format']>('Online');
  const [evtCategory, setEvtCategory] = useState<GuildEvent['category']>('Community');
  const [evtCapacity, setEvtCapacity] = useState(50);
  const [createPhase, setCreatePhase] = useState<WidgetSyncPhase>('idle');
  const [createErr, setCreateErr] = useState<string | null>(null);

  const detectedTz = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    [],
  );
  const activeTimeZone = selectedTz === 'auto' ? detectedTz : selectedTz;

  const formatDateBadge = (iso: string) => {
    const d = new Date(iso);
    const month = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      timeZone: activeTimeZone,
    })
      .format(d)
      .toUpperCase();
    const day = new Intl.DateTimeFormat('en-US', {
      day: '2-digit',
      timeZone: activeTimeZone,
    }).format(d);
    return { month, day };
  };

  const formatFullDateTime = (iso: string, isAllDay?: boolean) => {
    const d = new Date(iso);
    const datePart = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: activeTimeZone,
    }).format(d);
    if (isAllDay) return `${datePart} · All Day (${activeTimeZone})`;
    const timePart = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
      timeZone: activeTimeZone,
    }).format(d);
    return `${datePart} · ${timePart} (${activeTimeZone})`;
  };

  const handleDownloadIcs = (evt: GuildEvent) => {
    const content = generateEventIcs(evt);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${evt.id}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShareEvent = async (evt: GuildEvent) => {
    const shareText = `${evt.title} (${formatFullDateTime(evt.isoStart, evt.isAllDay)}) — Guild Base`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: evt.title,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} · ${window.location.href}`);
      pushToast('Event Link Copied', `Copied details for "${evt.title}" to clipboard.`, 'info');
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim() || !evtDesc.trim() || !evtDateLocal || createPhase === 'saving') return;
    setCreateErr(null);
    setCreatePhase('saving');
    const startsAtIso = new Date(evtDateLocal).toISOString();
    const res = await createGuildEvent({
      title: evtTitle,
      description: evtDesc,
      startsAtIso,
      ianaTimezone: detectedTz,
      durationMinutes: evtDuration,
      format: evtFormat,
      category: evtCategory,
      capacity: evtCapacity,
    });
    if (!res.ok) {
      setCreatePhase('idle');
      setCreateErr(res.error || 'Could not schedule event.');
      return;
    }
    setCreatePhase('propagating');
    window.setTimeout(() => {
      setCreatePhase('synced');
      window.setTimeout(() => {
        setCreatePhase('idle');
        setEvtTitle('');
        setEvtDesc('');
        setCreateOpen(false);
      }, 650);
    }, 450);
  };

  const visibleEvents = events.filter((evt) => {
    if (activeTab === 'Upcoming') return !evt.isPast;
    if (activeTab === 'Past Events') return Boolean(evt.isPast);
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 mb-6">
        <div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
            EVENTS
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#475569] mt-1">
            Meet. Compete. Celebrate.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#185ADB] bg-[#EFF6FF] px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" /> {registeredEventIds.length} upcoming RSVP
              {registeredEventIds.length === 1 ? '' : 's'}
            </span>
            {perms.canCreateEvents && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="guild-pill-btn bg-[#FF7A1A] hover:bg-[#E86100] text-white px-4 py-1.5 text-xs border-2 border-[#162447] shadow-[0_2px_0_0_#162447]"
              >
                <Plus className="w-3.5 h-3.5" /> Schedule Guild Event
              </button>
            )}
          </div>
        </div>
        <EventsCalendarArt className="w-40 h-32 sm:w-48 sm:h-36 shrink-0" />
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2.5 mb-6">
        {(['Upcoming', 'Past Events', 'Global Calendar'] as EventsTab[]).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`guild-pill-btn px-4 py-2 text-sm border-2 ${
                isActive
                  ? 'bg-[#185ADB] text-white border-[#162447] shadow-[0_3px_0_0_#162447]'
                  : 'bg-white text-[#162447] border-[#DCE4F0] hover:border-[#185ADB]'
              }`}
            >
              {tab === 'Upcoming' && <Plus className="w-4 h-4" />}
              {tab === 'Global Calendar' && <Calendar className="w-4 h-4" />}
              {tab}
            </button>
          );
        })}
      </div>

      {/* Events List */}
      {!initialHydrated ? (
        <GuildLoadingCard
          title="Loading Guild Events..."
          subtitle="Syncing upcoming schedules, RSVPs, and timezone calendars."
          progressLabel="Syncing Guild Events..."
        />
      ) : visibleEvents.length === 0 ? (
        <div className="guild-card p-10 bg-white text-center space-y-2">
          <h2 className="font-display font-black text-xl text-[#162447]">
            No events scheduled yet
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            Upcoming community game nights, workshops, and buildathons will appear here with automatic local timezone conversion and .ics calendar invites.
          </p>
        </div>
      ) : (
      <div className="space-y-4">
        {visibleEvents.map((evt) => {
          const { month, day } = formatDateBadge(evt.isoStart);
          const timeText = formatFullDateTime(evt.isoStart, evt.isAllDay);
          const isRegistered = registeredEventIds.includes(evt.id);
          const rsvpStatus = eventRsvpStatuses[evt.id];
          const isFull = evt.attendeeCount >= evt.capacity;
          const hasReminder = eventReminders.includes(evt.id);
          const hasStarted = Date.now() > new Date(evt.isoStart).getTime() + (evt.durationMinutes || 60) * 60000;
          const statusLabel = evt.isPast || hasStarted ? 'Past Event' : 'Upcoming';
          const gcalUrl = generateGoogleCalendarUrl(evt);

          return (
            <article
              key={evt.id}
              className="guild-card guild-card-interactive p-5 sm:p-6 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            >
              <div className="flex items-start sm:items-center gap-4 sm:gap-5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FFF6EB] border-2 border-[#FED7AA] flex flex-col items-center justify-center shrink-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                    {month}
                  </span>
                  <span className="font-display font-black text-2xl sm:text-3xl text-[#162447] leading-none mt-0.5">
                    {day}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display font-black text-xl text-[#162447]">{evt.title}</h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#185ADB] text-[11px] font-extrabold">
                      {evt.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        statusLabel === 'Upcoming'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}
                    >
                      {statusLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] text-[10px] font-bold">
                      Host TZ: {evt.ianaTimezone}
                    </span>
                  </div>
                  <p className="text-sm text-[#475569] mt-1">{evt.description}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs font-bold text-[#64748B]">
                    <span className="inline-flex items-center gap-1.5 text-[#162447]">
                      <Clock className="w-3.5 h-3.5 text-[#185ADB]" />
                      {timeText}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#16A34A]">
                      <Globe2 className="w-3.5 h-3.5" /> {evt.format}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {evt.attendeeCount}/{evt.capacity}
                      {evt.waitlistCount > 0 && ` (+${evt.waitlistCount} waitlisted)`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadIcs(evt)}
                  className="guild-pill-btn px-3.5 py-2 rounded-full bg-[#F8FAFC] border-2 border-[#DCE4F0] hover:border-[#185ADB] text-xs font-extrabold text-[#162447] cursor-pointer whitespace-nowrap"
                  title="Download .ics Calendar Invite"
                  aria-label={`Download .ics calendar invite for ${evt.title}`}
                >
                  <Download className="w-3.5 h-3.5 text-[#185ADB]" />
                  <span>Add (.ics)</span>
                </button>
                <a
                  href={gcalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="guild-pill-btn px-3 py-2 rounded-full bg-[#F8FAFC] border-2 border-[#DCE4F0] hover:border-[#185ADB] text-xs font-extrabold text-[#162447] whitespace-nowrap"
                  title="Add to Google Calendar"
                >
                  GCal <ExternalLink className="w-3 h-3 text-[#185ADB]" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleShareEvent(evt)}
                  className="w-9 h-9 rounded-full border-2 bg-[#F8FAFC] border-[#DCE4F0] hover:border-[#185ADB] text-[#64748B] flex items-center justify-center cursor-pointer"
                  title="Share event"
                  aria-label={`Share ${evt.title}`}
                >
                  <Share2 className="w-4 h-4" />
                </button>
                {!evt.isPast && (
                  <button
                    type="button"
                    disabled={busyReminderId === evt.id}
                    onClick={async () => {
                      setBusyReminderId(evt.id);
                      await toggleEventReminder(evt.id);
                      setBusyReminderId(null);
                    }}
                    className={`w-9 h-9 rounded-full border-2 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60 ${
                      hasReminder
                        ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#D97706]'
                        : 'bg-[#F8FAFC] border-[#DCE4F0] text-[#64748B] hover:border-[#185ADB]'
                    }`}
                    title={hasReminder ? 'Reminder enabled' : 'Set reminder'}
                    aria-label="Toggle event reminder"
                  >
                    {busyReminderId === evt.id ? (
                      <GuildStarSpinner size="xs" label="Updating reminder" />
                    ) : (
                      <Bell className={`w-4 h-4 ${hasReminder ? 'fill-current' : ''}`} />
                    )}
                  </button>
                )}

                {evt.isPast ? (
                  <span className="guild-pill-btn bg-[#F1F5F9] text-[#64748B] px-5 py-2.5 text-sm border border-[#CBD5E1]">
                    Archived
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyEventId === evt.id}
                    onClick={async () => {
                      setBusyEventId(evt.id);
                      setEventPhaseById((prev) => ({ ...prev, [evt.id]: 'saving' }));
                      await toggleEventRegistration(evt.id);
                      setBusyEventId(null);
                      setEventPhaseById((prev) => ({ ...prev, [evt.id]: 'propagating' }));
                      window.setTimeout(() => {
                        setEventPhaseById((prev) => ({ ...prev, [evt.id]: 'synced' }));
                        window.setTimeout(() => {
                          setEventPhaseById((prev) => ({ ...prev, [evt.id]: 'idle' }));
                        }, 1100);
                      }, 400);
                    }}
                    className={`guild-pill-btn px-6 py-2.5 text-sm border-2 transition-all disabled:opacity-70 ${
                      rsvpStatus === 'Waitlisted'
                        ? 'bg-[#FEF3C7] text-[#B45309] border-[#F59E0B]'
                        : isRegistered
                          ? 'bg-[#DCFCE7] text-[#15803D] border-[#22C55E]'
                          : isFull
                            ? 'bg-[#FF7A1A] hover:bg-[#E86100] text-white border-[#162447] shadow-[0_3px_0_0_#162447]'
                            : 'bg-[#185ADB] hover:bg-[#0F43B0] text-white border-[#162447] shadow-[0_3px_0_0_#162447]'
                    }`}
                  >
                    {busyEventId === evt.id ? (
                      <>
                        <GuildStarSpinner size="xs" label="Updating RSVP" /> Updating RSVP...
                      </>
                    ) : rsvpStatus === 'Waitlisted' ? (
                      <>
                        <Hourglass className="w-4 h-4" /> Waitlisted
                      </>
                    ) : isRegistered ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Registered
                      </>
                    ) : isFull ? (
                      'Join Waitlist'
                    ) : (
                      evt.ctaLabel
                    )}
                  </button>
                )}
              </div>
              {eventPhaseById[evt.id] && eventPhaseById[evt.id] !== 'idle' && (
                <GuildWidgetProgress
                  phase={eventPhaseById[evt.id]}
                  savingLabel="Updating RSVP..."
                  propagatingLabel="Syncing attendance..."
                  className="w-full mt-2"
                />
              )}
            </article>
          );
        })}
      </div>
      )}

      {/* Bottom Timezone Banner */}
      <div className="mt-6 rounded-2xl bg-[#EEF5FF] border-2 border-[#CFE0F7] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#38BDF8] border-2 border-[#162447] flex items-center justify-center text-white shrink-0">
            <Globe2 className="w-4 h-4 text-[#162447]" />
          </div>
          <div className="text-xs sm:text-sm font-bold text-[#162447]">
            Times are stored in UTC &amp; shown in your local timezone:{' '}
            <span className="text-[#185ADB]">{activeTimeZone}</span>
          </div>
        </div>

        <select
          value={selectedTz}
          onChange={(e) => setSelectedTz(e.target.value)}
          aria-label="Preview timezone"
          className="px-3 py-1.5 rounded-xl border-2 border-[#CFE0F7] bg-white text-xs font-bold text-[#162447] focus:border-[#185ADB] focus:outline-none"
        >
          {TIMEZONE_CHOICES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </select>
      </div>

      {/* Officer Event Scheduler Modal (Guildmaster & Submaster) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Official Guild Event"
        subtitle="Creates a UTC-synced event visible in every member's local timezone."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateEvent} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#162447] mb-1">Event Title</label>
            <input
              type="text"
              required
              maxLength={120}
              value={evtTitle}
              onChange={(e) => setEvtTitle(e.target.value)}
              placeholder="e.g. Global Buildathon Kickoff"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">
                Start Date &amp; Time ({detectedTz})
              </label>
              <input
                type="datetime-local"
                required
                value={evtDateLocal}
                onChange={(e) => setEvtDateLocal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs font-semibold bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Category</label>
              <select
                value={evtCategory}
                onChange={(e) => setEvtCategory(e.target.value as GuildEvent['category'])}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs font-semibold bg-white"
              >
                {(['Community', 'Hackathon', 'Workshop', 'Showcase', 'Game Night'] as const).map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Format</label>
              <select
                value={evtFormat}
                onChange={(e) => setEvtFormat(e.target.value as GuildEvent['format'])}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs font-semibold bg-white"
              >
                <option value="Online">Online</option>
                <option value="Global Stream">Global Stream</option>
                <option value="Regional + Online">Regional + Online</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Duration (min)</label>
              <input
                type="number"
                min={15}
                max={1440}
                value={evtDuration}
                onChange={(e) => setEvtDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Capacity</label>
              <input
                type="number"
                min={2}
                max={5000}
                value={evtCapacity}
                onChange={(e) => setEvtCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#162447] mb-1">Description</label>
            <textarea
              rows={3}
              required
              maxLength={800}
              value={evtDesc}
              onChange={(e) => setEvtDesc(e.target.value)}
              placeholder="What happens during this event?"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
            />
          </div>
          {createErr && <p className="text-xs font-bold text-[#DC2626]">{createErr}</p>}
          <GuildWidgetProgress
            phase={createPhase}
            savingLabel="Publishing Guild Event..."
            propagatingLabel="Syncing event calendar..."
            syncedLabel="Event scheduled ✓"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="guild-pill-btn bg-white border-2 border-[#DCE4F0] px-4 py-2 text-xs text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createPhase === 'saving'}
              className="guild-pill-btn bg-[#185ADB] text-white px-5 py-2 text-xs border-2 border-[#162447] disabled:opacity-70"
            >
              Publish Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
