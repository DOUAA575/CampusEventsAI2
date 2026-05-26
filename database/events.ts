import { getDatabase } from './init'
import { Event } from '../types'

export function getAllEvents(): Event[] {
  const db = getDatabase()
  const rows = db.getAllSync<any>(`SELECT * FROM events ORDER BY startDateTime ASC`)
  return rows.map(parseEvent)
}

export function getEventById(id: string): Event | null {
  const db = getDatabase()
  const row = db.getFirstSync<any>(`SELECT * FROM events WHERE id = ?`, [id])
  return row ? parseEvent(row) : null
}

export function insertEvent(event: Event): void {
  const db = getDatabase()
  db.runSync(
    `INSERT INTO events (id, title, description, category, startDateTime, endDateTime,
      locationName, locationAddress, organizerName, capacity, registeredCount,
      imageUrl, tags, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id, event.title, event.description, event.category,
      event.startDateTime, event.endDateTime ?? null,
      event.locationName, event.locationAddress ?? null,
      event.organizerName || null, event.capacity ?? null,
      event.registeredCount, event.imageUrl ?? null,
      event.tags ? JSON.stringify(event.tags) : null,
      event.createdAt,
    ]
  )
}

export function updateEvent(event: Event): void {
  const db = getDatabase()
  db.runSync(
    `UPDATE events SET title=?, description=?, category=?, startDateTime=?,
      endDateTime=?, locationName=?, locationAddress=?, organizerName=?,
      capacity=?, imageUrl=?, tags=?
     WHERE id=?`,
    [
      event.title, event.description, event.category,
      event.startDateTime, event.endDateTime ?? null,
      event.locationName, event.locationAddress ?? null,
      event.organizerName || null, event.capacity ?? null,
      event.imageUrl ?? null,
      event.tags ? JSON.stringify(event.tags) : null,
      event.id,
    ]
  )
}

export function deleteEvent(id: string): void {
  const db = getDatabase()
  db.runSync(`DELETE FROM events WHERE id = ?`, [id])
}

function parseEvent(row: any): Event {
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