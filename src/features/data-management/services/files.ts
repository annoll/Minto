/** Saving, sharing and picking files. Only this module touches the file system. */
import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export type FileContent = { name: string; mimeType: string; data: string | Uint8Array };

/** Saves into a folder the user picks. False when they back out. */
export async function saveToFolder({ name, mimeType, data }: FileContent) {
  let folder: Directory;

  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (reason) {
    if (reason instanceof Error && /cancel/i.test(reason.message)) return false;
    throw reason;
  }

  const file = folder.createFile(name, mimeType);

  try {
    await file.write(data);
  } catch (reason) {
    // Half a file must not pass for a backup.
    file.delete();
    throw reason;
  }

  return true;
}

const shareFolder = () => new Directory(Paths.cache, "minto-exports");

/** Removes the copies made for sharing. */
export function clearSharedFiles() {
  const folder = shareFolder();
  if (folder.exists) folder.delete();
}

/** Opens the share sheet, for apps such as Drive or email. */
export async function shareFile({ name, mimeType, data }: FileContent) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Sharing isn't available on this device.");
  }

  clearSharedFiles();
  shareFolder().create({ intermediates: true });
  const file = new File(shareFolder(), name);
  file.create();
  await file.write(data);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

/**
 * Asks for a file and reads it with `read`. Null when the user backs out.
 *
 * The user's own file is read where it is, so it must never be written or
 * deleted. A cached copy isn't made: Expo Go on Android can't read one.
 */
export async function pickFile<T>(maxBytes: number, read: (file: File) => Promise<T>) {
  const result = await DocumentPicker.getDocumentAsync({
    type: "*/*",
    copyToCacheDirectory: false,
  });
  if (result.canceled) return null;

  const [asset] = result.assets;
  const file = new File(asset.uri);

  if ((asset.size ?? file.size ?? 0) > maxBytes) {
    throw new FileTooLargeError(`Choose a file under ${maxBytes / 1024 / 1024} MB.`);
  }

  return { name: asset.name, content: await read(file) };
}

export class FileTooLargeError extends Error {
  name = "FileTooLargeError";
}
