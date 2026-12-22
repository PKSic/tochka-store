export async function logAdminAction(db, actor, action, entityType, entityId, details) {
  try {
    await db.query(
      `INSERT INTO admin_logs (actor_id, actor_name, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        actor?.id || null,
        actor?.username || 'system',
        String(action),
        String(entityType),
        entityId ? Number(entityId) : null,
        String(details || ''),
      ]
    );
  } catch {
  }
}
