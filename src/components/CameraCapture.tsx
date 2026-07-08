import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, X, Check, AlertCircle } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (base64Image: string) => void;
  onClose: () => void;
}

export default function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [facingMode]);

  const startCamera = async () => {
    setError(null);
    stopCamera();
    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };
      
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setError(
        "ไม่สามารถเข้าถึงกล้องได้ กรุณาตรวจสอบสิทธิ์การใช้งานกล้องในเบราว์เซอร์ " +
        "(หรือเปลี่ยนไปใช้วิธีอัปโหลดไฟล์รูปภาพแทน)"
      );
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const toggleFacingMode = () => {
    setFacingMode(prev => (prev === 'user' ? 'environment' : 'user'));
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (context) {
        // Set canvas dimensions to match video aspect ratio
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Flip image horizontally if using front camera for standard mirror display
        if (facingMode === 'user') {
          context.translate(canvas.width, 0);
          context.scale(-1, 1);
        }
        
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to high-quality compressed JPEG base64
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setCapturedImage(dataUrl);
        stopCamera();
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    startCamera();
  };

  const handleConfirm = () => {
    if (capturedImage) {
      onCapture(capturedImage);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 z-50 flex flex-col items-center justify-center p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Camera size={18} className="text-emerald-400 animate-pulse" />
            <span className="font-display font-medium text-white text-sm">ถ่ายรูปหน้างานจริง</span>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Video / Photo Preview Body */}
        <div className="relative flex-1 bg-black min-h-[300px] flex items-center justify-center overflow-hidden">
          {error ? (
            <div className="p-6 text-center max-w-sm space-y-4">
              <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
                <AlertCircle size={24} />
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{error}</p>
              <button
                onClick={startCamera}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
              >
                ลองใหม่อีกครั้ง
              </button>
            </div>
          ) : capturedImage ? (
            // Captured preview
            <img
              src={capturedImage}
              alt="Captured Site Preview"
              className="w-full h-full object-contain max-h-[60vh]"
            />
          ) : (
            // Live Feed
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-contain max-h-[60vh] ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
            />
          )}

          {/* Canvas for rendering snapshot (hidden) */}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Controls Footer */}
        <div className="p-6 bg-slate-900 border-t border-slate-800 flex items-center justify-center gap-4">
          {capturedImage ? (
            // Action buttons after capture
            <>
              <button
                onClick={handleRetake}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-medium rounded-xl text-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw size={14} />
                ถ่ายใหม่
              </button>
              <button
                onClick={handleConfirm}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Check size={14} />
                ใช้รูปนี้
              </button>
            </>
          ) : (
            // Capture action controls
            !error && (
              <>
                <button
                  onClick={toggleFacingMode}
                  className="p-3 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-full transition-colors cursor-pointer"
                  title="สลับกล้องหน้า/หลัง"
                >
                  <RefreshCw size={20} />
                </button>
                <button
                  onClick={handleCapture}
                  className="w-16 h-16 rounded-full border-4 border-emerald-400 bg-white hover:bg-emerald-100 flex items-center justify-center transition-all cursor-pointer"
                  title="ถ่ายรูป"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400" />
                </button>
                <div className="w-11" /> {/* Spacer to align capture button in center */}
              </>
            )
          )}
        </div>

      </div>
    </div>
  );
}
