# Personal Expense Tracker

A React Native application built with Expo and SQLite for Practical Tutorial 08 – Local Relational Storage with SQLite.

## Features
- Create and store expenses locally using SQLite.
- View expenses in newest-first order.
- Update an expense by tapping its card.
- Delete an expense with a confirmation prompt.
- Search expenses by title.
- Filter expenses by Food, Transport, Bills, and Other.
- Calculate the total for the current filter/search.
- Validate titles and positive numeric amounts before saving.

## Project structure
```text
PersonalExpenseTracker/
├── app/
│   ├── _layout.tsx
│   └── index.tsx
├── db/
│   └── database.ts
├── Output_Screens/
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

## Run the application
1. Install Node.js LTS and Android Studio (if using an Android emulator).
2. Open this folder in VS Code.
3. Run `npm install`.
4. Run `npx expo install --fix` to align native package versions with the installed Expo SDK.
5. Run `npx expo start`.
6. Press `a` to open the Android emulator, or scan the QR code with Expo Go if the installed Expo Go version supports this SDK.

## Database
The database is named `personal-expenses.db`. `SQLiteProvider` calls `initDatabase` when the application starts. All SQL values are passed using parameterized placeholders (`?`).

## Output screenshots
Save the required application screenshots in `Output_Screens/` before submitting the Git repository. The folder includes a placeholder README so it is retained by Git.

## GitHub submission
Create a GitHub repository named `PersonalExpenseTracker`, then run:
```bash
git init
git add .
git commit -m "Complete Personal Expense Tracker practical"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```
