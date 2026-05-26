import React, { useEffect, useState, useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StatusBar,
  Modal,
  Share,
  SafeAreaView,
} from 'react-native'

import { useRoute, useNavigation } from '@react-navigation/native'
import { getEventById } from '../../../database/events'
import { Event } from '../../../types'
import { getDatabase } from '../../../database/init'
import uuid from 'react-native-uuid'
import { useAuth } from '../../../context/AuthContext'

import {
  scheduleEventReminder,
  cancelEventReminder,
  ReminderDelay,
  REMINDER_LABELS,
} from '../../../services/notifications'

import { useNotificationStorage } from '../../../hooks/useNotificationStorage'

const CATEGORY_COLORS: Record<string, string> = {
  Talk: '#6366F1',
  Workshop: '#10B981',
  Club: '#F59E0B',
  Exam: '#EF4444',
  Other: '#94A3B8',
}

const CATEGORY_ICONS: Record<string, string> = {
  Talk: '🎤',
  Workshop: '🛠️',
  Club: '🏅',
  Exam: '📝',
  Other: '✨',
}

// ─── Helper : formate le message de partage ───────────────────────────────────

function buildShareMessage(event: Event): string {
  const catIcon = CATEGORY_ICONS[event.category] ?? '✨'

  const startDate = new Date(event.startDateTime)
  const dateStr = startDate.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  const timeStr = startDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const endDate = event.endDateTime ? new Date(event.endDateTime) : null
  const endTimeStr = endDate
    ? ` → ${endDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
    : ''

  const location = event.locationAddress
    ? `${event.locationName} · ${event.locationAddress}`
    : event.locationName

  const capacityLine =
    event.capacity != null
      ? `👥 ${event.registeredCount}/${event.capacity} inscrits\n`
      : ''

  // Description tronquée à 120 chars
  const shortDesc =
    event.description.length > 120
      ? event.description.slice(0, 117) + '…'
      : event.description

  const link = `https://campusevents.ma/events/${event.id}`

  return (
    `${catIcon} ${event.title}\n\n` +
    `📅 ${dateStr} à ${timeStr}${endTimeStr}\n` +
    `📍 ${location}\n` +
    (event.organizerName ? `👤 Organisé par ${event.organizerName}\n` : '') +
    capacityLine +
    `\n📝 ${shortDesc}\n\n` +
    `🔗 Voir l'événement : ${link}\n\n` +
    `Partagé depuis CampusEvents 📱`
  )
}

// ─── Composant principal ──────────────────────────────────────────────────────

export default function StudentEventDetails() {
  const route = useRoute<any>()
  const navigation = useNavigation<any>()
  const { user } = useAuth()

  const { saveNotifId, getNotifId, removeNotifId } =
    useNotificationStorage(user?.id)

  const { eventId } = route.params

  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)
  const [showReminderModal, setShowReminderModal] = useState(false)

  const refresh = () => setRefreshTick((t) => t + 1)

  useEffect(() => {
    const data = getEventById(eventId)
    setEvent(data)
    setLoading(false)
  }, [eventId, refreshTick])

  const isPast = useMemo(() => {
    if (!event) return false
    return new Date(event.startDateTime) < new Date()
  }, [event])

  const isFull = useMemo(() => {
    if (!event?.capacity) return false
    return event.registeredCount >= event.capacity
  }, [event])

  const isRegistered = useMemo(() => {
    if (!event || !user) return false
    const db = getDatabase()
    const row = db.getFirstSync(
      `SELECT * FROM registrations WHERE eventId=? AND userId=?`,
      [event.id, user.id]
    )
    return !!row
  }, [event, user, refreshTick])

  const isFavorite = useMemo(() => {
    if (!event || !user) return false
    const db = getDatabase()
    const row = db.getFirstSync(
      `SELECT * FROM favorites WHERE eventId=? AND userId=?`,
      [event.id, user.id]
    )
    return !!row
  }, [event, user, refreshTick])

  // ── Favoris ───────────────────────────────────────────────────────────────

  const toggleFavorite = () => {
    if (!event || !user) return
    const db = getDatabase()
    if (isFavorite) {
      db.runSync(
        `DELETE FROM favorites WHERE eventId=? AND userId=?`,
        [event.id, user.id]
      )
    } else {
      db.runSync(
        `INSERT OR IGNORE INTO favorites (eventId, userId, createdAt) VALUES (?, ?, ?)`,
        [event.id, user.id, new Date().toISOString()]
      )
    }
    refresh()
  }

  // ── 📤 Partage ────────────────────────────────────────────────────────────

  const handleShare = async () => {
    if (!event) return
    try {
      const message = buildShareMessage(event)
      // On met TOUT dans message — c'est le seul champ
      // que WhatsApp, SMS, Telegram et la majorité des apps lisent.
      // Ne pas passer url séparément : certaines apps (WhatsApp iOS)
      // n'affichent que l'url et ignorent message.
      await Share.share({ message })
    } catch (error) {
      // Annulé par l'utilisateur ou erreur — on ignore silencieusement
    }
  }

  // ── Inscription + rappel ──────────────────────────────────────────────────

  const registerWithReminder = async (delay: ReminderDelay) => {
    if (!event || !user) return
    try {
      const db = getDatabase()
      db.runSync(
        `INSERT INTO registrations (id, eventId, userId, createdAt, status) VALUES (?, ?, ?, ?, 'confirmed')`,
        [String(uuid.v4()), event.id, user.id, new Date().toISOString()]
      )
      db.runSync(
        `UPDATE events SET registeredCount = registeredCount + 1 WHERE id=?`,
        [event.id]
      )
      const notifId = await scheduleEventReminder(event, delay)
      if (notifId) await saveNotifId(event.id, notifId)
      setShowReminderModal(false)
      Alert.alert('Inscription confirmée 🎉', `Rappel programmé ${REMINDER_LABELS[delay]}.`)
      refresh()
    } catch (error) {
      console.error(error)
      Alert.alert('Erreur', "Impossible d'effectuer l'inscription.")
    }
  }

  const unregisterEvent = async () => {
    if (!event || !user) return
    try {
      const db = getDatabase()
      db.runSync(
        `DELETE FROM registrations WHERE eventId=? AND userId=?`,
        [event.id, user.id]
      )
      db.runSync(
        `UPDATE events SET registeredCount = MAX(registeredCount - 1, 0) WHERE id=?`,
        [event.id]
      )
      const notifId = await getNotifId(event.id)
      if (notifId) {
        await cancelEventReminder(notifId)
        await removeNotifId(event.id)
      }
      Alert.alert('Désinscription', 'Votre rappel a été supprimé.')
      refresh()
    } catch (error) {
      console.error(error)
      Alert.alert('Erreur', 'Impossible de se désinscrire.')
    }
  }

  const toggleRegistration = () => {
    if (!event || !user) return
    if (isPast) {
      Alert.alert('Événement passé', 'Cet événement est déjà terminé.')
      return
    }
    if (isFull && !isRegistered) {
      Alert.alert('Complet', 'Cet événement affiche complet.')
      return
    }
    if (isRegistered) {
      Alert.alert(
        'Se désinscrire',
        'Voulez-vous vous désinscrire ?',
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Se désinscrire', style: 'destructive', onPress: unregisterEvent },
        ]
      )
      return
    }
    setShowReminderModal(true)
  }

  // ── Rendu chargement / introuvable ────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    )
  }

  if (!event) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 48 }}>🔍</Text>
        <Text style={styles.notFoundText}>Événement introuvable</Text>
      </View>
    )
  }

  const catColor = CATEGORY_COLORS[event.category] ?? '#94A3B8'
  const catIcon  = CATEGORY_ICONS[event.category]  ?? '✨'
  const startDate = new Date(event.startDateTime)
  const endDate   = event.endDateTime ? new Date(event.endDateTime) : null
  const spotsLeft = event.capacity != null ? event.capacity - event.registeredCount : null

  // ── Rendu principal ───────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F0F4FF" />

      {/* ── TOP BAR : retour + partage + favori ── */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
          <Text style={styles.backLabel}>Retour</Text>
        </TouchableOpacity>

        {/* Boutons droite : partage + favori */}
        <View style={styles.topActions}>
          <TouchableOpacity onPress={handleShare} style={styles.topActionBtn}>
            <Text style={styles.topActionIcon}>📤</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={toggleFavorite} style={styles.topActionBtn}>
            <Text style={{ fontSize: 22 }}>{isFavorite ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── SCROLL ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
      >

        {/* HERO CARD */}
        <View style={[styles.heroCard, { borderLeftColor: catColor }]}>
          <View style={styles.heroHeader}>
            <View style={[styles.catBadge, { backgroundColor: catColor + '20' }]}>
              <Text style={styles.catIcon}>{catIcon}</Text>
              <Text style={[styles.catLabel, { color: catColor }]}>{event.category}</Text>
            </View>

            <View style={styles.statusBadges}>
              {isPast && (
                <View style={styles.badgeDanger}>
                  <Text style={styles.badgeDangerText}>Terminé</Text>
                </View>
              )}
              {!isPast && isFull && (
                <View style={styles.badgeWarning}>
                  <Text style={styles.badgeWarningText}>Complet</Text>
                </View>
              )}
              {!isPast && !isFull && (
                <View style={styles.badgeSuccess}>
                  <Text style={styles.badgeSuccessText}>Disponible</Text>
                </View>
              )}
            </View>
          </View>

          <Text style={styles.eventTitle}>{event.title}</Text>
          {event.organizerName && (
            <Text style={styles.organizer}>Par {event.organizerName}</Text>
          )}
        </View>

        {/* INFO GRID */}
        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <Text style={styles.infoCardIcon}>📅</Text>
            <Text style={styles.infoCardLabel}>Date</Text>
            <Text style={styles.infoCardValue}>
              {startDate.toLocaleDateString('fr-FR', {
                day: '2-digit', month: 'long', year: 'numeric',
              })}
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoCardIcon}>🕐</Text>
            <Text style={styles.infoCardLabel}>Heure</Text>
            <Text style={styles.infoCardValue}>
              {startDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              {endDate
                ? ` → ${endDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoCardIcon}>📍</Text>
            <Text style={styles.infoCardLabel}>Lieu</Text>
            <Text style={styles.infoCardValue} numberOfLines={2}>{event.locationName}</Text>
            {event.locationAddress && (
              <Text style={styles.infoCardSub}>{event.locationAddress}</Text>
            )}
          </View>

          {event.capacity != null && (
            <View style={styles.infoCard}>
              <Text style={styles.infoCardIcon}>👥</Text>
              <Text style={styles.infoCardLabel}>Participants</Text>
              <Text style={styles.infoCardValue}>
                {event.registeredCount} / {event.capacity}
              </Text>
              {spotsLeft !== null && spotsLeft > 0 && !isPast && (
                <Text style={[styles.infoCardSub, { color: '#10B981' }]}>
                  {spotsLeft} place{spotsLeft > 1 ? 's' : ''} restante{spotsLeft > 1 ? 's' : ''}
                </Text>
              )}
            </View>
          )}
        </View>

        {/* CAPACITÉ BAR */}
        {event.capacity != null && (
          <View style={styles.section}>
            <View style={styles.capacityBarBg}>
              <View
                style={[
                  styles.capacityBarFill,
                  {
                    width: `${Math.min((event.registeredCount / event.capacity) * 100, 100)}%`,
                    backgroundColor: isFull ? '#EF4444' : '#6366F1',
                  },
                ]}
              />
            </View>
            <Text style={styles.capacityText}>
              {isFull ? 'Complet' : `${Math.round((event.registeredCount / event.capacity) * 100)}% rempli`}
            </Text>
          </View>
        )}

        {/* DESCRIPTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📋 Description</Text>
          <View style={styles.descCard}>
            <Text style={styles.descText}>{event.description}</Text>
          </View>
        </View>

        {/* TAGS */}
        {event.tags && event.tags.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🏷️ Tags</Text>
            <View style={styles.tagsRow}>
              {event.tags.map((t, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 🔔 RAPPEL INFO */}
        {!isPast && (
          <View style={styles.reminderInfoCard}>
            <Text style={styles.reminderInfoTitle}>🔔 Rappel automatique</Text>
            <Text style={styles.reminderInfoText}>
              Recevez une notification avant le début de l'événement :
            </Text>
            <View style={styles.reminderChips}>
              {['1h avant', '2h avant', '24h avant'].map((label) => (
                <View key={label} style={styles.reminderChip}>
                  <Text style={styles.reminderChipText}>{label}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.reminderSmall}>
              Le choix du rappel apparaîtra après l'inscription.
            </Text>
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* ── BOTTOM BAR : inscription uniquement ── */}
      <View style={[styles.bottomBar, { position: 'absolute', bottom: 0, left: 0, right: 0 }]}>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            isRegistered && styles.actionBtnRegistered,
            (isPast || (isFull && !isRegistered)) && styles.actionBtnDisabled,
          ]}
          onPress={toggleRegistration}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.actionBtnText,
              (isPast || (isFull && !isRegistered)) && styles.actionBtnTextDisabled,
            ]}
            numberOfLines={2}
            allowFontScaling={false}
          >
            {isRegistered
              ? '✓ Inscrit — Se désinscrire'
              : isPast
              ? 'Événement terminé'
              : isFull
              ? 'Complet'
              : "S'inscrire à cet événement"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── MODAL RAPPEL ── */}
      <Modal visible={showReminderModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>🔔 Choisir un rappel</Text>
            <Text style={styles.modalSubtitle}>
              Quand souhaitez-vous recevoir une notification ?
            </Text>

            {([60, 120, 1440] as ReminderDelay[]).map((delay) => (
              <TouchableOpacity
                key={delay}
                style={styles.reminderBtn}
                onPress={() => registerWithReminder(delay)}
                activeOpacity={0.85}
              >
                <Text style={styles.reminderBtnIcon}>
                  {delay === 60 ? '⏰' : delay === 120 ? '🕑' : '📅'}
                </Text>
                <Text style={styles.reminderBtnText}>{REMINDER_LABELS[delay]}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={() => setShowReminderModal(false)}
            >
              <Text style={styles.cancelModalText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F0F4FF' },

  center: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#F0F4FF', gap: 12,
  },
  notFoundText: { fontSize: 16, color: '#64748B', fontWeight: '600' },

  // ── Top Bar ──
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
    backgroundColor: '#F0F4FF',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  backIcon: { fontSize: 18, color: '#6366F1', fontWeight: '700' },
  backLabel: { fontSize: 14, color: '#6366F1', fontWeight: '700' },

  // 📤 boutons droite (partage + favori côte à côte)
  topActions: {
    flexDirection: 'row',
    gap: 10,
  },
  topActionBtn: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topActionIcon: { fontSize: 20 },

  // ── Scroll ──
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 8 },

  // ── Hero ──
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderLeftWidth: 5,
    shadowColor: '#1E293B',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 8,
  },
  catBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
  },
  catIcon: { fontSize: 14 },
  catLabel: { fontSize: 13, fontWeight: '700' },
  statusBadges: { flexDirection: 'row', gap: 6 },
  badgeDanger: { backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeDangerText: { color: '#DC2626', fontSize: 12, fontWeight: '700' },
  badgeWarning: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeWarningText: { color: '#D97706', fontSize: 12, fontWeight: '700' },
  badgeSuccess: { backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeSuccessText: { color: '#16A34A', fontSize: 12, fontWeight: '700' },
  eventTitle: { fontSize: 22, fontWeight: '800', color: '#0F172A', lineHeight: 30, marginBottom: 8 },
  organizer: { fontSize: 14, color: '#64748B', fontWeight: '500' },

  // ── Info Grid ──
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  infoCard: {
    flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 16, padding: 14,
    shadowColor: '#1E293B', shadowOpacity: 0.05, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  infoCardIcon: { fontSize: 20, marginBottom: 6 },
  infoCardLabel: { fontSize: 11, color: '#94A3B8', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  infoCardValue: { fontSize: 14, fontWeight: '700', color: '#1E293B', lineHeight: 20 },
  infoCardSub: { fontSize: 12, color: '#64748B', marginTop: 2 },

  // ── Capacité bar ──
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B', marginBottom: 10 },
  capacityBarBg: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  capacityBarFill: { height: '100%', borderRadius: 4 },
  capacityText: { fontSize: 12, color: '#64748B', fontWeight: '600', textAlign: 'right' },

  // ── Description ──
  descCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    shadowColor: '#1E293B', shadowOpacity: 0.05, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  descText: { fontSize: 14, color: '#334155', lineHeight: 22 },

  // ── Tags ──
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#E0E7FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tagText: { color: '#4338CA', fontSize: 13, fontWeight: '600' },

  // ── 🔔 Rappel info ──
  reminderInfoCard: {
    backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16,
    marginBottom: 16, borderWidth: 1, borderColor: '#E0E7FF',
  },
  reminderInfoTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 8 },
  reminderInfoText: { fontSize: 14, color: '#64748B', lineHeight: 20, marginBottom: 14 },
  reminderChips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 10 },
  reminderChip: { backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  reminderChipText: { color: '#4338CA', fontSize: 13, fontWeight: '700' },
  reminderSmall: { fontSize: 12, color: '#94A3B8', fontStyle: 'italic' },

  // ── Bottom Bar ──
  bottomBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 28,
    backgroundColor: '#F0F4FF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },

  actionBtn: {
    flex: 1,
    backgroundColor: '#6366F1',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366F1',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  actionBtnRegistered: { backgroundColor: '#10B981', shadowColor: '#10B981' },
  actionBtnDisabled: { backgroundColor: '#E2E8F0', shadowOpacity: 0, elevation: 0 },
  actionBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  actionBtnTextDisabled: { color: '#94A3B8' },

  // ── Modal rappel ──
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 44,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginBottom: 6 },
  modalSubtitle: { fontSize: 14, color: '#64748B', marginBottom: 20, lineHeight: 20 },

  reminderBtn: {
    backgroundColor: '#EEF2FF', borderRadius: 14,
    paddingVertical: 16, paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginBottom: 12,
  },
  reminderBtnIcon: { fontSize: 20 },
  reminderBtnText: { color: '#4338CA', fontWeight: '700', fontSize: 15 },

  cancelModalBtn: { marginTop: 4, paddingVertical: 14, alignItems: 'center' },
  cancelModalText: { color: '#94A3B8', fontWeight: '700', fontSize: 14 },
})