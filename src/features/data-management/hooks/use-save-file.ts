import { useToast } from "@/components/ui/toast";
import { saveToFolder, shareFile, type FileContent } from "../services/files";
import { errorMessage } from "../utils/error-message";
import { useBusyTask } from "./use-busy-task";

export type SaveTarget = "folder" | "share";

type Options = {
  savedTitle: string;
  failedTitle: string;
  /** Called after a save or a failure, not when the user backs out. */
  onDone?: () => void;
};

/** Saves a file built on demand, into a folder or through the share sheet. */
export function useSaveFile({ savedTitle, failedTitle, onDone }: Options) {
  const toast = useToast();
  const { busy, run } = useBusyTask<SaveTarget>();

  function save(target: SaveTarget, build: () => Promise<FileContent>) {
    return run(target, async () => {
      try {
        const content = await build();

        if (target === "share") {
          await shareFile(content);
          onDone?.();
          return;
        }

        if (!(await saveToFolder(content))) return;

        onDone?.();
        toast.success({ title: savedTitle, description: content.name });
      } catch (reason) {
        onDone?.();
        toast.error({
          title: failedTitle,
          description: errorMessage(reason, "Please try again."),
        });
      }
    });
  }

  return { busy, save };
}
