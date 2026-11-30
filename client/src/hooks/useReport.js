import { useEffect, useState } from 'react';
import { reportsApi, getErrorMessage } from '../services/api';

// kind: 'daily' | 'monthToDate' | 'monthly'
export default function useReport(kind, date) {
  const [state, setState] = useState({ report: null, loading: true, error: '' });

  useEffect(() => {
    if (!date) return undefined;
    let ignore = false; // prevents an older response overwriting a newer one

    setState((s) => ({ ...s, loading: true, error: '' }));
    reportsApi[kind](date)
      .then((res) => {
        if (!ignore) setState({ report: res.data.data.report, loading: false, error: '' });
      })
      .catch((err) => {
        if (!ignore) setState({ report: null, loading: false, error: getErrorMessage(err) });
      });

    return () => { ignore = true; };
  }, [kind, date]);

  return state;
}