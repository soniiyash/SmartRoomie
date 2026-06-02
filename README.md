# SmartRoomie - AI-Assisted Roommate Matching System

## 📋 Project Overview

SmartRoomie is a locally hosted web-based roommate matching system designed to help individuals find compatible roommates based on lifestyle preferences, habits, and personal constraints. The system uses a compatibility scoring algorithm and integrates with the OpenAI ChatGPT API to generate personalized bios and icebreaker messages.

**Course:** COMP 2154 - System Development Project  
**Developer:** Yash Zinzuvadiya
**Date:** January 2026

## 🎯 Features

- ✅ User Registration & Secure Login
- ✅ Comprehensive Roommate Preference Questionnaire
- ✅ Intelligent Compatibility Scoring Algorithm
- ✅ Top Match Display System
- ✅ AI-Generated Roommate Bios (ChatGPT)
- ✅ AI-Generated Icebreaker Messages (ChatGPT)
- ✅ Secure Password Hashing (bcrypt)
- ✅ MySQL Database Storage
- ✅ Responsive Modern UI

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MySQL** - Database
- **bcrypt** - Password hashing
- **express-session** - Session management
- **OpenAI API** - AI features

### Frontend
- **HTML5/CSS3** - Structure and styling
- **Vanilla JavaScript** - Client-side logic
- **Responsive Design** - Mobile-friendly

## 📦 Installation

### Prerequisites

1. **Node.js** (v14 or higher)
   - Download from: https://nodejs.org/

2. **MySQL** (v8.0 or higher)
   - Download from: https://dev.mysql.com/downloads/mysql/

3. **OpenAI API Key**
   - Sign up at: https://platform.openai.com/
   - Get API key from: https://platform.openai.com/api-keys

### Step 1: Clone/Download Project

```bash
# If you have the project files, navigate to the directory
cd smartroomie
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Setup Database

1. Open MySQL command line or MySQL Workbench

2. Run the database setup script:
```bash
mysql -u root -p < database/schema.sql
```

Or manually:
- Open `database/schema.sql`
- Copy and paste the entire content into your MySQL client
- Execute the script

### Step 4: Configure Environment Variables

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` file with your credentials:
```env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=smartroomie_db

# Server Configuration
PORT=3000
SESSION_SECRET=change_this_to_a_random_secret_string

# OpenAI API Configuration
OPENAI_API_KEY=sk-your_openai_api_key_here
```

**Important:** Replace the placeholder values with your actual credentials!

### Step 5: Start the Server

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

You should see:
```
✅ Database connected successfully
🚀 SmartRoomie server running on http://localhost:3000
```

## 🚀 Usage Guide

### 1. Access the Application

Open your web browser and navigate to:
```
http://localhost:3000
```

### 2. Create an Account

- Click "Register here" on the login page
- Fill in your name, email, and password (minimum 6 characters)
- Click "Register"

### 3. Complete Your Profile

- Fill out the comprehensive questionnaire with your preferences:
  - **Basic Info:** Age, gender, occupation
  - **Living Preferences:** Cleanliness, noise tolerance, guest frequency
  - **Schedule:** Sleep schedule, work schedule
  - **Lifestyle:** Smoking, pets, drinking habits
  - **Social Preferences:** Social level, shared activities
  - **Budget:** Monthly rent range
  - **Location:** Preferred area
  - **Bio:** Tell others about yourself

### 4. View Your Matches

- After completing your profile, you'll be redirected to the matches page
- See your compatibility scores with other users
- Matches are sorted by compatibility (highest first)

### 5. Use AI Features

**Generate Your AI Bio:**
- Click "Generate My Bio with AI" on the matches page
- The system will create a friendly bio based on your profile

**Generate Icebreaker Messages:**
- Click "Generate Icebreaker Message" on any match card
- Receive a personalized conversation starter based on both profiles

### 6. Contact Matches

- Click "Contact Info" to view the email address of potential roommates
- Use the AI-generated icebreaker to start the conversation

## 📊 Database Schema

### Tables

1. **users** - User authentication
   - id, name, email, password_hash, created_at

2. **profiles** - Roommate preferences
   - user_id, age, gender, occupation, cleanliness_level, noise_tolerance, etc.

3. **matches** - Compatibility scores
   - user_id, matched_user_id, compatibility_score, calculated_at

4. **messages** - Stored messages (optional usage)
   - from_user_id, to_user_id, message_text, is_ai_generated

## 🧮 Compatibility Algorithm

The system calculates compatibility based on weighted criteria:

| Criteria | Weight | Description |
|----------|--------|-------------|
| Cleanliness | 20% | Exact match preferred |
| Smoking | 20% | Must be compatible |
| Sleep Schedule | 15% | Early bird vs night owl |
| Pets | 15% | Must align |
| Noise Tolerance | 15% | Similar levels better |
| Budget Overlap | 10% | Ranges must overlap |
| Guest Frequency | 10% | Similar preferences |
| Social Level | 10% | Introvert vs extrovert |

**Score Range:** 0-100%
- 80-100%: Excellent match
- 60-79%: Good match
- 40-59%: Moderate match
- Below 40%: Low compatibility

## 🔒 Security Features

- **Password Hashing:** Uses bcrypt with salt rounds
- **Session Management:** Secure server-side sessions
- **Input Validation:** All user inputs are validated
- **SQL Injection Prevention:** Uses parameterized queries
- **No Plain Text Passwords:** Passwords are never stored in plain text

## 🐛 Troubleshooting

### Quick Diagnostic

If you're having issues, run the diagnostic tool first:

```bash
node diagnostic.js
```

This will check:
- Node.js version
- .env configuration
- Dependencies installed
- Database connection
- Database tables

### Common Issues

**1. Registration Failed**

Run the diagnostic tool, then check:

```bash
# Is MySQL running?
mysql.server status  # Mac
# or check Services on Windows

# Can you connect to MySQL?
mysql -u root -p
# If this fails, your MySQL password in .env is wrong

# Does the database exist?
SHOW DATABASES;
# Look for 'smartroomie_db'
```

**If database doesn't exist:**
```bash
mysql -u root -p < database/schema.sql
```

**2. Database Connection Failed**
```
Error: ER_ACCESS_DENIED_ERROR
```
**Solution:** 
- Your MySQL password in `.env` file is incorrect
- Edit `.env` and update `DB_PASSWORD=your_actual_password`

**3. OpenAI API Error**
```
Error: Invalid API key
```
**Solution:** 
- Verify your OpenAI API key in `.env` file
- Make sure you have credits in your OpenAI account
- AI features need internet connection

**4. Port Already in Use**
```
Error: EADDRINUSE: address already in use :::3000
```
**Solution:** 
1. Kill the process using port 3000: `lsof -ti:3000 | xargs kill`
2. Or change the PORT in `.env` file to 3001

**5. Cannot Connect to MySQL**
**Solution:**
1. Ensure MySQL is running: `mysql.server status` (Mac) or check Services (Windows)
2. Start MySQL if needed: `mysql.server start`

**6. Dependencies Missing**
```
Error: Cannot find module 'express'
```
**Solution:**
```bash
npm install
```

### Step-by-Step Reset (if nothing works)

```bash
# 1. Stop the server (Ctrl+C)

# 2. Recreate database
mysql -u root -p
DROP DATABASE IF EXISTS smartroomie_db;
exit;
mysql -u root -p < database/schema.sql

# 3. Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# 4. Check .env file has your real MySQL password

# 5. Restart server
npm start
```

### Get Detailed Help

See **TROUBLESHOOTING.md** for a complete troubleshooting guide with detailed solutions.

## 📝 Testing the System

### Creating Test Users

1. Register 3-5 users with different preferences
2. Complete questionnaires with varying criteria
3. Check matches to see compatibility scores

### Sample Test Scenarios

**High Compatibility:**
- User A: Cleanliness 5/5, No smoking, Early bird
- User B: Cleanliness 5/5, No smoking, Early bird
- Expected Score: 85-95%

**Low Compatibility:**
- User A: Cleanliness 5/5, No smoking, Early bird
- User B: Cleanliness 2/5, Smoker, Night owl
- Expected Score: 30-45%

## 📚 Project Structure

```
smartroomie/
├── server.js              # Main application server
├── package.json           # Dependencies
├── .env.example          # Environment template
├── .env                  # Your configuration (create this)
├── README.md             # This file
├── config/
│   └── database.js       # Database configuration
├── database/
│   └── schema.sql        # Database setup script
└── public/
    ├── index.html        # Login/Register page
    ├── questionnaire.html # Profile form
    ├── matches.html      # Matches display
    ├── css/
    │   └── style.css     # Styling
    └── js/
        ├── auth.js       # Authentication logic
        ├── questionnaire.js # Profile form logic
        └── matches.js    # Matches display logic
```

## 🎓 Course Requirements Fulfilled

This project satisfies all requirements from COMP2154 - System Development Project:

### Functional Requirements
- ✅ FR-1: User registration
- ✅ FR-2: Secure login
- ✅ FR-3: Profile questionnaire
- ✅ FR-4: MySQL database storage
- ✅ FR-5: Compatibility scoring
- ✅ FR-6: Match display
- ✅ FR-7: AI bio generation
- ✅ FR-8: AI icebreaker messages

### Non-Functional Requirements
- ✅ NFR-1: Fast response times (<2 seconds)
- ✅ NFR-2: Password security (bcrypt hashing)
- ✅ NFR-3: User-friendly interface
- ✅ NFR-4: Error handling
- ✅ NFR-5: Modular code structure
- ✅ NFR-6: Local deployment ready

## 🔮 Future Enhancements

- Real-time chat messaging system
- Advanced recommendation ML algorithms
- Image upload for profiles
- Mobile application
- Email notifications
- Admin dashboard
- Advanced search filters
- Review/rating system

## 📧 Support

For issues or questions:
1. Check the Troubleshooting section
2. Review the database connection
3. Verify API keys
4. Check server logs for errors

## 📄 License

This project is created for educational purposes as part of COMP2154 course at George Brown College.

## 🙏 Acknowledgments

- OpenAI for ChatGPT API
- George Brown College COMP2154 Course
- Node.js and Express.js communities

---

**Created by:** Yash Zinzuvadiya
**Course:** COMP2154 - System Development Project  
**Date:** January 2026
`  
