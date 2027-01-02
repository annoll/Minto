# Minto — Architecture

Minto is an offline-first personal expense tracker built with Expo, React Native, and TypeScript.
This document describes the architecture **as it exists today**. Items marked **(Planned)** do not exist yet.

## Tech Stack (installed)

Expo SDK 58 · React Native 0.88 · Expo Router · NativeWind v5 (Tailwind 4) · expo-sqlite + Drizzle ORM ·
Reanimated · FlashList · AsyncStorage (theme preference) · Jest (`jest-expo`).
`react-hook-form` is installed but not used in `src/` yet. `zod` validates the wallet form and JSON backups.
`zustand` holds small shared state, such as the tab bar's visibility, the user's name and the mascot's outfit.

## Project Structure

```
.
├── src/
│   ├── app/          Expo Router routes (navigation only)
│   ├── components/   Shared, feature-agnostic components
│   │   ├── ui/           Reusable UI primitives (exported via index.ts)
│   │   ├── layout/       Screen-level layout pieces (screen-header)
│   │   └── navigation/   Navigation chrome (custom-tab-bar, floating-action-button)
│   ├── features/     Feature-owned logic and UI
│   │   ├── goals/        components/, data/, hooks/, services/, utils/ (+ __tests__/)
│   │   └── settings/     components/, data/
│   ├── db/           SQLite client and Drizzle schema
│   │   ├── client.ts
│   │   └── schema/       One file per table + index.ts barrel
│   ├── theme/        Design tokens and ThemeProvider
│   │   ├── tokens/       colors, semantic-colors, spacing, radius, typography, sizing, elevation, motion
│   │   ├── theme.ts
│   │   └── theme-provider.tsx
│   └── global.css    NativeWind / Tailwind entry
├── drizzle/          Generated SQL migrations + migrations.js (do not edit by hand)
├── assets/           App icons and splash images
├── app.json · babel.config.js · metro.config.js · drizzle.config.ts · jest.config.js · tsconfig.json
├── AGENTS.md · PROJECT_CONTEXT.md
```

The app entry point is `expo-router/entry` (set as `main` in `package.json`); there is no custom `App.tsx` or `index.ts`.

## Navigation (Expo Router)

Routes live in `src/app/`. Route files stay thin: they compose components and read from features.

```
src/app/
├── _layout.tsx        Root: runs DB migrations, wraps app in ThemeProvider, defines the Stack
├── index.tsx          Redirects to /(tabs)
├── (tabs)/
│   ├── _layout.tsx    Tabs navigator using components/navigation/custom-tab-bar
│   ├── index.tsx      Home
│   ├── wallets.tsx
│   └── history.tsx
├── transactions/
│   ├── create.tsx         Modal: add expense, income or transfer, `?type=`
│   ├── [id].tsx           Pushed: one transaction
│   └── edit/[id].tsx      Modal: edit a transaction
├── wallets/               (the Wallets tab itself is `(tabs)/wallets.tsx`)
│   ├── create.tsx         Modal: add a wallet
│   └── edit/[id].tsx      Modal: edit a wallet
├── budgets/
│   ├── index.tsx          Pushed: total and per-category budgets
│   └── [categoryId].tsx   Modal: set one category's budget
├── goals/
│   ├── index.tsx          Pushed: savings goals
│   ├── create.tsx         Modal: new goal
│   ├── [id].tsx           Pushed: one goal, its money and history
│   └── edit/[id].tsx      Modal: edit a goal
├── installments/
│   ├── index.tsx          Pushed: totals, next payments and active plans
│   ├── completed.tsx      Pushed: paid off, settled and cancelled plans
│   ├── create.tsx         Modal: add a plan, `?walletId=`
│   ├── [id].tsx           Pushed: one plan, its schedule and payments
│   └── edit/[id].tsx      Modal: rename, change coming payments
├── refunds/
│   ├── index.tsx          Pushed: total refunded and history
│   ├── create.tsx         Modal: add a refund, `?purchaseId=`
│   └── edit/[id].tsx      Modal: edit or delete one
├── categories/
│   ├── index.tsx          Pushed: built-in and own categories
│   ├── create.tsx         Modal: new category, `?type=`
│   └── edit/[id].tsx      Modal: edit or remove one
├── data/
│   ├── import.tsx         Pushed: another app's CSV: map columns, preview, save
│   ├── import-json.tsx    Pushed: check a JSON backup, then replace the data
│   ├── export.tsx         Pushed: filtered CSV export
│   ├── restore-csv.tsx    Pushed: add back transactions from a Minto CSV
│   └── delete.tsx         Pushed: delete all data
├── settings.tsx           Pushed: appearance, a Manage row (Budgets, Goals, Installments, Refunds, Categories), then import, backup and delete
└── wardrobe.tsx           Pushed: dress the mascot
```

Startup flow: `_layout.tsx` runs `useMigrations(db, migrations)`. It shows an error
screen if migrations fail; until they and the fonts are ready the native splash screen stays up (`expo-splash-screen`,
configured in `app.json`). Then it renders `ThemeProvider` and the `Stack`.

## Feature-Based Architecture

Feature code lives in `src/features/<feature>/`. Folders are created only as needed. Currently used:

| Folder        | Purpose                                      | Example                                  |
| ------------- | -------------------------------------------- | ---------------------------------------- |
| `components/` | UI used only by that feature                 | `settings/components/appearance-selector.tsx` |
| `data/`       | Static, feature-specific constants           | `settings/data/appearance-options.ts`    |
| `hooks/`      | React hooks that load or wrap feature data   | `wallets/hooks/use-wallets.ts`           |
| `services/`   | Database operations (async, uses `db`)       | `goals/services/goal-contribution-service.ts` |
| `utils/`      | Pure functions, no I/O                       | `goals/utils/goal-calculations.ts`       |
| `__tests__/`  | Tests next to the code they cover            | `goals/services/__tests__/`              |

Current ownership:
- **categories** — adds, edits and removes the user's own categories (`services/category-service.ts`). Built-in ones
  are locked. Removing deletes the category's budgets; one with transactions is only hidden (`isHidden`), so history
  keeps its name, edit still offers it and the budget total still counts its spending.
  Subcategories are `categories` rows with a `parentCategoryId` (one level), a name and no icon or color of their own;
  they are added, renamed, hidden and shown from a sheet on the same screen. A transaction keeps the parent in
  `categoryId` and the optional child in `subcategoryId`, so budgets and summaries count by parent.
- **mascot** — Minto's mood: what causes it (`utils/reactions.ts`), where it lives (`mascot-store.ts`, memory only)
  and how long it shows (`use-mascot-mood.ts`). The add and transfer hooks report to it. `WardrobeView` (opened by
  tapping Minto on Home) picks one outfit per slot (`data/outfits.ts`, files in `assets/lottie/outfits/`), kept in
  AsyncStorage (`outfit-store.ts`). `ui/dress-mascot.ts` adds each outfit's shapes to the rig groups it names, so it
  moves with every mood.
- **home** — `BalanceHero`: the Lottie mascot (`ui/mascot.tsx`, files in `assets/lottie/`) beside the net balance
  (`wallets/utils/net-balance.ts`), drawn with `ui/rolling-amount.tsx`. `HomeSummary` puts `buildSummary`
  (`home/utils/summary.ts`: card due soon, income, today's spending, top category) into sentences with inline icons. A due
  sentence opens `/wallets?open=<id>`. Tapping the balance hides it (`use-hidden-balance.ts`, AsyncStorage). `OverviewCards` shows the week's, month's or year's expense,
  income and top categories, drawn with the reusable `ui/chart/DonutChart`. `BudgetCard` shows the budget left over the
  three most used budgets.
- **goals** — savings goals. They only record money; no wallet balance changes. `GoalsView` shows a ring of
  everything saved and one card per goal; `GoalDetails` shows one goal, adds or withdraws money, lists its history,
  deletes it and shows `GoalCelebration` when the target is reached; `GoalForm` only creates and edits. Home lists up
  to two in a card (`features/home/components/goals-section.tsx`). Icons and their colors are in `data/goal-icons.ts`.
- **transactions** — `TransactionList` (FlashList) shows recent ones on Home and all of them, grouped by day with sticky
  `DateHeader`s, on History. Wallets passes `walletId` to show one wallet's rows in the details,
  with a `TopFade` at the list's top edge.
  It loads its own data with `listTransactions`. History (`history-view.tsx`) loads once and draws with
  `TransactionRows`, adding search (debounced) and type, month and wallet filters applied in memory
  (`filter-transactions.ts`). Tapping a row opens `/transactions/[id]`, where
  `deleteTransaction` removes any type and puts the wallet balances back (refused for an archived wallet, a
  non-credit wallet that would go below zero, or a card that would be overpaid). The pencil there opens
  `/transactions/edit/[id]`, where `updateTransaction` saves the changes and moves each wallet by the difference, under
  the same rules; a transaction's type can't change, and an adjustment without `balance_after` can't be edited.
  Also the add screen (`/transactions/create?type=expense|income|transfer`, opened from the floating button's sheet). For expense and
  income, `services/transaction-service.ts` saves the record and the wallet balance together. A non-credit wallet can't overspend; a card may pass its limit with a warning;
  income can't go to a credit wallet. The screen has a large amount, date pill, note, category row and `NumericKeypad`, with the wallet (chosen in a
  bottom sheet) beside Save. Dates use Android's date dialog
  (`@react-native-community/datetimepicker`). Its Transfer tab swaps the category row for From and To
  (`transfer-fields.tsx`, choices from `getTransferChoices`) and saves through the wallets `transfer-service.ts`;
  a credit card as To makes it a card payment.
- **budgets** — weekly, monthly and yearly budgets per expense category (`budgets` table). `budget-service.ts`
  saves them: a repeating budget's `endDate` is far in the future, a one-time one ends with its period; a
  `startDate` partway through the running period leaves out that category's earlier expenses.
  `getBudgetOverview` pairs each category with its budget and spending; spending without a budget still counts
  in the total. `BudgetsView` draws it with `ui/chart/StackedBar` and `ProgressRing`; `budget-period-store.ts`
  holds the chosen period. Home's `BudgetCard` (`features/home/`) adds up all three periods (`use-budget-summary.ts`,
  `utils/budget-summary.ts`): an expense counts once per budget it falls under, and categories without a budget are
  left out. A new expense that leaves its category past a budget makes the mascot sad (`isOverBudget`).
- **installments** — purchases and older debts paid in parts on a credit wallet. A plan has scheduled items, and
  `installment_payments` splits card payments across them; paid, partial and overdue are derived, never stored.
  Services: saving plans (`installment-service.ts`), posting billed interest and fees at launch and on return
  (`post-charges.ts`), splitting card payments oldest first (`allocate-payment.ts`), early settlement
  (`settlement-service.ts`), undo and correction of payments, undoing or editing a settlement, editing, cancelling and removing
  (`plan-actions.ts`), reads for the screens (`plan-queries.ts`) and local reminder notifications
  (`reminder-scheduler.ts`, settings in `reminder-store.ts`). `utils/` holds the schedule, settlement, summary, form and
  reminder math. Reminders are synced at launch, on return to and leaving the app and after changes, touching only
  the ones that differ (`diffReminders`); each carries its plan id, which `use-reminder-taps.ts` opens.
  Editing a settlement reopens the plan and settles it again in one transaction. A settlement or cancellation keeps the dates it replaced so it can be undone. Foreign keys aren't
  relied on: nothing cascades, and `installment-links.ts` stops the transaction and wallet services from deleting or
  changing rows a plan uses; a card with active plans can't be archived.
- **refunds** — money given back for an expense (`services/refund-service.ts`: create, edit, delete and a preview
  that runs the save and rolls it back). The purchase is never changed. Each refund is a `refunds` row plus up to two
  `adjustment` transactions, so it is never income:
  - **Obligation first.** For an installment purchase, up to the unpaid principal comes off the plan and the card; for
    an ordinary PayLater purchase, up to what is owed outside plans. Only the rest goes to the chosen wallet. An
    ordinary card purchase goes wholly to the chosen wallet; the original card takes no more than it owes outside plans.
  - **Installments.** The principal is shared over the payments still to be billed, by size, then billed unpaid ones.
    `installment_items.refunded_principal` holds the total, `refund_items` says which refund took what, and
    `refunded_interest` is recalculated for unbilled items only (`refund-interest.ts`). Dates, payments and billed
    interest and fees stay; refund the charge expense itself when the provider returns it. `getNetAmounts` applies
    refunds before the waiver.
  - **Spending.** A refund is negative spending in the purchase's category on the *refund's* date
    (`listRefundSpending` for budgets, `toSpending` for lists of transactions).
  - **Statements.** A refund on a card counts in the cycle of its date (`listStatementCredits`); what came off a plan
    lowers its items instead.
  - **Guards** (`refund-links.ts`): refund transactions can't be edited or deleted from History; a refunded expense
    keeps its amount, wallet and date and can't be deleted; a plan with refunds can't be removed or rescheduled; a
    refund that lowered a settled or cancelled plan changes only after that is undone.
- **data-management** — JSON backup, CSV import, export and restore, and deleting everything. The SQLite database
  itself is never exported or imported.
  A JSON backup (`utils/backup-json.ts`) holds every table, plus the name, theme, accent color, outfit and reminder settings from
  AsyncStorage (`hooks/use-backup-preferences.ts`); a setting the file lacks stays as it is. Tables are validated with
  zod, written to an empty in-memory database to check the database rules (`services/json-backup.ts`), then
  replaces the data in one transaction (`replaceData`). **When a table changes**, update the zod schema (the types
  fail until you do); give a new field a default for older files, raise `FORMAT`, and convert old files if a
  migration changes what a value means.
  Another app's CSV is planned first (`utils/import-plan.ts`: new, duplicate, invalid or skipped per row) and only
  takes expenses and income. A Minto CSV (`utils/restore-plan.ts`) takes every type and only adds what is missing;
  its wallets must exist. Both leave balances alone by default, by adding one adjustment per wallet, so deleting an
  imported entry later stays consistent; such adjustments on a credit wallet can't be edited.
  Only `services/files.ts` touches the file system.
- **profile** — the user's name for the Home greeting (`name-store.ts`, AsyncStorage), edited in Settings
  (`settings/components/name-row.tsx`).
- **settings** — the settings screen (`settings-view`), consumed by `src/app/settings.tsx`: appearance selector, an expandable Manage row linking to Budgets, Goals and Categories, and the import, backup and delete cards (`data-management/components/data-section.tsx`).
- **wallets** — data layer (service, validation), Wallets screen UI (the selected card's balance over an arc carousel; Transfer, Adjust and Pay card are on the details) and the add/edit wallet form
  (`WalletForm`, appearance picker, zod form schema, money parsing). It also has a `hooks/` folder (loading, form state and wallet actions).
  Wallets can use a preset icon and color, or a brand logo from `assets/images/wallet/` (stored in `styleBrand`; the brand list and card colors
  are in `wallets/data/wallet-brands.ts`, the images in `wallet-brand-images.ts`).
  Tapping the selected card on the Wallets screen opens `WalletDetailsOverlay`, which morphs from the card on the same screen
  (no navigation or shared element transition); it hides the tab bar and closes with the back button or the back arrow. Its header edits, deletes and archives (or restores) the wallet.
  The Wallets screen has no filter or archived list: an archived wallet can only be brought back with the Undo
  shown right after archiving. Its data is kept.
  Transfer opens a bottom sheet where the source card is dragged onto a destination (`transfer-form.tsx`);
  then `transfer-confirm.tsx` takes the amount (`use-transfer.ts`) and `services/transfer-service.ts` moves the money.
  Pay card (`pay-card-form.tsx`) is the mirror image: pick the paying wallet, drag it onto the card.
  Adjust (`adjust-balance-form.tsx`) sets a non-credit wallet's balance through `adjustBalance`, which records an
  `adjustment` transaction. Its `amount` is signed (the only type that can be negative) and it has no category.
  `balanceAfter` keeps what the balance was set to, for the details screen; older adjustments have none.
  Service transactions that must roll back need a synchronous callback,
  because the Expo SQLite driver commits as soon as the callback returns.
  A wallet's type and starting balance can't be edited. Delete is only allowed when no transaction or goal
  contribution refers to the wallet; otherwise it can only be archived.
  The form supports the Credit type (subtype, limit, billing/due day); an amount owed is stored as a negative balance.
  

## Shared Components vs Feature Components

- `src/components/` is for anything reusable across features and independent of any one feature's data.
  UI primitives (including `Divider`, `Select`, `SegmentedControl`, `IconButton`, `FilterChip`, `BottomSheet`, `NumericKeypad` and `Toast` (`ToastProvider` wraps the Stack in `app/_layout.tsx`; call `useToast()`); shared fade/slide/scale styles are in `src/theme/reanimated-animations.ts`) are re-exported from `src/components/ui/index.ts`.
- Motion: durations and easings are tokens in `src/theme/tokens/motion.ts`. For Reanimated, use `getTimingConfig()` from
  `src/theme/reanimated-motion.ts` (defaults to `normal` + `standard`). `ProgressBar` animates its fill with it, and
  `PressableScale` is a Pressable that shrinks slightly while pressed.
- Text uses Rubik. Use `Text` from `src/components/ui/text.tsx` instead of react-native's `Text`; it picks the right Rubik weight
  from `font-medium`/`font-semibold`/`font-bold` or `fontWeight`. Fonts are loaded in `src/app/_layout.tsx`, and the family names live in
  `src/theme/tokens/typography.ts`. `Animated.Text` and `TextInput` set `fontFamily` directly.
- `src/features/<feature>/components/` is for UI that only makes sense inside that feature.
- Rule of thumb: if a second feature needs it, move it to `src/components/`.

## Database (offline-first)

- SQLite via `expo-sqlite` (`minto.db`), accessed through Drizzle (`src/db/client.ts`).
  `createDatabase(expoDb)` is a factory; services take an optional `database` argument so tests can inject a mock.
- Schema in `src/db/schema/`: wallets, categories, transactions, budgets, goals, goal-contributions,
  installment-plans, installment-items, installment-payments, refunds (with refund_items).
  Every table is exported from `schema/index.ts`.
- Migrations are generated into `drizzle/` and bundled into the app (`.sql` handled via Babel inline-import and Metro `sourceExts`).
- Default categories are seeded by the `default_categories` migration. To add or rename one, write a new custom migration
  (`npx drizzle-kit generate --custom`); never edit one that has already run.
- Money is stored as **integer centavos**. Services validate amounts as positive safe integers
  and use `database.transaction(...)` when several records must change together.
- Business rules are also enforced in the schema with `check` constraints (e.g. transactions).

## Theme

- Tokens live in `src/theme/tokens/` (light and dark color sets plus spacing, radius, typography, sizing, elevation, motion).
- `ThemeProvider` resolves `light | dark | system`, persists the choice in AsyncStorage,
  and exposes semantic CSS variables to NativeWind (`bg-background`, `text-text-primary`, `bg-primary`, ...).
- `useTheme()` gives `mode`, `preference`, `colors`, and setters.
- `NavigationTheme` (`src/theme/navigation-theme.tsx`, in the root layout) passes the same colors to Expo Router's
  navigators. Without it they paint a light gray behind screens, which flashes while going back.
- Prefer NativeWind semantic classes; use `useTheme().colors` only where a raw color value is required (e.g. icons).
- If you add a semantic color, keep the variable list in `theme-provider.tsx` and the `inlineVariables.exclude` list in `metro.config.js` in sync.

## Where New Code Goes

| I am adding...                          | Put it in                                             |
| --------------------------------------- | ----------------------------------------------------- |
| A new screen or route                   | `src/app/` (thin; logic stays in the feature)         |
| Feature UI                              | `src/features/<feature>/components/`                  |
| Feature database logic                  | `src/features/<feature>/services/`                    |
| Feature pure calculations/helpers       | `src/features/<feature>/utils/`                       |
| Feature constants / option lists        | `src/features/<feature>/data/`                        |
| UI reused across features               | `src/components/ui/` (export from `index.ts`)         |
| Screen header / layout pieces           | `src/components/layout/`                              |
| Tab bar / navigation chrome             | `src/components/navigation/`                          |
| A new table or column                   | `src/db/schema/` → export in `index.ts` → generate migration into `drizzle/` |
| Design tokens                           | `src/theme/tokens/`                                   |
| Shared formats, search and month helpers | `src/lib/utils/`                                      |
| Hooks reused across features            | `src/hooks/`                                          |
| Tests                                   | `__tests__/` beside the code, named `*.test.ts`       |

Conventions: the `@/*` alias maps to `src/*` (set in `tsconfig.json`). Older files use relative imports, and new files may use `@/`.
Modules covered by Jest tests must use relative imports, because Jest does not read the tsconfig `paths`.
TypeScript strict mode; never edit `drizzle/` by hand (a custom data migration's SQL is the exception).
Jest currently only matches `**/__tests__/**/*.test.ts` (not `.tsx`).

## Planned (not yet implemented)

Per `PROJECT_CONTEXT.md`, insights has no feature folder yet.

`src/hooks/` holds hooks that no feature owns (such as `use-debounced-value.ts`), and `src/lib/utils/` holds pure
helpers any feature can use. There is no shared `stores/` directory. Keep everything else inside the feature that
owns it.
