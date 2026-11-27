import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { ResumePayload } from '../types/interview';

export async function pickResumeDocument(): Promise<ResumePayload | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'text/plain'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const isPdf =
    asset.name.toLowerCase().endsWith('.pdf') ||
    (asset.mimeType ? asset.mimeType.toLowerCase().includes('pdf') : false);
  const fileType: 'pdf' | 'text' = isPdf ? 'pdf' : 'text';

  let base64: string | undefined = undefined;
  let text: string | undefined = undefined;

  try {
    if (Platform.OS === 'web') {
      if ((asset as any).file instanceof Blob) {
        const blob: Blob = (asset as any).file;
        base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = (reader.result as string) || '';
            const b64 = res.includes(',') ? res.split(',')[1] : res;
            resolve(b64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        if (!isPdf) {
          text = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve((reader.result as string) || '');
            reader.onerror = reject;
            reader.readAsText(blob);
          });
        }
      } else if (asset.uri) {
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = (reader.result as string) || '';
            const b64 = res.includes(',') ? res.split(',')[1] : res;
            resolve(b64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        if (!isPdf) {
          text = await blob.text();
        }
      }
    } else {
      // Native iOS / Android
      base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (!isPdf) {
        text = await FileSystem.readAsStringAsync(asset.uri);
      }
    }
  } catch (err) {
    console.warn('[PrepPulse AI] Error reading picked resume document:', err);
  }

  return {
    fileName: asset.name,
    fileSize: asset.size,
    fileType,
    base64,
    text,
  };
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
