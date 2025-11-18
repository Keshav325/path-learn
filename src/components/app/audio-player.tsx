"use client";

import * as React from "react";
import { useToast } from "@/hooks/use-toast";
import { textToSpeech } from "@/ai/flows/text-to-speech";
import { Loader2 } from "lucide-react";

type AudioPlayerProps = {
  instructionQueue: string[];
  onDone: () => void;
};

// A local, pre-generated audio file for the fallback.
const FALLBACK_AUDIO_SRC = "/fallback-audio.mp3";

export const AudioPlayer = React.forwardRef<
  { play: () => void },
  AudioPlayerProps
>(({ instructionQueue, onDone }, ref) => {
  const { toast } = useToast();
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const playAudio = (audioSrc: string, isFallback = false) => {
      if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
      }
      
      const audio = new Audio(audioSrc);
      audioRef.current = audio;

      const cleanup = () => {
          audio.removeEventListener('ended', handleEnd);
          audio.removeEventListener('error', handleError);
          setIsPlaying(false);
          setIsLoading(false);
      }

      const handleEnd = () => {
          cleanup();
          onDone();
      };
      
      const handleError = (error: any) => {
          console.error("Audio playback error:", error);
          cleanup();
          
          if (!isFallback) {
              toast({
                  variant: "destructive",
                  title: "Audio Error",
                  description: "Could not play generated audio. Playing fallback.",
              });
              // IMPORTANT: Play the local file directly on error
              playAudio(FALLBACK_AUDIO_SRC, true);
          } else {
              toast({
                  variant: "destructive",
                  title: "Critical Audio Error",
                  description: "Failed to play fallback audio. Please check speaker and permissions.",
              });
              onDone();
          }
      };

      audio.addEventListener('ended', handleEnd);
      audio.addEventListener('error', handleError);

      setIsPlaying(true);
      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch(handleError);
      }
  }

  const generateAndPlay = async () => {
    if (instructionQueue.length === 0) {
      return;
    }
    const textToPlay = instructionQueue[0];

    setIsLoading(true);
    try {
      const { audioDataUri } = await textToSpeech({ text: textToPlay });
      setIsLoading(false);
      playAudio(audioDataUri);
    } catch (error) {
      setIsLoading(false);
      console.error("Text-to-speech failed:", error);
      toast({
        variant: "destructive",
        title: "Audio Generation Failed",
        description: "Could not generate audio. Playing placeholder.",
      });
      // If generation fails, play the local fallback audio file directly.
      playAudio(FALLBACK_AUDIO_SRC, true);
    }
  };

  React.useImperativeHandle(ref, () => ({
    play: () => {
      if (!isPlaying && !isLoading) {
        generateAndPlay();
      }
    },
  }));

  React.useEffect(() => {
    if (instructionQueue.length > 0 && !isPlaying && !isLoading) {
      generateAndPlay();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instructionQueue, isPlaying, isLoading]);

  React.useEffect(() => {
    // Cleanup audio on component unmount
    return () => {
        if (audioRef.current) {
            audioRef.current.pause();
        }
    }
  }, []);

  if (isLoading) {
    return (
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-primary p-3 text-primary-foreground shadow-lg">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  
  return null;
});

AudioPlayer.displayName = "AudioPlayer";
