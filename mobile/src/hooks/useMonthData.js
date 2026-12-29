import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Loads data for a month when the screen gets focus (so a new expense appears
 * when the user comes back) and when the month changes.
 * `load` must be defined outside the component, so that it stays the same function.
 */
export default function useMonthData(load, month) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    // Keep data of the same month visible while refreshing
    setState((previous) => ({
      data: previous.month === month ? previous.data : null,
      month,
      error: null,
      loading: true,
    }));
    let result;
    try {
      result = { data: await load(month), error: null };
    } catch (error) {
      result = { data: null, error: error.message };
    }
    // Ignore an old answer that arrives after a newer request
    if (request === latestRequest.current) setState({ ...result, month, loading: false });
  }, [load, month]);

  useFocusEffect(
    useCallback(() => {
      reload();
      return () => {
        latestRequest.current += 1;
      };
    }, [reload])
  );

  return { ...state, reload };
}
