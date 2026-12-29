import React, { useEffect, useState } from 'react';

function useSessionStorage<T>(
  key: string,
  initialValue: T,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const storedValue = sessionStorage.getItem(key);

  const [value, setValue] = useState<T>(() => {
    return storedValue ? JSON.parse(storedValue) : initialValue;
  });

  useEffect(() => {
    if (JSON.stringify(storedValue) === JSON.stringify(initialValue)) return;
    sessionStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

export default useSessionStorage;
