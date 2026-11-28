/**
 * Single write path for activities. Only three events produce activities:
 * log created, list created, user followed.
 */
export function recordActivity(tx, data) {
  return tx.activity.create({ data });
}
