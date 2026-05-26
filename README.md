# CampusEvents AI 🎓📱

Application mobile intelligente de gestion d’événements universitaires développée avec **React Native**, **Expo**, **TypeScript** et **SQLite**.

CampusEvents AI permet aux étudiants de consulter les événements universitaires, recevoir des rappels intelligents, gérer leurs favoris et interagir avec un assistant IA intégré.

---

# ✨ Fonctionnalités principales

## 👨‍🎓 Espace Étudiant
- Consultation des événements universitaires
- Recherche et filtrage par catégorie
- Affichage détaillé des événements
- Gestion des favoris
- Inscriptions aux événements
- Notifications locales de rappel
- Assistant intelligent IA

## 👨‍💼 Espace Administrateur
- Création d’événements
- Modification d’événements
- Suppression d’événements
- Gestion complète du catalogue
- Export JSON des événements

---

# 🛠️ Stack technique

| Technologie | Utilisation |
|---          |---          |
| React Native | Développement mobile |
| Expo | Runtime et outils mobiles |
| TypeScript | Typage du projet |
| SQLite | Base de données locale |
| React Navigation | Navigation mobile |
| Expo Notifications | Notifications locales |
| Expo File System | Génération de fichiers |
| Expo Sharing | Partage/export |
| Context API | Authentification |

---

# 📦 Dépendances principales

```bash
expo
react
react-native
typescript

expo-sqlite
expo-notifications
expo-file-system
expo-sharing
expo-device
expo-constants

@react-navigation/native
@react-navigation/stack
@react-navigation/bottom-tabs

react-native-safe-area-context
react-native-screens
react-native-uuid
@react-native-community/datetimepicker
```

---

# 💻 Versions recommandées

| Outil | Version recommandée |
|---|---|
| Node.js | >= 18 |
| npm | >= 9 |
| Expo SDK | 53 |
| Expo Go | Dernière version |
| Android Studio | Recommandé |
| VS Code | Recommandé |



---

# 🚀 Installation du projet

## 1️⃣ Cloner le projet

```bash
git clone https://github.com/DOUAA575/CampusEventsAI.git
```

---

## 2️⃣ Entrer dans le dossier

```bash
cd CampusEventsAI
```

---

## 3️⃣ Installer les dépendances

```bash
npm install
```

---

## 4️⃣ Installer les packages Expo

```bash
npx expo install
```

---

## 5️⃣ Configurer le fichier `.env`

Créer un fichier :

```bash
.env
```

à la racine du projet.

Ajouter :

```env
EXPO_PUBLIC_OPENAI_API_KEY=votre_cle_api
```

---

# 🔐 Pourquoi `.env` est dans `.gitignore` ?

Le fichier `.env` contient des clés sensibles.

Il ne doit jamais être publié sur GitHub.

Dans `.gitignore` :

```gitignore
.env
.env*.local
```

---

# 👥 Comment permettre aux autres développeurs d’utiliser le projet ?

Créer un fichier :

```bash
.env.example
```

avec :

```env
EXPO_PUBLIC_OPENAI_API_KEY=your_api_key_here
```

Ainsi :
- GitHub ne reçoit pas les vraies clés ;
- les autres développeurs savent quelles variables créer.

---

# ▶️ Lancer l’application

## Démarrer Expo

```bash
npx expo start
```

---

## Scanner avec Expo Go

1. Installer Expo Go sur Android/iPhone
2. Scanner le QR code affiché

---

# ⚠️ Si PowerShell bloque `npx`

Exécuter :

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Puis relancer le terminal.

---

# 👨‍💼 Comptes de test

## Admin

```txt
Email : admin@campus.com
Mot de passe : admin123
```

## Étudiant

```txt
Email : student@campus.com
Mot de passe : student123
```

---

# 🗄️ Base de données SQLite

Tables utilisées :

| Table | Description |
|---|---|
| events | Événements |
| registrations | Inscriptions |
| favorites | Favoris |
| llm_results | Cache assistant IA |

---

# 🌱 Seed automatique

Le projet injecte automatiquement des données de démonstration au premier lancement :

- conférences ;
- workshops ;
- examens ;
- clubs ;
- événements passés.

Fichier concerné :

```bash
database/seed.ts
```

---

# 🔔 Notifications locales

L’application utilise Expo Notifications pour :

- rappels avant événement ;
- alertes programmées ;
- notifications étudiantes.

---

# 📦 Export JSON

L’administrateur peut exporter tous les événements en JSON grâce à :

- `expo-file-system`
- `expo-sharing`

---

# 📱 Fonctionnalités mobiles

- Compatible Android
- Compatible iOS via Expo Go
- Navigation mobile fluide
- Interface moderne
- Base SQLite embarquée

---

# 🧠 Assistant IA

L’application intègre un assistant intelligent permettant :
- recommandations d’événements ;
- réponses automatiques ;
- suggestions étudiantes.

---

# 🧪 Développement

## Nettoyer le cache Expo

```bash
npx expo start -c
```

---

## Réinstaller les dépendances

```bash
rm -rf node_modules
npm install
```

---

# ⚠️ Problèmes courants

## SQLite unable to open database file

Solution :
- fermer Expo ;
- supprimer `.expo`;
- relancer :

```bash
npx expo start -c
```

---

## Expo Go incompatible

Mettre à jour :
- Expo Go ;
- Expo SDK ;
- packages Expo.

---

# 📚 Objectifs pédagogiques

Ce projet a été réalisé dans le cadre d’un projet universitaire afin de :

- développer une application mobile moderne ;
- utiliser SQLite avec React Native ;
- manipuler Expo ;
- intégrer des notifications mobiles ;
- concevoir une architecture propre ;
- intégrer un assistant IA.

---

# 👨‍💻 Auteurs

- BAHADDOU DOUAA
- CHIKH IMANE

---

# 📄 Licence

Projet académique — Usage éducatif uniquement.

---

# ⭐ GitHub

N’hésitez pas à :
- fork le projet ;
- proposer des améliorations ;
- signaler des bugs ;
- ajouter des fonctionnalités.
