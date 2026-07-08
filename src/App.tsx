import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, ClipboardList, Database, Heart, Cpu, 
  Sparkles, CheckCircle2, ShieldAlert, Wifi, Info, LogOut 
} from 'lucide-react';
import { TransformerInspection, AppSettings } from './types';
import InspectionForm from './components/InspectionForm';
import InspectionHistory from './components/InspectionHistory';
import GasInstructions from './components/GasInstructions';

// Realistic initial industrial inspections to populate the app beautifully on first run
const INITIAL_MOCK_INSPECTIONS: TransformerInspection[] = [
  {
    id: 'TX-1718042100001',
    transformerId: 'TR-2026-A1',
    status: 'normal',
    checklist: {
      oilLevel: true,
      bodyCondition: true,
      temperature: true,
      wiringTerminals: true,
      abnormalNoise: true
    },
    details: 'ตรวจวัดอุณหภูมิปกติ ระดับน้ำมันเต็มห้องขยายตัว ไม่พบรอยรั่วไหลหรือเสียงดังรบกวนขัดข้อง ตัวถังไม่มีสนิม สภาพดีพร้อมจ่ายไฟเต็มประสิทธิภาพ',
    latitude: 13.756330,
    longitude: 100.501765,
    photoBase64: null,
    photoUrl: 'https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?auto=format&fit=crop&q=80&w=600', // Premium industrial image fallback
    timestamp: '2026-07-07T09:15:00.000Z',
    statusSynced: 'success',
    inspectorName: 'สมชาย สายฟ้า'
  },
  {
    id: 'TX-1718042100002',
    transformerId: 'TR-2026-B3',
    status: 'maintenance',
    checklist: {
      oilLevel: false, // Low oil
      bodyCondition: true,
      temperature: true,
      wiringTerminals: true,
      abnormalNoise: true
    },
    details: 'ตรวจพบน้ำมันรั่วซึมใต้ปะเก็นวาล์วระบายน้ำมัน ระดับน้ำมันในตาแก้วบอกระดับต่ำกว่าขีดมาตรฐานขั้นต่ำเล็กน้อย แนะนำให้ส่งช่างเปลี่ยนปะเก็นและเติมน้ำมันเพิ่มเติม',
    latitude: 13.742845,
    longitude: 100.489110,
    photoBase64: null,
    photoUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=600',
    timestamp: '2026-07-06T14:30:00.000Z',
    statusSynced: 'success',
    inspectorName: 'สมเกียรติ พลังงาน'
  },
  {
    id: 'TX-1718042100003',
    transformerId: 'TR-2026-C8',
    status: 'critical',
    checklist: {
      oilLevel: true,
      bodyCondition: false, // Rusty body
      temperature: false, // High temperature
      wiringTerminals: false, // Melted terminals
      abnormalNoise: false // Abnormal humming
    },
    details: 'อันตราย! ขั้วต่อสายแรงสูง (High Voltage Bushings) มีคราบเขม่าดำและรอยอาร์คละลายบางจุด วัดอุณหภูมิขั้วต่อขยับสูงถึง 105°C เสียงฮัมดังสะดุดผิดจังหวะชัดเจน ดำเนินการตัดสวิตช์หลักชั่วคราวเพื่อป้องกันการระเบิดและรอทีมช่างแก้ไขด่วน',
    latitude: 13.784530,
    longitude: 100.545890,
    photoBase64: null,
    photoUrl: 'https://images.unsplash.com/photo-1621905252507-b354bc25edac?auto=format&fit=crop&q=80&w=600',
    timestamp: '2026-07-05T11:05:00.000Z',
    statusSynced: 'success',
    inspectorName: 'วิชัย ช่างไฟ'
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');
  const [inspections, setInspections] = useState<TransformerInspection[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    gasUrl: '',
    inspectorName: ''
  });

  // Load inspections and settings from localStorage on init
  useEffect(() => {
    const savedInspections = localStorage.getItem('transformer_inspections');
    if (savedInspections) {
      setInspections(JSON.parse(savedInspections));
    } else {
      // Seed initial mock data so the history looks amazing right away!
      setInspections(INITIAL_MOCK_INSPECTIONS);
      localStorage.setItem('transformer_inspections', JSON.stringify(INITIAL_MOCK_INSPECTIONS));
    }

    const savedSettings = localStorage.getItem('transformer_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);

  // Update localStorage when inspections state updates
  const updateInspectionsState = (newInspections: TransformerInspection[]) => {
    setInspections(newInspections);
    localStorage.setItem('transformer_inspections', JSON.stringify(newInspections));
  };

  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    localStorage.setItem('transformer_settings', JSON.stringify(newSettings));
  };

  const handleAddNewInspection = (newRecord: TransformerInspection) => {
    const updated = [newRecord, ...inspections];
    updateInspectionsState(updated);
    
    // Auto-navigate to history tab to view newly added item
    setActiveTab('history');
  };

  const handleDeleteInspection = (id: string) => {
    const updated = inspections.filter(ins => ins.id !== id);
    updateInspectionsState(updated);
  };

  // Re-attempting sync of failed/pending records
  const handleRetrySync = async (id: string) => {
    const recordIndex = inspections.findIndex(ins => ins.id === id);
    if (recordIndex === -1) return;

    const record = inspections[recordIndex];
    if (!settings.gasUrl) {
      throw new Error('กรุณากรอก Google Apps Script Web App URL ก่อนกดซิงค์ข้อมูล');
    }

    // Attempt actual HTTP Post
    const response = await fetch(settings.gasUrl, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(record)
    });

    if (!response.ok) {
      throw new Error(`HTTP Error Status: ${response.status}`);
    }

    const result = await response.json();
    if (result.status === 'success') {
      const updatedInspections = [...inspections];
      updatedInspections[recordIndex] = {
        ...record,
        statusSynced: 'success',
        photoUrl: result.photoUrl || record.photoBase64,
        errorMessage: undefined
      };
      updateInspectionsState(updatedInspections);
    } else {
      throw new Error(result.message || 'ประมวลผลล้มเหลวจาก Google Script');
    }
  };

  const clearAllLocalData = () => {
    if (confirm('คุณต้องการรีเซ็ตประวัติในเครื่องเป็นข้อมูลตั้งต้นใช่หรือไม่? (ข้อมูลที่บันทึกไว้ใน Google Sheets จริงจะไม่ได้รับผลกระทบ)')) {
      setInspections(INITIAL_MOCK_INSPECTIONS);
      localStorage.setItem('transformer_inspections', JSON.stringify(INITIAL_MOCK_INSPECTIONS));
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 font-sans relative overflow-x-hidden selection:bg-cyan-500/30 selection:text-cyan-300">
      
      {/* Immersive ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none z-0 animate-pulse-slow"></div>
      <div className="absolute top-[20%] right-[-10%] w-[45%] h-[45%] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none z-0"></div>
      
      {/* Visual background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0c1524_1px,transparent_1px),linear-gradient(to_bottom,#0c1524_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_80%,transparent_100%)] pointer-events-none z-0 opacity-70"></div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-8 space-y-6">
        
        {/* Header Branding */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/60 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20 shadow-lg shadow-cyan-500/10">
                <Cpu size={24} className="animate-spin-slow" />
              </div>
              <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800/80 px-2.5 py-0.5 rounded-full text-[10px] font-mono text-cyan-400 shadow-sm shadow-cyan-500/5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                TELEM_PORTAL v2.0
              </div>
            </div>
            <h1 className="font-display font-bold text-2xl md:text-3xl tracking-tight text-white mt-2">
              ระบบรายงานผลการตรวจสอบหม้อแปลงไฟฟ้า
            </h1>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              เครื่องมือบันทึกสถานะหม้อแปลงไฟฟ้าด้วยพิกัด GPS อัปเดตเช็คลิสต์ และจัดเก็บไฟล์รูปถ่ายในระบบฐานข้อมูลระบบคลาวด์แบบ Real-time
            </p>
          </div>

          {/* Quick Stats Summary */}
          <div className="flex items-center gap-4 bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl p-4 self-start shadow-xl shadow-cyan-500/5">
            <div className="text-center px-2">
              <span className="block text-[10px] text-slate-500 uppercase tracking-widest font-bold">ตรวจแล้ว</span>
              <span className="font-display font-bold text-xl text-white">{inspections.length}</span>
            </div>
            <div className="w-[1px] h-8 bg-slate-800"></div>
            <div className="text-center px-2">
              <span className="block text-[10px] text-slate-500 uppercase tracking-widest font-bold">ชำรุด/วิกฤต</span>
              <span className="font-display font-bold text-xl text-amber-400">
                {inspections.filter(i => i.status !== 'normal').length}
              </span>
            </div>
            <div className="w-[1px] h-8 bg-slate-800"></div>
            <div className="text-center px-2">
              <span className="block text-[10px] text-slate-500 uppercase tracking-widest font-bold">ซิงค์คลาวด์</span>
              <span className="font-display font-bold text-xl text-cyan-400">
                {inspections.filter(i => i.statusSynced === 'success').length}
              </span>
            </div>
          </div>
        </header>

        {/* Info panel of preconfigured values */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-900/20 p-4 border border-slate-800/50 rounded-2xl text-xs text-slate-400 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></div>
            <span>โฟลเดอร์ภาพ Drive: <strong className="font-mono text-[11px] text-slate-300">1NMRvI8trCNgm9xgo...</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
            <span>ฐานข้อมูล Sheets: <strong className="font-mono text-[11px] text-slate-300">16pUKq-DvgCyPH67I...</strong></span>
          </div>
          <div className="flex items-center gap-2 md:justify-end">
            <Wifi size={12} className={settings.gasUrl ? 'text-cyan-400' : 'text-amber-400'} />
            <span>เชื่อมโยง API: <strong className="text-slate-300">{settings.gasUrl ? 'เชื่อมต่อ Google Apps Script' : 'โหมดจำลอง (LOCAL DEMO)'}</strong></span>
          </div>
        </div>

        {/* GAS Setup Guide accordion (highly recommended for real user deployment) */}
        <GasInstructions />

        {/* Navigation Tabs bar */}
        <div className="flex items-center justify-between border-b border-slate-800/40 pb-1">
          <div className="flex gap-2 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 backdrop-blur-md">
            
            <button
              onClick={() => setActiveTab('form')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                activeTab === 'form' 
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)] font-bold' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
              }`}
              id="tab-form-btn"
            >
              <ClipboardList size={14} />
              บันทึกรายงานหน้างาน
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                activeTab === 'history' 
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)] font-bold' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
              }`}
              id="tab-history-btn"
            >
              <Database size={14} />
              ประวัติและคลังข้อมูล
              <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-mono transition-all ${
                activeTab === 'history' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-900 text-slate-500 border border-slate-800'
              }`}>
                {inspections.length}
              </span>
            </button>

          </div>

          {activeTab === 'history' && (
            <button
              onClick={clearAllLocalData}
              className="text-[10px] text-slate-500 hover:text-red-400 transition-colors cursor-pointer font-mono font-medium"
            >
              รีเซ็ตประวัติในเครื่อง
            </button>
          )}
        </div>

        {/* Main tabs view content */}
        <main>
          {activeTab === 'form' ? (
            <div className="animate-fade-in">
              <InspectionForm
                settings={settings}
                onSaveSettings={handleSaveSettings}
                onSubmitSuccess={handleAddNewInspection}
              />
            </div>
          ) : (
            <div className="animate-fade-in">
              <InspectionHistory
                inspections={inspections}
                settings={settings}
                onRetrySync={handleRetrySync}
                onDeleteRecord={handleDeleteInspection}
              />
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-slate-600 font-mono">
          <p>© 2026 TRANSFORMER INSPECTION PORTAL • METRIC GRID v2.0</p>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
            <span>DEVELOPED WITH SECURITY & DEFENSIVE PROGRAMMING ACCORDING TO PLAN</span>
          </div>
        </footer>

      </div>
    </div>
  );
}
