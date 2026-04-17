# PadhaQ Admin - Backend & Admin Dashboard

A comprehensive Next.js 15 admin dashboard and backend API for PadhaQ quiz generation platform. Features user management, quiz management, analytics dashboard, blog system, notifications, wallet management, and comprehensive API endpoints.

## 📋 Project Overview

PadhaQ Admin is the backend system and admin dashboard that powers the PadhaQ mobile app. It provides RESTful APIs for authentication, quiz management, user management, notifications, wallet system, and includes a full-featured admin dashboard with analytics.

## ✨ Key Features

### 🔐 Authentication System
- **NextAuth.js v4**: Secure authentication for admin users
- **Phone-based OTP**: User authentication via phone and OTP
- **JWT Tokens**: Secure token-based authentication
- **Session Management**: Server-side session handling
- **Protected Routes**: Middleware-based route protection
- **Admin Setup**: Initial admin account setup flow

### 📊 Admin Dashboard
- **Analytics Dashboard**: Comprehensive statistics and metrics
- **Time Range Filters**: 24h, 7d, 30d, 90d analytics
- **User Management**: Complete user CRUD operations
- **Quiz Management**: Create, edit, manage quizzes
- **Question Bank**: Manage quiz questions
- **Transaction Management**: View and manage all transactions
- **Wallet Management**: Monitor user wallets and balances
- **Blog Management**: Full blog CMS with categories
- **Notification Management**: Send and manage notifications

### 🚀 API System
- **RESTful APIs**: Comprehensive REST API endpoints
- **User APIs**: Authentication, profile, quizzes, wallet
- **Admin APIs**: User management, quiz management, analytics
- **Public APIs**: Blog posts, categories
- **WhatsApp APIs**: OTP sending via WhatsApp

### 👥 User Management
- **User CRUD**: Create, read, update, delete users
- **Role Management**: User and admin roles
- **Account Status**: temp, active, suspended, deleted
- **Phone Verification**: OTP-based verification
- **Referral System**: Referral codes and tracking
- **User Statistics**: Quizzes, scores, activity tracking

### 📝 Quiz & Question Management
- **Quiz CRUD**: Full quiz management
- **Question Bank**: Manage questions with categories
- **Quiz Attempts**: Track all quiz attempts
- **Score Analytics**: Performance metrics
- **Category Management**: Organize by exam type

### 💰 Wallet & Transaction System
- **Dual Currency**: Coins and Credits system
- **Transaction Tracking**: All wallet operations logged
- **Credit Management**: Quiz generation credits
- **Referral Bonuses**: Automatic credit allocation
- **Transaction Types**: quiz_generation, referral_bonus, purchase, reward

### 🔔 Notification System
- **Firebase Cloud Messaging**: Push notifications
- **Notification Management**: Create, send, track notifications
- **Broadcast Notifications**: Send to all users
- **Device Registration**: FCM token management
- **Notification Statistics**: Read/unread tracking

### 📰 Blog System
- **Full CMS**: Create, edit, publish blog posts
- **Rich Text Editor**: CKEditor integration
- **Categories**: Blog categorization
- **Featured Blogs**: Highlight important content
- **SEO Optimized**: Meta descriptions and slugs
- **Public Blog API**: Blog listing and individual posts

### 🧹 Automated Services
- **OTP Cleanup**: Automatic expired OTP removal
- **Temp User Cleanup**: Delete unverified users after 24h
- **Scheduled Tasks**: Automated cleanup jobs

## 🛠 Technology Stack

### Core Technologies
- **Next.js**: 15.4.10 with App Router
- **React**: 19.2.1
- **Node.js**: Latest LTS
- **JavaScript/JSX**: Core language

### Database
- **MongoDB**: Primary database
- **Mongoose**: ODM for MongoDB
- **Connection Pooling**: Optimized database connections

### Authentication
- **NextAuth.js**: v4 for admin authentication
- **bcryptjs**: Password hashing
- **JWT**: Token-based authentication
- **Custom Auth Middleware**: API route protection

### UI Framework
- **shadcn/ui**: Component library (Radix UI primitives)
- **Tailwind CSS**: v4 for styling
- **Lucide React**: Icon library
- **Recharts**: Data visualization
- **CKEditor**: Rich text editor

### Backend Services
- **Firebase Admin SDK**: Server-side Firebase operations
- **Firebase Client SDK**: Client-side Firebase
- **WhatsApp API**: OTP and messaging

### Utilities
- **date-fns**: Date manipulation
- **clsx & tw-merge**: Class name utilities

## 📁 Project Structure

```
padhaq-admin/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (auth)/              # Auth route group
│   │   │   ├── admin-setup/
│   │   │   └── login/
│   │   ├── (public)/            # Public route group
│   │   │   ├── blogs/
│   │   │   ├── delete-account/
│   │   │   └── privacy-policy/
│   │   ├── admin/               # Admin dashboard pages
│   │   │   ├── blog-categories/
│   │   │   ├── blogs/
│   │   │   ├── categories/
│   │   │   ├── notifications/
│   │   │   ├── questions/
│   │   │   ├── quiz-attempts/
│   │   │   ├── quizzes/
│   │   │   ├── transactions/
│   │   │   ├── users/
│   │   │   ├── wallets/
│   │   │   ├── layout.js
│   │   │   └── page.js
│   │   └── api/                 # API routes
│   │       ├── admin/           # Admin APIs
│   │       │   ├── admins/
│   │       │   ├── blog-categories/
│   │       │   ├── blogs/
│   │       │   ├── categories/
│   │       │   ├── dashboard/
│   │       │   ├── notifications/
│   │       │   ├── questions/
│   │       │   ├── quiz-attempts/
│   │       │   ├── quizzes/
│   │       │   ├── transactions/
│   │       │   ├── users/
│   │       │   └── wallets/
│   │       ├── auth/            # Authentication APIs
│   │       │   ├── [...nextauth]/
│   │       │   ├── admin/
│   │       │   ├── login/
│   │       │   ├── logout/
│   │       │   ├── profile/
│   │       │   ├── register/
│   │       │   ├── resend-otp/
│   │       │   ├── send-otp/
│   │       │   └── verify-otp/
│   │       ├── blog-categories/ # Blog category APIs
│   │       ├── blogs/           # Blog APIs
│   │       ├── cleanup/         # Cleanup APIs
│   │       ├── notifications/   # Notification APIs
│   │       ├── upload/          # File upload APIs
│   │       ├── user/            # User APIs
│   │       │   ├── auth/
│   │       │   ├── categories/
│   │       │   ├── delete-account/
│   │       │   ├── device/
│   │       │   ├── notifications/
│   │       │   ├── profile/
│   │       │   ├── questions/
│   │       │   ├── quiz-attempts/
│   │       │   ├── quizzes/
│   │       │   ├── transactions/
│   │       │   └── wallet/
│   │       └── whatsapp/        # WhatsApp APIs
│   │
│   ├── components/              # React components
│   │   ├── ui/                  # shadcn/ui components
│   │   │   ├── accordion.jsx
│   │   │   ├── alert-dialog.jsx
│   │   │   ├── button.jsx
│   │   │   ├── card.jsx
│   │   │   ├── dialog.jsx
│   │   │   ├── input.jsx
│   │   │   ├── table.jsx
│   │   │   └── ... (45+ components)
│   │   ├── AIContentDialog.js
│   │   ├── AppSections.js
│   │   ├── AuthWrapper.js
│   │   ├── CustomEditor.js
│   │   ├── ClientSideCustomEditor.js
│   │   ├── FirebaseNotificationProvider.jsx
│   │   ├── ImageUpload.jsx
│   │   ├── LandingSections.js
│   │   ├── NotificationBell.jsx
│   │   ├── NotificationList.jsx
│   │   ├── ProtectedRoute.js
│   │   ├── SessionProvider.js
│   │   └── TextEditor.jsx
│   │
│   ├── models/                  # Mongoose schemas
│   │   ├── Blog.js
│   │   ├── BlogCategory.js
│   │   ├── Category.js
│   │   ├── Notification.js
│   │   ├── Otp.js
│   │   ├── Question.js
│   │   ├── Quiz.js
│   │   ├── QuizAttempt.js
│   │   ├── Transaction.js
│   │   ├── User.js
│   │   ├── UserDevice.js
│   │   ├── Wallet.js
│   │   └── index.js
│   │
│   ├── services/                # Business logic
│   │   ├── aiService.js
│   │   ├── authService.js
│   │   ├── blogService.js
│   │   ├── notificationService.js
│   │   ├── uploadService.js
│   │   └── whatsappService.js
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── use-mobile.js
│   │   ├── useAuth.js
│   │   ├── useBlog.js
│   │   ├── useFirebaseNotifications.js
│   │   └── useNotifications.js
│   │
│   ├── lib/                     # Utilities and configs
│   │   ├── auth-middleware.js
│   │   ├── auth-server.js
│   │   ├── auth.js
│   │   ├── cleanup.js
│   │   ├── firebase-client.js
│   │   ├── firebase.js
│   │   ├── mongodb.js
│   │   ├── startup.js
│   │   └── utils.js
│   │
│   └── utils/                   # Helper functions
│       └── notificationHelpers.js
│
├── public/                      # Static files
│   ├── uploads/                 # Uploaded images
│   └── ...
│
├── middleware.js                # Next.js middleware
├── next.config.mjs              # Next.js config
├── package.json
└── README.md
```

## 🚀 Setup Instructions

### Prerequisites
- **Node.js**: v18 or higher
- **pnpm**: Package manager (install via `npm install -g pnpm`)
- **MongoDB**: Database (local or cloud like MongoDB Atlas)
- **Firebase Project**: For push notifications

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd padhaq-admin
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Environment Variables**
   
   Create `.env.local` file:
   ```env
   # MongoDB
   MONGODB_URI=mongodb://localhost:27017/padhaq
   # Or MongoDB Atlas
   MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/padhaq

   # NextAuth
   NEXTAUTH_SECRET=your-secret-key-here
   NEXTAUTH_URL=http://localhost:3000

   # Firebase Admin SDK
   # Place Firebase admin SDK JSON file in root directory
   # padhaq-admin-firebase-adminsdk-*.json

   # API Keys (if needed)
   OPENAI_API_KEY=your-openai-key
   GEMINI_API_KEY=your-gemini-key
   ```

4. **Firebase Setup**
   - Download Firebase Admin SDK JSON file
   - Place in root directory as `padhaq-admin-firebase-adminsdk-*.json`
   - Or configure via environment variables

5. **MongoDB Setup**
   - Install MongoDB locally or use MongoDB Atlas
   - Update `MONGODB_URI` in `.env.local`
   - Database will be created automatically on first connection

### Running the Application

**Development:**
```bash
pnpm run dev
```
Runs on [http://localhost:3000](http://localhost:3000) with Turbopack

**Production Build:**
```bash
pnpm run build
pnpm run start
```

**Linting:**
```bash
pnpm run lint
```

## 📡 API Documentation

### Base URL
- Development: `http://localhost:3000/api`
- Production: `https://padhaq.com/api`

### API Routes

#### User Authentication APIs
- `POST /user/auth/send-otp` - Send OTP
- `POST /user/auth/verify-otp` - Verify OTP
- `POST /user/auth/login` - User login
- `POST /user/auth/register` - User registration
- `POST /user/auth/resend-otp` - Resend OTP

#### User Profile APIs
- `GET /user/profile` - Get user profile
- `PATCH /user/profile` - Update user profile

#### Quiz APIs
- `GET /user/quizzes` - Get available quizzes
- `GET /user/quizzes/[id]` - Get specific quiz
- `POST /user/quiz-attempts` - Create quiz attempt
- `GET /user/quiz-attempts` - Get user quiz attempts
- `GET /user/quiz-attempts/[id]` - Get specific attempt
- `GET /user/questions/[attemptId]` - Get questions for attempt

#### Wallet & Transaction APIs
- `GET /user/wallet` - Get wallet balance
- `GET /user/transactions` - Get transaction history

#### Notification APIs
- `GET /user/notifications` - Get user notifications
- `GET /user/notifications/[id]` - Get specific notification
- `POST /user/notifications/[id]/read` - Mark as read
- `POST /user/notifications/read-all` - Mark all as read
- `GET /user/notifications/stats` - Notification statistics

#### Admin APIs
- `GET /admin/dashboard` - Dashboard analytics
- `GET /admin/users` - List users
- `POST /admin/users` - Create user
- `PATCH /admin/users` - Update user
- `GET /admin/quizzes` - List quizzes
- `POST /admin/quizzes` - Create quiz
- `GET /admin/quiz-attempts` - Quiz attempts analytics
- `GET /admin/transactions` - Transaction management
- `POST /admin/notifications/send` - Send notification

#### Blog APIs
- `GET /blogs` - Get all blogs
- `GET /blogs/[slug]` - Get specific blog
- `GET /blogs/featured` - Get featured blogs
- `GET /blogs/recent` - Get recent blogs
- `GET /blog-categories` - Get blog categories

See API documentation files:
- `USER_NOTIFICATIONS_API.md` - Notification API details
- `DELETE_ACCOUNT_API_DOC.md` - Account deletion API

## 🗄️ Database Models

### User Model
- Personal info: name, phone, profileImage
- Authentication: password, role, accountStatus
- Verification: phoneVerified, phoneVerifiedAt
- Referral: referralCode, referredBy, totalReferrals
- Stats: totalQuizzes, averageScore, quizzesGenerated
- Preferences: language, notifications

### Quiz Model
- Basic info: title, description, category
- Configuration: difficulty, duration
- Questions: Array of question references
- Metadata: tags, language, examType
- Stats: totalAttempts, averageScore

### Question Model
- Content: questionText, options, correctAnswer
- Type: multipleChoice, trueFalse
- Metadata: difficulty, points, category

### QuizAttempt Model
- References: user, quiz
- Answers: Array of user responses
- Scoring: finalScore, percentage
- Status: in-progress, completed, abandoned
- Timing: startedAt, completedAt, timeSpent

### Transaction Model
- User reference
- Type: credit, debit
- Amount: coins, credits
- Status: pending, completed, failed
- Purpose: quiz_generation, referral_bonus, etc.

### Wallet Model
- User reference
- Balance: coins, credits, quizGenerationCredits
- Transaction history

### Notification Model
- User reference (optional for broadcast)
- Content: title, message, type
- Status: unread, read
- Delivery tracking

### Blog Model
- Content: title, slug, content (HTML)
- Category reference
- Status: featured, published
- SEO: meta description, tags

## 🔐 Authentication

### Admin Authentication (NextAuth.js)
1. Admin logs in via `/login`
2. NextAuth.js handles session
3. Protected routes require authentication
4. Session stored server-side

### User Authentication (Phone + OTP)
1. User requests OTP
2. OTP sent via SMS/WhatsApp
3. User verifies OTP
4. JWT token returned
5. Token used for authenticated requests

## 🔔 Notification System

### Push Notifications
- Firebase Cloud Messaging integration
- Device token registration required
- Background and foreground handling
- Batch notifications support

### Notification Types
- System notifications
- Quiz notifications
- Achievement notifications
- Custom notifications

## 💰 Wallet System

### Currency Types
- **Coins**: General currency
- **Credits**: Quiz generation credits
- **Quiz Generation Credits**: Specific for quizzes

### Transaction Types
- `quiz_generation`: Deducted on quiz creation
- `referral_bonus`: Earned through referrals
- `purchase`: Manual purchase
- `reward`: Admin-given rewards

## 📝 Blog System

### Features
- Rich text editor (CKEditor)
- Category management
- Featured posts
- SEO optimization
- Public API for blog listing
- Slug-based URLs

## 🧹 Cleanup Services

### Automated Cleanup
- **OTP Cleanup**: Expired OTPs removed automatically
- **Temp User Cleanup**: Unverified users deleted after 24h
- Cleanup routes: `/api/cleanup/otps`, `/api/cleanup/users`

## 📊 Admin Dashboard Features

### Analytics
- User statistics (total, active, new)
- Quiz statistics (total, attempts, completion rate)
- Revenue tracking
- Performance metrics
- Recent activities
- Top performers

### Management
- User CRUD operations
- Quiz and question management
- Transaction monitoring
- Wallet management
- Blog CMS
- Notification sending

## 🚀 Deployment

### Environment Variables (Production)
```env
MONGODB_URI=mongodb+srv://...
NEXTAUTH_SECRET=strong-secret-key
NEXTAUTH_URL=https://padhaq.com
```

### Build for Production
```bash
pnpm run build
pnpm run start
```

### Deployment Platforms
- **Vercel**: Recommended for Next.js
- **AWS**: EC2, Elastic Beanstalk
- **DigitalOcean**: App Platform
- **Heroku**: Container deployment

### Considerations
- MongoDB connection pooling
- Firebase credentials security
- Environment variable security
- SSL/HTTPS configuration
- Rate limiting
- Error monitoring
- Backup strategies

## 🧪 Testing

```bash
# Run tests (when implemented)
pnpm test
```

## 📝 Code Style

- ESLint: `pnpm run lint`
- Prettier: Auto-formatting
- Single quotes for strings
- Functional components with hooks
- Server Components by default
- Client Components when needed (hooks, browser APIs)

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB connection fails**
   - Check `MONGODB_URI` in `.env.local`
   - Verify MongoDB is running
   - Check network connectivity

2. **NextAuth errors**
   - Verify `NEXTAUTH_SECRET` is set
   - Check `NEXTAUTH_URL` matches your domain

3. **Firebase errors**
   - Verify Firebase Admin SDK JSON file exists
   - Check Firebase project configuration
   - Verify service account permissions

4. **Build fails**
   - Clear `.next` folder: `rm -rf .next`
   - Clear `node_modules`: `rm -rf node_modules && pnpm install`

## 📄 License

This project is licensed under the MIT License.

## 👥 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For support, email info@padhaq.com or visit https://padhaq.com

---

**Built with ❤️ by Wizzyweb Pvt. Ltd.**
