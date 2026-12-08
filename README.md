# SwiftParcel Courier Booking & Tracking System

**Course / Exam:** ITUE301 Practical Examination — Set A  
**Author:** Mokshita Pandit  

## Overview

SwiftParcel is a full-stack Courier Booking & Tracking System built for the ITUE301 (Set A) practical examination. It enables customers to register, log in, book parcels from operational courier hubs, track shipment statuses, and cancel eligible bookings, while allowing courier agents to manage hub operational statuses and advance parcel delivery stages.

> **Note:** This repository is currently at the initial milestone. Implementation, setup instructions, API documentation, performance measurements, and testing details will be updated as development progresses.

## Planned Technology Stack

- **Frontend:** React.js + Vite, React Router, Context API, Fetch/Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB + Mongoose
- **Authentication:** JSON Web Tokens (JWT) + bcrypt
- **Caching:** `node-cache` (in-memory caching for hubs)
- **Asynchronous Processing:** Node.js `EventEmitter` (background booking notifications)

## Planned Major Features

1. **Authentication & Role-Based Access Control:** JWT authentication with `customer` and `agent` roles and protected routes.
2. **Parcel Booking & Live Charge Estimation:** Controlled booking form with real-time rupee charge calculation and server-side validation/calculation.
3. **My Parcels & Client-Side Filtering:** Customer parcel list with status badges, express tags, status filtering, and booking cancellation.
4. **Agent Panel (Lazy-Loaded):** Code-split agent interface for updating parcel delivery progression and hub operational status.
5. **Caching & Async Notifications:** In-memory caching for hub lookups (`X-Cache` HIT/MISS) with cache invalidation on updates, plus non-blocking `EventEmitter` notifications on parcel booking.

## Planned Project Structure

```text
adwf_ex/
├── frontend/          # React + Vite application
├── backend/           # Express REST API, Mongoose models, middleware, events
├── screenshots/       # Verification and report evidence
├── .env.example       # Sample environment variable templates
├── .gitignore
└── README.md
```
