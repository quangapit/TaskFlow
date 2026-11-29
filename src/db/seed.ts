import { loadEnvConfig } from "@next/env";
import { asc, eq } from "drizzle-orm";

loadEnvConfig(process.cwd());

function daysFromNow(days: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const { getDb, schema } = await import("@/db");
  const { hashPassword } = await import("@/lib/password");
  const db = await getDb();

  async function ensureUser(name: string, email: string, password: string, role: "admin" | "user") {
    const [existing] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);
    if (existing) return existing;
    const [created] = await db
      .insert(schema.users)
      .values({ name, email, passwordHash: await hashPassword(password), role })
      .returning();
    return created;
  }

  const admin = await ensureUser("Quản trị viên", "admin@taskflow.app", "Admin@12345", "admin");
  const demo = await ensureUser("Nguyễn Minh Anh", "demo@taskflow.app", "Demo@12345", "user");

  const [existingProject] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.name, "Redesign Website TaskFlow"))
    .limit(1);

  let projectId = existingProject?.id;

  if (!existingProject) {
    const [project] = await db
      .insert(schema.projects)
      .values({
        name: "Redesign Website TaskFlow",
        description:
          "Làm mới toàn bộ trải nghiệm website: landing page, dashboard và hệ thống thiết kế.",
        color: "#6366f1",
        ownerId: admin.id,
        deadline: daysFromNow(30),
      })
      .returning();
    projectId = project.id;

    await db.insert(schema.projectMembers).values([
      { projectId: project.id, userId: admin.id, role: "owner" },
      { projectId: project.id, userId: demo.id, role: "member" },
    ]);

    const taskSeed = [
      ["Nghiên cứu đối thủ cạnh tranh", "done", "high", demo.id, -6],
      ["Xây dựng design system", "done", "medium", demo.id, -3],
      ["Thiết kế landing page mới", "in_progress", "urgent", demo.id, 2],
      ["Thiết kế dashboard quản lý", "in_progress", "high", admin.id, 4],
      ["Xây dựng API quản lý dự án", "review", "high", admin.id, 1],
      ["Tối ưu tốc độ tải trang", "todo", "medium", demo.id, 7],
      ["Viết tài liệu hướng dẫn sử dụng", "todo", "low", null, 10],
      ["Kiểm thử trên thiết bị di động", "todo", "high", demo.id, 5],
    ] as const;

    const inserted = await db
      .insert(schema.tasks)
      .values(
        taskSeed.map(([title, status, priority, assigneeId, dueIn]) => ({
          projectId: project.id,
          title,
          description: null,
          status,
          priority,
          assigneeId,
          createdById: admin.id,
          dueDate: daysFromNow(dueIn),
          completedAt: status === "done" ? new Date() : null,
        })),
      )
      .returning();

    await db.insert(schema.comments).values({
      taskId: inserted[2].id,
      userId: demo.id,
      body: "Mình đã xong bản wireframe, mọi người xem giúp phần hero nhé.",
    });

    await db.insert(schema.notifications).values([
      {
        userId: demo.id,
        type: "assigned",
        title: "Bạn được giao một công việc mới",
        body: `Quản trị viên đã giao "Thiết kế landing page mới" trong dự án "Redesign Website TaskFlow".`,
        link: `/projects/${project.id}?task=${inserted[2].id}`,
      },
      {
        userId: demo.id,
        type: "project",
        title: "Bạn được thêm vào một dự án",
        body: `Bạn là thành viên của dự án "Redesign Website TaskFlow".`,
        link: `/projects/${project.id}`,
      },
    ]);
  }

  // Enrich the demo project with collaboration data (tags, checklist, activity).
  if (projectId) {
    const [existingTag] = await db
      .select({ id: schema.tags.id })
      .from(schema.tags)
      .where(eq(schema.tags.projectId, projectId))
      .limit(1);

    if (!existingTag) {
      const tags = await db
        .insert(schema.tags)
        .values([
          { projectId, name: "UI/UX", color: "#8b5cf6" },
          { projectId, name: "Backend", color: "#10b981" },
          { projectId, name: "Marketing", color: "#f59e0b" },
        ])
        .returning();

      const projectTasks = await db
        .select({ id: schema.tasks.id, title: schema.tasks.title })
        .from(schema.tasks)
        .where(eq(schema.tasks.projectId, projectId))
        .orderBy(asc(schema.tasks.createdAt))
        .limit(4);

      if (projectTasks.length) {
        await db.insert(schema.taskTags).values([
          { taskId: projectTasks[0].id, tagId: tags[0].id },
          { taskId: projectTasks[1]?.id ?? projectTasks[0].id, tagId: tags[1].id },
          { taskId: projectTasks[2]?.id ?? projectTasks[0].id, tagId: tags[0].id },
        ]);

        await db.insert(schema.checklistItems).values([
          { taskId: projectTasks[0].id, title: "Thu thập yêu cầu", done: true },
          { taskId: projectTasks[0].id, title: "Phác thảo wireframe", done: true },
          { taskId: projectTasks[0].id, title: "Review với đội ngũ", done: false },
        ]);
      }

      await db.insert(schema.activities).values([
        {
          projectId,
          userId: admin.id,
          type: "project_created",
          message: "đã tạo dự án",
          createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000),
        },
        {
          projectId,
          userId: demo.id,
          type: "task_status",
          message: "đã chuyển “Xây dựng design system” sang Hoàn thành",
          createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
        },
        {
          projectId,
          userId: demo.id,
          type: "comment",
          message: "đã bình luận trong công việc “Thiết kế landing page mới”",
          createdAt: new Date(Date.now() - 26 * 3600 * 1000),
        },
        {
          projectId,
          userId: admin.id,
          type: "task_created",
          message: "đã tạo công việc “Kiểm thử trên thiết bị di động”",
          createdAt: new Date(Date.now() - 5 * 3600 * 1000),
        },
      ]);
    }
  }

  console.log("Seed done.");
  console.log("  Admin: admin@taskflow.app / Admin@12345");
  console.log("  User:  demo@taskflow.app / Demo@12345");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
