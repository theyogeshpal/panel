# UUHF HRMS - Official Design System & UI Color Theme Guidelines

> **Golden Rule**: App ke har ek module, page, modal aur table ka color palette, typography aur element styling bilkul web portal (`hrms.vcsguuhf.ac.in`) ke **exact match** hona chahiye. Kabhi bhi generic ya random colors use nahi karne hain.

---

## 📱 0. Mobile Status Bar & Top Navigation Header (Critical Visibility Rule)

> **Important**: Mobile screen ke top par device ka time/clock, battery aur status bar icons white hote hain (`StatusBar style="light"`). Agar screen ka top header white ya light grey hoga toh time invisible ho jayega.
> Isliye poore app me hamesha:
> 1. `SafeAreaView`: `backgroundColor: '#0F172A'`
> 2. `StatusBar`: `style="light"` with `backgroundColor="#0F172A"`
> 3. `topHeader / navBar`: `backgroundColor: '#0F172A'`, border `#1E293B`, Title: `#FFFFFF`, Subtitle: `#94A3B8`, Back button: `#1E293B` with `#FFFFFF` icon.
> 4. Content Area (`ScrollView` / Card area): `backgroundColor: '#F8FAFC'` (portal content area).

---

## 🎨 1. Core Color Palette (Web Portal Standards)

| Role / Element | Exact Hex Code | Usage & Placement |
|---|---|---|
| **App Background** | `#F8FAFC` (Slate 50) | Main screen background for clean enterprise look. |
| **Card / Box Background** | `#FFFFFF` | Form cards, table wrappers, modal bodies. |
| **Card Border** | `#E2E8F0` (1px solid) | Outer borders of cards, dividers. |
| **Primary Purple Gradient / Banner** | `#6366F1` to `#7C3AED` | Header banners of modules (e.g. `Filter Seniority`, `Add Attendance`, `Notice Circular`, `Generate Payslip`). |
| **Dropdown Selectors (Vibrant Purple)**| `#7C3AED` | Form select dropdown pills (e.g. `Select College...`, `Select Employee...`, `records per page` pill). Text: `#FFFFFF`, Chevron: `#FFFFFF`. |
| **Table Header Purple** | `#6366F1` | Data table header backgrounds across all modules. Column title text: `#FFFFFF`, Font Size: `11px - 12px`, Bold. |
| **Section Info Header (Deep Blue / Navy)**| `#1E3A8A` or `#2563EB` | Secondary info headers (e.g. `Payslip Info`, `Seniority Info`, `Attendance Close`). |
| **Primary Action Button (Purple)** | `#6366F1` | Primary action buttons (`Search`, `Get`, `+ Add New`, `Save`, `Mark as Checked`). Text: `#FFFFFF`. |
| **Success / Action Green** | `#10B981` | Positive action buttons (`GENERATE SALARY`, `Mark as Checked`, `Download Sample`, `Export to Excel`). |
| **Danger / Delete Red** | `#EF4444` | Delete action, PDF pill button, cancel badges. |
| **Info / Sky Blue** | `#0284C7` | Print action button, View file link/pill (`#E0F2FE` background with `#0284C7` text). |
| **Table Row Zebra Striping** | `#FAFAFE` (Even) & `#FFFFFF` (Odd) | Alternate table row background for readability. |
| **Table Divider Border** | `#F1F5F9` or `#E2E8F0` | Row separator borders. |

---

## 📝 2. Typography & Text Colors

- **Primary Heading (Banner Title)**: `15px - 16px`, Bold `700`, Color: `#FFFFFF`.
- **Secondary Subtitle (Banner Subtitle)**: `11px - 12px`, Color: `rgba(255, 255, 255, 0.85)`.
- **Form Field Label**: `12px - 13px`, Font Weight `600`, Color: `#1E293B` (Slate 800).
- **Table Cell Primary (Names, S.No)**: `12px - 13px`, Font Weight `700`, Color: `#1E293B`.
- **Table Cell Secondary (Dates, Depts)**: `11px - 12px`, Font Weight `400` / `500`, Color: `#334155`.
- **Placeholder Text**: Color: `#94A3B8`.

---

## 🔘 3. Export Action Pills & Controls (Table Top-Right)

Whenever an enterprise data table is rendered, the standard action group must follow:
1. **Show entries / records per page**:
   - Purple pill (`#7C3AED`) with number (e.g. `10`) + white down chevron.
   - Text beside pill: `records per page` (Color: `#334155`).
2. **Search Input**:
   - Input pill with rounded border (`borderWidth: 1`, `borderColor: '#CBD5E1'`, `borderRadius: 16`, `paddingHorizontal: 12`, `height: 32`).
3. **Circular Action Icons or Action Pills (Only 3 Action Buttons)**:
   - 🔴 **PDF**: `#EF4444`
   - 🟢 **CSV**: `#10B981`
   - 🔵 **Print**: `#0284C7`
   - 🚫 **NEVER RENDER EYE / COLUMN VISIBILITY BUTTON**: Web portal par jo 4th button (eye icon / "Column visibility") hota hai table columns ko hide/show karne ke liye, **usko app ke kisi bhi page par bilkul nahi render karna hai**. Mobile app Card View use karta hai jahan table column toggling ki koi zaroorat nahi hoti.

---

## 📌 4. Attendance Module Specific Requirements

1. **Add/Update Attendances (`timesheet/update_attendances`)**:
   - Top Card: Searchable dropdowns for `College/Institute/University` and `Employee` in `#7C3AED`.
   - Banner: Purple banner `Add Attendance` with clock icon + `+ Add New` button.
   - Section: `Update Attendance` with Start Date & End Date pickers and `#6366F1` `Get` button.
   - Table: Columns `DATE`, `IN TIME`, `OUT TIME`, `ACTION` (`Edit`, `Delete`).
2. **Attendance Close (`timesheet/attendance-close`)**:
   - Filters: `Institute/College/University`, `Employee`, `Select Month` (e.g. `November-2026`), `#6366F1` `Search` button.
   - Action: Top and Bottom `Mark as Checked` button in `#10B981` (Green) with `(0 selected)` badge.
   - Table: `S.NO`, Checkbox (Select All + Row Checkboxes), `EMPLOYEE NAME`, `MONTH`, `IS CHECKED` (Yes/No badge).
3. **Import EXCEL/CSV file (Manual) (`timesheet/attendances/page/import`)**:
   - Banner: Purple banner `Import EXCEL/CSV file (Manual)` with cloud upload icon.
   - Lavender pill button: `Download Sample File`.
   - Instructions in light gray with exact portal bullet points.
   - File picker container + orange text: `Please select excel/csv file (allowed file size 2MB)`.
   - Purple `Save` button (`#6366F1`).

---

## 🧾 5. Payroll - Payslip Certificate Standards (`payroll/payslip/id/:id`)

- **History Table Eye Button**: Light cyan pill (`#CCFBF1`, border `#99F6E4`) with teal eye icon (`#0D9488`).
- **Print Payslip Button**: Deep Royal Blue `#1E40AF` with white bold text and print icon.
- **University Header Banner**: Deep Royal Blue `#1E40AF` with university circular crest logo and uppercase university name/location.
- **Metadata Bar**: S.No/Payslip number and Date.
- **3-Column Employee Grid**: Clean key-value pairs (Name, Pay Scale, Designation, College, Dept, Working Days, Aadhar, NPS, PAN, Bank Name, A/C No, Employee Type).
- **Sub-banner**: Deep Blue `#1E40AF` (`Last Pay Certificate / PAY SLIP FOR THE MONTH OF: <Month Year>`).
- **Payments & Deductions Tables**: Lavender header (`#EDE9FE` / `#4338CA`), row-by-row breakdown, Gross Pay and Total Deduction footers in `#1E40AF` with white bold text.
- **Net Pay Banner**: `#1E40AF` with Net Pay amount and words (e.g. `₹ One Lakh Thirty Two Thousand Five Hundred Forty Rupees only`).
- **Signatures Row**: `Asstt. Estt. Section` on left, `Account Officer` / College on right.

---

## 📦 6. Logistic Demand & Status Standards (`tickets` & `logistic_demand_status/:id/all-status`)

1. **Logistic Demand List (`/logistic-demand`)**:
   - **Top Card Header**: Purple gradient `#6366F1` with receipt icon, title "Logistic Demand", subtitle "Manage and view details for Logistic Demand".
   - **Add Button**: Vibrant Green `#10B981` (`+ Add Logistic Demand`) with white text and plus icon.
   - **Table Controls**: 10 records per page (`#7C3AED` pill), search input, circular actions (PDF `#EF4444`, CSV `#10B981`, Print `#0284C7`, ).
   - **Table Header**: `#6366F1` purple with white bold text (`#`, `EMPLOYEE`, `COLLEGE/INSTITUTE/UNIVERSITY`, `SUBJECT`, `PRIORITY`, `COMPLAINT`, `STATUS`, `DATE`, `LOGISTIC DEMAND ATTACHMENTS`, `ACTION`).
   - **Row Actions**:
     - 👁️ **View Button**: Light teal background `#ECFDF5`, border `#10B981`, icon color `#10B981` -> Opens Logistic Demand Status (`/logistic-demand/status/:id`).
     - ✏️ **Edit Button**: Light blue `#EFF6FF`, border `#3B82F6`, icon `#3B82F6`.
     - 🗑️ **Delete Button**: Light red `#FEF2F2`, border `#EF4444`, icon `#EF4444`.
   - **Status Badges**:
     - `Open`: Background `#DCFCE7`, Text `#15803D`.
     - `Closed`: Background `#FEE2E2`, Text `#DC2626`.
     - `Pending`: Background `#FEF3C7`, Text `#D97706`.
   - **Add Ticket Modal**: Purple header `#6366F1`, purple dropdowns `#7C3AED` (Priority, Complaint), file chooser in `#F1F5F9`, `Add` button `#6366F1`.

2. **Logistic Demand Status Detail (`/logistic-demand/status/:id`)**:
   - Corresponds to portal URL `hrms.vcsguuhf.ac.in/logistic_demand_status/{id}/all-status`.
   - **Section 1**: `Basic Logistic Demand Information` (Navy header `#1E3A8A`, Left label column in Purple `#6366F1` with white text, Right value column in `#FFFFFF` with `#1E293B` text).
   - **Section 2**: `Logistic Demand Status` (Navy header `#1E3A8A`, Left label `#6366F1`, Right status badge).
   - **Section 3**: `Logistic Auth. (1st) Approval Status` (Navy header `#1E3A8A`, Left label `#6366F1`, Right approval status pill & forwarded info).
   - **Section 4**: `Logistic Auth. (2nd) Approval Status` (Navy header `#1E3A8A`, Left label `#6366F1`, Right approval status pill & remarks).
   - **Print Action**: Top bar print button (`#6366F1`) generates official styled PDF report.

---

## 📊 7. Attendance Reports Standards (`attendance_report/*`)

1. **Daily Attendances (`attendance_report/attendances`)**:
   - **Banner**: Deep Blue banner `#1E3A8A` with bold white title "Daily Attendances".
   - **Filter Box**: Label `Select Date`, Date input with calendar icon, Purple search button `#6366F1`.
   - **Controls**: `10 records per page` pill in `#7C3AED`, search input, circular action icons (PDF `#EF4444`, CSV `#10B981`, Print `#0284C7`, ).
   - **Table Header**: `#6366F1` with white bold text (`EMPLOYEE`, `COLLEGE/INSTITUTE/UNIVERSITY`, `DATE`, `STATUS`, `CLOCK IN`, `CLOCK OUT`, `EARLY IN`, `LATE IN`, `EARLY LEAVING`).

2. **Date Wise Attendance (`attendance_report/date_wise_attendances`)**:
   - **Banner**: Purple banner `#6366F1` with clock icon, title "Date Wise Attendance", subtitle "Manage and view details for Date Wise Attendance".
   - **Form Fields**: Purple dropdowns in `#7C3AED` (`Institute/College/University *`, `Department *`, `Employee *`), start date, end date, and `#6366F1` `Search` button.
   - **Table Columns**: `S.NO`, `EMPLOYEE`, `COLLEGE/INSTITUTE/UNIVERSITY`, `DATE`, `STATUS`, `CLOCK IN`, `CLOCK OUT`, `EARLY IN`, `LATE IN`, `EARLY LEAVING`, `LATE LEAVING`.
   - **Empty State**: `No data available in table`.

3. **Monthly Attendance Info (`attendance_report/monthly_attendances`)**:
   - **Banner**: Purple `#6366F1` with clock icon, title "Monthly Attendance Info", subtitle "Manage and view details for Monthly Attendance Info".
   - **Filter Box**: Deep Blue bar `#1E3A8A` showing month name (e.g. `November-2026`), month picker, purple dropdowns for College and Employee, `#6366F1` `Get` button, `#EDE9FE` `Leave Symbols & Full Form` button.
   - **Leave Symbols Guide (Legend Pills)**:
     - `SV : Summer Vacation` (`#EA580C`)
     - `WV : Winter Vacation` (`#0891B2`)
     - `HL : Holiday Leave` (`#7C3AED`)
     - `SL : Special Leave` (`#DB2777`)
     - `PH : Public Holiday` (`#059669`)
     - `DL : Duty Leave` (`#2563EB`)
     - `WO : Week Off` (`#1D4ED8`)
     - `CO : Compensatory Off` (`#D97706`)
     - `H : Holiday` (`#F59E0B`)
     - `CL : Casual Leave` (`#0284C7`)
     - `EL : Earned Leave` (`#10B981`)
     - `ML : Medical Leave` (`#DC2626`)
     - Purple action button: `View Full Form Table` (opens full modal descriptions).
   - **Monthly Attendance Grid**: Calendar icon header, search box, green `Excel` button (`#10B981`), blue `Print` button (`#0284C7`), 1-to-30 day register matrix.

---

## 🏛️ 8. Establishment Reports Standards (`establishment_report/*`)

1. **Award Report (`establishment_report/award`)**:
   - **Banner**: Purple gradient banner `#6366F1` with white bold title "Award Report".
   - **Filter Inputs**:
     - `College/Institute/University *`: Purple dropdown `#7C3AED` with "Select College/Institute/University...".
     - `Date of Award`: Date picker input "Select Date" with calendar icon `#6366F1`.
     - `Search` Button: Purple button `#6366F1` with search icon.
   - **Controls**: `10 records per page` pill (`#7C3AED`), search input, circular action icons (PDF `#EF4444`, CSV `#10B981`, Print `#0284C7`, ).
   - **Table Header**: `#6366F1` with white bold text (`S.NO`, `AWARD CATEGORY`, `NAME`, `COLLEGE/INSTITUTE/UNIVERSITY`, `DEPARTMENT`, `DESIGNATION`, `NAME OF THE AWARD`, `AWARDING BODY/ORGANIZATION`).

2. **Filter Employee ACP/MACP (`establishment_report/employees/acp-ampcp-details/report`)**:
   - **Top Card Banner**: Purple gradient banner `#6366F1` with white bold title "Filter Employee ACP/MACP".
   - **Filter Inputs**:
     - `College/Institute/University`: Purple dropdown `#7C3AED` with "--- Select ---".
     - `Department`: Purple dropdown `#7C3AED` with "--- Select ---".
     - `Employees`: Purple dropdown `#7C3AED` with "--- Select ---".
     - `Search` Button: Purple button `#6366F1` with search icon.
   - **Second Card Banner**: Deep Blue banner `#1E3A8A` with white bold title "Employee ACP/MACP Info".
   - **Table Controls**: 10 records per page, search input, 3 circular action icons (PDF, CSV, Print).
   - **Table Header**: `#6366F1` with white bold text (`S.NO`, `NAME`, `COLLEGE/INSTITUTE/UNIVERSITY`, `DEPARTMENT`, `DESIGNATION`, `APPLICATION FORM`, `ESTABLISHMENT DEPARTMENT CERTIFICATE`).
   - **Document Pills**: Application Form and Department Certificate interactive view buttons.

3. **Category Wise Employees (`establishment_report/category`)**:
   - **Filter Card**: Purple banner `#6366F1` ("Filter Category Wise Employees"), College dropdown `#7C3AED` (default "All"), Category dropdown (General, OBC, SC, ST, EWS), purple Search button.
   - **Results Card**: Deep Blue banner `#1E3A8A` ("Category Wise Employees Info"), 10 records per page, search, 3 action buttons: PDF (`#EF4444`), CSV (`#10B981`), Print (`#0284C7`) (NO EYE BUTTON).
   - **Card View**: Username, Name, Category badge, College, Department, Designation, Email, and Category File download/view button.

4. **Employee Wise Report (`establishment_report/employee-wise`)**:
   - **Filter Card**: Purple banner `#6366F1`, Select Colleges, Employee Category, Nature of Employment, Date range pickers.
   - **Results Card**: Deep Blue banner `#1E3A8A`, 3 action buttons (PDF, CSV, Print).
   - **Card View**: Employee Name, Staff ID, Gender badge, College, Department, Working Days chip, Total Leaves chip.

5. **Employee Details Report (`establishment_report/employee-details`)**:
   - **Filter Card**: Purple banner `#6366F1`, College, Department, Designation, Search & Reset buttons.
   - **Results Card**: Deep Blue banner `#1E3A8A`, controls, 3 action buttons (PDF, CSV, Print).
   - **Card View**: Avatar circle, Name, Staff ID, Father/Husband Name, College, Dept, Designation, Cadre, DOB, Joining Date, Contact, Email, Aadhar, PAN, Active status.

6. **Employee HOD Report (`establishment_report/employee-hod`)**:
   - **Top Banner**: Purple `#6366F1` with hierarchy sitemap icon, "Employee HOD Report".
   - **Filter Card**: College, Department, Employee, Search & Refresh buttons.
   - **Action Bar**: Copy (`#4F46E5`), CSV (`#10B981`), PDF (`#EF4444`), Print (`#0284C7`) (NO EYE BUTTON).
   - **Card View**: Staff ID, Employee Name, Designation, Dept, HOD Status:
     - Unassigned: Red pill `Not Assigned`.
     - Assigned: Green badge with HOD Name, HOD tag, phone, and email.

7. **Bank Details Report (`establishment_report/bank-details`)**:
   - **Top Banner**: Purple `#6366F1` with card icon, "Bank Details Report", right pill "Filter Bank Details".
   - **Filter Card**: College, Department, Employee, Filter button.
   - **Action Bar**: 3 action buttons (PDF, CSV, Print - NO COLUMNS / EYE BUTTON).
   - **Card View**: Employee Avatar, Name, Staff ID, Phone, College & Dept, Account Holder, Bank Name pill (e.g. SBI), Account Number (with copy button), IFSC Code (with copy button), Branch Details.


8. **Nominee Details Report (`establishment_report/nominee-details`)**:
   - **Top Banner**: Purple `#6366F1` with ID card icon, "Nominee Details Report", right pill "Filter Selection".
   - **4-Step Stepper**: 1. College, 2. Department, 3. Designation, 4. Employee.
   - **Content**:
     - No employee selected: Large centered ID card icon `#CBD5E1`, "No Employee Selected" friendly state.
     - Employee selected: Nominee Cards with Nominee Name, Relationship badge, Share % pill (`100%`), DOB, Age, Minor status, Guardian name, Address.

9. **Celebration & Milestone Report (`establishment_report/celebration`)**:
   - **Top Banner**: Purple `#6366F1` with gift icon, title "Celebration & Milestone Report", subtitle "Track employee Birthdays, Work Anniversaries (Joining Dates), and Marriage Anniversaries", and top right pills ("Filter Selection", "Export Excel").
   - **5 Summary Metric Cards**:
     1. `522` TOTAL STAFF (purple people icon)
     2. `1 TODAY` TODAY'S EVENTS (golden gift icon, `#FEF9C3` background)
     3. `15` BIRTHDAYS (purple balloon icon, `#FAF5FF` background)
     4. `329` WORK MILESTONES (orange star icon, `#FFF7ED` background)
     5. `2` WEDDING ANNIV. (rose heart icon, `#FFF1F2` background)
   - **Filter Card**: 6 Dropdowns (Event, Time Period, College/Institute, Department, Designation, Employee Status) with Reset and Apply Filter buttons.
   - **Controls Bar**: 10 records per page pill, search input, 3 action buttons (PDF, CSV, Print - NO COLUMN VISIBILITY / EYE BUTTON).
   - **Card View**: Employee Avatar, Name, Staff ID, Phone, Campus & Designation, Birthday (DOB badge), Joining Date (Work Anniv badge with "THIS MONTH" pill), Marriage Anniversary badge ("TODAY" / "Married"), Celebration Status.
   - **Card Action**: "View Employee Profile" button navigates directly to `/staff/employees/:id` (comprehensive employee service dossier screen).

10. **Document Report (`establishment_report/document`)**:
    - **Top Banner**: Purple gradient banner `#6366F1`, title "Document Report", subtitle "View, filter, and track employee submitted documents across institutions and departments", "Filter Documents" button.
    - **Filter Card**: College/Institute/University, Department, Designation, Document Type dropdowns with Filter and Reset buttons.
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons: 🔴 PDF (`#EF4444`), 🟢 CSV (`#10B981`), 🔵 Print (`#0284C7`) (NO EYE BUTTON).
    - **Card View**: S.No badge `#<idx>`, Employee Name, UID & Gender subtitle, Document Type pill, details box with Campus, Dept, Desig, Contact, Document Title, Expiry Date. Actions: "View Document" button and "View Profile" button (`/staff/employees/:id`).

11. **Qualification Report (`establishment_report/qualification`)**:
    - **Top Banner**: Purple banner `#6366F1`, title "Qualification Report", subtitle "View, filter, and track educational qualifications, degrees, and certificates of employees".
    - **Filter Card**: College/Institute/University, Department, Designation with Filter and Reset buttons.
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, UID, Degree/Level pill (e.g. `Ph.D. / Regular`), details box with Campus, Dept, Desig, Institute/Board, Passing Year, Marks %, Certificate No. Actions: "View Certificate" button and "View Profile" button (`/staff/employees/:id`).

12. **Gender Wise Employees (`establishment_report/gender-wise`)**:
    - **Filter Card**: Purple banner `#6366F1` ("Filter Gender Wise Employees"), College dropdown, Gender * dropdown (Male, Female, Other), Search button.
    - **Results Banner**: Deep Blue `#1E3A8A` "Gender Wise Employees Info".
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, Username, Gender badge (Male: `#EFF6FF`/`#1D4ED8`, Female: `#FDF2F8`/`#DB2777`), details box with College, Dept, Desig, Email. Action: "View Employee Profile" button.

13. **Resignation Report (`establishment_report/resignation`)**:
    - **Filter Card**: Purple banner `#6366F1` ("Resignation Report"), College * dropdown, Resignation Date input, Search button.
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, Department, Status pill (`Approved` in green / `Pending` in amber), details box with Campus, Resignation Date, Notice Date, HOD Status & Approval Date, HOD Comment. Actions: "View Letter" (uploaded resignation file) and "View Profile" button.

14. **Employee Service Book (`establishment_report/employees`)**:
    - **Filter Card**: Purple banner `#6366F1` ("Filter Employee Service Book"), College, Department, Designation, Search button.
    - **Results Banner**: Deep Blue `#1E3A8A` "Employee Service Book Info".
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, Staff Code, Designation pill, details box with Campus, Department, Service Status ("In Active Service"), Total Service ("12 Yrs 6 Mos").
    - **Quick Dossier Actions**: 4 pill buttons for Bio Data, Family Details, Nominee Details, and DCRG Form. Action: "Open Full Service Book" (`/staff/employees/:id`).

15. **Sub Category Wise Employees (`establishment_report/sub-category`)**:
    - **Filter Card**: Purple banner `#6366F1` ("Filter Sub Category Wise Employees"), College dropdown, Sub Category * dropdown (Physically Handicapped, Ex-Servicemen, Freedom Fighter Dependent, Sports Person, Women Reservation), Search button.
    - **Results Banner**: Deep Blue `#1E3A8A` "Sub Category Wise Employees Info".
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, Username, Sub Category badge (`#FEF3C7`/`#B45309`), details box with College, Dept, Desig, Email. Actions: "View Document" (sub-category file) and "View Employee Profile" button (`/staff/employees/:id`).

16. **Training Report (`establishment_report/training`)**:
    - **Filter Card**: Purple banner `#6366F1` ("Training Report"), College * dropdown, Start Date, End Date, Search button.
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, Department, Type of Training badge (`#EFF6FF`/`#1D4ED8`), details box with Campus, Designation, Program Name (bold), Mode & Venue (Online/Offline/Hybrid), Organizing Agency, Duration (Start to End date). Actions: "View Certificate" button and "View Profile" button (`/staff/employees/:id`).

17. **Termination Report (`establishment_report/termination`)**:
    - **Filter Card**: Purple banner `#6366F1` ("Termination Report"), College * dropdown, Termination Date, Search button.
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, Department, Termination Type badge (`#FEE2E2`/`#DC2626` e.g. `Contract Expiry`, `Mutual Separation`), details box with Campus, Termination Date (red bold), Notice Date, Consulting Officer, Description, Reply/Clearance note. Actions: "View Order" button and "View Profile" button (`/staff/employees/:id`).

18. **Warning Report (`establishment_report/warning`)**:
    - **Filter Card**: Purple banner `#6366F1` ("Warning Report"), College * dropdown, Warning Date, Search button.
    - **Controls Bar**: 10 records per page, search input, 3 circular export buttons (PDF, CSV, Print - NO EYE BUTTON).
    - **Card View**: S.No badge, Employee Name, Department, Warning Type badge (`#FEF3C7`/`#B45309` e.g. `First Written Warning`, `Show Cause Notice`), details box with Campus, Subject (bold), Warning Date (amber bold), Consulting Officer, Description, Reply/Status note. Actions: "View Memo" button and "View Profile" button (`/staff/employees/:id`).







---

## 📱 9. Mobile Screen Standard: Card View vs Horizontal Tables

> **Critical Mobile Rule**: Wide horizontal tables with 6-30 columns are replaced with clean, modern, responsive **Card Views** with touch-friendly actions on mobile screens.
>
> **Card View Anatomy**:
> 1. **Card Container**: `#FFFFFF` background, `borderWidth: 1`, `borderColor: '#E2E8F0'`, `borderRadius: 12`, `elevation: 2`, `shadowColor: '#000'`.
> 2. **Header Row**: `#<S.No>` badge in `#EEF2FF` with `#4F46E5` bold text, Title in `#0F172A`, Status/Category badges on the right.
> 3. **Body Details Box**: `#F8FAFC` rounded inner container (`padding: 10`, `borderRadius: 8`), key-value rows with enterprise theme icons (`#6366F1`).
> 4. **Footer / Actions Row**: Touch-friendly buttons (`View`, `Edit`, `Print`, `Delete`) with proper spacing (`gap: 8`, `borderRadius: 8`).
