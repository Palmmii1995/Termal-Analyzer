import React, { useState } from 'react';
import { 
  Search, CheckCircle, AlertTriangle, XOctagon, MapPin, 
  Eye, Calendar, User, ExternalLink, RefreshCw, Loader2, ArrowUpDown, ChevronDown, ChevronUp 
} from 'lucide-react';
import { TransformerInspection, InspectionStatus, AppSettings } from '../types';

interface InspectionHistoryProps {
  inspections: TransformerInspection[];
  settings: AppSettings;
  onRetrySync: (inspectionId: string) => Promise<void>;
  onDeleteRecord?: (inspectionId: string) => void;
}

export default function InspectionHistory({ inspections, settings, onRetrySync, onDeleteRecord }: InspectionHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InspectionStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Stats calculation
  const totalCount = inspections.length;
  const normalCount = inspections.filter(ins => ins.status === 'normal').length;
  const maintenanceCount = inspections.filter(ins => ins.status === 'maintenance').length;
  const criticalCount = inspections.filter(ins => ins.status === 'critical').length;

  // Filtering logs
  const filteredInspections = inspections.filter(ins => {
    const matchesSearch = ins.transformerId.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (ins.inspectorName && ins.inspectorName.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || ins.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Sort by newest timestamp first
  const sortedInspections = [...filteredInspections].sort((a, b) => {
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const handleManualSync = async (e: React.MouseEvent, record: TransformerInspection) => {
    e.stopPropagation(); // Avoid triggering accordion expand
    if (!settings.gasUrl) {
      alert('กรุณากรอก Google Apps Script Web App URL ที่กล่องตั้งค่าเพื่อใช้ระบบส่งข้อมูลออนไลน์');
      return;
    }
    
    setSyncingId(record.id);
    try {
      await onRetrySync(record.id);
    } catch (err: any) {
      alert(`การซิงค์ข้อมูลล้มเหลว: ${err.message || err}`);
    } finally {
      setSyncingId(null);
    }
  };

  // Status Style utilities
  const getStatusBadge = (status: InspectionStatus) => {
    switch (status) {
      case 'normal':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle size={12} />
            ปกติ (Normal)
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle size={12} />
            ชำรุด/ต้องแก้ไข
          </span>
        );
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20">
            <XOctagon size={12} />
            วิกฤต (Critical)
          </span>
        );
    }
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) + ' น.';
  };

  return (
    <div className="space-y-6">
      
      {/* Visual Bento Stats Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* All inspections card */}
        <button
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden cursor-pointer backdrop-blur-md ${
            statusFilter === 'all' 
              ? 'bg-slate-900/60 border-cyan-400/80 shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/30' 
              : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-900/40 hover:border-slate-700'
          }`}
        >
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ทั้งหมด</p>
          <p className="font-display text-2xl font-black text-white mt-1">{totalCount}</p>
          <div className="absolute right-3 bottom-2 text-slate-700/20 font-mono text-xl font-bold">ALL</div>
        </button>

        {/* Normal stats card */}
        <button
          onClick={() => setStatusFilter('normal')}
          className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden cursor-pointer backdrop-blur-md ${
            statusFilter === 'normal' 
              ? 'bg-emerald-500/5 border-emerald-500/80 shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/30' 
              : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-900/40 hover:border-emerald-500/10'
          }`}
        >
          <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">ปกติ</p>
          <p className="font-display text-2xl font-black text-emerald-400 mt-1">{normalCount}</p>
          <div className="absolute right-3 bottom-2 text-emerald-500/10 font-mono text-xl font-bold">OK</div>
        </button>

        {/* Maintenance card */}
        <button
          onClick={() => setStatusFilter('maintenance')}
          className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden cursor-pointer backdrop-blur-md ${
            statusFilter === 'maintenance' 
              ? 'bg-amber-500/5 border-amber-500/80 shadow-[0_0_15px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/30' 
              : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-900/40 hover:border-amber-500/10'
          }`}
        >
          <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">ต้องบำรุงรักษา</p>
          <p className="font-display text-2xl font-black text-amber-400 mt-1">{maintenanceCount}</p>
          <div className="absolute right-3 bottom-2 text-amber-500/10 font-mono text-xl font-bold">WARN</div>
        </button>

        {/* Critical card */}
        <button
          onClick={() => setStatusFilter('critical')}
          className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden cursor-pointer backdrop-blur-md ${
            statusFilter === 'critical' 
              ? 'bg-red-500/5 border-red-500/80 shadow-[0_0_15px_rgba(239,68,68,0.15)] ring-1 ring-red-500/30' 
              : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-900/40 hover:border-red-500/10'
          }`}
        >
          <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest">ชำรุดรุนแรง</p>
          <p className="font-display text-2xl font-black text-red-400 mt-1">{criticalCount}</p>
          <div className="absolute right-3 bottom-2 text-red-500/10 font-mono text-xl font-bold">STOP</div>
        </button>

      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
            <Search size={16} />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหาหมายเลขหม้อแปลง หรือชื่อผู้ตรวจสอบ..."
            className="w-full bg-slate-900/40 border border-slate-850 text-slate-100 placeholder-slate-500 text-sm rounded-xl pl-9 pr-4 py-2.5 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all font-sans"
            id="search-inspections-input"
          />
        </div>
      </div>

      {/* History List Accordions */}
      <div className="space-y-3">
        {sortedInspections.length === 0 ? (
          <div className="text-center py-12 bg-slate-950/20 border border-slate-900 rounded-3xl text-slate-500">
            <Calendar className="mx-auto text-slate-750 mb-2 animate-pulse" size={32} />
            <p className="text-sm font-semibold">ไม่พบรายงานการตรวจสอบหม้อแปลงไฟฟ้า</p>
            {inspections.length > 0 && <p className="text-xs text-slate-600 mt-1">ลองเปลี่ยนคำค้นหาหรือตัวกรองด้านบน</p>}
          </div>
        ) : (
          sortedInspections.map((record) => {
            const isExpanded = expandedId === record.id;
            
            return (
              <div 
                key={record.id}
                className={`bg-slate-900/40 backdrop-blur-md border transition-all duration-200 rounded-2xl overflow-hidden ${
                  isExpanded ? 'border-cyan-500/40 shadow-lg shadow-cyan-500/5 bg-slate-900/60' : 'border-slate-800/80 hover:border-slate-700/80'
                }`}
                id={`record-${record.id}`}
              >
                {/* Header Strip - Clickable */}
                <div 
                  onClick={() => toggleExpand(record.id)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 cursor-pointer select-none"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-400 shrink-0 text-center shadow-sm">
                      <span className="block font-semibold text-slate-300">ID</span>
                      <span className="text-[10px] text-slate-500">#{record.id.split('-')[1]}</span>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-white tracking-wide text-sm">{record.transformerId}</span>
                        {getStatusBadge(record.status)}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <User size={12} className="text-cyan-400/80" />
                          {record.inspectorName}
                        </span>
                        <span>•</span>
                        <span className="font-medium">{formatDate(record.timestamp)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Sync status and expand button */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 border-t border-slate-800/60 pt-2.5 sm:pt-0 sm:border-0">
                    
                    {/* Sync Status Badge */}
                    {record.statusSynced === 'success' ? (
                      <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/10 flex items-center gap-1">
                        ● Synced
                      </span>
                    ) : record.statusSynced === 'failed' ? (
                      <button
                        onClick={(e) => handleManualSync(e, record)}
                        disabled={syncingId === record.id}
                        className="text-[10px] font-mono font-bold text-red-400 bg-red-500/10 hover:bg-red-500/25 px-2 py-0.5 rounded border border-red-500/20 flex items-center gap-1 cursor-pointer transition-colors"
                        title="ซิงค์ใหม่อีกครั้ง"
                      >
                        {syncingId === record.id ? (
                          <Loader2 size={10} className="animate-spin text-red-400" />
                        ) : (
                          <RefreshCw size={10} className="text-red-400" />
                        )}
                        <span>Sync Failed (กดเพื่อส่งซ้ำ)</span>
                      </button>
                    ) : (
                      <button
                        onClick={(e) => handleManualSync(e, record)}
                        disabled={syncingId === record.id}
                        className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/25 px-2 py-0.5 rounded border border-amber-500/20 flex items-center gap-1 cursor-pointer transition-colors animate-pulse"
                        title="กดส่งขึ้นคลาวด์"
                      >
                        {syncingId === record.id ? (
                          <Loader2 size={10} className="animate-spin text-amber-400" />
                        ) : (
                          <RefreshCw size={10} className="text-amber-400" />
                        )}
                        <span>Demo (กดเพื่อส่งจริง)</span>
                      </button>
                    )}

                    {isExpanded ? <ChevronUp size={18} className="text-slate-400 hidden sm:block" /> : <ChevronDown size={18} className="text-slate-400 hidden sm:block" />}
                  </div>
                </div>

                {/* Expanded Details Body */}
                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-slate-800 bg-slate-950/40 text-slate-300 text-sm space-y-4 pt-4 backdrop-blur-sm">
                    
                    {/* Checklist Breakdown */}
                    <div>
                      <h5 className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2 font-display">เช็คลิสต์ตรวจละเอียด (5-Point Checklist)</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        <div className="flex items-center gap-2 p-2.5 bg-slate-900/40 border border-slate-800/60 rounded-xl text-xs">
                          <span className={`w-2 h-2 rounded-full ${record.checklist.oilLevel ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.5)]'}`} />
                          <span className="text-slate-400">ระดับน้ำมัน:</span>
                          <span className={record.checklist.oilLevel ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                            {record.checklist.oilLevel ? 'ปกติ' : 'ผิดปกติ'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 p-2.5 bg-slate-900/40 border border-slate-800/60 rounded-xl text-xs">
                          <span className={`w-2 h-2 rounded-full ${record.checklist.bodyCondition ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.5)]'}`} />
                          <span className="text-slate-400">สภาพตัวถัง:</span>
                          <span className={record.checklist.bodyCondition ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                            {record.checklist.bodyCondition ? 'ปกติ' : 'ชำรุด'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 p-2.5 bg-slate-900/40 border border-slate-800/60 rounded-xl text-xs">
                          <span className={`w-2 h-2 rounded-full ${record.checklist.temperature ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.5)]'}`} />
                          <span className="text-slate-400">อุณหภูมิ:</span>
                          <span className={record.checklist.temperature ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                            {record.checklist.temperature ? 'ปกติ' : 'ร้อนสูง'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 p-2.5 bg-slate-900/40 border border-slate-800/60 rounded-xl text-xs">
                          <span className={`w-2 h-2 rounded-full ${record.checklist.wiringTerminals ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.5)]'}`} />
                          <span className="text-slate-400">ขั้วต่อสายไฟ:</span>
                          <span className={record.checklist.wiringTerminals ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                            {record.checklist.wiringTerminals ? 'แน่นหนา' : 'หลวม/รอยไหม'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 p-2.5 bg-slate-900/40 border border-slate-800/60 rounded-xl text-xs">
                          <span className={`w-2 h-2 rounded-full ${record.checklist.abnormalNoise ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.5)]'}`} />
                          <span className="text-slate-400">เสียงขณะทำงาน:</span>
                          <span className={record.checklist.abnormalNoise ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                            {record.checklist.abnormalNoise ? 'ปกติ' : 'สั่น/เสียงดัง'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Image and location layout */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* Photo preview */}
                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">หลักฐานรูปถ่ายหน้างานจริง</span>
                        {record.photoBase64 || record.photoUrl ? (
                          <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-900 h-44 flex items-center justify-center shadow-md">
                            <img
                              src={record.photoUrl || record.photoBase64 || ''}
                              alt="Documented Site"
                              className="w-full h-full object-cover"
                            />
                            
                            {/* If synced to Drive, show external link */}
                            {record.photoUrl && record.photoUrl.startsWith('http') && (
                              <a 
                                href={record.photoUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="absolute bottom-2 right-2 bg-slate-950/90 hover:bg-slate-900 text-white rounded px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 border border-slate-800 transition-colors"
                              >
                                <ExternalLink size={10} className="text-cyan-450" />
                                เปิดดูรูปภาพต้นฉบับ ↗
                              </a>
                            )}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-slate-800 bg-slate-900/40 h-44 flex items-center justify-center text-xs text-slate-500 italic">
                            ไม่มีรูปถ่ายประกอบรายงาน
                          </div>
                        )}
                      </div>

                      {/* Location Map and Notes */}
                      <div className="flex flex-col justify-between space-y-3">
                        <div className="space-y-1.5">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">พิกัดทางภูมิศาสตร์</span>
                          {record.latitude !== null && record.longitude !== null ? (
                            <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60 space-y-2">
                              <p className="font-mono text-xs flex items-center gap-1.5 text-slate-300">
                                <MapPin size={12} className="text-cyan-400 animate-pulse" />
                                Lat: {record.latitude.toFixed(6)}, Lng: {record.longitude.toFixed(6)}
                              </p>
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${record.latitude},${record.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-cyan-400 hover:underline text-xs inline-flex items-center gap-1 font-bold"
                              >
                                ดูแผนที่บน Google Maps ↗
                              </a>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 italic bg-slate-900/20 p-3 rounded-xl border border-slate-850">ไม่ระบุตำแหน่งพิกัด</p>
                          )}
                        </div>

                        <div className="space-y-1.5 flex-1">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">รายละเอียดเพิ่มเติม / หมายเหตุ</span>
                          <p className="text-xs bg-slate-900/40 border border-slate-800/40 p-3 rounded-xl text-slate-300 leading-relaxed min-h-[60px] whitespace-pre-wrap">
                            {record.details || "ไม่มีรายละเอียดประกอบรายงาน"}
                          </p>
                        </div>
                      </div>

                    </div>

                    {/* Sync details if failed */}
                    {record.statusSynced === 'failed' && record.errorMessage && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 font-mono">
                        สาเหตุเชื่อมโยงล้มเหลว: {record.errorMessage}
                      </div>
                    )}

                    {/* Quick actions row */}
                    {onDeleteRecord && (
                      <div className="flex justify-end pt-2 border-t border-slate-800/40">
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm('คุณแน่ใจหรือไม่ว่าต้องการลบประวัติชิ้นนี้? (ข้อมูลนี้จะหายไปจากเครื่องของคุณเท่านั้น)')) {
                              onDeleteRecord(record.id);
                            }
                          }}
                          className="text-[10px] text-red-400 hover:text-red-300 bg-red-500/5 hover:bg-red-500/10 border border-red-500/15 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
                        >
                          ลบบันทึกออกชั่วคราว
                        </button>
                      </div>
                    )}

                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
