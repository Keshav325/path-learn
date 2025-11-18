"use client";

import * as React from "react";
import {
  Map,
  AdvancedMarker,
  useMap,
  Pin,
} from "@vis.gl/react-google-maps";
import type { Contact } from "@/lib/types";
import { AlertCircle } from "lucide-react";
import { useTheme } from "next-themes";
import { Card } from "../ui/card";

type MapViewProps = {
  userPosition: { lat: number; lng: number } | null;
  userPositionError: { code: number; message: string } | null;
  contacts?: Contact[];
  selectedContact?: Contact;
  mapStyle?: google.maps.MapTypeStyle[];
  directions?: google.maps.DirectionsResult | null;
};

const UserMarker = () => {
    const {resolvedTheme} = useTheme();

    return (
        <Pin
            background={'#4CAF50'} // A vibrant green
            borderColor={'#388E3C'}
            glyphColor={'#FFFFFF'}
        />
    )
}

function DirectionsRenderer({ result }: { result: google.maps.DirectionsResult }) {
    const map = useMap();
    const [renderer, setRenderer] = React.useState<google.maps.DirectionsRenderer | null>(null);
  
    React.useEffect(() => {
      if (!map) return;
      if (!renderer) {
        setRenderer(new google.maps.DirectionsRenderer());
      }
    }, [map, renderer]);
  
    React.useEffect(() => {
      if (!renderer || !map) return;
  
      renderer.setMap(map);
      renderer.setDirections(result);
  
    }, [renderer, map, result]);
  
    return null;
}

export function MapView({
  userPosition,
  userPositionError,
  contacts,
  selectedContact,
  mapStyle,
  directions,
}: MapViewProps) {
  const map = useMap();
  const [center, setCenter] = React.useState({ lat: 34.0522, lng: -118.2437 }); // Default to LA

  React.useEffect(() => {
    if (selectedContact) {
      if (map) map.panTo(selectedContact.location);
      setCenter(selectedContact.location);
    } else if (userPosition) {
      if (map) map.panTo(userPosition);
      setCenter(userPosition);
    }
  }, [userPosition, selectedContact, map]);

  return (
    <div className="relative h-full w-full">
      <Map
        defaultZoom={15}
        center={center}
        mapId="liveview-map"
        styles={mapStyle}
        disableDefaultUI={true}
        gestureHandling="greedy"
        className="h-full w-full"
      >
        {userPosition && (
          <AdvancedMarker position={userPosition}>
            <UserMarker/>
          </AdvancedMarker>
        )}
        {directions && <DirectionsRenderer result={directions}/>}
        {contacts?.map((contact) =>
          contact.sharing ? (
            <AdvancedMarker
              key={contact.id}
              position={contact.location}
              title={contact.name}
            />
          ) : null
        )}
      </Map>
      {!userPosition && !userPositionError && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
            <Card className="p-4">
                <div className="flex items-center gap-2">
                    <div className="space-y-2 text-center">
                        <p className="text-lg font-medium">Getting your location...</p>
                        <p className="text-sm text-muted-foreground">Please ensure location services are enabled.</p>
                    </div>
                </div>
            </Card>
        </div>
      )}
      {userPositionError && (
        <div className="absolute left-1/2 top-4 -translate-x-1/2">
          <div
            role="alert"
            className="flex items-center gap-3 rounded-lg border border-destructive/50 bg-destructive p-3 text-sm text-destructive-foreground shadow-lg"
          >
            <AlertCircle className="h-5 w-5" />
            <span>Error: {userPositionError.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
