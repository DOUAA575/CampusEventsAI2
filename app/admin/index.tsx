// admin/index.tsx

import { useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native'

import { useFocusEffect, useNavigation } from '@react-navigation/native'

import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'

import { useAuth } from '../../context/AuthContext'
import {
  getAllEvents,
  deleteEvent,
} from '../../database/events'

import { Event } from '../../types'

const CATEGORY_COLORS: Record<string, string> = {
  Talk: '#6366F1',
  Workshop: '#10B981',
  Club: '#F59E0B',
  Exam: '#9c9494',
  Other: '#94A3B8',
}

export default function AdminIndex() {
  const { logout } = useAuth()

  const navigation = useNavigation<any>()

  const [events, setEvents] = useState<Event[]>([])
  const [refreshing, setRefreshing] =
    useState(false)

  const loadEvents = useCallback(() => {
    try {
      const data = getAllEvents()
      setEvents(data)
    } catch (e) {
      console.error(e)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      loadEvents()
    }, [loadEvents])
  )

  // ─────────────────────────────
  // 📦 EXPORT JSON
  // ─────────────────────────────
  const exportEventsJSON = async () => {
    try {
      const data = getAllEvents()

      const json = JSON.stringify(
        data,
        null,
        2
      )

      const fileUri =
        FileSystem.documentDirectory +
        `campus-events-${Date.now()}.json`

      await FileSystem.writeAsStringAsync(
        fileUri,
        json,
        {
          encoding:
            FileSystem.EncodingType.UTF8,
        }
      )

      const canShare =
        await Sharing.isAvailableAsync()

      if (!canShare) {
        Alert.alert(
          'Export réussi',
          `Fichier sauvegardé : ${fileUri}`
        )
        return
      }

      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle:
          'Exporter le catalogue des événements',
        UTI: 'public.json',
      })
    } catch (error) {
      console.error(error)

      Alert.alert(
        'Erreur',
        "Impossible d'exporter les événements."
      )
    }
  }

  const handleDelete = (event: Event) => {
    Alert.alert(
      "Supprimer l'événement",
      `Voulez-vous vraiment supprimer "${event.title}" ?\nCette action est irréversible.`,
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            deleteEvent(event.id)
            loadEvents()
          },
        },
      ]
    )
  }

  const onRefresh = () => {
    setRefreshing(true)
    loadEvents()
    setRefreshing(false)
  }

  const renderEvent = ({
    item,
  }: {
    item: Event
  }) => {
    const isPast =
      new Date(item.startDateTime) <
      new Date()

    const color =
      CATEGORY_COLORS[item.category] ??
      '#94A3B8'

    const date = new Date(
      item.startDateTime
    )

    const dateStr =
      date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })

    const timeStr =
      date.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })

    return (
      <View
        style={[
          styles.card,
          isPast && styles.cardPast,
        ]}
      >
        {/* Header carte */}
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.categoryBadge,
              {
                backgroundColor:
                  color + '20',
              },
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                { color },
              ]}
            >
              {item.category}
            </Text>
          </View>

          {isPast && (
            <View style={styles.pastBadge}>
              <Text style={styles.pastText}>
                Passé
              </Text>
            </View>
          )}
        </View>

        {/* Titre */}
        <Text
          style={styles.cardTitle}
          numberOfLines={2}
        >
          {item.title}
        </Text>

        {/* Infos */}
        <View style={styles.cardInfo}>
          <Text style={styles.infoText}>
            📅 {dateStr} à {timeStr}
          </Text>

          <Text style={styles.infoText}>
            📍 {item.locationName}
          </Text>

          {item.organizerName ? (
            <Text style={styles.infoText}>
              👤 {item.organizerName}
            </Text>
          ) : null}

          {item.capacity ? (
            <Text style={styles.infoText}>
              👥 {item.registeredCount}/
              {item.capacity} inscrits
            </Text>
          ) : null}
        </View>

        {/* Actions */}
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() =>
              navigation.navigate(
                'AdminCreate',
                {
                  eventId: item.id,
                }
              )
            }
          >
            <Text style={styles.editBtnText}>
              ✏️ Modifier
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() =>
              handleDelete(item)
            }
          >
            <Text
              style={styles.deleteBtnText}
            >
              🗑️ Supprimer
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            🛠️ Espace Admin
          </Text>

          <Text style={styles.headerSub}>
            {events.length} événement
            {events.length !== 1
              ? 's'
              : ''}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={logout}
        >
          <Text style={styles.logoutText}>
            Déconnexion
          </Text>
        </TouchableOpacity>
      </View>

      {/* CREATE */}
      <TouchableOpacity
        style={styles.createBtn}
        onPress={() =>
          navigation.navigate(
            'AdminCreate'
          )
        }
        activeOpacity={0.85}
      >
        <Text style={styles.createBtnText}>
          ＋ Créer un événement
        </Text>
      </TouchableOpacity>

      {/* EXPORT JSON */}
      <TouchableOpacity
        style={styles.exportBtn}
        onPress={exportEventsJSON}
        activeOpacity={0.85}
      >
        <Text style={styles.exportBtnText}>
          📦 Exporter le catalogue JSON
        </Text>
      </TouchableOpacity>

      {/* LISTE */}
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        contentContainerStyle={
          events.length === 0
            ? styles.emptyContainer
            : styles.list
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#4F46E5"
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>
              📭
            </Text>

            <Text style={styles.emptyText}>
              Aucun événement
            </Text>

            <Text
              style={styles.emptySubText}
            >
              Créez votre premier
              événement !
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
    backgroundColor: '#F8FAFC',
    paddingTop: 56,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E293B',
  },

  headerSub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },

  logoutBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },

  logoutText: {
    color: '#DC2626',
    fontWeight: '600',
    fontSize: 13,
  },

  createBtn: {
    backgroundColor: '#4F46E5',
    marginHorizontal: 20,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#4F46E5',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 4,
  },

  createBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },

  // 📦 EXPORT
  exportBtn: {
    backgroundColor: '#0F172A',
    marginHorizontal: 20,
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    marginBottom: 16,
  },

  exportBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },

  list: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  emptyContainer: {
    flex: 1,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#1E293B',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  cardPast: {
    opacity: 0.7,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },

  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },

  categoryText: {
    fontSize: 12,
    fontWeight: '700',
  },

  pastBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },

  pastText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 10,
  },

  cardInfo: {
    gap: 4,
    marginBottom: 14,
  },

  infoText: {
    fontSize: 13,
    color: '#64748B',
  },

  cardActions: {
    flexDirection: 'row',
    gap: 10,
  },

  editBtn: {
    flex: 1,
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },

  editBtnText: {
    color: '#4F46E5',
    fontWeight: '600',
    fontSize: 13,
  },

  deleteBtn: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },

  deleteBtnText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 13,
  },

  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },

  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },

  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },

  emptySubText: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 6,
  },
})