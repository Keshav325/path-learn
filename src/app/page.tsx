"use client";

import * as React from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import { useTheme } from "next-themes";

import { mapStyles, contacts, MapStyle } from "@/lib/data";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import type { Contact } from "@/lib/types";

import { MapView } from "@/components/app/map-view";
import { NavigationPanel } from "@/components/app/navigation-panel";
import { AppHeader } from "@/app/header";
import { AppSidebar } from "@/components/app/app-sidebar";
import { SidebarInset } from "@/components/ui/sidebar";


export default function Home() {
  const { position, error } = useGeolocation();
  const { setTheme } = useTheme();
  const [activeMapStyle, setActiveMapStyle] = React.useState<MapStyle>(
    mapStyles[0]
  );
  const [directions, setDirections] = React.useState<google.maps.DirectionsResult | null>(null);
  const [isWheelchair, setIsWheelchair] = React.useState(false);
  const [selectedContact, setSelectedContact] = React.useState<Contact | undefined>(undefined);
  const [isSafe, setIsSafe] = React.useState(true);

  React.useEffect(() => {
    // Default to dark theme for better contrast
    setTheme("dark");
  }, [setTheme]);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background text-foreground">
        <div className="w-full max-w-md p-4 text-center">
          <h1 className="text-2xl font-bold">Configuration Error</h1>
          <p className="mt-2 text-muted-foreground">
            Google Maps API key is missing. Please add it to your environment
            variables.
          </p>
          <pre className="mt-4 rounded-md bg-muted p-4 text-left text-sm">
            <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="YOUR_API_KEY"</code>
          </pre>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
        <AppSidebar 
            contacts={contacts}
            onContactSelect={setSelectedContact}
            selectedContact={selectedContact}
            isSafe={isSafe}
            onSafetyChange={setIsSafe}
        />
        <SidebarInset>
            <div className="flex h-screen w-screen flex-col">
                <AppHeader />
                <div className="relative flex-1">
                    <MapView
                        userPosition={position}
                        userPositionError={error}
                        mapStyle={activeMapStyle.style}
                        directions={directions}
                        contacts={contacts}
                        selectedContact={selectedContact}
                    />
                    <NavigationPanel
                        userPosition={position}
                        onDirectionsChange={setDirections}
                        isWheelchair={isWheelchair}
                        onWheelchairToggle={setIsWheelchair}
                        activeMapStyleId={activeMapStyle.id}
                        onMapStyleChange={setActiveMapStyle}
                    />
                </div>
            </div>
        </SidebarInset>
    </APIProvider>
  );
}
