# MeetMingle

MeetMingle is a community event and volunteering platform where users can create events, join communities, discover nearby activities on a map, and chat with members through event/community group conversations.

## Features

- User signup, login, and profile management
- MongoDB-backed users, events, communities, messages, and notifications
- Create and join events
- Separate volunteer opportunities from regular events
- Create and join/exit communities
- Event and community group chats
- Message notifications and unread badges
- Dynamic profile achievements based on user activity
- Dynamic home, events, volunteer, map, notifications, and profile pages
- Event locations shown on an OpenStreetMap map
- Google Maps directions links for event locations
- Light/dark theme toggle
- Creator-only event deletion
- Upcoming events sorted first, past events last

## Tech Stack

- React
- Vite
- Tailwind CSS
- Lucide React
- React Router
- React Leaflet / OpenStreetMap
- Node.js
- Express
- MongoDB
- Mongoose
- JWT authentication
- Multer file uploads

## Project Structure

```txt
meet-mingle-project-main/
├── server/
│   └── index.js
├── src/
│   ├── components/
│   ├── lib/
│   ├── pages/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── uploads/
├── package.json
└── README.md
Getting Started
Prerequisites
Node.js
MongoDB running locally or a MongoDB connection URI
Install Dependencies
npm install
Environment Variables
Create a .env file in the project root if needed:

PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/meetmingle
JWT_SECRET=replace-with-your-secret
CLIENT_ORIGIN=http://127.0.0.1:5173
Run Backend
npm run dev:api
The API runs on:

http://localhost:5000
Run Frontend
npm run dev
The app runs on:

http://127.0.0.1:5173
Available Scripts
npm run dev
Starts the Vite frontend development server.

npm run dev:api
Starts the Express API server.

npm run build
Builds the frontend for production.

npm run lint
Runs ESLint checks.

npm run preview
Previews the production build locally.

npm start
Starts the backend server.

Core Pages
/home - Home dashboard with upcoming events and volunteer opportunities
/events - Regular events list
/volunteer - Volunteer event opportunities
/map - Map view of event locations
/communities - Community discovery and joining
/messages - Event/community group chats
/notifications - Activity and message notifications
/profile - User profile, activity, and achievements
/create-event - Create a new event
/create-communities - Create a new community
/login - Login
/create-account - Signup
Notes
Volunteer events are shown on the Volunteer page when the event category is Volunteer or the event has volunteering enabled.
Regular events are shown on the Events page.
Created events appear dynamically across Events, Volunteer, Home, Map, Messages, Notifications, and Profile where applicable.
Event creators can delete their own events.
Deleted events are removed from event lists, map results, and related group chats.
Messages are visible to joined event/community members.
Notifications are generated from real user, event, community, and message activity.
