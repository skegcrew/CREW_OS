/// <reference types="vite/client" />

export const API_BASE = (import.meta as any).env?.VITE_APP_URL || '';

export interface DriveFile {
  id: string;
  name: string;
  mimeType?: string;
}

export async function fetchRootDriveFolder(): Promise<DriveFile[]> {
  const res = await fetch(`/api/drive/root`);
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to fetch root folder');
  }
  const data = await res.json();
  return data.files || [];
}

// Fallback for easy transition
export async function fetchDriveFolder(folderId: string): Promise<DriveFile[]> {
  const res = await fetch(`/api/drive/folder/${folderId}`);
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to fetch folder');
  }
  const data = await res.json();
  return data.files || [];
}

export async function fetchDriveSheet(spreadsheetId: string): Promise<string[][]> {
  const res = await fetch(`/api/drive/sheet/${spreadsheetId}`);
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to fetch external sheet');
  }
  const data = await res.json();
  return data.values || [];
}

export async function appendToDriveSheet(spreadsheetId: string, rows: string[][]): Promise<any> {
  const res = await fetch(`/api/drive/sheet/${spreadsheetId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: rows }),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to sync with server');
  }
  return res.json();
}
