# StayNest – Floor and Room Configuration Specification

**Facility Location:** Bengaluru, Karnataka, India  
**Total Building Floors:** 4 Floors  
**Total Rooms:** 36 Rooms (9 Rooms per floor)  
**Total Beds:** 128 Beds (32 Beds per floor)  
**Document Classification:** Fixed Structural Property Inventory Baseline  

---

## 1. High-Level Inventory Summary

| Metric | Four-Sharing Category | Three-Sharing Category | Entire Property Total |
| :--- | :--- | :--- | :--- |
| **Rooms Per Floor** | 5 Rooms (Rooms 1 to 5) | 4 Rooms (Rooms 6 to 9) | **9 Rooms** |
| **Total Rooms (4 Floors)** | **20 Rooms** | **16 Rooms** | **36 Rooms** |
| **Beds Per Room** | 4 Beds (Beds A, B, C, D) | 3 Beds (Beds A, B, C) | — |
| **Beds Per Floor** | 20 Beds (5 × 4) | 12 Beds (4 × 3) | **32 Beds** |
| **Total Beds (4 Floors)** | **80 Beds** | **48 Beds** | **128 Beds** |
| **Default Monthly Rent** | **₹7,500 / member** | **₹8,000 / member** | — |
| **Monthly Revenue Per Room** | ₹30,000 / room | ₹24,000 / room | — |
| **Monthly Revenue Per Floor** | ₹1,50,000 (5 × ₹30,000) | ₹96,000 (4 × ₹24,000) | **₹2,46,000 / floor** |
| **Maximum Monthly Revenue** | **₹6,00,000** (80 × ₹7,500) | **₹3,84,000** (48 × ₹8,000) | **₹9,84,000 / month** |

---

## 2. Floor Layout & Room Distribution Pattern

Every floor strictly replicates the exact same 9-room architectural floor plan:

```
+--------------------------------------------------------------------------------------------------------+
|                                              CORRIDOR                                                  |
+-------------------+-------------------+-------------------+-------------------+------------------------+
| Room X01          | Room X02          | Room X03          | Room X04          | Room X05               |
| 4-Sharing         | 4-Sharing         | 4-Sharing         | 4-Sharing         | 4-Sharing              |
| 4 Beds: A,B,C,D   | 4 Beds: A,B,C,D   | 4 Beds: A,B,C,D   | 4 Beds: A,B,C,D   | 4 Beds: A,B,C,D        |
| ₹7,500 / bed      | ₹7,500 / bed      | ₹7,500 / bed      | ₹7,500 / bed      | ₹7,500 / bed           |
+-------------------+-------------------+-------------------+-------------------+------------------------+
| Room X06          | Room X07          | Room X08          | Room X09          |                        |
| 3-Sharing         | 3-Sharing         | 3-Sharing         | 3-Sharing         | STAIRCASE / LIFT       |
| 3 Beds: A,B,C     | 3 Beds: A,B,C     | 3 Beds: A,B,C     | 3 Beds: A,B,C     |                        |
| ₹8,000 / bed      | ₹8,000 / bed      | ₹8,000 / bed      | ₹8,000 / bed      |                        |
+-------------------+-------------------+-------------------+-------------------+------------------------+
(Where X denotes Floor Number: 1, 2, 3, or 4)
```

---

## 3. Exhaustive Inventory of All 36 Rooms & 128 Beds

### 3.1 Floor 1 (Rooms 101 to 109 · 32 Beds)

| Room Number | Sharing Category | Capacity | Bed Identifiers | Bed Codes in Database | Default Rent / Bed | Max Monthly Room Revenue |
| :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| **101** | 4-Sharing | 4 | A, B, C, D | `101-A`, `101-B`, `101-C`, `101-D` | ₹7,500 | ₹30,000 |
| **102** | 4-Sharing | 4 | A, B, C, D | `102-A`, `102-B`, `102-C`, `102-D` | ₹7,500 | ₹30,000 |
| **103** | 4-Sharing | 4 | A, B, C, D | `103-A`, `103-B`, `103-C`, `103-D` | ₹7,500 | ₹30,000 |
| **104** | 4-Sharing | 4 | A, B, C, D | `104-A`, `104-B`, `104-C`, `104-D` | ₹7,500 | ₹30,000 |
| **105** | 4-Sharing | 4 | A, B, C, D | `105-A`, `105-B`, `105-C`, `105-D` | ₹7,500 | ₹30,000 |
| **106** | 3-Sharing | 3 | A, B, C | `106-A`, `106-B`, `106-C` | ₹8,000 | ₹24,000 |
| **107** | 3-Sharing | 3 | A, B, C | `107-A`, `107-B`, `107-C` | ₹8,000 | ₹24,000 |
| **108** | 3-Sharing | 3 | A, B, C | `108-A`, `108-B`, `108-C` | ₹8,000 | ₹24,000 |
| **109** | 3-Sharing | 3 | A, B, C | `109-A`, `109-B`, `109-C` | ₹8,000 | ₹24,000 |
| **Floor 1 Subtotal** | **9 Rooms** | **32 Beds** | — | **32 Unique Bed Codes** | — | **₹2,46,000** |

---

### 3.2 Floor 2 (Rooms 201 to 209 · 32 Beds)

| Room Number | Sharing Category | Capacity | Bed Identifiers | Bed Codes in Database | Default Rent / Bed | Max Monthly Room Revenue |
| :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| **201** | 4-Sharing | 4 | A, B, C, D | `201-A`, `201-B`, `201-C`, `201-D` | ₹7,500 | ₹30,000 |
| **202** | 4-Sharing | 4 | A, B, C, D | `202-A`, `202-B`, `202-C`, `202-D` | ₹7,500 | ₹30,000 |
| **203** | 4-Sharing | 4 | A, B, C, D | `203-A`, `203-B`, `203-C`, `203-D` | ₹7,500 | ₹30,000 |
| **204** | 4-Sharing | 4 | A, B, C, D | `204-A`, `204-B`, `204-C`, `204-D` | ₹7,500 | ₹30,000 |
| **205** | 4-Sharing | 4 | A, B, C, D | `205-A`, `205-B`, `205-C`, `205-D` | ₹7,500 | ₹30,000 |
| **206** | 3-Sharing | 3 | A, B, C | `206-A`, `206-B`, `206-C` | ₹8,000 | ₹24,000 |
| **207** | 3-Sharing | 3 | A, B, C | `207-A`, `207-B`, `207-C` | ₹8,000 | ₹24,000 |
| **208** | 3-Sharing | 3 | A, B, C | `208-A`, `208-B`, `208-C` | ₹8,000 | ₹24,000 |
| **209** | 3-Sharing | 3 | A, B, C | `209-A`, `209-B`, `209-C` | ₹8,000 | ₹24,000 |
| **Floor 2 Subtotal** | **9 Rooms** | **32 Beds** | — | **32 Unique Bed Codes** | — | **₹2,46,000** |

---

### 3.3 Floor 3 (Rooms 301 to 309 · 32 Beds)

| Room Number | Sharing Category | Capacity | Bed Identifiers | Bed Codes in Database | Default Rent / Bed | Max Monthly Room Revenue |
| :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| **301** | 4-Sharing | 4 | A, B, C, D | `301-A`, `301-B`, `301-C`, `301-D` | ₹7,500 | ₹30,000 |
| **302** | 4-Sharing | 4 | A, B, C, D | `302-A`, `302-B`, `302-C`, `302-D` | ₹7,500 | ₹30,000 |
| **303** | 4-Sharing | 4 | A, B, C, D | `303-A`, `303-B`, `303-C`, `303-D` | ₹7,500 | ₹30,000 |
| **304** | 4-Sharing | 4 | A, B, C, D | `304-A`, `304-B`, `304-C`, `304-D` | ₹7,500 | ₹30,000 |
| **305** | 4-Sharing | 4 | A, B, C, D | `305-A`, `305-B`, `305-C`, `305-D` | ₹7,500 | ₹30,000 |
| **306** | 3-Sharing | 3 | A, B, C | `306-A`, `306-B`, `306-C` | ₹8,000 | ₹24,000 |
| **307** | 3-Sharing | 3 | A, B, C | `307-A`, `307-B`, `307-C` | ₹8,000 | ₹24,000 |
| **308** | 3-Sharing | 3 | A, B, C | `308-A`, `308-B`, `308-C` | ₹8,000 | ₹24,000 |
| **309** | 3-Sharing | 3 | A, B, C | `309-A`, `309-B`, `309-C` | ₹8,000 | ₹24,000 |
| **Floor 3 Subtotal** | **9 Rooms** | **32 Beds** | — | **32 Unique Bed Codes** | — | **₹2,46,000** |

---

### 3.4 Floor 4 (Rooms 401 to 409 · 32 Beds)

| Room Number | Sharing Category | Capacity | Bed Identifiers | Bed Codes in Database | Default Rent / Bed | Max Monthly Room Revenue |
| :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| **401** | 4-Sharing | 4 | A, B, C, D | `401-A`, `401-B`, `401-C`, `401-D` | ₹7,500 | ₹30,000 |
| **402** | 4-Sharing | 4 | A, B, C, D | `402-A`, `402-B`, `402-C`, `402-D` | ₹7,500 | ₹30,000 |
| **403** | 4-Sharing | 4 | A, B, C, D | `403-A`, `403-B`, `403-C`, `403-D` | ₹7,500 | ₹30,000 |
| **404** | 4-Sharing | 4 | A, B, C, D | `404-A`, `404-B`, `404-C`, `404-D` | ₹7,500 | ₹30,000 |
| **405** | 4-Sharing | 4 | A, B, C, D | `405-A`, `405-B`, `405-C`, `405-D` | ₹7,500 | ₹30,000 |
| **406** | 3-Sharing | 3 | A, B, C | `406-A`, `406-B`, `406-C` | ₹8,000 | ₹24,000 |
| **407** | 3-Sharing | 3 | A, B, C | `407-A`, `407-B`, `407-C` | ₹8,000 | ₹24,000 |
| **408** | 3-Sharing | 3 | A, B, C | `408-A`, `408-B`, `408-C` | ₹8,000 | ₹24,000 |
| **409** | 3-Sharing | 3 | A, B, C | `409-A`, `409-B`, `409-C` | ₹8,000 | ₹24,000 |
| **Floor 4 Subtotal** | **9 Rooms** | **32 Beds** | — | **32 Unique Bed Codes** | — | **₹2,46,000** |

---

## 4. Bed Code & Key Identifier Conventions

To prevent operational ambiguity:
* **Bed Number (`bed_number`):** Single character indicating bed within room (`A`, `B`, `C`, or `D`).
* **Bed Code (`bed_code`):** Globally unique composite string matching `<RoomNumber>-<BedLetter>`:
  * Room 101: `101-A`, `101-B`, `101-C`, `101-D`
  * Room 106: `106-A`, `106-B`, `106-C`
  * Room 409: `409-A`, `409-B`, `409-C`
* This guarantees that any physical asset tag affixed to a bed directly corresponds to its database record.
