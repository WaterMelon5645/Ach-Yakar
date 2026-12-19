# מדריך פריסה — "אח יקר" ✨🩺 (GitHub + Firebase + Vercel)

מדריך קצר לפריסה נפרדת לחלוטין מ-`melech-ha-ecg` (כדי להשאיר את `melech-ha-ecg.vercel.app` חי ויציב לכיתה הנוכחית).

## 1. פרויקט Firebase חדש ונקי (לפודיום הגלובלי)
1. היכנס ל-[Firebase Console](https://console.firebase.google.com/) ולחץ **Add project**.
2. קרא לפרויקט למשל `ach-yakar` (אין חובה להפעיל Google Analytics).
3. בתפריט הצדדי: **Build -> Firestore Database -> Create database -> Start in production mode** (בחר אזור קרוב כמו `eur3`).
4. בלשונית **Rules** של Firestore, הדבק את התוכן של הקובץ `firestore.rules` מהתיקייה הראשית של הפרויקט ולחץ **Publish**.
5. ב-**Project Settings -> General -> Your apps**, הוסף אפליקציית Web (`</>`) בשם `ach-yakar-web` והעתק את 6 משתני הקונפיגורציה.
6. צור קובץ מקומי `.env.local` (לא עולה ל-Git בזכות `.gitignore`!) לפי `.env.example`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   *(טיפ: אם `.env.local` ריק, האפליקציה עובדת חלק על שמירה מקומית `localStorage` בלי אף שגיאה ובלי שמות מזויפים.)*

## 2. ריפוזיטורי חדש ב-GitHub (`WaterMelon5645/ach-yakar`)
```powershell
git init
git add .
git commit -m "feat: Ach Yakar Hub v1 + Internal Med 1 (Cardiology)"
git branch -M main
git remote add origin https://github.com/WaterMelon5645/ach-yakar.git
git push -u origin main
```
*(ודא לפני `git push` ש-`git status` אינו כולל `.env` או `.env.local`.)*

## 3. פריסה ב-Vercel (`WaterMelon`)
1. היכנס ל-Vercel -> **Add New -> Project** -> ייבא את `WaterMelon5645/ach-yakar`.
2. תחת **Environment Variables**, הדבק את 6 משתני `VITE_FIREBASE_*` מפרויקט Firebase החדש.
3. לחץ **Deploy** — ומקבלים כתובת חיה ונקייה ל-**"אח יקר"**!
