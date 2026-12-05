import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ActivityItem,
  GuildEvent,
  GuildMember,
  GuildNotification,
  GuildPost,
  GuildProject,
  PollOption,
  ProjectStatus,
  Quest,
  QuestCategory,
  QuestSubmission,
  UserProfile,
} from '../types/guild';
import { INITIAL_QUESTS } from '../data/quests';
import { INITIAL_PROJECTS } from '../data/projects';
import { INITIAL_EVENTS } from '../data/events';
import { INITIAL_MEMBERS } from '../data/members';
import { INITIAL_ACTIVITY, INITIAL_POLL_OPTIONS, INITIAL_POSTS } from '../data/guildHall';
import { getLevelForXp, getRankForXp } from '../data/ranks';

interface GuildState {
  currentUser: UserProfile | null;
  quests: Quest[];
  joinedQuestIds: string[];
  completedQuestIds: string[];
  savedQuestIds: string[];
  questSubmissions: Record<string, QuestSubmission>;
  projects: GuildProject[];
  joinedProjectIds: string[];
  events: GuildEvent[];
  registeredEventIds: string[];
  members: GuildMember[];
  posts: GuildPost[];
  activities: ActivityItem[];
  pollOptions: PollOption[];
  votedPollOptionId: string | null;
  notifications: GuildNotification[];
  monthlyMissionProgress: number; // out of 10000
}

const DEFAULT_DEMO_USER: UserProfile = {
  id: 'user-pranav',
  username: 'PranavHarshith',
  displayName: 'Pranav Harshith',
  email: 'pranav@guildbase.world',
  country: 'India',
  flag: '🇮🇳',
  avatarId: 'pranav',
  interests: ['Web Dev', 'Creative Design', 'AI Tools', 'Open Source'],
  skills: ['React', 'TypeScript', 'UI/UX', 'Python'],
  bio: 'Builder & explorer creating welcoming digital worlds across borders.',
  xp: 2400,
  level: 3,
  joinedDate: '2025-09-14',
  availableForTeam: true,
};

const INITIAL_NOTIFICATIONS: GuildNotification[] = [
  {
    id: 'notif-1',
    title: 'Welcome to Guild Base!',
    detail: 'Your Explorer passport is active. Pick a quest on the Quest Board to earn XP.',
    timeAgo: '1h ago',
    read: false,
    type: 'welcome',
  },
  {
    id: 'notif-2',
    title: 'Buildathon 2025 registration open',
    detail: 'Members from 120+ countries are forming cross-border teams right now.',
    timeAgo: '3h ago',
    read: false,
    type: 'event',
  },
  {
    id: 'notif-3',
    title: '100 XP away from Specialist!',
    detail: 'Complete one more quest to unlock Specialist perks and mentor status.',
    timeAgo: '1d ago',
    read: true,
    type: 'rank',
  },
];

const STORAGE_KEY = 'guild_base_state_v1';

function buildInitialState(): GuildState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GuildState;
      if (parsed && Array.isArray(parsed.quests) && Array.isArray(parsed.projects)) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt localStorage and start fresh
  }
  return {
    currentUser: DEFAULT_DEMO_USER,
    quests: INITIAL_QUESTS,
    joinedQuestIds: ['quest-design-48h'],
    completedQuestIds: ['quest-web-tool'],
    savedQuestIds: ['quest-cross-border'],
    questSubmissions: {
      'quest-web-tool': {
        questId: 'quest-web-tool',
        submittedAt: '2h ago',
        notes: 'Built a lightweight timezone overlap helper for global guild squads.',
        link: 'https://github.com/pranavharshith/guild',
      },
    },
    projects: INITIAL_PROJECTS,
    joinedProjectIds: ['proj-meadow'],
    events: INITIAL_EVENTS,
    registeredEventIds: ['evt-game-night'],
    members: INITIAL_MEMBERS,
    posts: INITIAL_POSTS,
    activities: INITIAL_ACTIVITY,
    pollOptions: INITIAL_POLL_OPTIONS,
    votedPollOptionId: null,
    notifications: INITIAL_NOTIFICATIONS,
    monthlyMissionProgress: 7420,
  };
}

interface JoinPayload {
  username: string;
  email: string;
  country: string;
  flag: string;
  avatarId: string;
  interests: string[];
  skills: string[];
}

interface NewQuestPayload {
  title: string;
  description: string;
  category: QuestCategory;
  xp: number;
  durationLabel: string;
}

interface NewProjectPayload {
  title: string;
  tagline: string;
  description: string;
  domain: GuildProject['domain'];
  lookingFor: string[];
  crossBorder: boolean;
}

interface GuildContextValue extends GuildState {
  joinGuild: (payload: JoinPayload) => void;
  loginDemoUser: (usernameOrEmail?: string) => void;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  joinQuest: (questId: string) => void;
  toggleSaveQuest: (questId: string) => void;
  submitQuest: (questId: string, notes: string, link?: string) => void;
  proposeQuest: (payload: NewQuestPayload) => void;
  joinProject: (projectId: string) => void;
  createProject: (payload: NewProjectPayload) => void;
  toggleProjectTask: (projectId: string, taskId: string) => void;
  addProjectComment: (projectId: string, text: string) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  toggleEventRegistration: (eventId: string) => void;
  createPost: (tab: GuildPost['tab'], content: string, tag?: string) => void;
  toggleLikePost: (postId: string) => void;
  addPostReply: (postId: string, text: string) => void;
  votePoll: (optionId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoState: () => void;
}

const GuildContext = createContext<GuildContextValue | null>(null);

export const GuildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GuildState>(() => buildInitialState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const pushActivity = (
    activities: ActivityItem[],
    actor: string,
    action: string,
    target: string | undefined,
    dotColor: ActivityItem['dotColor'],
  ): ActivityItem[] => {
    const entry: ActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor,
      action,
      target,
      timeAgo: 'Just now',
      dotColor,
    };
    return [entry, ...activities].slice(0, 10);
  };

  const joinGuild = (payload: JoinPayload) => {
    const cleanUsername = payload.username.trim() || 'Explorer';
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      username: cleanUsername,
      displayName: cleanUsername,
      email: payload.email.trim() || `${cleanUsername.toLowerCase()}@guildbase.world`,
      country: payload.country,
      flag: payload.flag,
      avatarId: payload.avatarId || 'pranav',
      interests: payload.interests.length > 0 ? payload.interests : ['Community', 'Building'],
      skills: payload.skills.length > 0 ? payload.skills : ['Explorer'],
      bio: `New guild explorer arriving from ${payload.country}!`,
      xp: 100,
      level: 1,
      joinedDate: new Date().toISOString().slice(0, 10),
      availableForTeam: true,
    };

    const newMember: GuildMember = {
      id: newUser.id,
      username: newUser.username,
      displayName: newUser.displayName,
      country: newUser.country,
      flag: newUser.flag,
      skills: newUser.skills.slice(0, 2),
      interests: newUser.interests,
      xp: 100,
      questsCompleted: 0,
      eventsAttended: 0,
      projectsJoined: 0,
      rank: 'Newcomer',
      level: 1,
      avatarId: newUser.avatarId,
      bio: newUser.bio,
      availableForTeam: true,
      joinedDate: newUser.joinedDate,
      badges: ['first-spark'],
    };

    setState((prev) => ({
      ...prev,
      currentUser: newUser,
      joinedQuestIds: [],
      completedQuestIds: [],
      savedQuestIds: [],
      joinedProjectIds: [],
      registeredEventIds: [],
      members: [newMember, ...prev.members.filter((m) => m.username !== cleanUsername)],
      activities: pushActivity(prev.activities, cleanUsername, 'joined the guild', undefined, 'green'),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `Welcome aboard, ${cleanUsername}!`,
          detail: 'You earned +100 XP & the First Spark badge for joining Guild Base.',
          timeAgo: 'Just now',
          read: false,
          type: 'welcome',
        },
        ...prev.notifications,
      ],
      monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 25),
    }));
  };

  const loginDemoUser = (usernameOrEmail?: string) => {
    setState((prev) => {
      if (usernameOrEmail && usernameOrEmail.trim()) {
        const q = usernameOrEmail.trim().toLowerCase();
        const found = prev.members.find((m) => m.username.toLowerCase() === q);
        if (found) {
          return {
            ...prev,
            currentUser: {
              id: found.id,
              username: found.username,
              displayName: found.displayName,
              email: `${found.username.toLowerCase()}@guildbase.world`,
              country: found.country,
              flag: found.flag,
              avatarId: found.avatarId,
              interests: found.interests,
              skills: found.skills,
              bio: found.bio,
              xp: found.xp,
              level: found.level,
              joinedDate: found.joinedDate,
              availableForTeam: found.availableForTeam,
            },
          };
        }
      }
      return {
        ...prev,
        currentUser: DEFAULT_DEMO_USER,
      };
    });
  };

  const logout = () => {
    setState((prev) => ({
      ...prev,
      currentUser: null,
    }));
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => {
      if (!prev.currentUser) return prev;
      const updated = { ...prev.currentUser, ...patch };
      return {
        ...prev,
        currentUser: updated,
        members: prev.members.map((m) =>
          m.username === prev.currentUser?.username
            ? {
                ...m,
                displayName: updated.displayName,
                country: updated.country,
                flag: updated.flag,
                bio: updated.bio,
                skills: updated.skills,
                interests: updated.interests,
                availableForTeam: updated.availableForTeam,
              }
            : m,
        ),
      };
    });
  };

  const joinQuest = (questId: string) => {
    setState((prev) => {
      if (prev.joinedQuestIds.includes(questId)) return prev;
      const quest = prev.quests.find((q) => q.id === questId);
      const actor = prev.currentUser?.username ?? 'Guest Explorer';
      return {
        ...prev,
        joinedQuestIds: [...prev.joinedQuestIds, questId],
        quests: prev.quests.map((q) => (q.id === questId ? { ...q, joinedCount: q.joinedCount + 1 } : q)),
        activities: quest
          ? pushActivity(prev.activities, actor, 'accepted quest', `"${quest.title}"`, 'blue')
          : prev.activities,
      };
    });
  };

  const toggleSaveQuest = (questId: string) => {
    setState((prev) => ({
      ...prev,
      savedQuestIds: prev.savedQuestIds.includes(questId)
        ? prev.savedQuestIds.filter((id) => id !== questId)
        : [...prev.savedQuestIds, questId],
    }));
  };

  const submitQuest = (questId: string, notes: string, link?: string) => {
    setState((prev) => {
      const quest = prev.quests.find((q) => q.id === questId);
      if (!quest || prev.completedQuestIds.includes(questId)) return prev;
      const actor = prev.currentUser?.username ?? 'PranavHarshith';
      const newXp = (prev.currentUser?.xp ?? 0) + quest.xp;
      const newLevel = getLevelForXp(newXp);
      const newRank = getRankForXp(newXp).name;
      const joinedQuestIds = prev.joinedQuestIds.includes(questId)
        ? prev.joinedQuestIds
        : [...prev.joinedQuestIds, questId];

      return {
        ...prev,
        joinedQuestIds,
        completedQuestIds: [...prev.completedQuestIds, questId],
        questSubmissions: {
          ...prev.questSubmissions,
          [questId]: {
            questId,
            submittedAt: 'Just now',
            notes,
            link,
          },
        },
        currentUser: prev.currentUser
          ? { ...prev.currentUser, xp: newXp, level: newLevel }
          : prev.currentUser,
        members: prev.members.map((m) =>
          m.username === actor
            ? { ...m, xp: m.xp + quest.xp, questsCompleted: m.questsCompleted + 1, rank: newRank, level: newLevel }
            : m,
        ),
        activities: pushActivity(prev.activities, actor, 'completed', `"${quest.title}"`, 'green'),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Quest Completed! +${quest.xp} XP`,
            detail: `You finished "${quest.title}" and earned ${quest.xp} contribution XP.`,
            timeAgo: 'Just now',
            read: false,
            type: 'quest',
          },
          ...prev.notifications,
        ],
        monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 80),
      };
    });
  };

  const proposeQuest = (payload: NewQuestPayload) => {
    const actor = state.currentUser?.username ?? 'Community Member';
    const iconMap: Record<QuestCategory, Quest['iconType']> = {
      Creative: 'palette',
      Technical: 'code',
      Social: 'handshake',
      Knowledge: 'book',
      Community: 'globe',
    };
    const newQuest: Quest = {
      id: `quest-${Date.now()}`,
      title: payload.title.trim(),
      description: payload.description.trim(),
      fullBrief: payload.description.trim(),
      category: payload.category,
      xp: payload.xp,
      joinedCount: 1,
      durationLabel: payload.durationLabel,
      iconType: iconMap[payload.category],
      deliverables: ['Share your creation or reflection with the guild', 'Tag collaborators if teamed up'],
      proposedBy: actor,
    };

    setState((prev) => ({
      ...prev,
      quests: [newQuest, ...prev.quests],
      joinedQuestIds: [...prev.joinedQuestIds, newQuest.id],
      activities: pushActivity(prev.activities, actor, 'proposed a new quest', `"${newQuest.title}"`, 'orange'),
    }));
  };

  const joinProject = (projectId: string) => {
    setState((prev) => {
      if (prev.joinedProjectIds.includes(projectId)) return prev;
      const actor = prev.currentUser;
      const project = prev.projects.find((p) => p.id === projectId);
      if (!project) return prev;
      return {
        ...prev,
        joinedProjectIds: [...prev.joinedProjectIds, projectId],
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                memberCount: p.memberCount + 1,
                teamMembers: actor
                  ? [
                      ...p.teamMembers,
                      {
                        name: actor.username,
                        role: actor.skills[0] || 'Collaborator',
                        country: actor.country,
                        flag: actor.flag,
                        avatarId: actor.avatarId,
                      },
                    ]
                  : p.teamMembers,
              }
            : p,
        ),
        activities: pushActivity(
          prev.activities,
          actor?.username ?? 'Explorer',
          'joined project',
          project.title,
          'orange',
        ),
        monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 40),
      };
    });
  };

  const createProject = (payload: NewProjectPayload) => {
    const actor = state.currentUser;
    const domainImages: Record<GuildProject['domain'], string> = {
      Web: './images/project-meadow.jpg',
      Mobile: './images/project-optix.jpg',
      Game: './images/project-interconnect.jpg',
      AI: './images/project-creature.jpg',
      Design: './images/project-meadow.jpg',
      Community: './images/project-interconnect.jpg',
    };

    const newProj: GuildProject = {
      id: `proj-${Date.now()}`,
      title: payload.title.trim(),
      tagline: payload.tagline.trim(),
      description: payload.description.trim(),
      domain: payload.domain,
      status: 'Open',
      image: domainImages[payload.domain],
      memberCount: 1,
      crossBorder: payload.crossBorder,
      lookingFor: payload.lookingFor,
      tags: [payload.domain, 'New Idea'],
      teamMembers: [
        {
          name: actor?.username ?? 'PranavHarshith',
          role: 'Project Founder',
          country: actor?.country ?? 'India',
          flag: actor?.flag ?? '🇮🇳',
          avatarId: actor?.avatarId ?? 'pranav',
        },
      ],
      tasks: [
        {
          id: `task-${Date.now()}`,
          title: 'Kickoff project brief & recruit first collaborators',
          status: 'doing',
          assignee: actor?.username ?? 'PranavHarshith',
        },
      ],
      comments: [],
    };

    setState((prev) => ({
      ...prev,
      projects: [newProj, ...prev.projects],
      joinedProjectIds: [...prev.joinedProjectIds, newProj.id],
      activities: pushActivity(
        prev.activities,
        actor?.username ?? 'Explorer',
        'launched project',
        newProj.title,
        'orange',
      ),
    }));
  };

  const toggleProjectTask = (projectId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              tasks: p.tasks.map((t) => {
                if (t.id !== taskId) return t;
                const nextStatus = t.status === 'todo' ? 'doing' : t.status === 'doing' ? 'done' : 'todo';
                return { ...t, status: nextStatus };
              }),
            }
          : p,
      ),
    }));
  };

  const addProjectComment = (projectId: string, text: string) => {
    if (!text.trim()) return;
    const actor = state.currentUser;
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `pc-${Date.now()}`,
                  author: actor?.username ?? 'Guest Explorer',
                  avatarId: actor?.avatarId ?? 'pranav',
                  countryFlag: actor?.flag ?? '🌍',
                  text: text.trim(),
                  createdAt: 'Just now',
                },
              ],
            }
          : p,
      ),
    }));
  };

  const updateProjectStatus = (projectId: string, status: ProjectStatus) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
    }));
  };

  const toggleEventRegistration = (eventId: string) => {
    setState((prev) => {
      const exists = prev.registeredEventIds.includes(eventId);
      const evt = prev.events.find((e) => e.id === eventId);
      const actor = prev.currentUser?.username ?? 'Explorer';
      return {
        ...prev,
        registeredEventIds: exists
          ? prev.registeredEventIds.filter((id) => id !== eventId)
          : [...prev.registeredEventIds, eventId],
        events: prev.events.map((e) =>
          e.id === eventId ? { ...e, attendeeCount: e.attendeeCount + (exists ? -1 : 1) } : e,
        ),
        activities:
          !exists && evt
            ? pushActivity(prev.activities, actor, 'registered for', evt.title, 'yellow')
            : prev.activities,
      };
    });
  };

  const createPost = (tab: GuildPost['tab'], content: string, tag?: string) => {
    if (!content.trim()) return;
    const actor = state.currentUser;
    const newPost: GuildPost = {
      id: `post-${Date.now()}`,
      tab,
      author: actor?.username ?? 'GuestExplorer',
      country: actor?.country ?? 'Global',
      flag: actor?.flag ?? '🌍',
      avatarId: actor?.avatarId ?? 'pranav',
      timeAgo: 'Just now',
      content: content.trim(),
      likes: 1,
      likedByMe: true,
      tag: tag || tab.slice(0, -1),
      replies: [],
    };
    setState((prev) => ({
      ...prev,
      posts: [newPost, ...prev.posts],
      activities: pushActivity(
        prev.activities,
        actor?.username ?? 'GuestExplorer',
        'posted in',
        `Guild Hall (${tab})`,
        'blue',
      ),
    }));
  };

  const toggleLikePost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const liked = !p.likedByMe;
        return {
          ...p,
          likedByMe: liked,
          likes: liked ? p.likes + 1 : Math.max(0, p.likes - 1),
        };
      }),
    }));
  };

  const addPostReply = (postId: string, text: string) => {
    if (!text.trim()) return;
    const actor = state.currentUser;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: `rep-${Date.now()}`,
                  author: actor?.username ?? 'GuestExplorer',
                  flag: actor?.flag ?? '🌍',
                  avatarId: actor?.avatarId ?? 'pranav',
                  text: text.trim(),
                  timeAgo: 'Just now',
                },
              ],
            }
          : p,
      ),
    }));
  };

  const votePoll = (optionId: string) => {
    setState((prev) => {
      if (prev.votedPollOptionId === optionId) return prev;
      const previousVote = prev.votedPollOptionId;
      const actor = prev.currentUser?.username ?? 'Explorer';
      return {
        ...prev,
        votedPollOptionId: optionId,
        pollOptions: prev.pollOptions.map((opt) => {
          if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
          if (opt.id === previousVote) return { ...opt, votes: Math.max(0, opt.votes - 1) };
          return opt;
        }),
        activities: previousVote
          ? prev.activities
          : pushActivity(prev.activities, actor, 'voted in', 'Guild Poll', 'yellow'),
      };
    });
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoState = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(buildInitialState());
  };

  return (
    <GuildContext.Provider
      value={{
        ...state,
        joinGuild,
        loginDemoUser,
        logout,
        updateProfile,
        joinQuest,
        toggleSaveQuest,
        submitQuest,
        proposeQuest,
        joinProject,
        createProject,
        toggleProjectTask,
        addProjectComment,
        updateProjectStatus,
        toggleEventRegistration,
        createPost,
        toggleLikePost,
        addPostReply,
        votePoll,
        markAllNotificationsRead,
        resetDemoState,
      }}
    >
      {children}
    </GuildContext.Provider>
  );
};

export function useGuild(): GuildContextValue {
  const ctx = useContext(GuildContext);
  if (!ctx) throw new Error('useGuild must be used within GuildProvider');
  return ctx;
}
