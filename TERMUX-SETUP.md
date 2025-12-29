# הגדרת טלי ב-Termux (Android)

## ⚠️ חשוב לדעת

**Production Build ב-Termux לא יעבוד** בגלל שאין SWC binary ל-Android ARM64.

**אבל זה בסדר!** הנה איך לעבוד:

## 🎯 תהליך העבודה ב-Termux

### 1. פיתוח מקומי (Development)

```bash
npm run dev
```

✅ **זה יעבוד מושלם!** Dev mode לא דורש SWC binary.

### 2. בדיקת קוד

```bash
npm run type-check  # בדיקת TypeScript
npm run lint        # ESLint
```

✅ **שניהם עובדים ללא בעיה!**

### 3. Production Build

❌ **לא לנסות `npm run build` ב-Termux**

✅ **במקום זאת: Deploy ישירות ל-Vercel!**

## 🚀 Deployment (הדרך הנכונה)

### אופציה 1: Vercel CLI (מומלצת)

```bash
# התקנה חד-פעמית
npm i -g vercel

# Login (פעם אחת)
vercel login

# Deploy לכל פעם
vercel --prod
```

Vercel בונה את הפרויקט על השרתים שלהם (Linux x64) שם SWC עובד מושלם!

### אופציה 2: דרך GitHub

1. העלה את הקוד ל-GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

2. עבור ל-[vercel.com](https://vercel.com)
3. Import Project מ-GitHub
4. הוסף משתני סביבה
5. Deploy!

## 📝 משתני סביבה ב-Vercel

אל תשכח להוסיף:

```
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
GEMINI_API_KEY=your-key
```

## 🧪 בדיקה לפני Deploy

```bash
# וודא שאין שגיאות TypeScript
npm run type-check

# וודא שאין שגיאות linting
npm run lint

# הרץ בlocal ובדוק שהכל עובד
npm run dev
```

## 💡 טיפים

### עדכון הקוד

```bash
# ערוך קבצים
nano app/page.tsx  # או vim, emacs, etc.

# בדוק שינויים
npm run type-check
npm run dev  # וודא שהכל עובד

# Deploy
vercel --prod
```

### Debugging

אם `npm run dev` לא עובד:

1. בדוק ש-`.env.local` קיים ומכיל את כל המפתחות
2. בדוק ש-Node.js בגרסה 20+: `node -v`
3. נסה למחוק `node_modules` ו-`.next`:
```bash
rm -rf node_modules .next
npm install
npm run dev
```

## 🎉 סיכום

| פעולה | ב-Termux | ב-Vercel |
|-------|----------|----------|
| Development | ✅ `npm run dev` | ❌ |
| Type Check | ✅ `npm run type-check` | ✅ |
| Lint | ✅ `npm run lint` | ✅ |
| Production Build | ❌ לא נתמך | ✅ אוטומטי |
| Deploy | ✅ `vercel --prod` | ✅ |

## 🔄 Workflow מומלץ

1. **פתח Termux**
2. **ערוך קוד** (עורך טקסט או IDE)
3. **בדוק מקומי**: `npm run dev`
4. **בדוק טיפוסים**: `npm run type-check`
5. **Deploy**: `vercel --prod`
6. **סיימת!** ✨

אין צורך ב-build מקומי - Vercel עושה את זה בשבילך!
