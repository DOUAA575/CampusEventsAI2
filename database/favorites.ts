import { getDatabase } from './init'
import { Event } from '../types'

// ✅ CORRECTION : fonction de parsing complète et cohérente avec events.ts
// Tous les champs optionnels sont correctement mappés
function parseEventRow(row: any): Event {
  return {
    ...row,
    capacity: row.capacity ?? undefined,
    endDateTime: row.endDateTime ?? undefined,
    locationAddress: row.locationAddress ?? undefined,
    organizerName: row.organizerName ?? '',
    imageUrl: row.imageUrl ?? undefined,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
  }
}

export function addFavorite(userId: string, eventId: string): void {
  const db = getDatabase()
  db.runSync(
    `
    INSERT OR IGNORE INTO favorites (
      eventId,
      userId,
      createdAt
    )
    VALUES (?, ?, ?)
    `,
    [eventId, userId, new Date().toISOString()]
  )
}

export function removeFavorite(userId: string, eventId: string): void {
  const db = getDatabase()
  db.runSync(
    `
    DELETE FROM favorites
    WHERE userId = ?
    AND eventId = ?
    `,
    [userId, eventId]
  )
}

export function isFavorite(userId: string, eventId: string): boolean {
  const db = getDatabase()
  const row = db.getFirstSync(
    `
    SELECT * FROM favorites
    WHERE userId = ?
    AND eventId = ?
    `,
    [userId, eventId]
  )
  return !!row
}

export function getUserFavorites(userId: string): Event[] {
  const db = getDatabase()
  const rows = db.getAllSync<any>(
    `
    SELECT e.*
    FROM events e
    INNER JOIN favorites f
    ON e.id = f.eventId
    WHERE f.userId = ?
    ORDER BY e.startDateTime ASC
    `,
    [userId]
  )
  // ✅ CORRECTION : utilisation de parseEventRow complet au lieu d'un mapping partiel
  return rows.map(parseEventRow)
}