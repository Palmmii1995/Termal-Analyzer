import React, { useState } from 'react';
import { Copy, Check, ChevronDown, ChevronUp, FileCode, HelpCircle, Key, Settings, AlertTriangle } from 'lucide-react';

export default function GasInstructions() {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const folderId = "1NMRvI8trCNgm9xgoBpQAbutOxibS5zO_";
  const sheetId = "16pUKq-DvgCyPH67IbZlPTRBs7n_NaX2pbjiT85SZQPw";

  const gasCode = `/**
 * Google Apps Script for Transformer Inspection Reporting
 * 
 * Target Sheet ID: ${sheetId}
 * Target Folder ID: ${folderId}
 */

function doPost(e) {
  // CORS Response Helper
  var headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
  
  try {
    // Parse incoming data
    var jsonString = e.postData.contents;
    var data = JSON.parse(jsonString);
    
    // 1. Process and save the Photo to Google Drive folder
    var photoUrl = "";
    if (data.photoBase64) {
      // Clean Base64 prefix
      var base64Data = data.photoBase64.replace(/^data:image\\/\\w+;base64,/, "");
      var decodedPhoto = Utilities.base64Decode(base64Data);
      
      // Create blob file
      var fileName = "Transformer_" + data.transformerId + "_" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd_HHmmss") + ".jpg";
      var blob = Utilities.newBlob(decodedPhoto, "image/jpeg", fileName);
      
      // Save to designated Google Drive Folder
      var folder = DriveApp.getFolderById("${folderId}");
      var file = folder.createFile(blob);
      
      // Set sharing settings so anyone with the link can view the photo
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      photoUrl = file.getUrl();
    }
    
    // 2. Write to designated Google Sheet
    var spreadsheet = SpreadsheetApp.openById("${sheetId}");
    var sheet = spreadsheet.getSheets()[0]; // Select the first sheet
    
    // Auto-create headers if the sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "ID", 
        "Timestamp", 
        "Transformer ID", 
        "Inspection Status", 
        "Inspector Name", 
        "Latitude", 
        "Longitude", 
        "Checklist Details", 
        "Detailed Notes", 
        "Photo Document URL"
      ]);
      
      // Format headers
      sheet.getRange(1, 1, 1, 10)
           .setFontWeight("bold")
           .setBackground("#f3f4f6")
           .setHorizontalAlignment("center");
    }
    
    // Format Checklist items for display
    var checklistText = [];
    if (data.checklist) {
      if (data.checklist.oilLevel) checklistText.push("ระดับน้ำมันปกติ");
      else checklistText.push("ระดับน้ำมันผิดปกติ/รั่วซึม");
      
      if (data.checklist.bodyCondition) checklistText.push("สภาพตัวถังปกติ");
      else checklistText.push("ตัวถังชำรุด/มีสนิม");
      
      if (data.checklist.temperature) checklistText.push("ระบายความร้อนปกติ");
      else checklistText.push("อุณหภูมิสูงผิดปกติ");
      
      if (data.checklist.wiringTerminals) checklistText.push("ขั้วต่อสายแน่นหนา");
      else checklistText.push("ขั้วต่อสายหลวม/ไหม้");
      
      if (data.checklist.abnormalNoise) checklistText.push("เสียงเงียบปกติ");
      else checklistText.push("มีเสียงดัง/สั่นสะเทือนผิดปกติ");
    }
    var checklistSummary = checklistText.join(", ");
    
    // Append actual inspection record row
    sheet.appendRow([
      data.id,
      new Date(data.timestamp),
      data.transformerId,
      data.status.toUpperCase(),
      data.inspectorName || "Anonymous Inspector",
      data.latitude || "N/A",
      data.longitude || "N/A",
      checklistSummary,
      data.details || "-",
      photoUrl || "No Photo Attached"
    ]);
    
    // Return Success Response
    var responseOutput = {
      status: "success",
      message: "Inspection logged successfully!",
      photoUrl: photoUrl,
      row: sheet.getLastRow()
    };
    
    return ContentService.createTextOutput(JSON.stringify(responseOutput))
                         .setMimeType(ContentService.MimeType.JSON);
                         
  } catch (error) {
    // Return Error Response
    var errorOutput = {
      status: "error",
      message: error.toString()
    };
    return ContentService.createTextOutput(JSON.stringify(errorOutput))
                         .setMimeType(ContentService.MimeType.JSON);
  }
}

// Handle GET requests to check status or list records if needed
function doGet(e) {
  try {
    var spreadsheet = SpreadsheetApp.openById("${sheetId}");
    var sheet = spreadsheet.getSheets()[0];
    var lastRow = sheet.getLastRow();
    
    var responseOutput = {
      status: "active",
      message: "Transformer Reporting Service is running.",
      sheetName: sheet.getName(),
      totalRecords: lastRow > 1 ? lastRow - 1 : 0
    };
    
    return ContentService.createTextOutput(JSON.stringify(responseOutput))
                         .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
                         .setMimeType(ContentService.MimeType.JSON);
  }
}
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(gasCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl mb-6">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 text-left text-white bg-slate-900 hover:bg-slate-800 transition-all duration-200"
        id="gas-instructions-toggle"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <FileCode size={22} />
          </div>
          <div>
            <h3 className="font-display font-medium text-base text-white">โค้ด Google Apps Script & ขั้นตอนการติดตั้ง</h3>
            <p className="text-xs text-slate-400">คัดลอกโค้ดนี้ไปใส่ใน Google Apps Script เพื่อให้ระบบเชื่อมต่อสำเร็จ</p>
          </div>
        </div>
        {isOpen ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
      </button>

      {isOpen && (
        <div className="p-6 border-t border-slate-800 bg-slate-950/40 text-slate-300 text-sm leading-relaxed space-y-6">
          
          {/* Visual ID info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 shrink-0"></div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">เป้าหมายโฟลเดอร์เก็บภาพถ่าย (Google Drive)</p>
                <p className="font-mono text-xs text-blue-400 break-all mt-1">{folderId}</p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2 shrink-0"></div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">เป้าหมายฐานข้อมูลชีต (Google Sheets)</p>
                <p className="font-mono text-xs text-emerald-400 break-all mt-1">{sheetId}</p>
              </div>
            </div>
          </div>

          {/* Quick Notice */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
            <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={18} />
            <div>
              <h4 className="font-semibold text-amber-300 text-xs uppercase tracking-wider">ข้อแนะนำเรื่องสิทธิ์ความปลอดภัย (API Security)</h4>
              <p className="text-xs text-amber-200/80 mt-1">
                เพื่อป้องกันข้อมูลรั่วไหลหรือการเขียนข้อมูลที่ไม่พึงประสงค์ ควรระมัดระวังในการแชร์ Web App URL ของท่าน และตรวจสอบสิทธิ์การแชร์ของ Folder ใน Google Drive ให้ถูกต้อง (สิทธิ์: "ผู้มีลิงก์สามารถอ่านได้" เพื่อแสดงพรีวิวรูปถ่ายในการรายงาน)
              </p>
            </div>
          </div>

          {/* Steps */}
          <div>
            <h4 className="font-display font-medium text-white mb-3 flex items-center gap-2">
              <HelpCircle size={16} className="text-emerald-400" />
              วิธีติดตั้งและเปิดใช้งานใน 4 ขั้นตอนง่ายๆ:
            </h4>
            <ol className="list-decimal list-inside space-y-2 pl-2 text-xs text-slate-300">
              <li>ไปที่หน้า <a href="https://script.google.com/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline hover:text-emerald-300">Google Apps Script</a> แล้วกดสร้าง <strong>"โครงการใหม่" (New Project)</strong></li>
              <li>ลบโค้ดเดิมออกทั้งหมด แล้ววางโค้ดที่คัดลอกจากด้านล่างลงไปแทน</li>
              <li>กดปุ่ม <strong>"ทำให้ใช้งานได้" (Deploy)</strong> &gt; <strong>"การทำให้ใช้งานได้ใหม่" (New Deployment)</strong></li>
              <li>
                ตั้งค่าประเภทเป็น <strong>"เว็บแอป" (Web App)</strong> และตั้งค่าความปลอดภัยดังนี้:
                <ul className="list-disc list-inside pl-4 mt-1 text-slate-400 space-y-1">
                  <li>เรียกใช้ในฐานะ (Execute as): <strong className="text-slate-200">"ฉัน" (Me / อีเมลของคุณ)</strong></li>
                  <li>ผู้มีสิทธิ์เข้าถึง (Who has access): <strong className="text-emerald-400">"ทุกคน" (Anyone)</strong> (จำเป็นเพื่อให้หน้าบ้านสามารถส่งข้อมูลเข้าได้โดยตรง)</li>
                </ul>
              </li>
              <li>กด <strong>Deploy</strong> จากนั้นคัดลอก <strong>"URL ของเว็บแอป" (Web App URL)</strong> มาใส่ในช่องตั้งค่าด้านล่างของระบบนี้เพื่อเริ่มต้นใช้งานจริง!</li>
            </ol>
          </div>

          {/* Code block header with copy button */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800">
              <span className="font-mono text-xs text-slate-400">Code: Code.gs</span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-800 text-xs font-medium text-white rounded-md transition-all cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check size={14} className="text-emerald-400" />
                    <span className="text-emerald-400">คัดลอกแล้ว!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>คัดลอกโค้ด</span>
                  </>
                )}
              </button>
            </div>
            
            {/* The Code block itself */}
            <pre className="p-4 font-mono text-xs overflow-x-auto text-emerald-400 max-h-[300px] overflow-y-auto">
              <code>{gasCode}</code>
            </pre>
          </div>

        </div>
      )}
    </div>
  );
}
