import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native'
import { useState, useCallback } from 'react'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { useAuth } from '../../context/AuthContext'
import { getUserRegistrations, cancelRegistration } from '../../database/registrations'
import EventCard from '../../components/EventCard'
import { Event } from '../../types'

type SectionItem =
  | { type: 'header'; label: string; key: string }
  | { type: 'event'; data: Event; key: string }

export default function RegistrationsScreen() {
  const navigation = useNavigation<any>()
  const { user } = useAuth()
  const [registrations, setRegistrations] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadRegistrations = useCallback(() => {
    if (!user) return
    try {
      const data = getUserRegistrations(user.id)
      setRegistrations(data)
    } catch (e) {
      console.log(e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [user])

  useFocusEffect(
    useCallback(() => {
      loadRegistrations()
    }, [loadRegistrations])
  )

  const handleCancel = (event: Event) => {
    if (!user) return
    const isPast = new Date(event.startDateTime) < new Date()

    Alert.alert(
      'Se désinscrire',
      isPast
        ? `Voulez-vous supprimer "${event.title}" de vos inscriptions ?`
        : `Voulez-vous vous désinscrire de "${event.title}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Se désinscrire',
          style: 'destructive',
          onPress: () => {
            cancelRegistration(user.id, event.id)
            loadRegistrations()
          },
        },
      ]
    )
  }

  const upcoming = registrations.filter((e) => new Date(e.startDateTime) >= new Date())
  const past = registrations.filter((e) => new Date(e.startDateTime) < new Date())

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    )
  }

  const allSections: SectionItem[] = [
    ...(upcoming.length > 0
      ? [{ type: 'header' as const, label: `📅 À venir (${upcoming.length})`, key: 'header-upcoming' }, ...upcoming.map((e) => ({ type: 'event' as const, data: e, key: e.id }))]
      : []),
    ...(past.length > 0
      ? [{ type: 'header' as const, label: `🕐 Passés (${past.length})`, key: 'header-past' }, ...past.map((e) => ({ type: 'event' as const, data: e, key: e.id }))]
      : []),
  ]

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Mes Inscriptions</Text>
          <Text style={styles.subtitle}>
            {registrations.length} inscription{registrations.length !== 1 ? 's' : ''} au total
          </Text>
        </View>
        <View style={styles.headerIcon}>
          <Text style={{ fontSize: 26 }}>🎟️</Text>
        </View>
      </View>

      {/* STATS ROW */}
      {registrations.length > 0 && (
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{upcoming.length}</Text>
            <Text style={styles.statLabel}>À venir</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#F1F5F9' }]}>
            <Text style={[styles.statNumber, { color: '#94A3B8' }]}>{past.length}</Text>
            <Text style={styles.statLabel}>Passés</Text>
          </View>
        </View>
      )}

      <FlatList
        data={allSections}
        keyExtractor={(item) => item.key}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110, paddingTop: 4 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true)
              loadRegistrations()
            }}
            tintColor="#6366F1"
          />
        }
        renderItem={({ item }) => {
          if (item.type === 'header') {
            return (
              <Text style={styles.sectionHeader}>{item.label as string}</Text>
            )
          }
          const event = item.data as Event
          const isPast = new Date(event.startDateTime) < new Date()
          return (
            <EventCard
              event={event}
              onPress={() => navigation.navigate('StudentEventDetails', { eventId: event.id })}
              rightElement={
                <TouchableOpacity
                  onPress={() => handleCancel(event)}
                  style={[styles.cancelBtn, isPast && styles.cancelBtnPast]}
                >
                  <Text style={[styles.cancelText, isPast && styles.cancelTextPast]}>
                    {isPast ? '🗑️ Supprimer' : '✕ Annuler'}
                  </Text>
                </TouchableOpacity>
              }
            />
          )
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 52 }}>🎟️</Text>
            <Text style={styles.emptyTitle}>Aucune inscription</Text>
            <Text style={styles.emptySubtitle}>
              Inscrivez-vous à des événements pour les retrouver ici
            </Text>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4FF',
    paddingHorizontal: 16,
    paddingTop: 56,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#E0E7FF',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#6366F1',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  cancelBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  cancelBtnPast: {
    backgroundColor: '#F1F5F9',
  },
  cancelText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
  },
  cancelTextPast: {
    color: '#94A3B8',
  },
  empty: {
    marginTop: 80,
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F4FF',
  },
})