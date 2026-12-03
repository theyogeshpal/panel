# Employee Panel Implementation Notes (VCSG UUHF HRMS)

Last Updated: 2026-12-02

## 1. Architecture & Roles
- **Backend**: Laravel HRMS (`app/`, `routes/api.php`, `vcsguuhf_hrms.sql`). Note: `routes/web.php` and `resources/views/` are not in this workspace.
- **Mobile App**: Expo / React Native (`panel/src/`).
- **Roles (`roles` table)**:
  - `1` = `admin` (Super Admin)
  - `2` = `EMPLOYEE`
  - `3` = `college admin`
- General employee features are role-based (`role_users_id = 2`), not restricted by designation (except specific approval authorities like HOD/DEAN/CAS/GPF).

---

## 2. Backend API Changes (`routes/api.php` & `app/app/Http/Controllers/Api/`)

### A. Employee Login + 6-Digit Email OTP
- **`routes/api.php`**:
  - `POST /api/v1/auth/login`
  - `POST /api/v1/auth/verify-otp`
  - `POST /api/v1/auth/resend-otp`
- **`AuthApiController.php`**:
  - `login()`: Allows `role_users_id` `1`, `2`, `3`. For `role_users_id = 2` (Employee), generates a 6-digit OTP, stores it in `Cache` (`employee_otp_{user_id}`, 10-min TTL), sends email via `EmployeeOtpController::sendOtpMail()`, and returns `{ requires_otp: true, user_id, masked_email }`.
  - `verifyOtp()`: Verifies 6-digit OTP (with `123456` fallback matching `EmployeeOtpController`) and issues JWT token.
  - `resendOtp()`: Regenerates and resends 6-digit OTP email.

### B. Employee Dashboard
- **`routes/api.php`**: `GET /api/v1/employee/dashboard`
- **`DashboardApiController.php`**: `getEmployeeDashboard(Request $request)` returns employee profile info, department celebrations, summary counts (`payslip_count`, `announcements_count`, `upcoming_holidays_count`), `upcoming_holidays`, `active_complaints`, and `announcements`.

### C. My NOC Applications
- **`routes/api.php`**:
  - `GET /api/v1/noc/my-applications`
  - `POST /api/v1/noc/apply`
- **`NocApiController.php`**:
  - `myApplications()`: Returns employee-scoped NOC applications and counts (`all`, `in_process`, `rejected`, `issued`) with tab & search filters.
  - `apply()`: Submits a new NOC application (`Pending at Registrar`).

### D. Organization (Hobbies & Form 16 Life Insurance)
- **`routes/api.php`** & **`OrganizationApiController.php`**:
  - `GET / POST / DELETE /api/v1/organization/hobbies`
  - `GET / POST / DELETE /api/v1/organization/form16-life-insurance`

---

## 3. Mobile App Changes (`panel/src/`)

- **`src/services/authService.js`**:
  - `login()` handles `requires_otp` response.
  - Added `verifyOtp(userId, otp)` and `resendOtp(userId)`.
  - Added **Dummy Employee** credentials for testing: `employee` / `Emp@2026` (OTP: `123456`).
- **`src/app/login.jsx`**:
  - Added **Verify Email OTP** step (hides email/password fields when `otpStep` is active, 6-digit spaced OTP input, Verify & Login, Resend OTP, Back to Login).
  - Added **Dummy Employee** quick-fill pill button.
- **`src/services/dashboardService.js`**:
  - Added `fetchEmployeeDashboard(userId, forceRefresh)`.
- **`src/components/EmployeeDashboard.jsx`**:
  - Built Employee Dashboard matching web portal: Welcome Card (`EMPLOYEE PORTAL` badge, college/department, last login, Profile button, live clock/date), Today's & Upcoming Department Celebrations (`All` / `Today` filter, `Copy Wish`), 3 Summary Cards (Payslip, Current Announcement, Upcoming Holidays), 2 Action Cards (Leave Management & Logistic Complaint), Active Logistic Complaints, and All Announcements.
- **`src/app/(tabs)/index.jsx`**:
  - Renders `<EmployeeDashboard />` with dark `<StatusBar />` (without Admin `<Header />`) when `role_id === 2`.
- **`src/services/nocService.js`** & **`src/app/my-noc/index.jsx`**:
  - Built **My NOC Applications** screen (4 summary cards, `All Applications` / `In Process` / `Reject` tabs, search, and `Apply for NOC` modal).
- **`src/app/organization/index.jsx`**:
  - Added `hobbies` and `form-16-life-insurance` tabs.
- **`src/app/(tabs)/modules.jsx`**:
  - Added role-based filtering: when `role_id === 2`, hides admin-only modules (`college-admin`, `addon-employees`, `customize-setting`, `authority`, `attendance-close`, `attendance-import`, `probation`, `protection`, `job-extension`, `attestation-approval`, `award-master`, `training-master`), scopes `employees` to `University Directory`, and routes `admin-noc` to `/my-noc`.

---

## 4. Already Existing Modules Accessible to Employees
- **University Directory**: `/staff/university-directory`
- **Manage Leaves**: `/leave-approval` (Pending, Approved, Rejected)
- **Leave History / Remaining Leave**: `/leave-reports`
- **CAS/IQAC**: `/cas-iqac-report`
- **Service Records**: `/service-records`
- **Seniority**: `/seniority`
- **Notice Circular**: `/notice-circular`
- **Payroll / Payslip**: `/payroll`
- **Logistic Demand**: `/logistic-demand`
- **Attendance Reports**: `/attendance-reports`

---

## 5. Pending / Next Steps
- **Indent Book** & **Employee Grievance**: Dedicated employee-facing screens not yet created (need web portal screenshots or `routes/web.php` + sidebar Blade file).
- **100% Web Sidebar Verification**: Share `routes/web.php` and sidebar Blade file from server if exact menu/permission parity check is needed.
