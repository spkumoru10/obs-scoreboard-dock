# OBS Tournament Manager Dock & Sport Scoreboard

ระบบควบคุมสกอร์บอร์ดกีฬาและจัดการทัวร์นาเมนต์สำหรับ **OBS Studio** (ออกแบบตามแนวทาง Tournament Manager Dock / Custom Browser Dock) ใช้งานได้ทันทีบน Windows **โดยไม่ต้องติดตั้ง Node.js หรือ Python เพิ่มเติม**

## ไฟล์ภายในโปรเจกต์
- `start-scoreboard.bat` / `server.ps1` — Local Server บน Windows PowerShell (`http://localhost:8765`) สำหรับซิงก์ข้อมูลระหว่าง OBS Dock และ Browser Source แบบเรียลไทม์ + บันทึกข้อมูลลง `data/state.json`
- `dock.html` (`dock.css`) — หน้าต่างควบคุม (**OBS Custom Browser Dock**)
- `overlay.html` (`overlay.css`) — หน้าแสดงผลสกอร์บอร์ดพื้นหลังโปร่งใส (**OBS Browser Source 1920x1080**)
- `shared.js` — ระบบจัดการ State, นาฬิกาแข่งขัน, และ Dual Sync (HTTP + BroadcastChannel)

---

## วิธีติดตั้งและใช้งานกับ OBS Studio (ทำตามทีละขั้น)

### ขั้นที่ 1: เปิด Local Server
ดับเบิลคลิกไฟล์ **`start-scoreboard.bat`** (เปิดค้างไว้ขณะไลฟ์สด)

### ขั้นที่ 2: ฝังหน้าต่างควบคุมเข้า OBS (Custom Browser Dock)
1. เปิด **OBS Studio**
2. ไปที่เมนูด้านบน: **Docks** → **Custom Browser Docks...**
3. ตั้งชื่อ Dock เช่น `Scoreboard Control`
4. ช่อง URL ใส่:
   ```
   http://localhost:8765/dock.html
   ```
5. กด **Apply** แล้วลากหน้าต่าง Dock ไปวางไว้ด้านข้าง/ด้านล่างของ OBS ตามถนัด

### ขั้นที่ 3: เพิ่มภาพสกอร์บอร์ดลงฉากไลฟ์ (Browser Source)
1. ใน OBS Studio ที่ช่อง **Sources** กด **`+`** → เลือก **Browser**
2. ตั้งชื่อ เช่น `Scoreboard Overlay`
3. ช่อง URL ใส่:
   ```
   http://localhost:8765/overlay.html
   ```
4. ตั้งค่า **Width = `1920`**, **Height = `1080`**
5. กด **OK** (พื้นหลังจะโปร่งใสอัตโนมัติ พร้อมใช้งานทันที)

---

## ฟีเจอร์หลัก
1. **คุมเกม (Match Control)**
   - รองรับหลายชนิดกีฬา: **ฟุตบอล, ฟุตซอล, บาสเกตบอล 3x3, บาสเกตบอล 5v5, วอลเลย์บอล**
   - เพิ่ม/ลดคะแนน, นับฟาวล์, ใบเหลือง/ใบแดง, เซต, สลับฝั่งทีม (`⇄`), รีเซ็ตแมตช์
   - นาฬิกาแข่งขัน (นับขึ้น/นับถอยหลัง, ตั้งเวลาเอง, ทดเวลาบาดเจ็บ `+1'`, กด `Spacebar` เพื่อเริ่ม/หยุดเวลา) + **Shot Clock 12s/14s/24s** สำหรับบาสเกตบอล
   - ยิงเอฟเฟกต์หน้าไลฟ์: **GOAL / SCORE FX**, **ใบเหลือง / ใบแดง**, **Lower Third**, และ **การ์ดเต็มจอ** (Matchup, Starting Lineup, HT/FT Summary, Schedule)
2. **จัดการทัวร์นาเมนต์ (Tournament Manager)**
   - สร้างคิวการแข่งขัน (Fixtures) และกด **โหลดลงสนาม** เพื่อเปลี่ยนคู่แข่งทันทีใน 1 คลิก
   - ปุ่ม **บันทึกผล & ไปคู่ถัดไป** สำหรับงานแข่งที่มีหลายคู่ต่อเนื่อง
3. **ทีมและนักเตะ (Teams & Roster)**
   - เพิ่ม/แก้ไขทีม สีประจำทีม อัปโหลดโลโก้ (บีบอัดเก็บในระบบอัตโนมัติ) และรายชื่อนักเตะสำหรับเลือกตอนยิง GOAL FX หรือแสดง Lineup
4. **ธีม & ตั้งค่า (Design & Backup)**
   - เลือกธีม 4 แบบ (`Broadcast Pro`, `Esports / Neon`, `Minimal Pill`, `Basketball 3x3`), ย้ายตำแหน่ง, ปรับ Scale/Offset และ Export/Import ไฟล์ `.json` สำรองข้อมูลทัวร์นาเมนต์
