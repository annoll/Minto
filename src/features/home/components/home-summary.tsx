import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Appear } from "@/components/ui/appear";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Text } from "@/components/ui/text";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";
import { WalletCardChip } from "@/features/wallets/components/wallet-card-chip";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { formatCurrency } from "@/lib/utils/format-currency";
import {
  getUnbilledFrom,
  getUnbilledPrincipal,
} from "@/features/installments/services/unbilled-principal";
import { buildSummary, type SummarySentence } from "../utils/summary";
import { CategoryStack } from "./category-stack";

/**
 * The words of a sentence, one `Text` each, so icons can sit between them and
 * the line still wraps.
 */
function words(text: string, strong = false) {
  return text.split(" ").map((word, index) => (
    <Text
      key={`${word}-${index}`}
      className={
        strong
          ? "text-lg font-semibold text-text-primary"
          : "text-lg text-text-secondary"
      }
    >
      {word}
    </Text>
  ));
}

function whenDue(days: number) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

type SentenceProps = {
  /** Its place in the list, which sets when it appears. */
  index: number;
  /** The whole sentence, for screen readers. */
  label: string;
  onPress?: () => void;
  children: ReactNode;
};

function Sentence({ index, label, onPress, children }: SentenceProps) {
  return (
    // A sentence that says something new appears again.
    <Appear key={label} index={index}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessible
        accessibilityRole={onPress ? "button" : "text"}
        accessibilityLabel={label}
        className="flex-row flex-wrap items-center gap-x-1.5 gap-y-1 active:opacity-60"
      >
        {children}
      </Pressable>
    </Appear>
  );
}

/** What Minto has to say about today, under the balance. */
export function HomeSummary() {
  const router = useRouter();
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).getTime();
  const { wallets, isLoading: walletsLoading, error: walletsError } = useWallets();
  const { transactions, isLoading, error } = useTransactions({ since: monthStart });

  // Better to say nothing than something wrong.
  if (isLoading || walletsLoading || error || walletsError) return null;

  const openHistory = () => router.navigate("/history");

  function render(sentence: SummarySentence, index: number) {
    switch (sentence.kind) {
      case "card-due": {
        const { wallet, owed, days } = sentence;

        return (
          <Sentence
            index={index}
            key={wallet.id}
            label={`Your ${wallet.name} payment of ${formatCurrency(owed)} is due ${whenDue(days)}.`}
            onPress={() =>
              router.navigate({ pathname: "/wallets", params: { open: wallet.id } })
            }
          >
            {words("Your")}
            <WalletCardChip wallet={wallet} />
            {words(wallet.name, true)}
            {words("payment of")}
            {words(formatCurrency(owed), true)}
            {words("is due")}
            {words(`${whenDue(days)}.`, true)}
          </Sentence>
        );
      }
      case "income-today":
      case "month-income": {
        const { total, categories } = sentence;
        const when = sentence.kind === "income-today" ? "today" : "this month";
        const lead =
          sentence.kind === "income-today" && sentence.payday
            ? "Payday! You received"
            : "You received";

        return (
          <Sentence
            index={index}
            key={sentence.kind}
            label={`${lead} ${formatCurrency(total)} ${when}.`}
            onPress={openHistory}
          >
            {words(lead)}
            <CategoryStack categories={categories} />
            {words(formatCurrency(total), true)}
            {words(`${when}.`)}
          </Sentence>
        );
      }
      case "spent-today": {
        const { total, categories } = sentence;
        const names = categories.map((category) => category.name).join(", ");

        return (
          <Sentence
            index={index}
            key={sentence.kind}
            label={`You spent ${formatCurrency(total)} today on ${names}.`}
            onPress={openHistory}
          >
            {words("You spent")}
            <CategoryStack categories={categories} />
            {words(formatCurrency(total), true)}
            {words("today.")}
          </Sentence>
        );
      }
      case "top-category": {
        const { category } = sentence;

        return (
          <Sentence
            index={index}
            key={sentence.kind}
            label={`${category.name} is your top expense this month at ${formatCurrency(category.total)}.`}
            onPress={openHistory}
          >
            <CategoryIcon icon={category.icon} color={category.color} size="sm" />
            {words(category.name, true)}
            {words("is your top expense this month at")}
            {words(`${formatCurrency(category.total)}.`, true)}
          </Sentence>
        );
      }
      case "no-spending":
        return (
          <Sentence
            index={index}
            key={sentence.kind}
            label="No spending today. Nice one!"
          >
            {words("No spending today. Nice one!")}
          </Sentence>
        );
    }
  }

  const unbilled = Object.fromEntries(
    wallets
      .filter((wallet) => wallet.type === "credit")
      .map((wallet) => [
        wallet.id,
        getUnbilledPrincipal(wallet.id, getUnbilledFrom(wallet.billingDay, today)),
      ]),
  );
  const sentences = buildSummary(wallets, transactions, today.getTime(), unbilled);

  return <View className="gap-3 px-5">{sentences.map(render)}</View>;
}
