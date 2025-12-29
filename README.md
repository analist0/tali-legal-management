# טלי (Tali) - מערכת ניהול תיקים משפטיים

מערכת MVP לניהול תיקים משפטיים לעורך דין ישראלי עם יכולות בינה מלאכותית.

**מותאם במיוחד ל-Termux על Android** - ללא תלויות נייטיביות!

## 🎯 תכונות עיקריות

1. **לוח בקרה** - סקירה של דיונים קרובים והתראות
2. **ניהול תיקים** - רשימת תיקים עם פרטים מלאים
3. **סיכום חכם** - סיכום החלטות בית משפט עם AI (כולל cache)
4. **יצירת מסמכים** - מכתבי דרישה עם RAG (שימור הטון האישי)
5. **מצב כהה/בהיר** - תמיכה מלאה
6. **RTL** - עברית מלאה מימין לשמאל

## 🔧 מחסנית טכנולוגית

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL + pgvector)
- **AI**: Google Gemini 1.5 Flash
- **Icons**: Lucide React
- **Hosting**: Vercel (Free Tier)

**TERMUX-SAFE**: כל הדפנדנסיות הן Pure JavaScript - אין קומפילציה נייטיבית!

## 📋 דרישות מקדימות

- Node.js 20+ (התקן דרך `pkg install nodejs` ב-Termux)
- חשבון Supabase (חינמי)
- Gemini API Key (חינמי)

## 🚀 התקנה

### 1. שיבוט הפרויקט

```bash
cd ~
git clone <repository-url> tali
cd tali
```

### 2. התקנת תלויות

```bash
npm install
```

**חשוב**: הפקודה הזו תעבוד ב-Termux ללא בעיות כי אין תלויות נייטיביות!

### 3. הגדרת משתני סביבה

צור קובץ `.env.local`:

```bash
cp .env.example .env.local
```

ערוך את `.env.local` והוסף:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
GEMINI_API_KEY=your-gemini-api-key
```

### 4. הגדרת Supabase

1. צור פרויקט ב-[Supabase](https://supabase.com)
2. עבור ל-SQL Editor
3. הרץ את `schema.sql`:

```bash
cat schema.sql
```

העתק את התוכן והדבק ב-SQL Editor ב-Supabase ולחץ RUN.

### 5. קבלת Gemini API Key

1. עבור ל-[Google AI Studio](https://makersuite.google.com/app/apikey)
2. צור API Key חדש (חינמי)
3. העתק והוסף ל-`.env.local`

## 🏃 הרצת הפרויקט

### Development Mode

```bash
npm run dev
```

גש ל-`http://localhost:3000`

### Production Build (בדיקה)

```bash
npm run build
npm run start
```

### Type Check

```bash
npm run type-check
```

## 🌐 Deployment ל-Vercel

### אופציה 1: דרך הממשק של Vercel

1. עלה את הפרויקט ל-GitHub
2. עבור ל-[Vercel](https://vercel.com)
3. Import Project
4. הוסף את משתני הסביבה:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
5. Deploy!

### אופציה 2: דרך ה-CLI (מומלץ ל-Termux)

```bash
# התקנת Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

## 📁 מבנה הפרויקט

```
tali/
├── app/
│   ├── page.tsx                    # Dashboard
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles
│   ├── cases/
│   │   ├── page.tsx                # Cases list & single view
│   │   └── smart-summary.tsx       # AI summary component
│   ├── generate/
│   │   ├── page.tsx                # Document generator
│   │   └── document-generator.tsx  # RAG component
│   └── api/
│       ├── smart-summary/route.ts  # AI summary API
│       └── generate-document/route.ts  # RAG API
├── components/
│   ├── navbar.tsx                  # Navigation
│   ├── theme-provider.tsx          # Dark mode
│   └── ui/                         # UI components
├── lib/
│   ├── supabase.ts                 # Supabase client
│   ├── gemini.ts                   # Gemini API
│   ├── rag.ts                      # Vector search
│   └── utils.ts                    # Utilities
├── schema.sql                      # Database schema
└── package.json
```

## 🔍 תכונות מתקדמות

### Smart Summary (סיכום חכם)

בעמוד תיק, הדבק החלטת בית משפט ולחץ "צור סיכום חכם".
המערכת תחזיר:
- **הלכה** (שורה תחתונה)
- **רלוונטיות** (למה זה חשוב)
- **ציטוט מנצח** (משפט מפתח)

**Cache**: תשובות נשמרות ב-`ai_cache` לחיסכון בעלויות API.

### RAG Document Generation

בעמוד "יצירת מסמכים":
1. בחר תיק
2. הזן תבנית (או השתמש בדוגמה)
3. לחץ "צור מסמך עם RAG"

המערכת תחפש פסקאות דומות מהמסמכים הקודמים שלך (pgvector) ותמלא את התבנית תוך שימור הטון והניסוח שלך.

## 🐛 פתרון בעיות

### npm install נכשל

וודא שאין תלויות נייטיביות ב-`package.json`. כל החבילות צריכות להיות Pure JS.

### Prettier hook fails

זה ידוע ב-Termux. הקבצים נוצרים בהצלחה - התעלם מהשגיאות של Prettier.

### Supabase connection fails

1. בדוק שה-URL וה-Key נכונים ב-`.env.local`
2. וודא שהרצת את `schema.sql`
3. בדוק את ההרשאות ב-Supabase Dashboard

### Gemini API errors

1. וודא שה-API Key תקף
2. בדוק quota ב-[Google AI Studio](https://makersuite.google.com)
3. הרמה החינמית מספיקה ל-MVP

## 📊 Database Schema

### Tables

- **cases**: תיקים משפטיים
- **ai_cache**: cache לתשובות AI (חיסכון בעלויות)
- **legal_memory**: embeddings של פסקאות משפטיות (RAG)

### Functions

- **match_legal_memory**: חיפוש דמיון וקטורי (pgvector)

## 🔒 אבטחה

- **Single-user MVP**: אין multi-tenancy
- **RLS disabled**: מיועד למשתמש יחיד
- **No prompt logging**: פרטיות מלאה
- **Stateless**: אין sessions

## 🚫 מה לא לעשות

- ❌ לא להוסיף תלויות נייטיביות (`sharp`, `canvas`, `bcrypt`, `sqlite3`, `prisma`)
- ❌ לא להשתמש ב-WebSocket servers
- ❌ לא להריץ background daemons
- ❌ לא להשתמש ב-Docker

## ✅ Checklist לפני Deploy

- [ ] `npm install` עובד ללא שגיאות
- [ ] `npm run build` מצליח
- [ ] `.env.local` מוגדר נכון
- [ ] Supabase schema הורץ
- [ ] נבדק ב-`localhost:3000`
- [ ] משתני סביבה הועלו ל-Vercel

## 📝 License

MIT

## 🤝 תמיכה

לבעיות ושאלות, פתח Issue ב-GitHub.

---

**Built with ❤️ for Israeli Lawyers**

**100% Termux Compatible** 🚀
