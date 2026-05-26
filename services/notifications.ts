/**
 * notifications.ts — Service de notifications push locales
 *
 * Gère les rappels automatiques avant les événements inscrits.
 * Utilise expo-notifications pour planifier des notifications locales.
 *
 * PLACEMENT : services/notifications.ts
 *
 * FONCTIONNEMENT :
 *   - À l'inscription  : scheduleEventReminder() → planifie 1 notif
 *   - À la désinscription : cancelEventReminder() → annule la notif
 *   - Au démarrage app : requestNotificationPermissions() → demande la permission
 *   - À la déconnexion : cancelAllReminders() → annule toutes les notifs
 */

import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { Event } from '../types'

// ─── Configuration globale du handler ────────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

// ─── Types ────────────────────────────────────────────────────────────────────

export type ReminderDelay = 60 | 120 | 1440 // minutes avant l'événement

export const REMINDER_LABELS: Record<ReminderDelay, string> = {
  60: '1 heure avant',
  120: '2 heures avant',
  1440: '24 heures avant',
}

// ─── Permissions ──────────────────────────────────────────────────────────────

/**
 * Demande la permission d'envoyer des notifications.
 * Retourne true si accordée.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('event-reminders', {
      name: 'Rappels événements',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6366F1',
      sound: 'default',
    })
  }

  const existingPermissions = await Notifications.getPermissionsAsync()

  const existingGranted =
    (existingPermissions as any).granted === true ||
    (existingPermissions as any).status === 'granted'

  if (existingGranted) {
    return true
  }

  const requestedPermissions = await Notifications.requestPermissionsAsync()
  const requestedGranted =
    (requestedPermissions as any).granted === true ||
    (requestedPermissions as any).status === 'granted'

  return requestedGranted
}

// ─── Planification ────────────────────────────────────────────────────────────

/**
 * Planifie un rappel local pour un événement.
 *
 * @param event    L'événement concerné
 * @param delayMin Nombre de minutes avant l'événement (défaut : 60 min)
 * @returns        L'identifiant de la notification ou null si impossible
 */
export async function scheduleEventReminder(
  event: Event,
  delayMin: ReminderDelay = 60
): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermissions()
    if (!hasPermission) {
      // ✅ CORRECTION : suppression du console.warn en production
      return null
    }

    const eventStart = new Date(event.startDateTime)
    const reminderTime = new Date(eventStart.getTime() - delayMin * 60 * 1000)
    const now = new Date()

    // Ne pas planifier si le rappel est déjà dans le passé
    if (reminderTime <= now) {
      return null
    }

    const delayLabel = REMINDER_LABELS[delayMin]
    const dateStr = eventStart.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    })
    const timeStr = eventStart.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `🔔 Rappel — ${event.title}`,
        body: `Dans ${delayLabel} · ${dateStr} à ${timeStr} · ${event.locationName}`,
        data: {
          eventId: event.id,
          type: 'event-reminder',
        },
        sound: 'default',
        badge: 1,
        color: '#6366F1',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderTime,
      },
    })

    // ✅ CORRECTION : suppression du console.log de debug en production
    return notificationId
  } catch {
    // Erreur silencieuse — l'inscription se poursuit même sans notification
    return null
  }
}

/**
 * Annule un rappel précédemment planifié.
 *
 * @param notificationId L'ID retourné par scheduleEventReminder()
 */
export async function cancelEventReminder(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId)
    // ✅ CORRECTION : suppression du console.log de debug en production
  } catch {
    // Erreur silencieuse
  }
}

/**
 * Annule TOUTES les notifications planifiées.
 * ✅ Appelé lors de la déconnexion de l'utilisateur (AuthContext).
 */
export async function cancelAllReminders(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync()
  } catch {
    // Erreur silencieuse
  }
}

/**
 * Retourne toutes les notifications planifiées.
 */
export async function getScheduledReminders(): Promise<Notifications.NotificationRequest[]> {
  return await Notifications.getAllScheduledNotificationsAsync()
}