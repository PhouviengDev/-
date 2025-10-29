# Vehicle Booking Application

This application is a comprehensive vehicle booking and fleet management system designed for an organization. It allows employees to request vehicles for trips, administrators to manage the fleet and user roles, and drivers to handle their assigned journeys. The system provides real-time status updates, a reporting dashboard, and role-based access control to streamline the entire process.

## Core Concepts

### User Roles

The application uses a role-based access control system to manage permissions. Users are authenticated via Google Sign-In and assigned one or more of the following roles:

- **Attendee**: The standard user role. Attendees can view the vehicle fleet, check availability, and submit booking requests for themselves and other attendees. They can also view and manage their own booking history.

- **Driver**: This role is for users who operate the vehicles. Drivers can view trips assigned to them, accept unassigned trip requests, and manage the lifecycle of a trip (start, log arrivals, end). They have access to a dedicated "Trip Management" page to see their schedule.

- **Reporter**: A read-only role for management or analytics. Reporters have access to the main dashboard, which includes various charts and statistics on vehicle utilization, driver workload, and booking trends. They can filter data and export reports.

- **Approver (Admin)**: The highest-level role with full administrative privileges. Approvers can do everything other roles can, plus:
  - Approve or deny booking requests.
  - Manage the master data for vehicles, drivers, attendees, approvers, and reporters (CRUD operations).
  - Override vehicle statuses (e.g., set a vehicle to "Maintenance").
  - Access all pages, including the Admin Panel and Dashboard.

### Booking Workflow

1.  **Request**: An `Attendee` or `Approver` selects a vehicle and fills out a booking form (dates, times, destination, purpose). The booking is created with a **"Requesting"** status.
2.  **Approval**: An `Approver` reviews the pending request on the Admin page. They can approve it, which changes the status to **"Approved"** and assigns a driver if one wasn't specified.
3.  **Start Trip**: A `Driver` sees the approved trip on their "Trip Management" page. They start the journey by entering the vehicle's starting mileage, which changes the status to **"Ongoing"**.
4.  **End Trip**: Once the journey is complete, the `Driver` enters the ending mileage. The booking status changes to **"Completed"**, and the vehicle becomes available again.
5.  **Feedback**: The user who made the booking can provide a rating and feedback for the driver on completed trips.

---

## Key Features

- **Authentication**: Secure sign-in using Google accounts, with user roles managed in Firestore.

- **Home Page (Vehicle Fleet)**:
  - Displays all vehicles, separated into "Cars" and "Motorcycles" tabs.
  - Real-time status cards for each vehicle (Available, Booked, Maintenance, etc.).
  - Search and filter functionality to easily find vehicles.
  - A **Timeline View** showing daily vehicle availability by the hour.

- **Activity Page**:
  - Allows users to track their personal bookings across all stages: Requesting, Approved, Ongoing, and History.
  - Users can edit their own pending bookings or cancel them.

- **Trip Management Page (for Drivers & Approvers)**:
  - **Unassigned Trips**: A board showing booking requests that need a driver.
  - **Approved Trips**: A list of upcoming, confirmed trips.
  - **Ongoing Trips**: A view of all trips currently in progress.

- **Admin Panel (for Approvers)**:
  - **Request Approval**: A dedicated interface to approve or deny booking requests.
  - **Data Management**: Full CRUD (Create, Read, Update, Delete) interfaces for:
    - Vehicles (including setting status to "Maintenance").
    - Drivers
    - Attendees
    - Approvers
    - Reporters

- **Dashboard & Reporting (for Reporters & Approvers)**:
  - **Data Visualizations**: Includes charts and gauges for:
    - Vehicle & Driver Utilization Rates
    - Peak Usage Times
    - Workload by Vehicle (number of trips)
    - Workload by Driver (number of trips)
    - Total Distance by Vehicle
    - Total Distance by Driver
  - **Dynamic Filtering**: All reports can be filtered by custom date ranges (Today, Week, Month, Year).
  - **Excel Export**: All filtered report data can be exported into a single, multi-sheet Excel file.

---

## Technical Stack

- **Frontend**: Next.js (App Router), React, TypeScript
- **UI**: ShadCN UI, Tailwind CSS
- **State Management**: React Context API for global state (user, bookings, fleet data).
- **Backend & Database**: Firebase (Firestore for data, Firebase Authentication for users).
- **Charting**: Recharts
- **Form Management**: React Hook Form with Zod for validation.
