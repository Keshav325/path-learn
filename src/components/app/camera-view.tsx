"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Camera, X, Check, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type CameraViewProps = {
  onCapture: (dataUri: string) => void;
  onClose: () => void;
};

export function CameraView({ onCapture, onClose }: CameraViewProps) {
  const { toast } = useToast();
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = React.useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = React.useState<string | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);

  React.useEffect(() => {
    const getCameraStream = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        toast({
          variant: "destructive",
          title: "Camera Error",
          description:
            "Could not access the camera. Please check permissions.",
        });
        onClose();
      }
    };

    getCameraStream();

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUri = canvas.toDataURL("image/jpeg");
        setCapturedImage(dataUri);
        stream?.getTracks().forEach((track) => track.stop());
      }
    }
  };

  const handleConfirm = () => {
    if (capturedImage) {
      setIsProcessing(true);
      onCapture(capturedImage);
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    const getCameraStream = async () => {
        try {
          const mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: false,
          });
          setStream(mediaStream);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        } catch (err) {
          console.error("Error accessing camera:", err);
          onClose();
        }
      };
  
      getCameraStream();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black">
      <div className="relative h-full w-full">
        {capturedImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={capturedImage}
            alt="Captured view"
            className="h-full w-full object-contain"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 flex justify-center bg-black/50 p-4">
        {isProcessing ? (
           <Loader2 className="h-16 w-16 animate-spin text-white" />
        ) : capturedImage ? (
          <div className="flex items-center gap-8">
            <Button
              onClick={handleRetake}
              variant="outline"
              size="lg"
              className="rounded-full !p-4"
            >
              <X className="h-8 w-8" />
            </Button>
            <Button
              onClick={handleConfirm}
              size="lg"
              className="rounded-full !p-4"
            >
              <Check className="h-8 w-8" />
            </Button>
          </div>
        ) : (
          <Button
            onClick={handleCapture}
            variant="outline"
            size="lg"
            className="h-16 w-16 rounded-full border-4"
          >
            <Camera className="h-8 w-8" />
          </Button>
        )}
      </div>

      <Button
        onClick={onClose}
        variant="ghost"
        size="icon"
        className="absolute right-4 top-4 text-white"
        disabled={isProcessing}
      >
        <X className="h-6 w-6" />
      </Button>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
