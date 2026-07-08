export type InspectionStatus = 'normal' | 'maintenance' | 'critical';

export interface InspectionChecklist {
  oilLevel: boolean;       // ระดับน้ำมันหม้อแปลง
  bodyCondition: boolean;  // สภาพตัวถังหม้อแปลง
  temperature: boolean;    // อุณหภูมิและการระบายความร้อน
  wiringTerminals: boolean;// จุดต่อและขั้วสายไฟ
  abnormalNoise: boolean;  // เสียงและการสั่นสะเทือนขณะทำงาน
}

export interface TransformerInspection {
  id: string;
  transformerId: string;
  status: InspectionStatus;
  checklist: InspectionChecklist;
  details: string;
  latitude: number | null;
  longitude: number | null;
  photoBase64: string | null; // Base64 data for submitting
  photoUrl: string | null;    // URL after syncing with Google Drive
  timestamp: string;
  statusSynced: 'pending' | 'success' | 'failed';
  errorMessage?: string;
  inspectorName: string;
}

export interface AppSettings {
  gasUrl: string;
  inspectorName: string;
}
