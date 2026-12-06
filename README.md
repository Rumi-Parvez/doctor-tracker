# 🏥 Doctor Tracker

### A Complete Doctor & Patient Management Platform

Doctor Tracker is a modern, secure, and responsive healthcare management platform designed to simplify doctor and patient management. It provides dedicated experiences for administrators, doctors, and patients, allowing them to manage healthcare information, monitor activities, explore medical articles, and stay connected through a centralized platform.

Built with Next.js, React, TypeScript, and MongoDB-powered backend services, Doctor Tracker focuses on usability, security, performance, and an intuitive user experience.

---

## 🌐 Live Application & Repositories

| Resource            | URL                                                                   |
| ------------------- | --------------------------------------------------------------------- |
| Live Frontend       | [Doctor Tracker](https://doctor-tracker-xi-seven.vercel.app/)         |
| Live Backend        | [Doctor Tracker API](https://doctor-tracker-server-steel.vercel.app/) |
| Frontend Repository | [GitHub](https://github.com/Rumi-Parvez/doctor-tracker)               |
| Backend Repository  | [GitHub](https://github.com/Rumi-Parvez/doctor-tracker-server)        |

---

# 1. 👥 Application Overview — User Guide

Doctor Tracker provides different functionalities based on user roles.

## 👨‍💼 Administrator

The administrator has access to the administrative management area.

**Main Features:**

- Access the admin dashboard.
- Monitor overall application activities.
- Manage doctors.
- Manage patients.
- Manage registered users.
- Manage medical articles.
- Manage article categories.
- Monitor platform activities.
- Access application settings.

## 👨‍⚕️ Doctor

Doctors have a dedicated dashboard to manage their professional information and patient-related activities.

**Main Features:**

- Access the doctor dashboard.
- View associated patients.
- Access individual patient information.
- Manage professional profile information.
- Access medical articles.
- Manage or interact with article-related content according to permissions.

## 🧑 Patient

Patients can access their personal dashboard and explore available healthcare information.

**Main Features:**

- Access the patient dashboard.
- Explore registered doctors.
- View doctor profiles.
- Follow doctors.
- Manage followed doctors.
- Read medical articles.
- Explore healthcare information.
- Manage personal profile information.

## 🌍 Public Features

Visitors can explore publicly available information without accessing the administrative dashboard.

- Homepage.
- About page.
- Doctor directory.
- Individual doctor profiles.
- Medical articles.
- Individual article details.
- Healthcare guides.
- Contact page.
- Privacy policy.
- Terms and conditions.
- User registration and login.

---

# 2. ✨ Key Features

| Feature               | Description                                        |
| --------------------- | -------------------------------------------------- |
| Role-Based Dashboards | Separate dashboards for Admin, Doctor, and Patient |
| Authentication        | Secure user authentication with Better Auth        |
| Doctor Management     | Doctor listing, profiles, and management           |
| Patient Management    | Patient records and dedicated management pages     |
| Article Management    | Medical article and category management            |
| Doctor Following      | Patients can follow doctors                        |
| Dashboard Analytics   | Dashboard statistics and data visualization        |
| Responsive UI         | Desktop, tablet, and mobile support                |
| API Integration       | RESTful communication with the backend             |
| Data Fetching         | TanStack React Query                               |
| Form Validation       | React Hook Form and Zod                            |

---

# 3. 🛠️ Technology Stack

## Frontend

| Technology     | Purpose                       |
| -------------- | ----------------------------- |
| Next.js 16     | React framework               |
| React 19       | UI development                |
| TypeScript     | Type safety                   |
| Tailwind CSS 4 | Styling                       |
| shadcn/ui      | UI components                 |
| Base UI React  | Accessible UI primitives      |
| Lucide React   | Icons                         |
| React Icons    | Additional icons              |
| Recharts       | Charts and data visualization |

## State Management & Data Fetching

| Technology           | Purpose                               |
| -------------------- | ------------------------------------- |
| TanStack React Query | Server-state management               |
| React Context        | Shared application state where needed |
| Better Auth          | Authentication integration            |

## Forms & Validation

| Technology         | Purpose                     |
| ------------------ | --------------------------- |
| React Hook Form    | Form management             |
| Zod                | Schema validation           |
| Hookform Resolvers | Form validation integration |

## Additional Libraries

- date-fns
- Sonner
- React Hot Toast
- cmdk
- Embla Carousel
- Tailwind Merge
- Class Variance Authority

## Backend & Database

The backend is maintained in a separate repository.

- Node.js
- Express.js
- MongoDB
- RESTful APIs
- Better Auth integration

---

# 4. 🏗️ System Architecture

Doctor Tracker uses a separate frontend and backend architecture.

```text
                 USERS
                   |
          +--------+--------+
          |        |        |
        ADMIN    DOCTOR   PATIENT
          |        |        |
          +--------+--------+
                   |
                   v
           NEXT.JS FRONTEND
           React + TypeScript
                   |
          +--------+--------+
          |                 |
          v                 v
     BETTER AUTH       API CLIENT
     Authentication   Data Fetching
                            |
                            v
                    EXPRESS BACKEND
                      REST APIs
                            |
              +-------------+-------------+
              |             |             |
              v             v             v
           DOCTORS       PATIENTS       ARTICLES
              |             |             |
              +-------------+-------------+
                            |
                            v
                         MONGODB
```

### Application Workflow

1. Users access the Doctor Tracker frontend.
2. Users authenticate through the configured authentication system.
3. The application provides access according to the user's role and permissions.
4. The frontend communicates with the Express backend through REST APIs.
5. The backend validates requests and performs database operations.
6. MongoDB stores application information.
7. The backend returns JSON responses.
8. The frontend displays the information through reusable components and dashboard interfaces.

---

# 5. 📁 Frontend Project Structure

The following structure reflects the actual directories and files visible in the project.

```text
doctor-tracker/
│
├── public/
│
├── src/
│   │
│   ├── app/
│   │   │
│   │   ├── about/
│   │   │   └── page.tsx
│   │   │
│   │   ├── admin/
│   │   │   ├── activities/
│   │   │   │   └── page.tsx
│   │   │   ├── articles/
│   │   │   │   └── page.tsx
│   │   │   ├── categories/
│   │   │   │   └── page.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── doctors/
│   │   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   ├── patients/
│   │   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   ├── settings/
│   │   │   │   └── page.tsx
│   │   │   ├── users/
│   │   │   └── layout.tsx
│   │   │
│   │   ├── doctor/
│   │   │   ├── articles/
│   │   │   │   └── page.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── patients/
│   │   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   ├── profile/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   │
│   │   ├── patient/
│   │   │   ├── articles/
│   │   │   │   └── page.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── doctors/
│   │   │   │   └── page.tsx
│   │   │   ├── following/
│   │   │   │   └── page.tsx
│   │   │   ├── profile/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   │
│   │   ├── api/
│   │   │
│   │   ├── articles/
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   │
│   │   ├── care-guide/
│   │   │   └── page.tsx
│   │   │
│   │   ├── contact/
│   │   │   └── page.tsx
│   │   │
│   │   ├── doctor/
│   │   │   └── articles/
│   │   │       └── page.tsx
│   │   │
│   │   ├── doctors/
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── page.tsx
│   │   │
│   │   ├── login/
│   │   │   └── page.tsx
│   │   │
│   │   ├── register/
│   │   │   └── page.tsx
│   │   │
│   │   ├── privacy/
│   │   │   └── page.tsx
│   │   │
│   │   ├── terms/
│   │   │   └── page.tsx
│   │   │
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── home/
│   │   │   ├── articles-section.tsx
│   │   │   ├── cta-section.tsx
│   │   │   ├── hero-section.tsx
│   │   │   ├── highlights-section.tsx
│   │   │   ├── services-section.tsx
│   │   │   └── team-section.tsx
│   │   │
│   │   ├── ui/
│   │   ├── account-settings.tsx
│   │   ├── article-card.tsx
│   │   ├── auth-provider.tsx
│   │   ├── charts.tsx
│   │   ├── dashboard-shell.tsx
│   │   ├── doctor-card.tsx
│   │   ├── follow-button.tsx
│   │   ├── info-page-shell.tsx
│   │   ├── logo.tsx
│   │   ├── providers.tsx
│   │   ├── public-footer.tsx
│   │   ├── public-navbar.tsx
│   │   ├── status-badges.tsx
│   │   └── ui-kit.tsx
│   │
│   ├── hooks/
│   │   ├── use-debounce.ts
│   │   ├── use-highlighted-code.ts
│   │   └── use-mobile.ts
│   │
│   ├── lib/
│   │   ├── api.ts
│   │   ├── auth-client.ts
│   │   ├── config.ts
│   │   ├── constants.ts
│   │   ├── highlighter.tsx
│   │   └── utils.ts
│   │
│   └── types/
│       └── index.ts
│
├── .env.example
├── .gitignore
├── components.json
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

**Note:** This is an overview of the structure visible in the supplied VS Code screenshots. Some nested directories and files have been omitted where they were not visible.

---

# 6. ⚙️ Developer Documentation — Local Setup

Follow the instructions below to run the frontend on your local machine.

## Prerequisites

Install the following:

- Node.js (20.9 or later)
- npm
- Git
- Visual Studio Code (recommended)

Check the installed versions:

```bash
node -v
npm -v
git --version
```

## Step 1: Clone the Frontend Repository

```bash
git clone https://github.com/Rumi-Parvez/doctor-tracker.git
```

Navigate to the project:

```bash
cd doctor-tracker
```

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Configure Environment Variables

Create a `.env.local` file in the root directory.

Use the following configuration as a starting point:

```env
# Better Auth
BETTER_AUTH_SECRET=your_generated_secret
BETTER_AUTH_URL=http://localhost:3000

# MongoDB
MONGODB_CLIENT_URI=your_mongodb_connection_string

# Application
NEXT_PUBLIC_APP_NAME=Doctor Tracker

# Backend API
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_AUTH_URL=http://localhost:3000

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

### Environment Variable Explanation

| Variable             | Description                |
| -------------------- | -------------------------- |
| BETTER_AUTH_SECRET   | Authentication secret      |
| BETTER_AUTH_URL      | Better Auth base URL       |
| MONGODB_CLIENT_URI   | MongoDB connection string  |
| NEXT_PUBLIC_APP_NAME | Application name           |
| NEXT_PUBLIC_API_URL  | Backend API base URL       |
| NEXT_PUBLIC_AUTH_URL | Authentication base URL    |
| GOOGLE_CLIENT_ID     | Google OAuth client ID     |
| GOOGLE_CLIENT_SECRET | Google OAuth client secret |

**Security Notes:**

- Never commit `.env.local` to GitHub.
- Never expose private credentials in client-side code.
- Keep Google OAuth client secrets on the server.
- Configure production environment variables separately.
- Generate a strong authentication secret.

## Step 4: Clone and Configure the Backend

Open another terminal and clone the backend repository:

```bash
git clone https://github.com/Rumi-Parvez/doctor-tracker-server.git
```

Navigate into the backend:

```bash
cd doctor-tracker-server
```

Install backend dependencies:

```bash
npm install
```

Configure the backend environment variables according to its own `.env.example` and README.

Start the backend using the development command defined in its `package.json`.

Make sure the backend is accessible before testing frontend API integration.

## Step 5: Run the Frontend

Return to the frontend project directory:

```bash
cd doctor-tracker
```

Start the Next.js development server:

```bash
npm run dev
```

Open the application:

[**http://localhost:3000**](http://localhost:3000)

---

# 7. 📜 Available Frontend Commands

| Command         | Description              |
| --------------- | ------------------------ |
| `npm install`   | Install dependencies     |
| `npm run dev`   | Start development server |
| `npm run build` | Create production build  |
| `npm start`     | Start production server  |
| `npm run lint`  | Run ESLint               |

### Production Build

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

The application will be available at:

```text
http://localhost:3000
```

---

# 8. 🔐 Authentication & Authorization

Doctor Tracker uses Better Auth for authentication integration.

The application includes separate areas for:

- Administrator
- Doctor
- Patient

Authentication and authorization help ensure that users access the appropriate areas of the application.

The frontend integrates authentication through:

```text
src/
├── app/
│   └── api/
├── components/
│   └── auth-provider.tsx
└── lib/
    └── auth-client.ts
```

The backend is responsible for enforcing authorization on protected API operations. Frontend route protection alone should never be treated as sufficient security.

---

# 9. 🔌 API Integration

The frontend communicates with the standalone Express backend through RESTful APIs.

The API base URL is configured using:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

The central API integration file is:

```text
src/lib/api.ts
```

### API Integration Responsibilities

- Communicating with backend endpoints.
- Sending and receiving JSON data.
- Handling API responses.
- Managing request errors.
- Integrating authentication where required.

### Data Fetching

TanStack React Query is included in the project dependencies and can be used for:

- Server-state management.
- API response caching.
- Loading and error states.
- Query invalidation.
- Refetching updated records.

---

# 10. 🧠 Technical Decisions

## Decision 1: Next.js App Router for Application Architecture

**Why?**

Doctor Tracker has multiple user areas, including administrator, doctor, patient, and public-facing pages.

Next.js App Router provides a structured routing system that helps organize these different application areas.

**Benefits:**

- File-based routing.
- Nested layouts.
- Dynamic routes.
- Server and Client Components.
- Better organization of application pages.
- Shared layouts for different user roles.

For example:

```text
src/app/
├── admin/
├── doctor/
├── patient/
├── doctors/
├── articles/
└── login/
```

## Decision 2: TanStack React Query for Server Data

**Why?**

The application communicates with backend APIs to retrieve and update doctor, patient, article, and dashboard information.

TanStack React Query provides tools for managing asynchronous server data.

**Benefits:**

- Query caching.
- Background refetching.
- Loading and error management.
- Query invalidation after mutations.
- Reduced unnecessary API requests.

This helps keep data-fetching logic separate from UI components.

---

# 11. 📈 Performance & Optimization

The frontend is organized with maintainability and performance in mind.

Optimization practices include:

- Reusable UI components.
- Centralized API integration.
- Efficient data fetching.
- Search debouncing where appropriate.
- Responsive component layouts.
- Optimized route and component organization.
- Appropriate loading and error states.
- Avoiding unnecessary component re-renders.

Backend responsibilities include database indexing, efficient MongoDB queries, pagination, filtering, and aggregation.

---

# 12. 📸 Screenshots

Application screenshots can be added here to demonstrate the actual interface.

Recommended screenshot coverage:

### Public Pages

- Homepage
- Doctor directory
- Doctor profile
- Medical articles

### Administrator

- Admin dashboard
- Doctor management
- Patient management
- User management

### Doctor

- Doctor dashboard
- Patient list
- Doctor profile

### Patient

- Patient dashboard
- Doctor directory
- Following page

For a better GitHub presentation, add screenshots under:

```text
docs/
└── screenshots/
    ├── desktop/
    └── mobile/
```

Then reference them in Markdown:

```markdown
![Doctor Tracker Dashboard](docs/screenshots/desktop/dashboard.png)
```

---

# 13. 🚀 Deployment

The application is deployed using Vercel.

### Frontend Deployment

Live URL:

[https://doctor-tracker-xi-seven.vercel.app/](https://doctor-tracker-xi-seven.vercel.app/)

### Backend Deployment

Live URL:

[https://doctor-tracker-server-steel.vercel.app/](https://doctor-tracker-server-steel.vercel.app/)

### Deployment Configuration

1. Push the latest code to GitHub.
2. Import the frontend repository into Vercel.
3. Configure the required environment variables.
4. Set the production backend API URL.
5. Configure authentication and OAuth URLs.
6. Deploy the application.
7. Verify the frontend and backend integration.

---

# 14. 🧪 Testing Checklist

Before making changes or deploying the application, verify:

- [ ] Application starts successfully.
- [ ] User registration works.
- [ ] Login and logout work.
- [ ] Protected routes enforce authentication.
- [ ] Admin dashboard loads correctly.
- [ ] Doctor dashboard loads correctly.
- [ ] Patient dashboard loads correctly.
- [ ] Doctor information displays correctly.
- [ ] Patient information displays correctly.
- [ ] Article pages load correctly.
- [ ] Doctor following functionality works.
- [ ] API integration works.
- [ ] Forms validate user input.
- [ ] Error and loading states work.
- [ ] Mobile responsiveness works.
- [ ] Production build completes successfully.

Run:

```bash
npm run lint
npm run build
```

---

# 15. 🤝 Contributing

Contributions and suggestions are welcome.

To contribute:

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Test your implementation.
5. Commit and push your changes.
6. Submit a pull request.

Example:

```bash
git checkout -b feature/your-feature
git add .
git commit -m "feat: implement your feature"
git push origin feature/your-feature
```

---

# 👨‍💻 Developer

**Rumi Parvez**

Full-Stack Web Developer

Doctor Tracker is developed and maintained by **Rumi Parvez**, with a focus on building modern, scalable, and user-friendly web applications.

| Profile   | Link                                                   |
| --------- | ------------------------------------------------------ |
| GitHub    | [Rumi-Parvez](https://github.com/Rumi-Parvez)          |
| LinkedIn  | [Rumi Parvez](https://linkedin.com/in/rumi-parvez-dev) |
| Portfolio | [Personal Portfolio](https://rumiparvez.openyhool.com) |

### Project Repositories

- [Doctor Tracker — Frontend](https://github.com/Rumi-Parvez/doctor-tracker)
- [Doctor Tracker — Backend](https://github.com/Rumi-Parvez/doctor-tracker-server)

---

\<p align="center">
&#x20; \*\*Built with ❤️ by Rumi Parvez\*\*
&#x20; \<br />
&#x20; \<sub>Doctor Tracker — Making Healthcare Management More Organized.\</sub>
\</p>
