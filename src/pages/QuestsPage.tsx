import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { Quest, QuestCategory, QuestLifecycleStatus } from '../types/guild';
import { QuestArtIcon, TrophyBannerArt } from '../components/illustrations/GuildArtwork';
import { Modal } from '../components/ui/Modal';
import { GuildLoadingCard, GuildProgressBar, GuildStarSpinner } from '../components/ui/GuildLoaders';
import { getGuildPermissions } from '../lib/permissions';
import { sanitizeExternalUrl } from '../lib/security';

const CATEGORIES: ('All' | QuestCategory)[] = [
  'All',
  'Creative',
  'Technical',
  'Social',
  'Knowledge',
  'Community',
];

const LIFECYCLE_STEPS: QuestLifecycleStatus[] = [
  'Open',
  'Joined',
  'In Progress',
  'Submitted',
  'Reviewed',
  'Completed',
];

const CATEGORY_STYLE: Record<QuestCategory, { pillBg: string; artBg: string; dot: string }> = {
  Creative: { pillBg: 'bg-[#FFF3E0] text-[#EA580C]', artBg: 'bg-[#E6F2FF]', dot: 'bg-[#FF7A1A]' },
  Technical: { pillBg: 'bg-[#DCFCE7] text-[#15803D]', artBg: 'bg-[#E0F2FE]', dot: 'bg-[#22C55E]' },
  Social: { pillBg: 'bg-[#FEF3C7] text-[#B45309]', artBg: 'bg-[#E6FAF0]', dot: 'bg-[#F59E0B]' },
  Knowledge: { pillBg: 'bg-[#E0F2FE] text-[#0369A1]', artBg: 'bg-[#FFFBEB]', dot: 'bg-[#38BDF8]' },
  Community: { pillBg: 'bg-[#F3E8FF] text-[#7E22CE]', artBg: 'bg-[#F5F3FF]', dot: 'bg-[#8B5CF6]' },
};

export const QuestsPage: React.FC = () => {
  const {
    currentUser,
    initialHydrated,
    quests,
    questLifecycle,
    joinedQuestIds,
    completedQuestIds,
    savedQuestIds,
    questSubmissions,
    pendingReviewQueue,
    joinQuest,
    markQuestInProgress,
    toggleSaveQuest,
    submitQuest,
    reviewSubmission,
    proposeQuest,
  } = useGuild();

  const [selectedCategory, setSelectedCategory] = useState<'All' | QuestCategory>('All');
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [submitNotes, setSubmitNotes] = useState('');
  const [submitLink, setSubmitLink] = useState('');
  const [joinNotice, setJoinNotice] = useState<string | null>(null);
  const [proposeOpen, setProposeOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState<QuestCategory>('Creative');
  const [newDuration, setNewDuration] = useState('48 Hours');
  const [newXp, setNewXp] = useState(350);
  const [newSlots, setNewSlots] = useState<string>('');
  const [proposeError, setProposeError] = useState<string | null>(null);

  const filteredQuests =
    selectedCategory === 'All' ? quests : quests.filter((q) => q.category === selectedCategory);

  const handleOpenQuest = (quest: Quest) => {
    setActiveQuest(quest);
    setJoinNotice(null);
    const existing = questSubmissions[quest.id];
    setSubmitNotes(existing?.notes || '');
    setSubmitLink(existing?.link || '');
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuest || busyKey) return;
    setBusyKey('submit');
    const res = await submitQuest(
      activeQuest.id,
      submitNotes.trim() || 'Completed quest deliverables!',
      submitLink.trim() || undefined,
    );
    setBusyKey(null);
    if (!res.ok) {
      setJoinNotice(res.error || 'Submission failed.');
      return;
    }
    setActiveQuest(null);
  };

  const handleProposeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyKey) return;
    setProposeError(null);
    if (newTitle.trim().length < 2) {
      setProposeError('Quest title must be at least 2 characters.');
      return;
    }
    if (newDesc.trim().length < 2) {
      setProposeError('Quest description must be at least 2 characters.');
      return;
    }
    setBusyKey('propose');
    const res = await proposeQuest({
      title: newTitle,
      description: newDesc,
      category: newCat,
      durationLabel: newDuration,
      xp: newXp,
      maxSlots: newSlots ? Number(newSlots) : undefined,
    });
    setBusyKey(null);
    if (!res.ok) {
      setProposeError(res.error || 'Could not publish quest.');
      return;
    }
    setNewTitle('');
    setNewDesc('');
    setNewSlots('');
    setProposeError(null);
    setProposeOpen(false);
  };

  const getLifecycleFor = (questId: string): QuestLifecycleStatus => {
    if (completedQuestIds.includes(questId)) return 'Completed';
    return questLifecycle[questId] || (joinedQuestIds.includes(questId) ? 'Joined' : 'Open');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 mb-6">
        <div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
            QUEST BOARD
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#475569] mt-1">
            Take on challenges. Earn rewards.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setProposeOpen(true)}
              className="guild-pill-btn bg-[#FF7A1A] hover:bg-[#E86100] text-white px-5 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
            >
              <Plus className="w-4 h-4" /> Propose a Quest
            </button>
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="guild-pill-btn bg-white hover:bg-[#EFF6FF] text-[#162447] px-4 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#DCE4F0]"
            >
              <ShieldCheck className="w-4 h-4 text-[#185ADB]" />
              Review Queue
              {pendingReviewQueue.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFD43B] text-[#162447] text-xs font-extrabold">
                  {pendingReviewQueue.length}
                </span>
              )}
            </button>
            <span className="text-xs font-bold text-[#64748B]">
              {joinedQuestIds.length} active · {completedQuestIds.length} completed
            </span>
          </div>
        </div>
        <TrophyBannerArt className="w-40 h-32 sm:w-48 sm:h-36 shrink-0" />
      </div>

      {/* Category Filter Pills */}
      {joinNotice && !activeQuest && (
        <div className="mb-4 p-3.5 rounded-2xl bg-[#FEF2F2] border-2 border-[#FCA5A5] text-xs sm:text-sm font-bold text-[#B91C1C]">
          {joinNotice}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2.5 mb-7">
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`guild-pill-btn px-4 py-2 text-sm border-2 ${
                isActive
                  ? 'bg-[#185ADB] text-white border-[#162447] shadow-[0_3px_0_0_#162447]'
                  : 'bg-white text-[#162447] border-[#DCE4F0] hover:border-[#185ADB]'
              }`}
            >
              {cat === 'All' ? '★ All Quests' : cat}
            </button>
          );
        })}
      </div>

      {/* 2-Column Quest Cards Grid */}
      {!initialHydrated ? (
        <GuildLoadingCard
          title="Loading Quest Board..."
          subtitle="Fetching live guild challenges, open slots, and your progress."
          progressLabel="Syncing Quest Board..."
        />
      ) : filteredQuests.length === 0 ? (
        <div className="guild-card p-10 bg-white text-center space-y-3">
          <h2 className="font-display font-black text-xl text-[#162447]">
            No quests on the board yet
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            Be the first guild member to propose a creative, technical, or community quest!
          </p>
          <button
            type="button"
            onClick={() => setProposeOpen(true)}
            className="guild-pill-btn bg-[#FF7A1A] hover:bg-[#E86100] text-white px-5 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
          >
            <Plus className="w-4 h-4" /> Propose First Quest
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredQuests.map((quest) => {
          const catStyle = CATEGORY_STYLE[quest.category];
          const lifecycle = getLifecycleFor(quest.id);
          const isSaved = savedQuestIds.includes(quest.id);
          const slotsRemaining =
            quest.maxSlots !== undefined ? Math.max(0, quest.maxSlots - quest.joinedCount) : null;
          const isFull = slotsRemaining === 0 && lifecycle === 'Open';

          return (
            <article
              key={quest.id}
              className="guild-card guild-card-interactive p-5 sm:p-6 bg-white flex flex-col justify-between"
            >
              <div className="flex items-start gap-4 sm:gap-5">
                <div
                  className={`w-24 h-24 sm:w-28 sm:h-28 rounded-2xl ${catStyle.artBg} border-2 border-[#DCE4F0] flex items-center justify-center shrink-0`}
                >
                  <QuestArtIcon iconType={quest.iconType} className="w-20 h-20" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-extrabold ${catStyle.pillBg}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${catStyle.dot}`} />
                        {quest.category}
                      </span>
                      {lifecycle !== 'Open' && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#185ADB] text-[11px] font-extrabold">
                          {lifecycle}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSaveQuest(quest.id)}
                      className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#D97706]'
                          : 'border-transparent text-[#94A3B8] hover:text-[#162447]'
                      }`}
                      aria-label={isSaved ? 'Remove saved quest' : 'Save quest'}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <h2 className="font-display font-black text-xl text-[#162447] mt-2 leading-snug">
                    {quest.title}
                  </h2>
                  <p className="text-sm text-[#475569] mt-1 leading-relaxed">{quest.description}</p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#EEF2F7] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#475569]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#185ADB]" />
                    {quest.joinedCount >= 1000
                      ? `${(quest.joinedCount / 1000).toFixed(1)}K joined`
                      : `${quest.joinedCount} joined`}
                    {slotsRemaining !== null && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]">
                        {slotsRemaining} left
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#64748B]">
                    <Clock className="w-3.5 h-3.5" /> {quest.durationLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 font-extrabold text-[#D97706]">
                    <Star className="w-4 h-4 fill-[#FFD43B] text-[#F59E0B]" /> {quest.xp} XP
                  </span>
                </div>

                {lifecycle === 'Completed' ? (
                  <button
                    type="button"
                    onClick={() => handleOpenQuest(quest)}
                    className="w-full guild-pill-btn bg-[#DCFCE7] text-[#15803D] border-2 border-[#22C55E] py-3 text-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Completed (+{quest.xp} XP Verified)
                  </button>
                ) : lifecycle === 'Submitted' ? (
                  <button
                    type="button"
                    onClick={() => setReviewOpen(true)}
                    className="w-full guild-pill-btn bg-[#FEF3C7] text-[#B45309] border-2 border-[#F59E0B] py-3 text-sm"
                  >
                    <ClipboardCheck className="w-4 h-4" /> Submitted · Awaiting Review (Open Queue)
                  </button>
                ) : lifecycle === 'Joined' || lifecycle === 'In Progress' || lifecycle === 'Reviewed' ? (
                  <button
                    type="button"
                    onClick={() => handleOpenQuest(quest)}
                    className="w-full guild-pill-btn bg-[#FF7A1A] hover:bg-[#E86100] text-white border-2 border-[#162447] shadow-[0_3px_0_0_#162447] py-3 text-sm"
                  >
                    {lifecycle === 'Reviewed' ? 'Update Evidence & Resubmit' : 'Continue & Submit Work'}{' '}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : isFull ? (
                  <button
                    type="button"
                    disabled
                    className="w-full guild-pill-btn bg-[#F1F5F9] text-[#64748B] border-2 border-[#CBD5E1] py-3 text-sm cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" /> All Slots Filled
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyKey === `join:${quest.id}`}
                    onClick={async () => {
                      setBusyKey(`join:${quest.id}`);
                      const res = await joinQuest(quest.id);
                      setBusyKey(null);
                      if (!res.ok) {
                        setJoinNotice(res.reason || 'Could not claim slot');
                      } else {
                        handleOpenQuest(quest);
                      }
                    }}
                    className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-70 text-white border-2 border-[#162447] shadow-[0_3px_0_0_#162447] py-3 text-sm"
                  >
                    {busyKey === `join:${quest.id}` ? (
                      <>
                        <GuildStarSpinner size="xs" label="Joining Quest" /> Joining Quest...
                      </>
                    ) : (
                      <>
                        Join Quest <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      )}

      {/* Quest Lifecycle & Submission Modal */}
      <Modal
        open={Boolean(activeQuest)}
        onClose={() => setActiveQuest(null)}
        title={activeQuest?.title}
        subtitle={
          activeQuest
            ? `${activeQuest.category} · ${activeQuest.durationLabel} · +${activeQuest.xp} XP`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        {activeQuest && (() => {
          const currentStep = getLifecycleFor(activeQuest.id);
          const activeIdx = LIFECYCLE_STEPS.indexOf(currentStep);
          const mySub = questSubmissions[activeQuest.id];

          return (
            <div className="space-y-5">
              {/* 6-Stage Lifecycle Bar */}
              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-[11px] font-extrabold uppercase text-[#64748B] mb-2">
                  Quest Lifecycle
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {LIFECYCLE_STEPS.map((step, i) => {
                    const reached = i <= activeIdx;
                    return (
                      <div
                        key={step}
                        className={`text-center py-1.5 px-1 rounded-xl text-[11px] font-extrabold border ${
                          step === currentStep
                            ? 'bg-[#185ADB] text-white border-[#162447]'
                            : reached
                              ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                              : 'bg-white text-[#94A3B8] border-[#E2E8F0]'
                        }`}
                      >
                        {step}
                      </div>
                    );
                  })}
                </div>
              </div>

              {joinNotice && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#B91C1C]">
                  {joinNotice}
                </div>
              )}

              <p className="text-sm sm:text-base text-[#334155] leading-relaxed bg-[#FDF6E9] p-4 rounded-2xl border border-[#E8DEC8]">
                {activeQuest.fullBrief}
              </p>

              <div>
                <h4 className="font-display font-extrabold text-sm uppercase text-[#162447] mb-2">
                  Deliverables
                </h4>
                <ul className="space-y-1.5 text-sm text-[#475569]">
                  {activeQuest.deliverables.map((d, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {mySub?.reviewFeedback && (
                <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
                  <strong>Reviewer Feedback ({mySub.reviewedBy}):</strong> {mySub.reviewFeedback}
                </div>
              )}

              {currentStep === 'Completed' ? (
                <div className="p-4 rounded-2xl bg-[#DCFCE7] border-2 border-[#22C55E] text-[#15803D] font-bold text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" /> Verified &amp; Completed (+{activeQuest.xp} XP credited to ledger!)
                </div>
              ) : (
                <form onSubmit={handleCompleteSubmit} className="space-y-3 pt-2 border-t border-[#EEF2F7]">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-extrabold text-sm uppercase text-[#162447]">
                      Submit Evidence for Review
                    </h4>
                    {currentStep === 'Joined' && (
                      <button
                        type="button"
                        onClick={() => markQuestInProgress(activeQuest.id)}
                        className="text-xs font-extrabold text-[#185ADB] hover:underline cursor-pointer"
                      >
                        Mark In Progress →
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#475569] mb-1">
                      What did you create or contribute?
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={3000}
                      value={submitNotes}
                      onChange={(e) => setSubmitNotes(e.target.value)}
                      placeholder="Share a summary of your work for peer review..."
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#475569] mb-1">
                      Evidence / GitHub / Demo Link
                    </label>
                    <input
                      type="url"
                      value={submitLink}
                      onChange={(e) => setSubmitLink(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
                    />
                  </div>
                  {busyKey === 'submit' && (
                    <GuildProgressBar compact label="Uploading evidence and queuing review..." />
                  )}
                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveQuest(null)}
                      className="guild-pill-btn bg-white border-2 border-[#DCE4F0] px-4 py-2.5 text-sm text-[#475569]"
                    >
                      Save Progress
                    </button>
                    <button
                      type="submit"
                      disabled={busyKey === 'submit'}
                      className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-70 text-white px-6 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                    >
                      {busyKey === 'submit' ? (
                        <>
                          <GuildStarSpinner size="xs" label="Submitting evidence" /> Submitting...
                        </>
                      ) : (
                        'Submit for Review'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Peer & Trusted Reviewer Queue Modal */}
      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Quest Review Queue"
        subtitle="XP is never awarded directly by clients — submissions are verified through review before crediting the XP ledger."
        maxWidth="max-w-2xl"
      >
        {pendingReviewQueue.length === 0 ? (
          <div className="p-6 text-center bg-[#FDF6E9] rounded-2xl text-sm font-semibold text-[#475569]">
            All caught up! No pending quest submissions right now.
          </div>
        ) : (
          <div className="space-y-4">
            {pendingReviewQueue.map((sub) => {
              const quest = quests.find((q) => q.id === sub.questId);
              return (
                <div key={sub.id} className="p-4 rounded-2xl border-2 border-[#DCE4F0] bg-white space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display font-black text-base text-[#162447]">
                        {quest?.title || sub.questId}
                      </div>
                      <div className="text-xs font-bold text-[#64748B]">
                        Submitted by <span className="text-[#185ADB]">{sub.memberUsername}</span> ·{' '}
                        {sub.submittedAt}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-extrabold">
                      +{quest?.xp ?? 0} XP
                    </span>
                  </div>

                  <p className="text-sm text-[#334155] bg-[#FDF6E9] p-3 rounded-xl">{sub.notes}</p>
                  {sanitizeExternalUrl(sub.link) && (
                    <a
                      href={sanitizeExternalUrl(sub.link)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-[#185ADB] hover:underline block"
                    >
                      Evidence link: {sanitizeExternalUrl(sub.link)} ↗
                    </a>
                  )}

                  {currentUser && sub.memberUsername === currentUser.username ? (
                    <div className="p-2.5 rounded-xl bg-[#EFF6FF] text-xs font-bold text-[#185ADB] text-center">
                      Your submission — awaiting review by another guild reviewer
                    </div>
                  ) : !getGuildPermissions(currentUser).canReviewQuests ? (
                    <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2">
                      <div className="text-xs font-bold text-[#92400E]">
                        {getGuildPermissions(currentUser).eligibleForReviewerRole
                          ? 'Contributor Rank Unlocked (1,000+ XP) — Eligible for Reviewer appointment by Guild Leadership.'
                          : 'Peer Review requires an appointed Reviewer or Officer role (unlock eligibility at 1,000 XP).'}
                      </div>
                      {currentUser && !getGuildPermissions(currentUser).eligibleForReviewerRole && (
                        <GuildProgressBar
                          compact
                          value={Math.min(100, Math.round((currentUser.xp / 1000) * 100))}
                          label={`Reviewer Eligibility Progress (${currentUser.xp} / 1,000 XP)`}
                        />
                      )}
                    </div>
                  ) : (
                    <>
                      <input
                        type="text"
                        value={reviewFeedback[sub.id] || ''}
                        onChange={(e) =>
                          setReviewFeedback((prev) => ({ ...prev, [sub.id]: e.target.value }))
                        }
                        placeholder="Optional reviewer note or feedback..."
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE4F0] text-xs bg-white"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyKey === `review:${sub.id}`}
                          onClick={async () => {
                            setBusyKey(`review:${sub.id}`);
                            await reviewSubmission(sub.id, 'Changes Requested', reviewFeedback[sub.id]);
                            setBusyKey(null);
                          }}
                          className="guild-pill-btn bg-white border-2 border-[#FCA5A5] text-[#B91C1C] px-4 py-2 text-xs disabled:opacity-60"
                        >
                          {busyKey === `review:${sub.id}` ? (
                            <>
                              <GuildStarSpinner size="xs" label="Recording decision" /> Saving...
                            </>
                          ) : (
                            'Request Changes'
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `review:${sub.id}`}
                          onClick={async () => {
                            setBusyKey(`review:${sub.id}`);
                            await reviewSubmission(sub.id, 'Approved', reviewFeedback[sub.id]);
                            setBusyKey(null);
                          }}
                          className="guild-pill-btn bg-[#22C55E] hover:bg-[#16A34A] text-white border-2 border-[#162447] px-5 py-2 text-xs shadow-[0_2px_0_0_#162447] disabled:opacity-60"
                        >
                          {busyKey === `review:${sub.id}` ? (
                            <>
                              <GuildStarSpinner size="xs" label="Crediting XP" /> Approving...
                            </>
                          ) : (
                            'Approve & Credit XP'
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Propose New Quest Modal */}
      <Modal
        open={proposeOpen}
        onClose={() => setProposeOpen(false)}
        title="Propose a Guild Quest"
        subtitle="Create a challenge or activity for members across the world."
      >
        <form onSubmit={handleProposeSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-[#162447]">Quest Title</label>
              <span className="text-[11px] font-semibold text-[#64748B]">2-140 chars</span>
            </div>
            <input
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (proposeError) setProposeError(null);
              }}
              placeholder="e.g. Build a 1-page interactive postcard"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Category</label>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as QuestCategory)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm font-semibold bg-white"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Duration</label>
              <input
                type="text"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">XP Reward</label>
              <input
                type="number"
                min={100}
                max={1000}
                step={50}
                value={newXp}
                onChange={(e) => setNewXp(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Max Slots</label>
              <input
                type="number"
                min={1}
                placeholder="Open"
                value={newSlots}
                onChange={(e) => setNewSlots(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-[#162447]">Description</label>
              <span className="text-[11px] font-semibold text-[#64748B]">{newDesc.trim().length}/500</span>
            </div>
            <textarea
              rows={3}
              required
              minLength={2}
              maxLength={500}
              value={newDesc}
              onChange={(e) => {
                setNewDesc(e.target.value);
                if (proposeError) setProposeError(null);
              }}
              placeholder="Describe what members should create, learn, or collaborate on..."
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
            />
          </div>
          {proposeError && (
            <p role="alert" className="text-xs font-bold text-[#DC2626]">
              {proposeError}
            </p>
          )}
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setProposeOpen(false)}
              className="guild-pill-btn bg-white border-2 border-[#DCE4F0] px-4 py-2.5 text-sm text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyKey === 'propose'}
              className="guild-pill-btn bg-[#185ADB] text-white px-6 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447] disabled:opacity-70"
            >
              {busyKey === 'propose' ? (
                <>
                  <GuildStarSpinner size="xs" label="Publishing Quest" /> Publishing Quest...
                </>
              ) : (
                'Publish Quest'
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
