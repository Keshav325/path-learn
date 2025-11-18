"use client";

import * as React from "react";
import {
  Search,
  Navigation,
  Loader2,
  MapPin,
  X,
  MicIcon,
  Sparkles,
  Camera,
  MoreVertical,
  Accessibility,
  MapIcon,
} from "lucide-react";
import { geocode } from "@/ai/flows/geocode-flow";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AudioPlayer } from "./audio-player";
import { whatsAround } from "@/ai/flows/whats-around-flow";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import { MapStyle, mapStyles } from "@/lib/data";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { CameraView } from "./camera-view";
import { describeImage } from "@/ai/flows/describe-image-flow";

type NavigationPanelProps = {
  userPosition: { lat: number; lng: number } | null;
  onDirectionsChange: (
    directions: google.maps.DirectionsResult | null
  ) => void;
  isWheelchair: boolean;
  onWheelchairToggle: (value: boolean) => void;
  activeMapStyleId: string;
  onMapStyleChange: (style: MapStyle) => void;
};

export function NavigationPanel({
  userPosition,
  onDirectionsChange,
  isWheelchair,
  onWheelchairToggle,
  activeMapStyleId,
  onMapStyleChange,
}: NavigationPanelProps) {
  const { toast } = useToast();
  const [destination, setDestination] = React.useState("");
  const [isNavigating, setIsNavigating] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isFinding, setIsFinding] = React.useState(false);
  const [currentStep, setCurrentStep] = React.useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = React.useState(false);

  const [instructionQueue, setInstructionQueue] = React.useState<string[]>([]);
  const audioPlayerRef = React.useRef<{ play: () => void }>(null);

  const recognitionRef = React.useRef<any>(null);
  const [isListening, setIsListening] = React.useState(false);

  const playInstruction = React.useCallback((text: string) => {
    setInstructionQueue((prev) => [...prev, text]);
  }, []);

  const handleStyleChange = (styleId: string) => {
    const newStyle = mapStyles.find((s) => s.id === styleId);
    if (newStyle) {
      onMapStyleChange(newStyle);
    }
  };

  React.useEffect(() => {
    if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setDestination(transcript);
        playInstruction(`Destination set to ${transcript}.`);
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event);
        toast({
          variant: "destructive",
          title: "Voice Error",
          description: `Could not understand. Please try again. Error: ${event.error}`,
        });
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [toast, playInstruction]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      playInstruction("Sorry, your browser does not support voice commands.");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      playInstruction("Please say your destination.");
      recognitionRef.current.start();
    }
  };

  const handleNavigation = async () => {
    if (!userPosition) {
      playInstruction(
        "Could not determine your current location. Please enable location services."
      );
      return;
    }
    if (!destination) {
      playInstruction("Please enter a destination.");
      return;
    }

    setIsLoading(true);
    const directionsService = new google.maps.DirectionsService();

    const request: google.maps.DirectionsRequest = {
      origin: userPosition,
      destination: destination,
      travelMode: isWheelchair
        ? google.maps.TravelMode.TRANSIT
        : google.maps.TravelMode.WALKING,
      ...(isWheelchair
        ? {
            transitOptions: {
              routingPreference: "FEWER_TRANSFERS",
              wheelchairAccessible: true,
            },
          }
        : {}),
    };

    directionsService.route(request, (result, status) => {
      setIsLoading(false);
      if (status === google.maps.DirectionsStatus.OK && result) {
        onDirectionsChange(result);
        setIsNavigating(true);
        const firstStep = result.routes[0].legs[0].steps[0].instructions;
        const cleanInstruction = firstStep.replace(/<[^>]*>/g, "");
        setCurrentStep(cleanInstruction);

        let navStartMessage = "Starting navigation.";
        if (isWheelchair) {
          navStartMessage =
            "Starting wheelchair accessible navigation using public transit.";
        }

        playInstruction(`${navStartMessage} ${cleanInstruction}`);
      } else {
        let errorMessage =
          "Could not find a walking route to the destination. Please try a different location.";
        if (isWheelchair) {
          errorMessage =
            "Could not find a wheelchair accessible transit route. Please try a different location.";
        }
        playInstruction(errorMessage);
      }
    });
  };

  const stopNavigation = () => {
    onDirectionsChange(null);
    setIsNavigating(false);
    setCurrentStep(null);
    setDestination("");
    playInstruction("Navigation stopped.");
  };

  const whereAmI = async () => {
    if (!userPosition) {
      playInstruction("Sorry, I can't find your current location.");
      return;
    }
    try {
      const { address } = await geocode({ location: userPosition });
      playInstruction(`You are currently at or near ${address}.`);
    } catch (error) {
      console.error("Geocoding failed:", error);
      playInstruction(
        "Sorry, I was unable to determine your address at this moment."
      );
    }
  };

  const handleWhatsAround = async () => {
    if (!userPosition) {
      playInstruction("Sorry, I can't find your current location.");
      return;
    }
    setIsFinding(true);
    try {
      const { summary } = await whatsAround({ location: userPosition });
      playInstruction(summary);
    } catch (error) {
      console.error("What's Around failed:", error);
      playInstruction(
        "Sorry, I couldn't find information about your surroundings right now."
      );
    } finally {
      setIsFinding(false);
    }
  };

  const handlePhotoCapture = async (dataUri: string) => {
    setIsCameraOpen(false);
    setIsFinding(true); // Reuse finding state for loading indicator
    try {
      const { description } = await describeImage({ photoDataUri: dataUri });
      playInstruction(description);
    } catch (error) {
      console.error("Image description failed:", error);
      playInstruction("Sorry, I was unable to describe the image.");
    } finally {
      setIsFinding(false);
    }
  };

  return (
    <>
      {isCameraOpen && (
        <CameraView
          onCapture={handlePhotoCapture}
          onClose={() => setIsCameraOpen(false)}
        />
      )}
      <div className="absolute bottom-4 left-1/2 w-[90vw] max-w-md -translate-x-1/2">
        <AudioPlayer
          ref={audioPlayerRef}
          instructionQueue={instructionQueue}
          onDone={() => setInstructionQueue((q) => q.slice(1))}
        />
        <Card>
          <CardContent className="space-y-3 p-3 pt-3">
            <div className="flex items-center gap-2">
              <Search className="h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Where to?"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                disabled={isNavigating}
              />
              <Button
                size="icon"
                variant={isListening ? "destructive" : "ghost"}
                onClick={toggleListening}
                disabled={isNavigating}
                className="h-9 w-9 shrink-0"
              >
                <MicIcon className="h-4 w-4" />
              </Button>
            </div>

            {isNavigating && currentStep && (
              <Card className="bg-primary text-primary-foreground">
                <CardContent className="p-3 pt-3">
                  <p
                    className="font-bold"
                    dangerouslySetInnerHTML={{ __html: currentStep }}
                  ></p>
                </CardContent>
              </Card>
            )}

            <div className="flex items-center gap-2">
              <div className="grid flex-1 grid-cols-2 gap-2">
                {!isNavigating ? (
                  <Button
                    onClick={handleNavigation}
                    disabled={isLoading || isFinding || !destination}
                    size="sm"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Navigation className="h-4 w-4" />
                    )}
                    <span>Start</span>
                  </Button>
                ) : (
                  <Button onClick={stopNavigation} variant="destructive" size="sm">
                    <X className="h-4 w-4" />
                    <span>Stop</span>
                  </Button>
                )}

                <Button
                  onClick={whereAmI}
                  variant="outline"
                  disabled={isLoading || isFinding}
                  size="sm"
                >
                  <MapPin className="h-4 w-4" />
                  <span>Where am I?</span>
                </Button>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem
                    className="flex items-center justify-between"
                    onSelect={(e) => e.preventDefault()}
                  >
                    <Label
                      htmlFor="wheelchair-mode"
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <Accessibility />
                      <span>Wheelchair</span>
                    </Label>
                    <Switch
                      id="wheelchair-mode"
                      checked={isWheelchair}
                      onCheckedChange={onWheelchairToggle}
                    />
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="flex items-center justify-between"
                    onSelect={(e) => e.preventDefault()}
                  >
                    <Label
                      htmlFor="map-style"
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <MapIcon />
                      <span>Map Style</span>
                    </Label>
                    <Select
                      value={activeMapStyleId}
                      onValueChange={handleStyleChange}
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue placeholder="Style" />
                      </SelectTrigger>
                      <SelectContent>
                        {mapStyles.map((style) => (
                          <SelectItem key={style.id} value={style.id}>
                            {style.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={handleWhatsAround}
                variant="outline"
                disabled={isLoading || isFinding}
                className="w-full"
                size="sm"
              >
                {isFinding && !isCameraOpen ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>What's around?</span>
              </Button>
              <Button
                onClick={() => setIsCameraOpen(true)}
                variant="outline"
                disabled={isLoading || isFinding}
                className="w-full"
                size="sm"
              >
                <Camera className="h-4 w-4" />
                <span>Describe View</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
