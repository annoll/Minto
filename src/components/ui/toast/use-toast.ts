import { createContext, useContext, type ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";

export type ToastVariant = "success" | "error" | "warning" | "info";

export type ToastOptions = {
  /** Give a title, a description, or both. */
  title?: string;
  description?: string;
  /** Defaults to "info". */
  variant?: ToastVariant;
  /** An Ionicons name, to replace the variant's own icon. */
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** A button on the toast. Pressing it also dismisses the toast. */
  action?: { label: string; onPress: () => void };
  /** How long it stays, in milliseconds. 0 keeps it until dismissed. */
  duration?: number;
};

type VariantOptions = Omit<ToastOptions, "variant">;

export type ToastApi = {
  /** Shows a toast, replacing the one on screen. */
  show: (options: ToastOptions) => void;
  success: (options: VariantOptions) => void;
  error: (options: VariantOptions) => void;
  warning: (options: VariantOptions) => void;
  info: (options: VariantOptions) => void;
  dismiss: () => void;
};

export const ToastContext = createContext<ToastApi | null>(null);

/**
 * Shows toasts from any screen or feature:
 *
 *   const toast = useToast();
 *   toast.success({ title: "Wallet saved" });
 */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }

  return context;
}
