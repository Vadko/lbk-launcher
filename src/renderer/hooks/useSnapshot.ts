import { useState } from 'react';

export function useSnapshot<T>(value: T, resetKey: string): T {
  const [snapshot, setSnapshot] = useState({ value, resetKey });

  if (snapshot.resetKey !== resetKey) {
    setSnapshot({ value, resetKey });
    return value;
  }
  return snapshot.value;
}
