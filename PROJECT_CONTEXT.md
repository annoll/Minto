Minto — Project Context

1. Product Overview

Minto is a modern, offline-first personal expense tracker designed to help users manage their money through a simple, organized, and enjoyable experience.

The goal is to make everyday financial tracking feel effortless without sacrificing useful features or flexibility.

2. Product Direction

- Product: Personal expense tracker
- App name: Minto
- Platform: Android first; iOS support later
- Data approach: Offline-first, local storage
- Primary color: Green
- Appearance: Light and dark themes
- Design personality: Clean, refined, minimalist, with subtle playful details

Avoid generic dashboard designs and unnecessary visual complexity.

3. Core Features

- Home: Financial overview and spending summary.
- Wallets: Manage cash, debit, credit, e-wallet, and savings accounts.
- Transactions: Record income, expenses, and transfers.
- Categories: Organize transactions using categories and subcategories.
- Budgets: Track overall and category-specific spending limits.
- Goals: Track savings goals and their contributions.
- History: Review past transactions.
- Insights: Understand spending patterns.
- Settings: Manage app preferences and appearance.

4. Important Product Decisions

Wallets

- Wallet types include cash, debit, credit, e-wallet, and savings.
- Credit wallets support credit card and BNPL/PayLater subtypes.
- Wallets should be archived instead of permanently deleted when they have historical records.

Transactions

- Support income, expense, and transfer transactions.
- Transfers have a source wallet and destination wallet.
- A transfer must not use the same wallet as both source and destination.

Categories

- Support income and expense categories.
- Support one-level subcategories.
- Subcategories only require a name.
- Hidden categories should remain available for historical transactions.

Budgets

- Support overall budgets without a category.
- Support category-specific and subcategory-specific budgets.
- Support weekly, monthly, and yearly periods.
- Parent and child budgets may coexist without double-counting spending in summaries.

Goals

- Goals are optional.
- Support contributions and withdrawals.
- Goal contributions change a wallet balance only when the goal is linked to that wallet; unlinked goals just record.
- Reaching a target may trigger a celebration.
- Archived goals remain archived until manually restored.

5. Technical Foundation

- Expo
- React Native
- TypeScript
- Expo Router
- NativeWind v5
- SQLite
- Drizzle ORM
- Zustand for UI state where appropriate
- Reanimated for animations

Follow the dependencies and versions already installed in the repository. Do not change the stack without approval.

6. Financial Data Rules

- Store monetary values as integer centavos, not floating-point values.
- SQLite is the source of truth for financial records.
- Keep wallet balances and transaction calculations consistent.
- Use database transactions for operations that must update multiple related records atomically.

7. Current Development Direction

The project already has its foundational database, theme system, navigation shell, and initial shared UI infrastructure.

The current priority is to continue developing the actual application experience using the existing foundation.

Do not rebuild completed systems or introduce unnecessary backend work without first checking the repository.

8. Product Principles

1. Accuracy before visual decoration.
2. Simple UX without sacrificing useful functionality.
3. Consistent behavior across light and dark themes.
4. Smooth but purposeful animations.
5. Maintainable code and clear feature ownership.
6. No unnecessary features or overengineering.