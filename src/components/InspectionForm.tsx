import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, AlertTriangle, XOctagon, MapPin, Camera, Upload, 
  Trash2, Loader2, Link, User, ShieldAlert, Check, RefreshCw, Settings
} from 'lucide-react';
import { InspectionStatus, InspectionChecklist, TransformerInspection, AppSettings } from '../types';
import CameraCapture from './CameraCapture';

interface InspectionFormProps {
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
  onSubmitSuccess: (newInspection: TransformerInspection) => void;
}

export default function InspectionForm({ settings, onSaveSettings, onSubmitSuccess }: InspectionFormProps) {
  // Form Fields
  const [transformerId, setTransformerId] = useState('');
  const [inspectorName, setInspectorName] = useState(settings.inspectorName || '');
  const [status, setStatus] = useState<InspectionStatus>('normal');
  const [checklist, setChecklist] = useState<InspectionChecklist>({
    oilLevel: true,
    bodyCondition: true,
    temperature: true,
    wiringTerminals: true,
    abnormalNoise: true,
  });
  const [details, setDetails] = useState('');
  
  // Geolocation
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [isFetchingGps, setIsFetchingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Photo
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // System Submission State
  const [gasUrl, setGasUrl] = useState(settings.gasUrl);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Sync settings when parent changes
  useEffect(() => {
    setGasUrl(settings.gasUrl);
    setInspectorName(settings.inspectorName);
  }, [settings]);

  // Handle Fetching Location
  const fetchCurrentLocation = () => {
    setIsFetchingGps(true);
    setGpsError(null);
    
    if (!navigator.geolocation) {
      setGpsError('เบราว์เซอร์นี้ไม่รองรับระบบระบุตำแหน่ง GPS');
      setIsFetchingGps(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setGpsAccuracy(position.coords.accuracy);
        setIsFetchingGps(false);
      },
      (error) => {
        console.error("GPS Error:", error);
        let errorMsgStr = 'ไม่สามารถดึงตำแหน่งได้';
        if (error.code === error.PERMISSION_DENIED) {
          errorMsgStr = 'กรุณาอนุญาตสิทธิ์เข้าถึงพิกัด GPS ในเบราว์เซอร์ของคุณ';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          errorMsgStr = 'ไม่สามารถระบุพิกัดได้เนื่องจากสัญญานขัดข้อง';
        } else if (error.code === error.TIMEOUT) {
          errorMsgStr = 'หมดเวลาเชื่อมต่อสัญญาณระบุตำแหน่ง';
        }
        setGpsError(errorMsgStr);
        setIsFetchingGps(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  // Convert uploaded image file to Base64
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('กรุณาเลือกไฟล์รูปภาพเท่านั้น');
      return;
    }
    
    // Check file size (recommend limit under 4MB for optimal Base64 submission)
    if (file.size > 4 * 1024 * 1024) {
      alert('รูปภาพมีขนาดใหญ่เกิน 4MB แนะนำให้บีบอัดรูปถ่ายก่อนอัปโหลดเพื่อลดระยะเวลาส่งข้อมูล');
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setPhotoBase64(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  // Checklist switch toggle
  const toggleChecklist = (key: keyof InspectionChecklist) => {
    setChecklist(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      
      // Auto-suggest status update based on checklist
      const failuresCount = Object.values(updated).filter(val => !val).length;
      if (failuresCount === 0) {
        setStatus('normal');
      } else if (failuresCount >= 3) {
        setStatus('critical');
      } else {
        setStatus('maintenance');
      }
      
      return updated;
    });
  };

  // Client Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!transformerId.trim()) {
      errors.transformerId = 'กรุณากรอกหมายเลขหม้อแปลง';
    }
    if (!inspectorName.trim()) {
      errors.inspectorName = 'กรุณากรอกชื่อผู้ตรวจสอบ';
    }
    if (latitude === null || longitude === null) {
      errors.coordinates = 'กรุณาระบุพิกัดตำแหน่ง (กดปุ่มดึงพิกัด)';
    }
    if (!photoBase64) {
      errors.photo = 'กรุณาถ่ายรูปหน้างานหรืออัปโหลดรูปภาพจริง';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    
    if (!validateForm()) {
      return;
    }

    // Save configuration settings
    const updatedSettings: AppSettings = {
      gasUrl: gasUrl.trim(),
      inspectorName: inspectorName.trim()
    };
    onSaveSettings(updatedSettings);

    const inspectionRecord: TransformerInspection = {
      id: 'TX-' + Date.now(),
      transformerId: transformerId.trim(),
      status,
      checklist,
      details: details.trim(),
      latitude,
      longitude,
      photoBase64,
      photoUrl: null, // Will be returned from GAS if successful
      timestamp: new Date().toISOString(),
      statusSynced: 'pending',
      inspectorName: inspectorName.trim()
    };

    if (!gasUrl.trim()) {
      // Offline/Demo Mode save
      setIsSubmitting(true);
      // Simulate brief sending delay
      setTimeout(() => {
        const demoRecord: TransformerInspection = {
          ...inspectionRecord,
          statusSynced: 'success',
          photoUrl: photoBase64, // Local preview serves as photoUrl in demo
          errorMessage: 'ส่งบันทึกในโหมดทดลอง (Demo Mode - ไม่ได้ส่งไป GAS)'
        };
        setIsSubmitting(false);
        onSubmitSuccess(demoRecord);
        resetForm();
      }, 1500);
      return;
    }

    // Live Mode submit to Google Apps Script Web App
    setIsSubmitting(true);
    try {
      const response = await fetch(gasUrl.trim(), {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8', // Bypass CORS preflight issues on standard web servers
        },
        body: JSON.stringify(inspectionRecord)
      });

      if (!response.ok) {
        throw new Error(`HTTP Error Status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.status === 'success') {
        const syncedRecord: TransformerInspection = {
          ...inspectionRecord,
          statusSynced: 'success',
          photoUrl: result.photoUrl || photoBase64,
        };
        onSubmitSuccess(syncedRecord);
        resetForm();
      } else {
        throw new Error(result.message || 'ทางหลังบ้านแจ้งเตือนประมวลผลล้มเหลว');
      }

    } catch (err: any) {
      console.error("Submission Error:", err);
      setErrorMsg(
        `ไม่สามารถส่งข้อมูลไปยัง Google Sheets ได้: ${err.message || 'โปรดตรวจสอบการตั้งค่า URL เว็บแอป หรือลองส่งใหม่อีกครั้ง'}`
      );
      
      // Still save locally as failed sync so the user doesn't lose their data
      const failedRecord: TransformerInspection = {
        ...inspectionRecord,
        statusSynced: 'failed',
        errorMessage: err.message || 'CORS or Connection Error'
      };
      // Offer saving locally
      onSubmitSuccess(failedRecord);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setTransformerId('');
    setStatus('normal');
    setChecklist({
      oilLevel: true,
      bodyCondition: true,
      temperature: true,
      wiringTerminals: true,
      abnormalNoise: true,
    });
    setDetails('');
    setLatitude(null);
    setLongitude(null);
    setGpsAccuracy(null);
    setPhotoBase64(null);
    setValidationErrors({});
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-3xl p-6 shadow-2xl shadow-cyan-500/5 space-y-6">
      
      {/* Settings Card */}
      <div className="bg-slate-950/80 rounded-2xl p-4 border border-slate-800/60 shadow-sm">
        <div className="flex items-center gap-2 mb-3 text-slate-200">
          <Settings size={16} className="text-cyan-400" />
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-300">กำหนดค่าระบบส่งรายงาน (GAS Web App Integration)</h4>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">
              Google Apps Script Web App URL
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <Link size={14} />
              </span>
              <input
                type="url"
                value={gasUrl}
                onChange={(e) => setGasUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full bg-slate-900/80 text-slate-100 placeholder-slate-600 text-xs rounded-xl pl-9 pr-4 py-2.5 border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all font-mono"
                id="gas-url-input"
              />
            </div>
            {!gasUrl ? (
              <p className="text-[10px] text-amber-400/90 mt-1.5 flex items-center gap-1.5 font-medium">
                <ShieldAlert size={11} className="shrink-0" />
                ไม่มี URL: ระบบจะทำงานใน <strong className="text-amber-300">โหมดจำลอง (Demo Mode)</strong> และเก็บข้อมูลภายในเครื่อง
              </p>
            ) : (
              <p className="text-[10px] text-cyan-400/90 mt-1.5 flex items-center gap-1.5 font-medium animate-pulse">
                <Check size={11} className="shrink-0" />
                เชื่อมโยงสำเร็จ: พร้อมส่งข้อมูลไปยัง Google Sheets และ Google Drive หน้างานจริง
              </p>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Step 1: Inspector & Transformer ID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <User size={14} className="text-cyan-400" />
              ชื่อ-นามสกุล ผู้ตรวจสอบ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={inspectorName}
              onChange={(e) => setInspectorName(e.target.value)}
              placeholder="เช่น นายสมชาย สายฟ้า"
              className={`w-full bg-slate-950 text-slate-100 text-sm rounded-xl px-4 py-3 border ${
                validationErrors.inspectorName ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:border-cyan-400'
              } focus:ring-1 focus:ring-cyan-400 transition-all`}
              id="inspector-name-input"
            />
            {validationErrors.inspectorName && (
              <p className="text-[11px] text-red-400 mt-1 font-medium">{validationErrors.inspectorName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              หมายเลขหม้อแปลงไฟฟ้า (Transformer ID) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={transformerId}
              onChange={(e) => setTransformerId(e.target.value.toUpperCase())}
              placeholder="เช่น TR-2026-A1"
              className={`w-full bg-slate-950 text-slate-100 text-sm rounded-xl px-4 py-3 border font-mono ${
                validationErrors.transformerId ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:border-cyan-400'
              } focus:ring-1 focus:ring-cyan-400 transition-all`}
              id="transformer-id-input"
            />
            {validationErrors.transformerId && (
              <p className="text-[11px] text-red-400 mt-1 font-medium">{validationErrors.transformerId}</p>
            )}
          </div>

        </div>

        {/* Step 2: Inspection Status Cards */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3 text-slate-400">
            ผลการประเมินสถานะหม้อแปลงโดยรวม <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            
            {/* Normal */}
            <button
              type="button"
              onClick={() => setStatus('normal')}
              className={`flex flex-col items-center p-4 rounded-2xl border transition-all text-center cursor-pointer ${
                status === 'normal' 
                  ? 'bg-emerald-500/10 border-emerald-500/80 shadow-[0_0_15px_rgba(16,185,129,0.15)]' 
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
              id="status-normal-btn"
            >
              <CheckCircle className={`mb-2 transition-transform ${status === 'normal' ? 'text-emerald-400 scale-110' : 'text-slate-500'}`} size={28} />
              <span className="font-display font-bold text-sm text-white">ปกติ (Normal)</span>
              <span className="text-[10px] text-slate-400 mt-1">พร้อมใช้งานตามปกติ</span>
            </button>

            {/* Maintenance */}
            <button
              type="button"
              onClick={() => setStatus('maintenance')}
              className={`flex flex-col items-center p-4 rounded-2xl border transition-all text-center cursor-pointer ${
                status === 'maintenance' 
                  ? 'bg-amber-500/10 border-amber-500/80 shadow-[0_0_15px_rgba(245,158,11,0.15)]' 
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
              id="status-maintenance-btn"
            >
              <AlertTriangle className={`mb-2 transition-transform ${status === 'maintenance' ? 'text-amber-400 scale-110' : 'text-slate-500'}`} size={28} />
              <span className="font-display font-bold text-sm text-white">ชำรุด/ต้องแก้ไข</span>
              <span className="text-[10px] text-slate-400 mt-1">ควรบำรุงรักษาโดยด่วน</span>
            </button>

            {/* Critical */}
            <button
              type="button"
              onClick={() => setStatus('critical')}
              className={`flex flex-col items-center p-4 rounded-2xl border transition-all text-center cursor-pointer ${
                status === 'critical' 
                  ? 'bg-red-500/10 border-red-500/80 shadow-[0_0_15px_rgba(239,68,68,0.15)]' 
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
              id="status-critical-btn"
            >
              <XOctagon className={`mb-2 transition-transform ${status === 'critical' ? 'text-red-400 scale-110' : 'text-slate-500'}`} size={28} />
              <span className="font-display font-bold text-sm text-white">ผิดปกติรุนแรง</span>
              <span className="text-[10px] text-slate-400 mt-1">อันตราย! ต้องหยุดเดินเครื่อง</span>
            </button>

          </div>
        </div>

        {/* Step 3: Technical Checklist */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 space-y-4 shadow-inner">
          <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">เช็คลิสต์ตรวจสอบเชิงลึก (5-Point Checklist)</h4>
          <div className="space-y-2.5">
            
            {/* Oil Level */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/20 border border-slate-800/40 hover:bg-slate-900/40 transition-colors">
              <div>
                <span className="font-semibold text-sm text-slate-200 block">1. ระดับน้ำมันหม้อแปลง</span>
                <span className="text-[11px] text-slate-400">ตรวจสอบตาแก้วบอกระดับน้ำมันและอัตราการรั่วซึม</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChecklist('oilLevel')}
                className={`px-4 py-1.5 rounded-full font-bold text-xs border transition-all cursor-pointer ${
                  checklist.oilLevel 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20' 
                    : 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                }`}
              >
                {checklist.oilLevel ? '✓ ปกติ' : '✗ ต่ำผิดปกติ/รั่วซึม'}
              </button>
            </div>

            {/* Tank/Body */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/20 border border-slate-800/40 hover:bg-slate-900/40 transition-colors">
              <div>
                <span className="font-semibold text-sm text-slate-200 block">2. สภาพตัวถังหม้อแปลง</span>
                <span className="text-[11px] text-slate-400">ตรวจสอบสนิม รอยผุกร่อน หรือการขยายตัวปูดบวม</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChecklist('bodyCondition')}
                className={`px-4 py-1.5 rounded-full font-bold text-xs border transition-all cursor-pointer ${
                  checklist.bodyCondition 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20' 
                    : 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                }`}
              >
                {checklist.bodyCondition ? '✓ ปกติ' : '✗ ชำรุด/มีสนิม'}
              </button>
            </div>

            {/* Temperature */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/20 border border-slate-800/40 hover:bg-slate-900/40 transition-colors">
              <div>
                <span className="font-semibold text-sm text-slate-200 block">3. อุณหภูมิและการระบายความร้อน</span>
                <span className="text-[11px] text-slate-400">อุณหภูมิตัวถัง ครีบระบายความร้อน และพัดลมระบายอากาศ</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChecklist('temperature')}
                className={`px-4 py-1.5 rounded-full font-bold text-xs border transition-all cursor-pointer ${
                  checklist.temperature 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20' 
                    : 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                }`}
              >
                {checklist.temperature ? '✓ ปกติ' : '✗ ร้อนสูงผิดปกติ'}
              </button>
            </div>

            {/* Wiring/Terminals */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/20 border border-slate-800/40 hover:bg-slate-900/40 transition-colors">
              <div>
                <span className="font-semibold text-sm text-slate-200 block">4. จุดต่อและขั้วสายไฟ (Bushings/Terminals)</span>
                <span className="text-[11px] text-slate-400">ตรวจสอบรอยอาร์ค รอยไหม้ หรือรอยหลวมของสกรู</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChecklist('wiringTerminals')}
                className={`px-4 py-1.5 rounded-full font-bold text-xs border transition-all cursor-pointer ${
                  checklist.wiringTerminals 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20' 
                    : 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                }`}
              >
                {checklist.wiringTerminals ? '✓ แน่นหนาปกติ' : '✗ หลวม/ชำรุด/รอยไหม้'}
              </button>
            </div>

            {/* Noise/Vibrations */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/20 border border-slate-800/40 hover:bg-slate-900/40 transition-colors">
              <div>
                <span className="font-semibold text-sm text-slate-200 block">5. เสียงและการสั่นสะเทือนขณะทำงาน</span>
                <span className="text-[11px] text-slate-400">ฟังเสียงฮัมสม่ำเสมอ หรือมีเสียงดังสะดุดผิดปกติ</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChecklist('abnormalNoise')}
                className={`px-4 py-1.5 rounded-full font-bold text-xs border transition-all cursor-pointer ${
                  checklist.abnormalNoise 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20' 
                    : 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                }`}
              >
                {checklist.abnormalNoise ? '✓ เงียบปกติ' : '✗ ดัง/สั่นสะเทือนผิดปกติ'}
              </button>
            </div>

          </div>
        </div>

        {/* Step 4: Coordinates / Position */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 text-slate-400">
              <MapPin size={14} className="text-cyan-400" />
              พิกัดตำแหน่งทางภูมิศาสตร์ (GPS) <span className="text-red-500">*</span>
            </label>
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block text-[10px] text-slate-400 mb-1">Latitude</span>
                <input
                  type="number"
                  step="any"
                  placeholder="เช่น 13.7563"
                  value={latitude !== null ? latitude : ''}
                  onChange={(e) => setLatitude(e.target.value ? parseFloat(e.target.value) : null)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 text-xs rounded-xl px-3 py-2.5 font-mono focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
                />
              </div>
              <div>
                <span className="block text-[10px] text-slate-400 mb-1">Longitude</span>
                <input
                  type="number"
                  step="any"
                  placeholder="เช่น 100.5018"
                  value={longitude !== null ? longitude : ''}
                  onChange={(e) => setLongitude(e.target.value ? parseFloat(e.target.value) : null)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 text-xs rounded-xl px-3 py-2.5 font-mono focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={fetchCurrentLocation}
              disabled={isFetchingGps}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-950 hover:bg-slate-900 text-slate-200 border border-slate-800 active:bg-slate-900 text-xs font-semibold rounded-xl transition-all cursor-pointer disabled:opacity-55"
              id="fetch-gps-btn"
            >
              {isFetchingGps ? (
                <>
                  <Loader2 size={14} className="animate-spin text-cyan-400" />
                  <span>กำลังค้นหาสัญญาณดาวเทียม GPS...</span>
                </>
              ) : (
                <>
                  <MapPin size={14} className="text-cyan-400" />
                  <span>ดึงพิกัดปัจจุบันด้วย GPS</span>
                </>
              )}
            </button>

            {gpsAccuracy !== null && (
              <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 bg-slate-950/40 px-2 py-1 rounded border border-slate-850">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                ความแม่นยำทางสัญญาณ: ±{gpsAccuracy.toFixed(1)} เมตร
              </p>
            )}

            {gpsError && (
              <p className="text-[11px] text-red-400 font-medium">{gpsError}</p>
            )}

            {validationErrors.coordinates && (
              <p className="text-[11px] text-red-400 font-medium">{validationErrors.coordinates}</p>
            )}
          </div>

          {/* Virtual Radar/Radar Map Grid */}
          <div className="h-full min-h-[170px] bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 flex flex-col justify-between overflow-hidden relative shadow-inner">
            {/* Background scan animation */}
            {latitude && longitude ? (
              <div className="absolute inset-0 bg-slate-950 overflow-hidden opacity-25 pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full border border-cyan-500/30 animate-pulse"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] rounded-full border border-cyan-500/20"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100px] h-[100px] rounded-full border border-cyan-500/10"></div>
                <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-cyan-500/10"></div>
                <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-cyan-500/10"></div>
              </div>
            ) : null}

            <div className="z-10 flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${latitude ? 'bg-cyan-400 animate-pulse' : 'bg-slate-650'}`} />
                เรดาร์ตำแหน่งที่ตั้งหน้างาน
              </span>
              <span className="font-mono text-[9px] text-slate-500">GRID SYSTEM V2.0</span>
            </div>

            <div className="z-10 my-4 text-center">
              {latitude && longitude ? (
                <div className="space-y-1">
                  <div className="flex justify-center items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></span>
                    <span className="font-mono text-base font-bold text-cyan-400 tracking-wider">GPS LOCKED</span>
                  </div>
                  <p className="font-mono text-[10px] text-slate-300">
                    LAT: {latitude.toFixed(6)}° N | LNG: {longitude.toFixed(6)}° E
                  </p>
                  <p className="text-[10px] text-slate-400">
                    <a 
                      href={`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:underline inline-flex items-center gap-1 font-semibold"
                    >
                      เปิดใน Google Maps ↗
                    </a>
                  </p>
                </div>
              ) : (
                <div className="space-y-2 text-slate-500">
                  <MapPin className="mx-auto text-slate-700" size={32} />
                  <p className="text-xs">กดปุ่มดึงพิกัดเพื่อระบุตำแหน่งดาวเทียม</p>
                </div>
              )}
            </div>

            <div className="z-10 flex justify-between items-center text-[9px] font-mono text-slate-500">
              <span>WGS-84 MAP DATUM</span>
              <span>INS_SYS_AUTO_GEO</span>
            </div>
          </div>

        </div>

        {/* Step 5: Photo Capture / Upload */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider text-slate-400">
            รูปถ่ายหน้างานหม้อแปลงจริง <span className="text-red-500">*</span>
          </label>

          {photoBase64 ? (
            // Photo preview layout
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 max-h-[350px]">
              <img
                src={photoBase64}
                alt="Transformer on site"
                className="w-full max-h-[300px] object-contain mx-auto"
              />
              <div className="absolute top-3 right-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  className="p-2.5 bg-slate-900/90 hover:bg-slate-800 text-cyan-400 backdrop-blur-sm rounded-xl transition-all cursor-pointer shadow-lg border border-slate-700/50"
                  title="ถ่ายรูปใหม่"
                >
                  <RefreshCw size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoBase64(null)}
                  className="p-2.5 bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white backdrop-blur-sm rounded-xl transition-all cursor-pointer shadow-lg border border-red-500/20"
                  title="ลบรูปภาพ"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="p-3 bg-slate-900/95 border-t border-slate-800/80 flex justify-between items-center text-xs text-slate-400">
                <span className="font-mono text-cyan-400">✓ อัปโหลดสำเร็จ (พร้อมแปลงข้อมูล Base64)</span>
                <span className="text-[10px] font-mono">~{(photoBase64.length * 0.75 / 1024).toFixed(0)} KB</span>
              </div>
            </div>
          ) : (
            // Upload area selector
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all flex flex-col items-center justify-center gap-4 ${
                dragOver 
                  ? 'border-cyan-400 bg-cyan-500/5 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
                  : validationErrors.photo 
                    ? 'border-red-500/60 bg-red-500/5' 
                    : 'border-slate-800 bg-slate-950/40 hover:bg-slate-900/40 hover:border-slate-700'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 shadow-sm shadow-cyan-500/10">
                <Camera size={22} />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-200">ลากไฟล์รูปภาพมาวางที่นี่ หรือเลือกวิธีถ่าย</p>
                <p className="text-xs text-slate-400">รองรับไฟล์ JPG, PNG และอัปโหลดตรงจากกล้องมือถือ</p>
              </div>

              <div className="flex flex-wrap justify-center gap-3 mt-1">
                {/* Camera button */}
                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer transition-all duration-200 active:scale-95"
                >
                  <Camera size={14} />
                  ถ่ายรูปจากกล้องจริง
                </button>

                {/* Local Upload */}
                <label className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer border border-slate-700/80 transition-colors">
                  <Upload size={14} />
                  เลือกรูปภาพจากเครื่อง
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment" // Mobile device back-camera prompt natively
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
              
              {validationErrors.photo && (
                <p className="text-[11px] text-red-400 font-medium">{validationErrors.photo}</p>
              )}
            </div>
          )}
        </div>

        {/* Step 6: Detailed Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 text-slate-400">
            บันทึกรายละเอียดเพิ่มเติม (ถ้ามี)
          </label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="ระบุอาการผิดปกติ, รหัสเสาไฟ, รหัสเครื่องยนต์, ระดับเสียงรบกวน, หรือรายละเอียดการแก้ไขที่จำเป็น..."
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 text-slate-100 text-sm rounded-xl px-4 py-3 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all placeholder-slate-600 resize-none font-sans"
          />
        </div>

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs leading-relaxed">
            {errorMsg}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full flex items-center justify-center gap-2.5 px-6 py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-2xl shadow-xl shadow-cyan-500/15 text-sm transition-all duration-200 hover:shadow-[0_0_25px_rgba(6,182,212,0.4)] disabled:opacity-50 cursor-pointer active:scale-[0.98]"
          id="submit-inspection-btn"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin text-slate-950" size={18} />
              <span>กำลังบันทึกและส่งรายงานขึ้นระบบคลาวด์...</span>
            </>
          ) : (
            <>
              <CheckCircle size={18} />
              <span>ส่งรายงานการตรวจสอบ ({gasUrl ? 'LIVE MODE' : 'ทดลองบันทึก DEMO'})</span>
            </>
          )}
        </button>

      </form>

      {/* HTML Camera overlay modal */}
      {isCameraOpen && (
        <CameraCapture
          onCapture={(base64) => setPhotoBase64(base64)}
          onClose={() => setIsCameraOpen(false)}
        />
      )}

    </div>
  );
}
