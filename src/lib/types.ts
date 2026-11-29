export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  avatarUrl: string | null;
  createdAt: string;
};

export type MemberDTO = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "owner" | "member";
};

export type TaskDTO = {
  id: string;
  projectId: string;
  projectName?: string;
  projectColor?: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "review" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeAvatarUrl: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
  attachmentCount: number;
  checklistTotal: number;
  checklistDone: number;
  tags: TagDTO[];
};

export type TagDTO = {
  id: string;
  name: string;
  color: string;
};

export type ChecklistItemDTO = {
  id: string;
  title: string;
  done: boolean;
};

export type AttachmentDTO = {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string;
  user: { id: string; name: string; avatarUrl: string | null };
};

export type ActivityDTO = {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  user: { id: string; name: string; avatarUrl: string | null } | null;
};

export type CommentDTO = {
  id: string;
  body: string;
  createdAt: string;
  user: { id: string; name: string; avatarUrl: string | null };
};

export type ProjectDTO = {
  id: string;
  name: string;
  description: string | null;
  color: string;
  ownerId: string;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
  taskCount: number;
  doneCount: number;
  memberCount: number;
  members: MemberDTO[];
  role: "owner" | "member" | "admin";
};

export type NotificationDTO = {
  id: string;
  type: "assigned" | "comment" | "deadline" | "project" | "system" | "mention";
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

export type DashboardDTO = {
  stats: {
    projects: number;
    tasks: number;
    done: number;
    active: number;
    overdue: number;
    todo: number;
  };
  trend: { date: string; completed: number; created: number }[];
  byStatus: { status: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  upcoming: TaskDTO[];
  myTasks: TaskDTO[];
  recentProjects: ProjectDTO[];
};

export type AdminUserDTO = SafeUser & {
  projectCount: number;
  taskCount: number;
};

export type AdminOverviewDTO = {
  users: AdminUserDTO[];
  stats: { users: number; admins: number; projects: number; tasks: number; done: number };
};

export type MemberReportDTO = {
  userId: string | null;
  name: string;
  email: string | null;
  total: number;
  done: number;
  open: number;
  overdue: number;
  rate: number;
};

export type ReportsDTO = {
  summary: {
    tasks: number;
    done: number;
    open: number;
    overdue: number;
    rate: number;
    completedLast7: number;
    completedLast30: number;
  };
  members: MemberReportDTO[];
  trend: { date: string; completed: number; created: number }[];
  byPriority: { priority: string; count: number }[];
  byStatus: { status: string; count: number }[];
  range: { from: string; to: string };
  project: { id: string; name: string } | null;
};
