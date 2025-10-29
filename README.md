# Vehicle Booking Application

A fleet management system for organizations to streamline vehicle booking. It features role-based access control, real-time vehicle status tracking, and a reporting dashboard.

## Key Features & Roles

- **Authentication**: Secure Google Sign-In.
- **Home Page**: View vehicle fleet (cars/motorcycles), check real-time availability (Available, Booked, Maintenance), and book via a timeline.
- **Activity Page**: Users can track their personal bookings (Requesting, Approved, Ongoing, History) and edit or cancel them.
- **Trip Management (Drivers/Approvers)**: Manage unassigned, approved, and ongoing trips. Drivers can start/end trips by logging mileage.
- **Admin Panel (Approvers)**: Approve/deny requests and manage master data for vehicles, drivers, and users.
- **Dashboard (Reporters/Approvers)**: View charts on utilization, workload, and distance. Filter data by date and export reports to Excel.

### User Roles
- **Attendee**: Submits and manages their own booking requests.
- **Driver**: Operates vehicles and manages trip lifecycles.
- **Reporter**: Views and exports system reports.
- **Approver**: Full admin rights, including request approvals and data management.

Built with Next.js, Firebase, ShadCN UI, and Tailwind CSS.