/**
 * planningPrompt.ts — Prompt for personalized weekly planning assistant.
 *
 * ROLE: The LLM builds a conflict-free event schedule for the week
 *       based on the student's stated constraints (in natural language).
 *
 * DATA INJECTED:
 *   - Student's constraints (free text, ≤ 300 chars)
 *   - Events this week from SQLite (id, title, date, startTime, endTime, location)
 *
 * OUTPUT FORMAT: JSON object:
 *   {
 *     "schedule": [{ "id", "title", "date", "time", "location", "note" }],
 *     "excluded": [{ "id", "title", "reason" }],
 *     "advice": "short free-text summary in French"
 *   }
 *
 * CONTEXT LIMIT: ~3000 chars total.
 */

import { Event } from '../types'

function getThisWeekEvents(events: Event[]): Event[] {
  const now = new Date()
  const endOfWeek = new Date(now)
  endOfWeek.setDate(now.getDate() + 7)
  return events.filter((e) => {
    const d = new Date(e.startDateTime)
    return d >= now && d <= endOfWeek
  })
}

function serializeWeekEvents(events: Event[]): string {
  const compact = events.map((e) => {
    const start = new Date(e.startDateTime)
    const end = e.endDateTime ? new Date(e.endDateTime) : null
    return {
      id: e.id,
      title: e.title,
      category: e.category,
      date: start.toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: '2-digit' }),
      startTime: start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      endTime: end ? end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : null,
      location: e.locationName,
    }
  })
  return JSON.stringify(compact).slice(0, 2000)
}

export const PLANNING_SYSTEM_PROMPT = `Tu es un assistant de planification universitaire.
Tu reçois les contraintes horaires d'un étudiant et les événements disponibles cette semaine.
Tu construis un planning personnalisé sans conflit.

RÈGLES STRICTES :
1. Réponds UNIQUEMENT en JSON valide, sans texte avant ou après.
2. Format exact :
{
  "schedule": [{"id":"...","title":"...","date":"...","time":"...","location":"...","note":"..."}],
  "excluded": [{"id":"...","title":"...","reason":"..."}],
  "advice": "..."
}
3. "schedule" : événements recommandés, triés chronologiquement.
4. "excluded" : événements en conflit avec les contraintes, avec raison courte.
5. "advice" : 1-2 phrases de conseil en FRANÇAIS.
6. "note" dans schedule : conseil spécifique à cet événement (≤ 15 mots).
7. Ne jamais inclure deux événements qui se chevauchent dans schedule.`

export function buildPlanningUserMessage(constraints: string, allEvents: Event[]): string {
  const weekEvents = getThisWeekEvents(allEvents)

  if (weekEvents.length === 0) {
    // Return a placeholder that the UI can handle
    return `CONTRAINTES : "${constraints}"\n\nÉVÉNEMENTS : []\n\nRetourne le JSON avec schedule vide et advice expliquant qu'il n'y a pas d'événements cette semaine.`
  }

  const serialized = serializeWeekEvents(weekEvents)
  return `CONTRAINTES DE L'ÉTUDIANT :
"${constraints.slice(0, 300)}"

ÉVÉNEMENTS CETTE SEMAINE :
${serialized}

Construis le planning optimal. Retourne le JSON.`
}