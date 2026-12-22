import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';

import { isHolidayOfferActive, type HolidaySetting } from './holidayCampaign';

export function useHolidaySetting(key: HolidaySetting) {
  const [state, setState] = useState<{ enabled: boolean; loaded: boolean; error: boolean }>({ enabled: false, loaded: false, error: false });
  useEffect(() => onSnapshot(doc(db, 'site_settings', key),
    (snapshot) => setState({ enabled: snapshot.data()?.value === 'true', loaded: true, error: false }),
    () => setState({ enabled: false, loaded: true, error: true })
  ), [key]);
  return state;
}

export function useHolidayOfferActive(enabled: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return isHolidayOfferActive(enabled, now);
}
