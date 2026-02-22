# 💼 Internship & Placement Tracker

A modern, responsive web application to help students track and manage their internship and placement applications in one place — organized, visualized, and under control.

Built using **HTML, CSS, and Vanilla JavaScript**, this project provides CRUD functionality, interactive dashboards, dark mode, search & filters, and persistent storage using LocalStorage.

---

## 🚀 Features

### 📊 Dashboard

* Visual summary of applications
* Status-wise distribution (Applied, Interview, Selected, Rejected)
* Dynamic updates using Chart.js
* Real-time statistics

### 📝 Application Management (CRUD)

* ➕ Add new applications
* ✏️ Edit existing applications
* 🗑 Delete applications (with confirmation modal)
* 📅 Track applied date
* 🏷 Status selection (Applied / Interview / Selected / Rejected)

### 🔎 Search & Filters

* Live search functionality
* Filter by status
* Toggle between **Card View** and **Table View**

### 🌙 Dark Mode

* Fully functional theme toggle
* Preference saved in LocalStorage
* Smooth UI transitions

### 💾 Persistent Storage

* Uses **LocalStorage**
* Data remains saved after page refresh
* Includes demo seed data for first-time users

### 🎨 Modern UI

* Responsive layout
* Smooth animations
* Toast notifications
* Scroll-to-top button
* Keyboard shortcuts (e.g., `Esc`, `Ctrl/Cmd + K`)

---

## 🛠 Tech Stack

* **HTML5**
* **CSS3** (Custom properties, dark mode, animations)
* **Vanilla JavaScript (ES6+)**
* **Chart.js** (for dashboard visualization)
* **Font Awesome** (icons)
* **Google Fonts (Inter)**

---

## 📁 Project Structure

```
📦 internship-placement-tracker
 ┣ 📄 index.html     # Main HTML structure
 ┣ 📄 style.css      # Complete responsive styling
 ┣ 📄 script.js      # Application logic (CRUD, UI, storage)
 ┗ 📄 README.md      # Project documentation
```

---

## ⚙️ How to Run

1. Download or clone the repository.
2. Open the project folder.
3. Double-click `index.html`
   **OR**
   Open it with Live Server (recommended for development).

No additional setup or dependencies required.

---

## 🧠 Key Functional Modules

### 1️⃣ Form Validation

* Required fields validation
* Error highlighting
* Inline error messages

### 2️⃣ CRUD Operations

* Add/Edit via modal
* Delete with confirmation
* Dynamic re-rendering

### 3️⃣ Dashboard Updates

* Recalculates statistics after every change
* Updates charts dynamically

### 4️⃣ UI Utilities

* Toast notifications
* Dark mode toggle
* Scroll-to-top button
* Keyboard shortcuts
* HTML escaping for XSS protection

---

## 🎯 Status Types

| Status    | Description                    |
| --------- | ------------------------------ |
| Applied   | Application submitted          |
| Interview | Interview scheduled or ongoing |
| Selected  | Offer received                 |
| Rejected  | Application rejected           |



## 👨‍💻 Author

Created as a modern frontend project to demonstrate:

* DOM manipulation
* State management using LocalStorage
* Responsive UI design
* Clean, structured JavaScript architecture

