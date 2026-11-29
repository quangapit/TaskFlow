import { getDb, schema } from "@/db";

/**
 * Records a human readable entry in the project activity feed.
 * Activity is best effort: a failure must never break the actual operation.
 */
export async function logActivity(
  projectId: string,
  userId: string,
  type: string,
  message: string,
) {
  try {
    const db = await getDb();
    await db.insert(schema.activities).values({ projectId, userId, type, message });
  } catch (err) {
    console.error("[activity]", err);
  }
}
