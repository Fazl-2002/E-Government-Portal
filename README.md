# E-Government Citizen Services Portal

A full-stack web application simulating a government services portal. Citizens can apply for services online, officers can review applications, and admins can manage the system and view reports.

## 🚀 Tech Stack

- **Backend:** Node.js, Express.js
- **Database:** SQLite
- **Templating Engine:** EJS
- **Styling:** Bootstrap 5
- **Authentication:** Express Sessions, bcrypt

## 📋 Features

- **Citizen Functionality:**
    - User Registration & Login
    - Service Application Dashboard
    - Application Status Tracking

- **Government Officer Functionality:**
    - Department-specific Request Dashboard
    - Application Review & Decision (Approve/Reject)

- **Administrator Functionality:**
    - System Overview with Statistics
    - User Management
    - Department & Service Management
    - Financial and Request Reports

## 🗄️ Database Schema

The database includes tables for `users`, `departments`, `services`, `requests`, `payments`, `documents`, and `notifications`.

## 🛠️ Installation & Setup

Follow these steps to run this project locally:

1.  **Prerequisites:** Ensure you have Node.js installed on your system.
2.  **Extract the project** to your desired location.
3.  **Install Dependencies:** Open a terminal in the project root folder and run:
    ```bash
    npm install
    ```
4.  **Database Setup:** Run the initialization script to create the database:
    ```bash
    node init-db.js
    ```
5.  **Run the Application:**
    ```bash
    npm run dev
    ```
6.  **Access the Application:** Open your browser and go to `http://localhost:3000`.

## 👥 Default Login Credentials

- **Admin:** Email: `admin@portal.gov` | Password: `admin123`
- **Officer:** Email: `officer@interior.gov` | Password: `officer123`
- **Citizen:** Register a new account from the homepage.

## 📂 Project Structure

```
citizen-portal/
├── models/
├── public/
├── routes/
├── views/
│   ├── admin/
│   ├── auth/
│   ├── citizen/
│   ├── officer/
│   ├── layout.ejs
│   └── index.ejs
├── citizen_portal.db
├── .gitignore
├── app.js
├── db.js
├── database-schema.sql
├── init-db.js
├── middleware.js
├── package.json
└── README.md
```