import { useCallback, useEffect, useRef, useState } from "react";
import packageJson from "../package.json";

const APP_VERSION = "v" + packageJson.version;
const LOGO_URL = "https://resume.rytc.ac.th/assets/rytc_logo-DMbLvb1_.png";
const LOGO_EXPORT_URL = (import.meta.env.BASE_URL || "/") + "assets/rytc-logo-original.png";
const UPLOAD_ENDPOINT = import.meta.env.VITE_UPLOAD_ENDPOINT || "";
const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 1800;
const DB_NAME = "rytc-photo-card";
const STORE_NAME = "pending-uploads";
const GALLERY_STORE_NAME = "gallery-items";
const AUTO_FIRST_DELAY_KEY = "rytc-auto-first-delay";
const AUTO_BETWEEN_DELAY_KEY = "rytc-auto-between-delay";
const MIN_AUTO_DELAY = 2;
const MAX_AUTO_DELAY = 10;

function loadAutoDelay(key, fallback) {
  try {
    const value = Number(window.localStorage.getItem(key));
    return Number.isFinite(value) && value >= MIN_AUTO_DELAY && value <= MAX_AUTO_DELAY ? value : fallback;
  } catch {
    return fallback;
  }
}

const TEMPLATE_BASE = (import.meta.env.BASE_URL || "/") + "templates/";
const bundledTemplates = [
  {
    id: "template-1",
    name: "RYTC Heart",
    asset: TEMPLATE_BASE + "1.png",
    slots: [
      { x: 72, y: 411, width: 480, height: 433 },
      { x: 73, y: 866, width: 480, height: 433 },
      { x: 641, y: 411, width: 479, height: 433 },
      { x: 641, y: 866, width: 480, height: 433 }
    ]
  },
  {
    id: "template-2",
    name: "Always Friends",
    asset: TEMPLATE_BASE + "2.png",
    slots: [
      { x: 81, y: 331, width: 411, height: 331 },
      { x: 81, y: 690, width: 411, height: 331 },
      { x: 81, y: 1050, width: 411, height: 330 },
      { x: 692, y: 331, width: 411, height: 330 },
      { x: 692, y: 687, width: 411, height: 331 },
      { x: 692, y: 1044, width: 411, height: 330 }
    ]
  },
  {
    id: "template-3",
    name: "Fresh Start",
    asset: TEMPLATE_BASE + "3.png",
    slots: [
      { x: 88, y: 476, width: 443, height: 350 },
      { x: 81, y: 879, width: 442, height: 350 },
      { x: 670, y: 476, width: 442, height: 350 },
      { x: 681, y: 879, width: 442, height: 350 }
    ]
  },
  {
    id: "template-4",
    name: "Snap the Moment",
    asset: TEMPLATE_BASE + "4.png",
    slots: [
      { x: 72, y: 415, width: 467, height: 313 },
      { x: 74, y: 803, width: 467, height: 313 },
      { x: 74, y: 1180, width: 468, height: 313 },
      { x: 656, y: 415, width: 467, height: 313 },
      { x: 658, y: 803, width: 467, height: 313 },
      { x: 658, y: 1180, width: 467, height: 313 }
    ]
  },
  {
    id: "template-5",
    name: "Let's Go",
    asset: TEMPLATE_BASE + "5.png",
    slots: [
      { x: 68, y: 364, width: 489, height: 352 },
      { x: 71, y: 797, width: 488, height: 353 },
      { x: 650, y: 364, width: 488, height: 352 },
      { x: 652, y: 797, width: 489, height: 353 }
    ]
  },
  {
    id: "template-6",
    name: "Special Moment",
    asset: TEMPLATE_BASE + "6.png",
    slots: [
      { x: 49, y: 361, width: 494, height: 359 },
      { x: 49, y: 732, width: 495, height: 388 },
      { x: 49, y: 1132, width: 495, height: 387 },
      { x: 656, y: 361, width: 495, height: 359 },
      { x: 656, y: 732, width: 495, height: 388 },
      { x: 656, y: 1132, width: 495, height: 387 }
    ]
  },
  {
    id: "template-7",
    name: "RYTC Photo Card",
    asset: TEMPLATE_BASE + "7.png",
    slots: [
      { x: 104, y: 317, width: 392, height: 324 },
      { x: 103, y: 683, width: 393, height: 324 },
      { x: 103, y: 1050, width: 393, height: 324 },
      { x: 690, y: 317, width: 392, height: 324 },
      { x: 689, y: 684, width: 393, height: 324 },
      { x: 689, y: 1050, width: 393, height: 324 }
    ]
  },
  {
    id: "template-8",
    name: "Information Technology",
    asset: TEMPLATE_BASE + "8.png",
    slots: [
      { x: 77, y: 333, width: 434, height: 384 },
      { x: 77, y: 770, width: 434, height: 385 },
      { x: 77, y: 1208, width: 434, height: 384 },
      { x: 671, y: 333, width: 433, height: 384 },
      { x: 671, y: 770, width: 433, height: 385 },
      { x: 671, y: 1208, width: 433, height: 384 }
    ]
  }
];


const filters = [
  { id: "original", name: "ต้นฉบับ", emoji: "◌" },
  { id: "bright", name: "หน้าใส", emoji: "✦" },
  { id: "clear", name: "คมชัด", emoji: "◈" },
  { id: "soft-skin", name: "ผิวนุ่ม", emoji: "◒" },
  { id: "smooth", name: "บิวตี้", emoji: "♡" },
  { id: "warm", name: "ผิวอุ่น", emoji: "☀" },
  { id: "fresh", name: "สดใส", emoji: "✿" },
  { id: "peach", name: "พีช", emoji: "●" },
  { id: "cool", name: "โทนเย็น", emoji: "◆" },
  { id: "mono", name: "ขาวดำ", emoji: "◐" }
];

function getFilterStyle(id, intensity = 100) {
  const t = intensity / 100;
  const styles = {
    original: "none",
    bright: `brightness(${1 + 0.2 * t}) saturate(${1 + 0.08 * t})`,
    clear: `contrast(${1 + 0.25 * t}) saturate(${1 + 0.1 * t})`,
    "soft-skin": `brightness(${1 + 0.08 * t}) contrast(${1 - 0.05 * t}) saturate(${1 + 0.04 * t})`,
    smooth: `blur(${0.45 * t}px) brightness(${1 + 0.1 * t}) saturate(${1 + 0.05 * t})`,
    warm: `sepia(${0.16 * t}) saturate(${1 + 0.14 * t}) brightness(${1 + 0.04 * t})`,
    fresh: `saturate(${1 + 0.32 * t}) brightness(${1 + 0.06 * t}) contrast(${1 + 0.04 * t})`,
    peach: `sepia(${0.2 * t}) hue-rotate(${-8 * t}deg) saturate(${1 + 0.22 * t}) brightness(${1 + 0.06 * t})`,
    cool: `hue-rotate(${12 * t}deg) saturate(${1 + 0.08 * t}) brightness(${1 + 0.03 * t})`,
    mono: `grayscale(${t}) contrast(${1 + 0.08 * t})`
  };
  return styles[id] || styles.original;
}

const today = () => new Date().toISOString().slice(0, 10);
const createEmptyPhoto = () => ({ dataUrl: "", zoom: 1, filterId: "original", filterIntensity: 100 });
const templateAssetUrl = (template) => template.imageFileId
  ? "https://lh3.googleusercontent.com/d/" + encodeURIComponent(template.imageFileId)
  : template.imageUrl;
const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});
const timestamp = () => new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
const fileName = () => "RYTC-Photo-" + timestamp() + ".png";

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "requestId" });
      if (!db.objectStoreNames.contains(GALLERY_STORE_NAME)) db.createObjectStore(GALLERY_STORE_NAME, { keyPath: "galleryId" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function queueUpload(item) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function pendingUploads() {
  const db = await openDb();
  const result = await new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME).objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return result;
}

async function saveGalleryItem(item) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(GALLERY_STORE_NAME, "readwrite");
    tx.objectStore(GALLERY_STORE_NAME).put(item);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function galleryItems() {
  const db = await openDb();
  const result = await new Promise((resolve, reject) => {
    const request = db.transaction(GALLERY_STORE_NAME).objectStore(GALLERY_STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result.sort((a, b) => b.createdAt - a.createdAt));
    request.onerror = () => reject(request.error);
  });
  db.close();
  return result;
}

async function removeUpload(requestId) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(requestId);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

function dataUrlToBlob(dataUrl) {
  const [header, encoded] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)[1];
  const bytes = atob(encoded);
  const buffer = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) buffer[i] = bytes.charCodeAt(i);
  return new Blob([buffer], { type: mime });
}

async function uploadItem(item) {
  if (!UPLOAD_ENDPOINT) throw new Error("ยังไม่ได้ตั้งค่า Google Apps Script Upload API");
  const response = await fetch(UPLOAD_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      requestId: item.requestId,
      filename: item.filename,
      mimeType: "image/png",
      base64: item.dataUrl.split(",")[1]
    })
  });
  const responseText = await response.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    const detail = responseText.replace(/<[^>]*>/g, " ").replace(/\\s+/g, " ").trim().slice(0, 180);
    throw new Error(
      "Apps Script ตอบกลับไม่ใช่ JSON" +
      (response.status ? " (HTTP " + response.status + ")" : "") +
      (detail ? ": " + detail : "")
    );
  }
  if (!response.ok) throw new Error(result.message || "อัปโหลดไม่สำเร็จ (HTTP " + response.status + ")");
  if (!result.success) throw new Error(result.message || "Google Drive ปฏิเสธการอัปโหลด");
  return result;
}

function TemplateUploadForm({ onSwitchToEdit }) {
  const [name, setName] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [slots, setSlots] = useState([]);
  const [status, setStatus] = useState("เลือกไฟล์ Template เพื่อเริ่มกำหนดช่องรูป");
  const [busy, setBusy] = useState(false);

  function chooseTemplateFile(selected) {
    if (!selected) return;
    if (!/^image\/(png|jpeg)$/.test(selected.type)) {
      setStatus("รองรับเฉพาะไฟล์ PNG หรือ JPG");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        setFile(selected);
        setPreview(reader.result);
        setDimensions({ width: image.naturalWidth, height: image.naturalHeight });
        setSlots([]);
        setStatus("กำหนดกรอบช่องรูป แล้วกดบันทึก Template");
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(selected);
  }

  function addSlot() {
    const index = slots.length;
    setSlots((items) => [...items, {
      x: Math.round(dimensions.width * 0.1),
      y: Math.round(dimensions.height * (0.12 + index * 0.18)),
      width: Math.round(dimensions.width * 0.8),
      height: Math.round(dimensions.height * 0.14)
    }]);
  }

  function updateSlot(index, key, value) {
    setSlots((items) => items.map((slot, slotIndex) => slotIndex === index ? { ...slot, [key]: Math.max(0, Number(value) || 0) } : slot));
  }

  async function saveTemplate() {
    if (!file || !name.trim() || !slots.length) {
      setStatus("กรุณาเลือกไฟล์ ตั้งชื่อ และเพิ่มช่องรูปอย่างน้อย 1 ช่อง");
      return;
    }
    if (!UPLOAD_ENDPOINT) {
      setStatus("ยังไม่ได้ตั้งค่า Google Apps Script Upload API");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(UPLOAD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "uploadTemplate",
          requestId: "RYTC_TEMPLATE_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
          filename: file.name,
          mimeType: file.type,
          base64: preview.split(",")[1],
          template: { name: name.trim(), width: dimensions.width, height: dimensions.height, slots }
        })
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.message || "บันทึก Template ไม่สำเร็จ");
      setStatus("บันทึก Template ลง Google Drive สำเร็จแล้ว");
      setBusy(false);
    } catch (error) {
      setStatus(error.message);
      setBusy(false);
    }
  }

  return <main className="app-shell template-upload-page">
    <header className="app-header"><div className="brand"><div className="brand-mark">RY</div><div><strong>RAYONG TECHNICAL COLLEGE</strong><span>RYTC Photo Card · Template Manager</span></div></div><div className="template-manager-actions"><button className="secondary-button" type="button" onClick={onSwitchToEdit}>แก้ไข Template เดิม</button><a className="secondary-button" href="./">กลับหน้าหลัก</a></div></header>
    <section className="panel template-upload-panel">
      <div className="section-heading"><span className="step-number">T</span><div><h2>เพิ่ม Template</h2><p>อัปโหลดภาพ กำหนดช่องรูป และบันทึกข้อมูลลง Google Drive</p></div></div>
      <div className="template-upload-form"><label>ชื่อ Template<input value={name} onChange={(event) => setName(event.target.value)} placeholder="เช่น กิจกรรมพิเศษ" /></label><label>ไฟล์ Template<input type="file" accept="image/png,image/jpeg" onChange={(event) => chooseTemplateFile(event.target.files[0])} /></label></div>
      {preview && <div className="template-editor"><div className="template-editor-preview"><img src={preview} alt="Template preview" />{slots.map((slot, index) => <div key={index} className="template-slot-outline" style={{ left: (slot.x / dimensions.width * 100) + "%", top: (slot.y / dimensions.height * 100) + "%", width: (slot.width / dimensions.width * 100) + "%", height: (slot.height / dimensions.height * 100) + "%" }}><span>{index + 1}</span></div>)}</div><div className="template-slot-controls"><p>ขนาดจริง: {dimensions.width} × {dimensions.height} px · {slots.length} ช่อง</p><button className="secondary-button" type="button" onClick={addSlot}>+ เพิ่มช่องรูป</button>{slots.map((slot, index) => <fieldset key={index}><legend>ช่องที่ {index + 1}</legend>{["x", "y", "width", "height"].map((key) => <label key={key}>{key}<input type="number" min="0" value={slot[key]} onChange={(event) => updateSlot(index, key, event.target.value)} /></label>)}<button className="ghost-button" type="button" onClick={() => setSlots((items) => items.filter((_, slotIndex) => slotIndex !== index))}>ลบช่อง</button></fieldset>)}</div></div>}
      <button className="primary-button" disabled={busy} onClick={saveTemplate}>{busy ? "กำลังบันทึก..." : "บันทึก Template"}</button><p className="status-message">{status}</p>
    </section><footer>วิทยาลัยเทคนิคระยอง · RYTC Photo Card · {APP_VERSION}</footer>
  </main>;
}

function TemplateEditorPage({ onSwitchToUpload }) {
  const previewRef = useRef(null);
  const dragRef = useRef(null);
  const [templates, setTemplates] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [slots, setSlots] = useState([]);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [activeSlot, setActiveSlot] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("กำลังโหลด Template จาก Google Drive...");

  const loadTemplates = useCallback(async () => {
    if (!UPLOAD_ENDPOINT) throw new Error("ยังไม่ได้ตั้งค่า Google Apps Script Upload API");
    const response = await fetch(UPLOAD_ENDPOINT + "?action=listTemplates");
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "ไม่สามารถโหลด Template จาก Google Drive ได้");
    return (result.templates || []).map((item) => ({ ...item, asset: templateAssetUrl(item) }));
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadTemplates()
      .then((items) => {
        if (cancelled) return;
        setTemplates(items);
        if (items.length) setSelectedId(items[0].id);
        setStatus(items.length ? "เลือก Template ที่ต้องการแก้ไขได้เลย" : "ยังไม่มี Template ใน Google Drive");
      })
      .catch((error) => { if (!cancelled) setStatus(error.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadTemplates]);

  const selectedTemplate = templates.find((item) => item.id === selectedId) || null;

  useEffect(() => {
    if (!selectedTemplate) {
      setSlots([]);
      setDimensions({ width: 0, height: 0 });
      return;
    }
    setDimensions({ width: Number(selectedTemplate.width) || 0, height: Number(selectedTemplate.height) || 0 });
    setSlots((selectedTemplate.slots || []).map((slot) => ({ ...slot })));
    setActiveSlot(0);
  }, [selectedTemplate]);

  useEffect(() => {
    const move = (event) => {
      const drag = dragRef.current;
      if (!drag || !previewRef.current) return;
      const scaleX = dimensions.width / previewRef.current.getBoundingClientRect().width;
      const scaleY = dimensions.height / previewRef.current.getBoundingClientRect().height;
      const deltaX = Math.round((event.clientX - drag.startClientX) * scaleX);
      const deltaY = Math.round((event.clientY - drag.startClientY) * scaleY);
      setSlots((items) => items.map((slot, index) => {
        if (index !== drag.index) return slot;
        const start = drag.startSlot;
        if (drag.mode === "resize") {
          return {
            ...slot,
            width: Math.max(10, Math.min(dimensions.width - start.x, start.width + deltaX)),
            height: Math.max(10, Math.min(dimensions.height - start.y, start.height + deltaY))
          };
        }
        return {
          ...slot,
          x: Math.max(0, Math.min(dimensions.width - start.width, start.x + deltaX)),
          y: Math.max(0, Math.min(dimensions.height - start.height, start.y + deltaY))
        };
      }));
    };
    const stop = () => { dragRef.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [dimensions]);

  function beginSlotGesture(event, index, mode) {
    event.preventDefault();
    event.stopPropagation();
    setActiveSlot(index);
    dragRef.current = {
      index,
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startSlot: { ...slots[index] }
    };
  }

  function updateSlot(index, key, value) {
    const numericValue = Math.max(0, Number(value) || 0);
    setSlots((items) => items.map((slot, slotIndex) => {
      if (slotIndex !== index) return slot;
      const next = { ...slot, [key]: numericValue };
      if (key === "x") next.x = Math.min(next.x, Math.max(0, dimensions.width - next.width));
      if (key === "y") next.y = Math.min(next.y, Math.max(0, dimensions.height - next.height));
      if (key === "width") next.width = Math.min(next.width, Math.max(10, dimensions.width - next.x));
      if (key === "height") next.height = Math.min(next.height, Math.max(10, dimensions.height - next.y));
      return next;
    }));
  }

  function addSlot() {
    if (!dimensions.width || !dimensions.height) return;
    const size = Math.round(dimensions.width * 0.8);
    const height = Math.round(dimensions.height * 0.14);
    setSlots((items) => [...items, {
      x: Math.round((dimensions.width - size) / 2),
      y: Math.min(Math.round(dimensions.height * (0.12 + items.length * 0.18)), dimensions.height - height),
      width: size,
      height
    }]);
    setActiveSlot(slots.length);
  }

  function validateSlots() {
    if (!selectedTemplate) return "กรุณาเลือก Template";
    if (!dimensions.width || !dimensions.height) return "ไม่พบขนาดจริงของ Template";
    if (!slots.length) return "ต้องมีช่องรูปอย่างน้อย 1 ช่อง";
    for (let index = 0; index < slots.length; index += 1) {
      const slot = slots[index];
      if (slot.width < 10 || slot.height < 10) return "ช่องที่ " + (index + 1) + " มีขนาดเล็กเกินไป";
      if (slot.x + slot.width > dimensions.width || slot.y + slot.height > dimensions.height) {
        return "ช่องที่ " + (index + 1) + " เกินขอบภาพ Template";
      }
    }
    return "";
  }

  async function saveTemplate() {
    const validationError = validateSlots();
    if (validationError) { setStatus(validationError); return; }
    if (!UPLOAD_ENDPOINT) { setStatus("ยังไม่ได้ตั้งค่า Google Apps Script Upload API"); return; }
    setBusy(true);
    setStatus("กำลังบันทึกตำแหน่งช่องรูป...");
    try {
      const response = await fetch(UPLOAD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "updateTemplate",
          requestId: "RYTC_TEMPLATE_UPDATE_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
          templateId: selectedTemplate.id,
          metadataFileId: selectedTemplate.metadataFileId || "",
          template: {
            name: selectedTemplate.name,
            width: dimensions.width,
            height: dimensions.height,
            slots
          }
        })
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "บันทึกตำแหน่งไม่สำเร็จ");
      const refreshed = await loadTemplates();
      setTemplates(refreshed);
      setStatus("บันทึกตำแหน่งช่องรูปสำเร็จแล้ว · สำรอง JSON เดิมไว้ใน Google Drive");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteTemplate() {
    if (!selectedTemplate || busy) return;
    const confirmed = window.confirm(
      "ต้องการลบ Template \"" + selectedTemplate.name + "\" ใช่หรือไม่?\n\nไฟล์ภาพและข้อมูล Template จะถูกย้ายไปที่ถังขยะ Google Drive"
    );
    if (!confirmed) return;
    if (!UPLOAD_ENDPOINT) { setStatus("ยังไม่ได้ตั้งค่า Google Apps Script Upload API"); return; }

    setBusy(true);
    setStatus("กำลังย้าย Template ไปที่ถังขยะ Google Drive...");
    try {
      const response = await fetch(UPLOAD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "deleteTemplate",
          requestId: "RYTC_TEMPLATE_DELETE_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
          templateId: selectedTemplate.id,
          metadataFileId: selectedTemplate.metadataFileId || ""
        })
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "ลบ Template ไม่สำเร็จ");

      const refreshed = await loadTemplates();
      setTemplates(refreshed);
      setSelectedId(refreshed[0]?.id || "");
      setStatus("ลบ Template \"" + (result.name || selectedTemplate.name) + "\" สำเร็จแล้ว");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="app-shell template-upload-page">
    <header className="app-header"><div className="brand"><div className="brand-mark">RY</div><div><strong>RAYONG TECHNICAL COLLEGE</strong><span>RYTC Photo Card · Template Manager</span></div></div><div className="template-manager-actions"><button className="secondary-button" type="button" onClick={onSwitchToUpload}>เพิ่ม Template ใหม่</button><a className="secondary-button" href="./">กลับหน้าหลัก</a></div></header>
    <section className="panel template-upload-panel">
      <div className="section-heading"><span className="step-number">E</span><div><h2>แก้ไขตำแหน่งช่องรูป</h2><p>แก้ไข Template เดิมจาก Google Drive โดยไม่ต้องอัปโหลดภาพใหม่</p></div></div>
      {loading ? <div className="template-manager-empty">กำลังโหลดรายการ Template...</div> : !templates.length ? <div className="template-manager-empty">ยังไม่พบ Template ใน Google Drive</div> : <>
        <label className="template-select-label">เลือก Template<select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{templates.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.slots.length} ช่อง</option>)}</select></label>
        {selectedTemplate && <div className="template-editor"><div ref={previewRef} className="template-editor-preview editable-template-preview"><img src={selectedTemplate.asset} alt={selectedTemplate.name} />{slots.map((slot, index) => <div key={index} className={"template-slot-outline editable-slot " + (activeSlot === index ? "active" : "")} style={{ left: (slot.x / dimensions.width * 100) + "%", top: (slot.y / dimensions.height * 100) + "%", width: (slot.width / dimensions.width * 100) + "%", height: (slot.height / dimensions.height * 100) + "%" }} onPointerDown={(event) => beginSlotGesture(event, index, "move")}><span>{index + 1}</span><button className="template-slot-resize" type="button" aria-label={"ปรับขนาดช่องที่ " + (index + 1)} onPointerDown={(event) => beginSlotGesture(event, index, "resize")}>↘</button></div>)}</div><div className="template-slot-controls"><p>ขนาดจริง: {dimensions.width} × {dimensions.height} px · {slots.length} ช่อง</p><p className="template-editor-help">ลากกรอบเพื่อย้ายตำแหน่ง · ลากมุมขวาล่างเพื่อปรับขนาด</p><button className="secondary-button" type="button" onClick={addSlot}>+ เพิ่มช่องรูป</button>{slots.map((slot, index) => <fieldset className={activeSlot === index ? "active" : ""} key={index} onClick={() => setActiveSlot(index)}><legend>ช่องที่ {index + 1}</legend>{["x", "y", "width", "height"].map((key) => <label key={key}>{key}<input type="number" min="0" value={slot[key]} onChange={(event) => updateSlot(index, key, event.target.value)} /></label>)}<button className="ghost-button" type="button" onClick={() => { setSlots((items) => items.filter((_, slotIndex) => slotIndex !== index)); setActiveSlot(Math.max(0, Math.min(activeSlot, slots.length - 2))); }}>ลบช่อง</button></fieldset>)}</div></div>}
        <div className="template-editor-actions">
          <button className="primary-button" disabled={busy} onClick={saveTemplate}>{busy ? "กำลังบันทึก..." : "บันทึกตำแหน่ง Template"}</button>
          <button className="danger-button" disabled={busy} onClick={deleteTemplate}>ลบ Template นี้</button>
        </div>
      </>}
      <p className="status-message">{status}</p>
    </section><footer>วิทยาลัยเทคนิคระยอง · RYTC Photo Card · {APP_VERSION}</footer>
  </main>;
}

function TemplateUploadPage() {
  const [mode, setMode] = useState("edit");
  return mode === "edit"
    ? <TemplateEditorPage onSwitchToUpload={() => setMode("upload")} />
    : <TemplateUploadForm onSwitchToEdit={() => setMode("edit")} />;
}

function App() {
  if (new URLSearchParams(window.location.search).get("page") === "templates") return <TemplateUploadPage />;
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const [driveTemplates, setDriveTemplates] = useState([]);
  const [templateLoading, setTemplateLoading] = useState(true);
  const [templateError, setTemplateError] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [activeStep, setActiveStep] = useState(1);
  const [photos, setPhotos] = useState([]);
  const [activePhotoSlot, setActivePhotoSlot] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");
  const [captureMode, setCaptureMode] = useState("manual");
  const [firstCaptureDelay, setFirstCaptureDelay] = useState(() => loadAutoDelay(AUTO_FIRST_DELAY_KEY, 5));
  const [betweenCaptureDelay, setBetweenCaptureDelay] = useState(() => loadAutoDelay(AUTO_BETWEEN_DELAY_KEY, 3));
  const [autoCaptureRunning, setAutoCaptureRunning] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [captureFlash, setCaptureFlash] = useState(false);
  const [status, setStatus] = useState("พร้อมสร้าง Photo Card");
  const [busy, setBusy] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [lastUrl, setLastUrl] = useState("");
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [previewSrc, setPreviewSrc] = useState("");
  const [selectedGalleryItem, setSelectedGalleryItem] = useState(null);
  const [isCurrentCompositionSaved, setIsCurrentCompositionSaved] = useState(false);
  const retryRunningRef = useRef(false);
  const saveInProgressRef = useRef(false);
  const savedCompositionRef = useRef(false);
  const saveOperationRef = useRef(null);
  const photosRef = useRef(photos);
  const activePhotoSlotRef = useRef(activePhotoSlot);
  const autoCaptureRef = useRef(false);
  const captureLockRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function loadDriveTemplates() {
      setTemplateLoading(true);
      setTemplateError("");
      if (!UPLOAD_ENDPOINT) {
        setTemplateError("ยังไม่ได้ตั้งค่า Google Apps Script Upload API");
        setTemplateLoading(false);
        return;
      }
      try {
        const response = await fetch(UPLOAD_ENDPOINT + "?action=listTemplates");
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "ไม่สามารถโหลด Template จาก Google Drive ได้");
        const loaded = (result.templates || []).map((item) => ({ ...item, asset: templateAssetUrl(item) }));
        if (!cancelled) {
          setDriveTemplates(loaded);
          if (loaded.length) {
            setTemplateId(loaded[0].id);
            setPhotos(Array.from({ length: loaded[0].slots.length }, createEmptyPhoto));
          }
        }
      } catch (error) {
        if (!cancelled) setTemplateError(error.message);
      } finally {
        if (!cancelled) setTemplateLoading(false);
      }
    }
    loadDriveTemplates();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(AUTO_FIRST_DELAY_KEY, String(firstCaptureDelay));
      window.localStorage.setItem(AUTO_BETWEEN_DELAY_KEY, String(betweenCaptureDelay));
    } catch {
      // The camera remains usable when storage is unavailable.
    }
  }, [firstCaptureDelay, betweenCaptureDelay]);

  useEffect(() => { photosRef.current = photos; }, [photos]);
  useEffect(() => { activePhotoSlotRef.current = activePhotoSlot; }, [activePhotoSlot]);

  useEffect(() => {
    window.__RYTC_CAN_UPDATE = !busy && !cameraOpen;
    if (!busy && !cameraOpen && updateAvailable) {
      window.__RYTC_UPDATE_SW?.();
      setUpdateAvailable(false);
    }
  }, [busy, cameraOpen, updateAvailable]);

  useEffect(() => {
    const onUpdateAvailable = () => setUpdateAvailable(true);
    window.addEventListener("rytc-update-available", onUpdateAvailable);
    return () => window.removeEventListener("rytc-update-available", onUpdateAvailable);
  }, []);

  const refreshQueue = useCallback(async () => {
    try { setQueueCount((await pendingUploads()).length); } catch { setQueueCount(0); }
  }, []);

  const refreshGallery = useCallback(async () => {
    try { setGallery(await galleryItems()); } catch { setGallery([]); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    saveOperationRef.current = null;
    savedCompositionRef.current = false;
    setIsCurrentCompositionSaved(false);
    setLastUrl("");
    if (!photos.length || photos.some((photo) => !photo.dataUrl)) {
      setPreviewSrc("");
      return undefined;
    }
    renderPostcard()
      .then((dataUrl) => { if (!cancelled) setPreviewSrc(dataUrl); })
      .catch(() => { if (!cancelled) setPreviewSrc(""); });
    return () => { cancelled = true; };
  }, [templateId, photos]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }, []);

  const startCamera = useCallback(async (mode = facingMode) => {
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 1920 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setStatus("กล้องพร้อมถ่ายภาพ");
    } catch (error) {
      setStatus(error.name === "NotAllowedError" ? "กรุณาอนุญาตการใช้กล้องใน Browser" : "ไม่สามารถเปิดกล้องได้");
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  useEffect(() => {
    if (activeStep !== 2 && cameraOpen) {
      cancelAutoCapture();
      stopCamera();
    }
  }, [activeStep, cameraOpen, stopCamera]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && autoCaptureRef.current) {
        cancelAutoCapture("หยุดการถ่ายอัตโนมัติ เพราะแอปไปทำงานเบื้องหลัง");
        stopCamera();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [stopCamera]);

  useEffect(() => {
    refreshQueue();
    refreshGallery();
    const onOnline = async () => {
      setStatus("เชื่อมต่ออินเทอร์เน็ตแล้ว กำลังอัปโหลดไฟล์ค้าง...");
      await retryQueue();
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      stopCamera();
    };
  }, [refreshGallery, refreshQueue, stopCamera]);

  const getViewUrl = (result) => result?.viewUrl || result?.fileUrl || result?.url || "";

  const waitBeforeRetry = (attempt) => new Promise((resolve) => {
    window.setTimeout(resolve, Math.min(1000 * (2 ** Math.min(attempt, 4)), 10000));
  });

  async function uploadUntilSuccess(item) {
    let attempt = 0;
    while (navigator.onLine && UPLOAD_ENDPOINT) {
      try {
        return await uploadItem(item);
      } catch (error) {
        attempt += 1;
        setStatus("อัปโหลดไม่สำเร็จ กำลังลองใหม่อัตโนมัติครั้งที่ " + attempt + "...");
        await waitBeforeRetry(attempt);
      }
    }
    throw new Error("ออฟไลน์: ไฟล์ถูกเก็บไว้รออัปโหลด");
  }

  async function retryQueue() {
    if (retryRunningRef.current) return;
    retryRunningRef.current = true;
    setBusy(true);
    try {
      while (navigator.onLine && UPLOAD_ENDPOINT) {
        const items = await pendingUploads();
        if (!items.length) break;
        for (const item of items) {
          const result = await uploadUntilSuccess(item);
          await removeUpload(item.requestId);
          const viewUrl = getViewUrl(result);
          if (viewUrl) setLastUrl(viewUrl);
        }
      }
      await refreshQueue();
      setStatus("อัปโหลด Google Drive สำเร็จแล้ว");
    } catch (error) {
      await refreshQueue();
      setStatus(error.message);
    } finally {
      retryRunningRef.current = false;
      setBusy(false);
    }
  }

  function updateActivePhoto(changes) {
    const slotIndex = activePhotoSlotRef.current;
    const next = photosRef.current.map((photo, index) => index === slotIndex ? { ...photo, ...changes } : photo);
    photosRef.current = next;
    setPhotos(next);
  }

  function setActiveSlot(index) {
    activePhotoSlotRef.current = index;
    setActivePhotoSlot(index);
  }

  function nextEmptySlot(items, afterIndex) {
    for (let index = afterIndex + 1; index < items.length; index += 1) {
      if (!items[index].dataUrl) return index;
    }
    for (let index = 0; index <= afterIndex; index += 1) {
      if (!items[index].dataUrl) return index;
    }
    return -1;
  }

  function replacePhotoAt(index, dataUrl) {
    const next = photosRef.current.map((photo, photoIndex) => photoIndex === index
      ? { dataUrl, zoom: 1, filterId: "original", filterIntensity: 100 }
      : photo);
    photosRef.current = next;
    setPhotos(next);
    return next;
  }

  function chooseTemplate(id) {
    const nextTemplate = driveTemplates.find((item) => item.id === id);
    if (!nextTemplate) return;
    setTemplateId(id);
    cancelAutoCapture();
    setPhotos((current) => {
      const next = Array.from(
      { length: nextTemplate.slots.length },
      (_, index) => current[index] || createEmptyPhoto()
      );
      photosRef.current = next;
      return next;
    });
    setActiveSlot(0);
    setPreviewSrc("");
    setActiveStep(2);
    setStatus("เลือก " + nextTemplate.name + " แล้ว · ต้องใช้ " + nextTemplate.slots.length + " รูป");
  }

  function setImageFromFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      setStatus("กรุณาเลือกไฟล์ภาพเท่านั้น");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const slotIndex = activePhotoSlotRef.current;
      const nextPhotos = replacePhotoAt(slotIndex, reader.result);
      const nextSlot = nextEmptySlot(nextPhotos, slotIndex);
      if (nextSlot >= 0) setActiveSlot(nextSlot);
      setActiveStep(2);
      setStatus("เลือกรูปที่ " + (slotIndex + 1) + " แล้ว");
    };
    reader.readAsDataURL(file);
  }

  function captureFrame(slotIndex) {
    const video = videoRef.current;
    if (!video?.videoWidth || !video?.videoHeight) {
      setStatus("กล้องยังไม่พร้อม กรุณารอสักครู่");
      return null;
    }
    const size = Math.min(video.videoWidth, video.videoHeight);
    const sourceX = Math.floor((video.videoWidth - size) / 2);
    const sourceY = Math.floor((video.videoHeight - size) / 2);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    if (facingMode === "user") {
      context.translate(size, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, sourceX, sourceY, size, size, 0, 0, size, size);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const nextPhotos = replacePhotoAt(slotIndex, dataUrl);
    setCaptureFlash(true);
    window.setTimeout(() => setCaptureFlash(false), 180);
    navigator.vibrate?.(45);
    return nextPhotos;
  }

  function finishCaptureSession() {
    cancelAutoCapture();
    stopCamera();
    setActiveStep(3);
    setStatus("ถ่ายภาพครบแล้ว กรุณาตรวจสอบ Photo Card");
  }

  function capturePhoto() {
    if (captureLockRef.current || autoCaptureRef.current) return;
    captureLockRef.current = true;
    try {
      const slotIndex = activePhotoSlotRef.current;
      const nextPhotos = captureFrame(slotIndex);
      if (!nextPhotos) return;
      const nextSlot = nextEmptySlot(nextPhotos, slotIndex);
      setStatus("ถ่ายรูปที่ " + (slotIndex + 1) + " แล้ว");
      if (nextSlot >= 0) setActiveSlot(nextSlot);
      else finishCaptureSession();
    } finally {
      captureLockRef.current = false;
    }
  }

  const waitCountdownSecond = () => new Promise((resolve) => window.setTimeout(resolve, 1000));

  function cancelAutoCapture(message = "ยกเลิกการถ่ายอัตโนมัติแล้ว") {
    if (!autoCaptureRef.current && !autoCaptureRunning) return;
    autoCaptureRef.current = false;
    setAutoCaptureRunning(false);
    setCountdown(null);
    if (message) setStatus(message);
  }

  async function startAutoCapture() {
    if (autoCaptureRef.current || captureLockRef.current) return;
    if (!cameraOpen || !videoRef.current?.videoWidth) {
      setStatus("กรุณาเปิดกล้องและรอให้ภาพพร้อมก่อนเริ่มถ่ายอัตโนมัติ");
      return;
    }
    const targets = photosRef.current
      .map((photo, index) => photo.dataUrl ? -1 : index)
      .filter((index) => index >= 0);
    if (!targets.length) {
      setStatus("รูปครบทุกช่องแล้ว กรุณาล้างช่องที่ต้องการถ่ายใหม่");
      return;
    }

    autoCaptureRef.current = true;
    setAutoCaptureRunning(true);
    try {
      for (let targetIndex = 0; targetIndex < targets.length; targetIndex += 1) {
        if (!autoCaptureRef.current) return;
        const slotIndex = targets[targetIndex];
        setActiveSlot(slotIndex);
        const seconds = targetIndex === 0 ? firstCaptureDelay : betweenCaptureDelay;
        setStatus("เตรียมถ่ายรูปที่ " + (slotIndex + 1) + " จาก " + photosRef.current.length);
        for (let remaining = seconds; remaining > 0; remaining -= 1) {
          if (!autoCaptureRef.current) return;
          setCountdown(remaining);
          if (remaining === 1) navigator.vibrate?.([40, 40, 40]);
          await waitCountdownSecond();
        }
        if (!autoCaptureRef.current) return;
        setCountdown(null);
        const nextPhotos = captureFrame(slotIndex);
        if (!nextPhotos) throw new Error("กล้องไม่พร้อมสำหรับรูปที่ " + (slotIndex + 1));
        setStatus("ถ่ายรูปที่ " + (slotIndex + 1) + " แล้ว");
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
      if (autoCaptureRef.current) finishCaptureSession();
    } catch (error) {
      autoCaptureRef.current = false;
      setStatus(error.message);
    } finally {
      autoCaptureRef.current = false;
      setAutoCaptureRunning(false);
      setCountdown(null);
    }
  }

  function drawCover(ctx, image, x, y, width, height, scale = 1, filter = "none") {
    const ratio = Math.max(width / image.width, height / image.height) * scale;
    const drawWidth = image.width * ratio;
    const drawHeight = image.height * ratio;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.filter = filter;
    ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
    ctx.restore();
  }

  async function renderPostcard() {
    const selected = driveTemplates.find((item) => item.id === templateId);
    if (photos.some((photo) => !photo.dataUrl)) {
      throw new Error("กรุณาใส่รูปให้ครบทั้ง " + selected.slots.length + " ช่อง");
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const background = await loadImage(selected.asset);
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(background, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    for (let index = 0; index < selected.slots.length; index += 1) {
      const photo = photos[index];
      const image = await loadImage(photo.dataUrl);
      const slot = selected.slots[index];
      drawCover(ctx, image, slot.x, slot.y, slot.width, slot.height, photo.zoom, getFilterStyle(photo.filterId, photo.filterIntensity));
    }
    return canvas.toDataURL("image/png");
  }

  async function savePostcard() {
    if (saveInProgressRef.current) return;
    if (savedCompositionRef.current) {
      setStatus("Photo Card นี้บันทึกแล้ว แก้ไขรูปหรือ Template ก่อนบันทึกงานใหม่");
      return;
    }
    saveInProgressRef.current = true;
    setBusy(true);
    setLastUrl("");
    try {
      const dataUrl = await renderPostcard();
      if (!saveOperationRef.current) {
        saveOperationRef.current = {
          requestId: crypto.randomUUID(),
          filename: fileName(),
          dataUrl,
          createdAt: Date.now()
        };
      }
      const item = saveOperationRef.current;
      await saveGalleryItem({ galleryId: item.requestId, filename: item.filename, dataUrl: item.dataUrl, createdAt: item.createdAt, templateId, photoCount: selectedTemplate.slots.length });
      await refreshGallery();
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = item.filename;
      link.click();
      await queueUpload(item);
      savedCompositionRef.current = true;
      setIsCurrentCompositionSaved(true);
      if (navigator.onLine && UPLOAD_ENDPOINT) {
        try {
          const result = await uploadUntilSuccess(item);
          await removeUpload(item.requestId);
          const viewUrl = getViewUrl(result);
          if (viewUrl) setLastUrl(viewUrl);
          setStatus("บันทึกลงเครื่องและ Google Drive แล้ว");
        } catch (error) {
          setStatus("บันทึกลงเครื่องแล้ว: " + error.message);
        }
      } else {
        setStatus(UPLOAD_ENDPOINT ? "ออฟไลน์: บันทึกแล้ว รออัปโหลด" : "บันทึกลงเครื่องแล้ว (ยังไม่ได้ตั้งค่า Upload API)");
      }
      await refreshQueue();
    } catch (error) {
      setStatus(error.message);
    } finally {
      saveInProgressRef.current = false;
      setBusy(false);
    }
  }

  async function shareGalleryItem(item) {
    try {
      const blob = dataUrlToBlob(item.dataUrl);
      const file = new File([blob], item.filename, { type: "image/png" });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ title: "RYTC Photo Card", files: [file] });
        setStatus("แชร์รูปเรียบร้อยแล้ว");
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = item.filename;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus("อุปกรณ์นี้ไม่รองรับการแชร์โดยตรง จึงเตรียมไฟล์สำหรับดาวน์โหลดแล้ว");
      }
    } catch (error) {
      if (error.name !== "AbortError") setStatus("แชร์รูปไม่สำเร็จ");
    }
  }

  function startNewSession() {
    if (busy || autoCaptureRunning) return;
    const hasCurrentWork = Boolean(templateId || previewSrc || photos.some((photo) => photo.dataUrl));
    if (hasCurrentWork && !window.confirm("เริ่มงานใหม่หรือไม่? รูปและการแก้ไขเดิมจะถูกล้างออกจากหน้านี้")) return;

    autoCaptureRef.current = false;
    captureLockRef.current = false;
    setAutoCaptureRunning(false);
    setCountdown(null);
    stopCamera();
    const initialTemplate = driveTemplates[0];
    const initialPhotos = initialTemplate
      ? Array.from({ length: initialTemplate.slots.length }, createEmptyPhoto)
      : [];
    photosRef.current = initialPhotos;
    setPhotos(initialPhotos);
    setTemplateId(initialTemplate?.id || "");
    setActiveSlot(0);
    setCaptureMode("manual");
    setActiveStep(1);
    setPreviewSrc("");
    setLastUrl("");
    setIsCurrentCompositionSaved(false);
    setSelectedGalleryItem(null);
    saveInProgressRef.current = false;
    savedCompositionRef.current = false;
    saveOperationRef.current = null;
    setStatus("พร้อมสร้าง Photo Card");
  }

  const selectedTemplate = driveTemplates.find((item) => item.id === templateId);

  if (templateLoading) return <main className="app-shell template-state-page"><section className="panel"><h2>กำลังโหลด Template</h2><p>กำลังอ่านรายการ Template จาก Google Drive...</p></section></main>;
  if (templateError || !driveTemplates.length) return <main className="app-shell template-state-page"><section className="panel"><h2>ไม่พบ Template</h2><p>{templateError || "ยังไม่มี Template ใน Google Drive"}</p><button className="primary-button" onClick={() => window.location.reload()}>ลองใหม่</button></section></main>;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark">RY</div>
        <div><p className="eyebrow">RAYONG TECHNICAL COLLEGE</p><h1>RYTC Photo Card</h1></div>
        <div className="online-pill"><span />{navigator.onLine ? "ออนไลน์" : "ออฟไลน์"}</div>
      </header>

      <nav className="stepper" aria-label="ขั้นตอนการสร้าง Photo Card">
        {[["01", "แบบ", 1], ["02", "รูปภาพ", 2], ["03", "บันทึก", 3], ["04", "แกลเลอรี่", 4]].map(([number, label, step]) => (
          <button key={step} className={activeStep === step ? "active" : ""} disabled={step !== 1 && step !== 4 && !selectedTemplate} onClick={() => setActiveStep(step)}><span>{number}</span><b>{label}</b></button>
        ))}
      </nav>

      <section className="workspace">
        <div className={"panel step-panel step-panel-1 " + (activeStep === 1 ? "active" : "")}>
          <div className="section-heading"><span className="step-number">01</span><div><h3>เลือก Template</h3><p>มี 8 แบบ แต่ละแบบใช้จำนวนรูปต่างกัน</p></div></div>
          <div className="template-grid actual-template-grid">
            {driveTemplates.map((item) => (
              <button key={item.id} className={"template-option " + (item.id === templateId ? "selected" : "")} onClick={() => chooseTemplate(item.id)}>
                <img src={item.asset} alt={item.name} /><strong>{item.name}<small>{item.slots.length} รูป</small></strong>
              </button>
            ))}
          </div>
          <div className="step-actions"><button className="primary-button" disabled={!selectedTemplate} onClick={() => setActiveStep(2)}>ต่อไป: เพิ่มรูปภาพ →</button></div>
        </div>

        {selectedTemplate && <div className={"panel step-panel step-panel-2 " + (activeStep === 2 ? "active" : "")}>
          <div className="section-heading"><span className="step-number">02</span><div><h3>เพิ่มรูปภาพ {selectedTemplate.slots.length} ช่อง</h3><p>เลือกช่อง แล้วถ่ายภาพหรือเลือกรูปจากเครื่อง</p></div></div>
          <div className="capture-mode-panel">
            <div className="capture-mode-buttons" role="group" aria-label="โหมดถ่ายภาพ">
              <button className={captureMode === "manual" ? "active" : ""} disabled={autoCaptureRunning} onClick={() => setCaptureMode("manual")}>ถ่ายทีละรูป</button>
              <button className={captureMode === "auto" ? "active" : ""} disabled={autoCaptureRunning} onClick={() => setCaptureMode("auto")}>ถ่ายอัตโนมัติ</button>
            </div>
            {captureMode === "auto" && <div className="auto-timing-settings" aria-label="ตั้งเวลาถ่ายอัตโนมัติ">
              <div className="countdown-stepper">
                <span>เตรียมก่อนภาพแรก</span>
                <div className="stepper-controls">
                  <button type="button" aria-label="ลดเวลาเตรียมก่อนภาพแรก" disabled={autoCaptureRunning || firstCaptureDelay <= MIN_AUTO_DELAY} onClick={() => setFirstCaptureDelay((value) => Math.max(MIN_AUTO_DELAY, value - 1))}>−</button>
                  <strong>{firstCaptureDelay} วินาที</strong>
                  <button type="button" aria-label="เพิ่มเวลาเตรียมก่อนภาพแรก" disabled={autoCaptureRunning || firstCaptureDelay >= MAX_AUTO_DELAY} onClick={() => setFirstCaptureDelay((value) => Math.min(MAX_AUTO_DELAY, value + 1))}>+</button>
                </div>
              </div>
              <div className="countdown-stepper">
                <span>ระหว่างแต่ละรูป</span>
                <div className="stepper-controls">
                  <button type="button" aria-label="ลดเวลาระหว่างแต่ละรูป" disabled={autoCaptureRunning || betweenCaptureDelay <= MIN_AUTO_DELAY} onClick={() => setBetweenCaptureDelay((value) => Math.max(MIN_AUTO_DELAY, value - 1))}>−</button>
                  <strong>{betweenCaptureDelay} วินาที</strong>
                  <button type="button" aria-label="เพิ่มเวลาระหว่างแต่ละรูป" disabled={autoCaptureRunning || betweenCaptureDelay >= MAX_AUTO_DELAY} onClick={() => setBetweenCaptureDelay((value) => Math.min(MAX_AUTO_DELAY, value + 1))}>+</button>
                </div>
              </div>
              <small>ปรับได้ {MIN_AUTO_DELAY}–{MAX_AUTO_DELAY} วินาที และจำค่าที่เลือกล่าสุด</small>
            </div>}
          </div>
          <div className="photo-slot-grid" style={{ gridTemplateColumns: "repeat(" + photos.length + ", minmax(0, 1fr))" }}>
            {photos.map((photo, index) => (
              <button key={index} disabled={autoCaptureRunning} className={"photo-slot " + (activePhotoSlot === index ? "active" : "")} onClick={() => setActiveSlot(index)}>
                {photo.dataUrl ? <img src={photo.dataUrl} alt={"รูปที่ " + (index + 1)} /> : <span>รูปที่ {index + 1}<small>ยังไม่มีรูป</small></span>}
              </button>
            ))}
          </div>
          <p className="slot-status">กำลังแก้ไขรูปที่ {activePhotoSlot + 1} จาก {selectedTemplate.slots.length} {photos[activePhotoSlot].dataUrl ? "· มีรูปแล้ว" : "· รอรูปภาพ"}</p>
          <div className={"camera-stage " + (photos[activePhotoSlot].dataUrl ? "has-image" : "")}>
            {photos[activePhotoSlot].dataUrl && !cameraOpen && <img className="camera-image-layer" src={photos[activePhotoSlot].dataUrl} alt={"รูปที่ " + (activePhotoSlot + 1)} style={{ transform: "scale(" + photos[activePhotoSlot].zoom + ")", filter: getFilterStyle(photos[activePhotoSlot].filterId, photos[activePhotoSlot].filterIntensity) }} />}
            {!photos[activePhotoSlot].dataUrl && !cameraOpen && <div className="empty-camera"><div className="camera-icon">⌾</div><strong>ยังไม่มีรูปช่องนี้</strong><span>ถ่ายด้วยกล้องหรือเลือกจากเครื่อง</span><button className="primary-button empty-camera-action" onClick={() => startCamera()}>ถ่ายด้วยกล้อง</button></div>}
            {cameraOpen && <video ref={videoRef} autoPlay playsInline muted className={facingMode === "user" ? "camera-mirror" : ""} />}
            {cameraOpen && countdown !== null && <div className="countdown-overlay"><strong>{countdown}</strong><span>รูปที่ {activePhotoSlot + 1} จาก {selectedTemplate.slots.length}</span></div>}
            {cameraOpen && captureFlash && <div className="capture-flash" />}
            {cameraOpen && <div className="camera-actions">
              <button className="camera-icon-button camera-switch-button" disabled={autoCaptureRunning} aria-label="สลับกล้อง" title="สลับกล้อง" onClick={() => { const next = facingMode === "environment" ? "user" : "environment"; setFacingMode(next); startCamera(next); }}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h9a4 4 0 0 1 3.7 2.5M17 17H8a4 4 0 0 1-3.7-2.5M18 5v4.5h-4.5M6 19v-4.5h4.5M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z"/></svg>
              </button>
              <button className="camera-icon-button camera-close-button" aria-label="ปิดกล้อง" title="ปิดกล้อง" onClick={() => { cancelAutoCapture(); stopCamera(); }}>×</button>
              {captureMode === "manual" && !autoCaptureRunning && <button className="camera-shutter" aria-label="ถ่ายภาพ" title="ถ่ายภาพ" onClick={capturePhoto}><span /></button>}
              {captureMode === "auto" && !autoCaptureRunning && <button className="camera-shutter" aria-label="เริ่มถ่ายอัตโนมัติ" title="เริ่มถ่ายอัตโนมัติ" onClick={startAutoCapture}><span /></button>}
              {captureMode === "auto" && autoCaptureRunning && <button className="camera-shutter camera-cancel-shutter" aria-label="ยกเลิกการถ่ายอัตโนมัติ" title="ยกเลิกการถ่ายอัตโนมัติ" onClick={() => cancelAutoCapture()}><span>×</span></button>}
            </div>}
          </div>
          <div className="control-row">
            {!cameraOpen && <button className="primary-button" onClick={() => startCamera()}>เปิดกล้อง</button>}
            <label className={"secondary-button " + (autoCaptureRunning ? "control-disabled" : "")}>เลือกภาพ<input type="file" disabled={autoCaptureRunning} accept="image/*" onChange={(event) => setImageFromFile(event.target.files[0])} /></label>
            {photos[activePhotoSlot].dataUrl && <button className="secondary-button" disabled={autoCaptureRunning} onClick={() => updateActivePhoto({ dataUrl: "", zoom: 1, filterId: "original", filterIntensity: 100 })}>ล้างช่อง</button>}
          </div>
          {photos[activePhotoSlot].dataUrl && <div className="zoom-control"><span>ซูม</span><input type="range" min="1" max="2.5" step=".05" value={photos[activePhotoSlot].zoom} onChange={(event) => updateActivePhoto({ zoom: Number(event.target.value) })} /><strong>{photos[activePhotoSlot].zoom.toFixed(1)}x</strong></div>}
          {photos[activePhotoSlot].dataUrl && <div className="filter-editor">
            <div className="filter-heading"><strong>แต่งภาพช่องที่ {activePhotoSlot + 1}</strong><span>{filters.find((item) => item.id === photos[activePhotoSlot].filterId)?.name}</span></div>
            <div className="filter-strip">
              {filters.map((item) => <button key={item.id} className={photos[activePhotoSlot].filterId === item.id ? "filter-chip active" : "filter-chip"} onClick={() => updateActivePhoto({ filterId: item.id })}><span className="filter-chip-preview" style={{ filter: getFilterStyle(item.id, photos[activePhotoSlot].filterIntensity) }}>{item.emoji}</span><small>{item.name}</small></button>)}
            </div>
            {photos[activePhotoSlot].filterId !== "original" && <div className="filter-intensity"><span>ความแรง</span><input type="range" min="0" max="100" value={photos[activePhotoSlot].filterIntensity} onChange={(event) => updateActivePhoto({ filterIntensity: Number(event.target.value) })} /><strong>{photos[activePhotoSlot].filterIntensity}%</strong></div>}
          </div>}
          <div className="step-actions"><button className="secondary-button" disabled={autoCaptureRunning} onClick={() => setActiveStep(1)}>← เปลี่ยน Template</button><button className="primary-button" disabled={autoCaptureRunning || photos.some((photo) => !photo.dataUrl)} onClick={() => setActiveStep(3)}>ต่อไป: ตรวจสอบ →</button></div>
        </div>}

        {selectedTemplate && <div className={"panel preview-panel step-panel step-panel-3 " + (activeStep === 3 ? "active" : "")}>
          <div className="section-heading"><span className="step-number">03</span><div><h3>ตรวจสอบ Photo Card</h3><p>รูปทั้ง {selectedTemplate.slots.length} ช่องจะถูกวางใน Template ที่เลือก</p></div></div>
          <div className="poster-preview">
            {previewSrc ? <img className="poster-rendered-preview" src={previewSrc} alt={"ตัวอย่าง " + selectedTemplate.name} /> : <div className="preview-placeholder">กรุณาใส่รูปให้ครบทั้ง {selectedTemplate.slots.length} ช่อง</div>}
          </div>
          <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="offscreen-canvas" />
          <button className="save-button" disabled={photos.some((photo) => !photo.dataUrl) || busy || isCurrentCompositionSaved} onClick={savePostcard}>{busy ? "กำลังบันทึก..." : isCurrentCompositionSaved ? "บันทึกแล้ว" : "บันทึกเป็น PNG"}</button>
          <p className="status-message">{status}</p>
          {lastUrl && <a className="drive-link" href={lastUrl} target="_blank" rel="noreferrer">เปิดรูปจาก Google Drive ↗</a>}
          {queueCount > 0 && <button className="queue-button" onClick={retryQueue}>มีไฟล์รออัปโหลด {queueCount} รายการ · ลองอีกครั้ง</button>}
        </div>}

        <button
          className="new-session-button"
          type="button"
          disabled={busy || autoCaptureRunning || (!templateId && !previewSrc && !photos.some((photo) => photo.dataUrl))}
          onClick={startNewSession}
        >
          เริ่มใหม่
        </button>

        <div className={"panel gallery-panel step-panel step-panel-4 " + (activeStep === 4 ? "active" : "")}>
          <div className="section-heading"><span className="step-number">04</span><div><h3>แกลเลอรี่</h3><p>รวม Photo Card ที่สร้างจากแอปนี้ในเครื่อง</p></div></div>
          {gallery.length ? <div className="gallery-grid">{gallery.map((item) => <button className="gallery-item" key={item.galleryId} onClick={() => setSelectedGalleryItem(item)}><img src={item.dataUrl} alt={item.filename} /><span className="gallery-item-meta"><strong>{item.filename}</strong><span>{new Date(item.createdAt).toLocaleString("th-TH")}</span></span></button>)}</div> : <div className="gallery-empty"><strong>ยังไม่มีรูปในแกลเลอรี่</strong><span>เมื่อบันทึก Photo Card รูปจะมาแสดงที่นี่อัตโนมัติ</span></div>}
        </div>
      </section>
      {selectedGalleryItem && <div className="gallery-modal" role="dialog" aria-modal="true" aria-label="ดูรูปภาพ" onClick={() => setSelectedGalleryItem(null)}>
        <div className="gallery-modal-card" onClick={(event) => event.stopPropagation()}>
          <button className="gallery-modal-close" aria-label="ปิด" onClick={() => setSelectedGalleryItem(null)}>×</button>
          <img src={selectedGalleryItem.dataUrl} alt={selectedGalleryItem.filename} />
          <div className="gallery-modal-actions">
            <button className="primary-button" onClick={() => shareGalleryItem(selectedGalleryItem)}>แชร์รูป</button>
            <a className="secondary-button" href={selectedGalleryItem.dataUrl} download={selectedGalleryItem.filename}>ดาวน์โหลด PNG</a>
          </div>
        </div>
      </div>}
      <footer>วิทยาลัยเทคนิคระยอง · RYTC Photo Card · ใช้งานได้ทุกอุปกรณ์ · {APP_VERSION}</footer>
    </main>
  );
}

export default App;
