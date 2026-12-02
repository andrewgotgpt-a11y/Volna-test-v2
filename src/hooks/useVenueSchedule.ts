import { useEffect, useState } from 'react';
import type { VenueScheduleStatus } from '../types/app';
import { getVenueScheduleStatus } from '../utils/schedule';

export function useVenueSchedule(): VenueScheduleStatus {
  const [status, setStatus] = useState<VenueScheduleStatus>(() =>
    getVenueScheduleStatus(),
  );

  useEffect(() => {
    const updateStatus = () => {
      setStatus(getVenueScheduleStatus());
    };

    const intervalId = window.setInterval(updateStatus, 30_000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        updateStatus();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return status;
}
