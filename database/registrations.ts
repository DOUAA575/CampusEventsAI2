import { getDatabase } from './init'
import { Event } from '../types'
import { getEventById } from './events'
import uuid from 'react-native-uuid'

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

export function registerToEvent(userId: string, eventId: string): void {
  const db = getDatabase()
  const existing = db.getFirstSync(
    `
    SELECT *
    FROM registrations
    WHERE userId = ?
    AND eventId = ?
    `,
    [userId, eventId]
  )

  if (existing) {
    throw new Error('Déjà inscrit')
  }

  const event = getEventById(eventId)

  if (!event) {
    throw new Error('Événement introuvable')
  }

  const isPast = new Date(event.startDateTime) < new Date()

  if (isPast) {
    throw new Error('Événement passé')
  }

  if (event.capacity && event.registeredCount >= event.capacity) {
    throw new Error('Événement complet')
  }

  db.runSync(
    `
    INSERT INTO registrations (
      id,
      eventId,
      userId,
      createdAt,
      status
    )
    VALUES (?, ?, ?, ?, ?)
    `,
    [
      String(uuid.v4()),
      eventId,
      userId,
      new Date().toISOString(),
      'confirmed',
    ]
  )

  db.runSync(
    `
    UPDATE events
    SET registeredCount = registeredCount + 1
    WHERE id = ?
    `,
    [eventId]
  )
}

export function cancelRegistration(userId: string, eventId: string): void {
  const db = getDatabase()
  db.runSync(
    `
    DELETE FROM registrations
    WHERE userId = ?
    AND eventId = ?
    `,
    [userId, eventId]
  )

  db.runSync(
    `
    UPDATE events
    SET registeredCount =
      CASE
        WHEN registeredCount > 0
        THEN registeredCount - 1
        ELSE 0
      END
    WHERE id = ?
    `,
    [eventId]
  )
}

export function isRegistered(userId: string, eventId: string): boolean {
  const db = getDatabase()
  const row = db.getFirstSync(
    `
    SELECT *
    FROM registrations
    WHERE userId = ?
    AND eventId = ?
    `,
    [userId, eventId]
  )
  return !!row
}

export function getUserRegistrations(userId: string): Event[] {
  const db = getDatabase()
  const rows = db.getAllSync<any>(
    `
    SELECT e.*
    FROM events e
    INNER JOIN registrations r
    ON e.id = r.eventId
    WHERE r.userId = ?
    ORDER BY e.startDateTime ASC
    `,
    [userId]
  )
  // ✅ CORRECTION : utilisation de parseEventRow complet au lieu d'un mapping partiel
  return rows.map(parseEventRow)
}