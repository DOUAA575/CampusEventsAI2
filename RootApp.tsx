import { NavigationContainer } from '@react-navigation/native'
import { createStackNavigator } from '@react-navigation/stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { AuthProvider, useAuth } from './context/AuthContext'
import { useEffect } from 'react'
import { initDatabase } from './database/init'
import { View, ActivityIndicator } from 'react-native'

// Notifications
import { requestNotificationPermissions } from './services/notifications'

// Screens
import LoginScreen from './app/login'
import AdminIndexScreen from './app/admin/index'
import AdminCreateScreen from './app/admin/create'
import StudentEventsScreen from './app/student/events/index'
import StudentFavoritesScreen from './app/student/favorites'
import StudentRegistrationsScreen from './app/student/registrations'
import AssistantScreen from './app/student/assistant/AssistantScreen'
import StudentEventDetails from './app/student/events/StudentEventDetails'

const Stack = createStackNavigator()
const Tab = createBottomTabNavigator()

// ─────────────────────────────────────────────────────────────
// Student Tabs
// ─────────────────────────────────────────────────────────────

function StudentTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Événements" component={StudentEventsScreen} />
      <Tab.Screen name="Favoris" component={StudentFavoritesScreen} />
      <Tab.Screen name="Inscriptions" component={StudentRegistrationsScreen} />
      <Tab.Screen name="Assistant" component={AssistantScreen} />
    </Tab.Navigator>
  )
}

// ─────────────────────────────────────────────────────────────
// Root Navigator
// ─────────────────────────────────────────────────────────────

function RootNavigator() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#EEF2FF',
        }}
      >
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    )
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : user.role === 'admin' ? (
        <>
          <Stack.Screen name="AdminIndex" component={AdminIndexScreen} />
          <Stack.Screen name="AdminCreate" component={AdminCreateScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="StudentTabs" component={StudentTabs} />
          <Stack.Screen
            name="StudentEventDetails"
            component={StudentEventDetails}
          />
        </>
      )}
    </Stack.Navigator>
  )
}

// ─────────────────────────────────────────────────────────────
// App
// ─────────────────────────────────────────────────────────────

export default function App() {
  useEffect(() => {
    async function setupApp() {
      // Initialisation SQLite
      initDatabase()

      // Permission notifications locales
      const granted = await requestNotificationPermissions()

      console.log(
        '[Notifications] Permission:',
        granted ? 'GRANTED' : 'DENIED'
      )
    }

    setupApp()
  }, [])

  return (
    <AuthProvider>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  )
}