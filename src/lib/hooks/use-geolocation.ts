"use client";

import { useState, useEffect } from "react";

type GeolocationPosition = {
  lat: number;
  lng: number;
};

type GeolocationError = {
  code: number;
  message: string;
};

export function useGeolocation(options: PositionOptions = {}) {
  const [position, setPosition] = useState<GeolocationPosition | null>(null);
  const [error, setError] = useState<GeolocationError | null>(null);

  useEffect(() => {
    let watchId: number;

    if (navigator.geolocation) {
      const onSuccess = (pos: GeolocationPosition) => {
        setPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setError(null);
      };

      const onError = (err: GeolocationPositionError) => {
        setError({
          code: err.code,
          message: err.message,
        });
      };

      try {
        navigator.geolocation.getCurrentPosition(onSuccess, onError, options);
        watchId = navigator.geolocation.watchPosition(onSuccess, onError, options);
      } catch (e: any) {
        setError({
            code: 0,
            message: e.message || "Geolocation is not supported by this browser.",
        })
      }
      
    } else {
      setError({
        code: 0,
        message: "Geolocation is not supported by this browser.",
      });
    }

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [options]);

  return { position, error };
}
