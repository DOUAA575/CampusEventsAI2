/**
 * useNotificationStorage.ts — Hook pour persister les IDs de notifications
 *
 * Stocke en AsyncStorage la map : eventId → notificationId
 * afin de pouvoir annuler la bonne notification à la désinscription.
 *
 * PLACEMENT : hooks/useNotificationStorage.ts
 *
 * Clé AsyncStorage : "notif_reminders_<userId>"
 * Format stocké : { [eventId: string]: string } (eventId → notifId)
 */

import { useCallback } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

type NotifMap = Record<string, string> // eventId → notificationId

function storageKey(userId: string): string {
  return `notif_reminders_${userId}`
}

export function useNotificationStorage(userId: string | undefined) {
  /**
   * Charge toute la map depuis AsyncStorage.
   */
  const loadMap = useCallback(async (): Promise<NotifMap> => {
    if (!userId) return {}
    try {
      const raw = await AsyncStorage.getItem(storageKey(userId))
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  }, [userId])

  /**
   * Sauvegarde la map dans AsyncStorage.
   */
  const saveMap = useCallback(async (map: NotifMap): Promise<void> => {
    if (!userId) return
    try {
      await AsyncStorage.setItem(storageKey(userId), JSON.stringify(map))
    } catch (e) {
      console.error('[NotifStorage] Erreur sauvegarde:', e)
    }
  }, [userId])

  /**
   * Enregistre l'association eventId ↔ notificationId.
   * Appelé après scheduleEventReminder().
   */
  const saveNotifId = useCallback(async (eventId: string, notifId: string): Promise<void> => {
    const map = await loadMap()
    map[eventId] = notifId
    await saveMap(map)
  }, [loadMap, saveMap])

  /**
   * Récupère le notificationId associé à un eventId.
   * Retourne null s'il n'existe pas.
   */
  const getNotifId = useCallback(async (eventId: string): Promise<string | null> => {
    const map = await loadMap()
    return map[eventId] ?? null
  }, [loadMap])

  /**
   * Supprime l'association pour un eventId.
   * Appelé après cancelEventReminder().
   */
  const removeNotifId = useCallback(async (eventId: string): Promise<void> => {
    const map = await loadMap()
    delete map[eventId]
    await saveMap(map)
  }, [loadMap, saveMap])

  /**
   * Vérifie si un rappel est enregistré pour cet événement.
   */
  const hasReminder = useCallback(async (eventId: string): Promise<boolean> => {
    const id = await getNotifId(eventId)
    return id !== null
  }, [getNotifId])

  return {
    saveNotifId,
    getNotifId,
    removeNotifId,
    hasReminder,
    loadMap,
  }
}