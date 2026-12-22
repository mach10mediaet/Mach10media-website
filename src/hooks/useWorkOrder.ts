import { useEffect, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

const orderRef = doc(db, 'site_settings', 'work_catalogue_order');

export function useWorkOrder() {
  const [ids, setIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => onSnapshot(orderRef, (snapshot) => {
    try {
      const raw = snapshot.data()?.value;
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed) || parsed.some((id) => typeof id !== 'string') || new Set(parsed).size !== parsed.length) throw new Error('Invalid work order');
      setIds(parsed);
      setError(null);
    } catch {
      setIds([]);
      setError('Could not read the saved work order.');
    }
    setLoaded(true);
  }, () => {
    setLoaded(true);
    setError('Could not load the saved work order.');
  }), []);
  return { ids, loaded, error };
}

export async function saveWorkOrder(ids: string[]) {
  const value = JSON.stringify(ids);
  if (value.length > 1000) throw new Error('The catalogue is too large to save its order.');
  await setDoc(orderRef, { value, updatedAt: serverTimestamp() });
}
