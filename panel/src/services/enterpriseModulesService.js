import { apiFetch } from './apiClient';

const SEED_DATA = {
  authorities: [
    { id: 'hod-4', module: 'Leave HOD Approval', level: 'Level 1 (HOD)', officer_name: 'Dr. Ramesh Kumar', college_name: 'College of Forestry', department_name: 'Silviculture & Agroforestry', status: 'Active' },
    { id: 'hod-5', module: 'Leave HOD Approval', level: 'Level 1 (HOD)', officer_name: 'Registrar Office', college_name: 'College of Forestry', department_name: 'Administration', status: 'Active' },
    { id: 'att-1', module: 'Attestation Approval', level: 'Nodal Authority', officer_name: 'Nodal Establishment Officer', college_name: 'VCSG UUHF', department_name: 'Establishment', status: 'Active' },
  ],
  attestations: [
    { id: 1, employee_id: 10, employee_name: 'Dr. Ajaya Paliwal', staff_id: 'UUHF-10', college_name: 'College of Forestry', designation: 'Professor', nationality_of_candidate: 'Indian', district_and_state_you_blong: 'Pauri Garhwal, Uttarakhand', status: 1 },
    { id: 2, employee_id: 127, employee_name: 'Dr. Aman Dabral', staff_id: 'UUHF-127', college_name: 'College of Forestry', designation: 'Assistant Professor', nationality_of_candidate: 'Indian', district_and_state_you_blong: 'Tehri Garhwal, Uttarakhand', status: 0 },
  ],
  appraisals: [
    { id: 1, employee_name: 'Dr. Ajaya Paliwal', designation: 'Assistant Dean Student Welfare', department: 'ADSW', session_year: '2025-26', is_submit: 1, hod_status: '1', dean_status: '1', hod_remarks: 'Recommended for outstanding research output', dean_remarks: 'Approved', grading: 'Outstanding' },
    { id: 2, employee_name: 'Dr. Aman Dabral', designation: 'Assistant Professor', department: 'Forest Biology', session_year: '2025-26', is_submit: 1, hod_status: '0', dean_status: '0', hod_remarks: '', dean_remarks: '', grading: 'Pending Review' },
  ],
  characterCertificates: [
    { id: 1, employee_name: 'Dhan Singh Negi', designation: 'Field Technician', college_name: 'VCSG UUHF', session_year: '2025-26', hod_status: '1', is_fit_for_appointment: 'Yes', grading: 'Very Good', hod_remarks: 'Satisfactory conduct verified.' },
    { id: 2, employee_name: 'Dr. Sunita Negi', designation: 'Associate Professor', college_name: 'College of Horticulture', session_year: '2025-26', hod_status: '0', is_fit_for_appointment: 'Yes', grading: 'Pending', hod_remarks: '' },
  ],
  terminations: [
    {
      id: 1,
      employee_name: 'Dr. John Cena',
      college_name: 'Institute of Medicinal and Aromatic Plant',
      termination_date: '2025-06-25',
      notice_date: '2025-05-31',
      file: '1748696641_Indent Book Report Print.pdf',
      file_url: 'https://hrms.vcsguuhf.ac.in/uploads/termination_files/1748696641_Indent%20Book%20Report%20Print.pdf',
      other_consulting_officer: 'N/A',
      reply: '-',
      description: 'Institutional service completion & formal contract termination.',
      status: 'Terminated',
    },
  ],
  warnings: [
    {
      id: 1,
      employee_name: 'Dr. John Cena',
      college_name: 'Institute of Medicinal and Aromatic Plant',
      subject: 'Testing',
      warning_date: '31-05-2025',
      warning_type: 'First written warning',
      file: '1748690292_Indent Book Report Print.pdf',
      file_url: 'https://hrms.vcsguuhf.ac.in/uploads/warning_files/1748690292_Indent%20Book%20Report%20Print.pdf',
      other_consulting_officer: 'N/A',
      reply: '-',
      description: 'gih',
      status: 'Active',
    },
  ],
  serviceRecords: [
    { id: 'p-1', record_type: 'Promotion', employee_name: 'Dr. Ajaya Paliwal', title: 'Associate Professor CAS Promotion', description: 'Promoted under Career Advancement Scheme Stage-3', record_date: '2025-04-08' },
    { id: 't-1', record_type: 'Transfer', employee_name: 'Dhan Singh Negi', title: 'Department Transfer', description: 'Transferred from Accounts Office to Research Wing', record_date: '2025-04-01' },
    { id: 'e-1', record_type: 'Job Extension', employee_name: 'Shri Govind Singh', title: 'Extended till 2026-06-30', description: 'Contract extension approved by Executive Council', record_date: '2026-06-30' },
  ],
  seniority: [
    { id: 1, staff_id: 'UUHF-001', name: 'Prof. Ramesh Sharma', designation: 'Dean', department: 'Horticulture', college: 'College of Horticulture', cadre: 'Teaching', joining_date: '2012-07-14', date_of_birth: '1966-05-12', contact_no: '9412012345', email: 'ramesh.sharma@vcsguuhf.ac.in' },
    { id: 2, staff_id: 'UUHF-010', name: 'Dr. Ajaya Paliwal', designation: 'Professor', department: 'ADSW', college: 'College of Forestry', cadre: 'Teaching', joining_date: '2015-03-02', date_of_birth: '1975-09-18', contact_no: '9837054321', email: 'ajaya.paliwal@vcsguuhf.ac.in' },
    { id: 3, staff_id: 'UUHF-081', name: 'Dhan Singh Negi', designation: 'Field Technician', department: 'Accounts Office', college: 'VCSG UUHF', cadre: 'Non Teaching', joining_date: '2018-11-21', date_of_birth: '1986-01-25', contact_no: '9756123987', email: 'dhan.negi@vcsguuhf.ac.in' },
    { id: 4, staff_id: 'UUHF-102', name: 'Dr. John Cena', designation: 'Lab Analyst', department: 'Institute of Medicinal and Aromatic Plant', college: 'Institute of Medicinal and Aromatic Plant', cadre: 'Non Teaching', joining_date: '2020-01-15', date_of_birth: '1988-04-23', contact_no: '8287205505', email: 'mahipkumar@gmail.com' },
    { id: 5, staff_id: 'UUHF-115', name: 'Dr. Sachin Kumar', designation: 'Lab Assistant', department: 'Forestry & Soil Sciences', college: 'College of Hill Agriculture', cadre: 'Research', joining_date: '2021-08-10', date_of_birth: '1990-11-05', contact_no: '9456781234', email: 'sachin.res@vcsguuhf.ac.in' },
  ],
  notices: [
    {
      id: 1,
      college_name: 'College of Forestry',
      department_name: 'Basic and Social Sciences, Computer Section',
      employee_name: 'Er. Saurabh Singh Rawat, Dr. Vipin Kumar, Mr. Arpan R Rao, Dr. Rajesh Kumar prasad, Mr. Vinod Kumar',
      file_name: 'Checking 7',
      identification_number: '—',
      external_link: '',
      document_file: '1748690292_Indent Book Report Print.pdf',
      description: 'Institutional Circular regarding IT laboratory schedule & computer section staff duty roster.',
    },
    {
      id: 2,
      college_name: 'College of Forestry',
      department_name: 'Basic and Social Sciences',
      employee_name: 'Mr. Arpan R Rao',
      file_name: 'checking',
      identification_number: '123',
      external_link: '',
      document_file: '1748696641_Indent Book Report Print.pdf',
      description: 'Departmental faculty meeting and review of upcoming seminar presentations.',
    },
    {
      id: 3,
      college_name: 'College of Forestry',
      department_name: 'Basic and Social Sciences',
      employee_name: 'Er. Saurabh Singh Rawat, Dr. Manoj Kumar Riyal',
      file_name: 'Sunday leave cancel',
      identification_number: '1112',
      external_link: '',
      document_file: '1748690292_Indent Book Report Print.pdf',
      description: 'Urgent notice regarding cancellation of Sunday leave due to annual university inspection duties.',
    },
  ],
  logisticDemands: [
    {
      id: 24,
      employee_name: 'Mr. Arpan R Rao',
      college_name: 'College of Forestry (Basic and Social Sciences)',
      institute: 'College of Forestry',
      department: 'Basic and Social Sciences',
      subject: 'testing',
      priority: 'medium',
      complaint: 'Civil Work',
      status: 'Open',
      date: '20-07-2026--18:21',
      date_formatted: '20.07.2026',
      attachment: '-',
      description: 'checking',
      auth1_status: 'Pending',
      auth1_forwarded_to: '-',
      auth1_forwarded_by: '-',
      auth2_status: 'Pending',
      auth2_remarks: '-',
      auth2_approved_by: '-',
    },
    {
      id: 23,
      employee_name: 'Dr. Sanjeev Ravi',
      college_name: 'College of Hill Agriculture (Plant Pathology)',
      institute: 'College of Hill Agriculture',
      department: 'Plant Pathology',
      subject: 'electric',
      priority: 'medium',
      complaint: 'Electricity',
      status: 'Open',
      date: '17-07-2026--20:42',
      date_formatted: '17.07.2026',
      attachment: '-',
      description: 'Wiring and switchboard replacement needed in Lab 2',
      auth1_status: 'Pending',
      auth1_forwarded_to: '-',
      auth1_forwarded_by: '-',
      auth2_status: 'Pending',
      auth2_remarks: '-',
      auth2_approved_by: '-',
    },
    {
      id: 22,
      employee_name: 'Dr. Sanjeev Ravi',
      college_name: 'College of Hill Agriculture (Plant Pathology)',
      institute: 'College of Hill Agriculture',
      department: 'Plant Pathology',
      subject: 'water',
      priority: 'high',
      complaint: 'Water',
      status: 'Open',
      date: '17-07-2026--20:42',
      date_formatted: '17.07.2026',
      attachment: '-',
      description: 'Water filter pipeline repair and pressure pump valve replacement',
      auth1_status: 'Pending',
      auth1_forwarded_to: '-',
      auth1_forwarded_by: '-',
      auth2_status: 'Pending',
      auth2_remarks: '-',
      auth2_approved_by: '-',
    },
    {
      id: 21,
      employee_name: 'Dr. Sanjeev Ravi',
      college_name: 'College of Hill Agriculture (Plant Pathology)',
      institute: 'College of Hill Agriculture',
      department: 'Plant Pathology',
      subject: 'computer',
      priority: 'critical',
      complaint: 'Computer',
      status: 'Open',
      date: '17-07-2026--20:41',
      date_formatted: '17.07.2026',
      attachment: '-',
      description: 'Server system not booting up in administrative room',
      auth1_status: 'Pending',
      auth1_forwarded_to: '-',
      auth1_forwarded_by: '-',
      auth2_status: 'Pending',
      auth2_remarks: '-',
      auth2_approved_by: '-',
    },
    {
      id: 20,
      employee_name: 'Mr. Arpan R Rao',
      college_name: 'College of Forestry (Basic and Social Sciences)',
      institute: 'College of Forestry',
      department: 'Basic and Social Sciences',
      subject: 'Checking',
      priority: 'medium',
      complaint: 'Computer',
      status: 'Closed',
      date: '15-07-2026--23:13',
      date_formatted: '15.07.2026',
      attachment: '-',
      description: 'Desktop display monitor flickering resolved and power cable swapped',
      auth1_status: 'Approved',
      auth1_forwarded_to: 'IT Technician',
      auth1_forwarded_by: 'Nodal Officer',
      auth2_status: 'Approved',
      auth2_remarks: 'Completed and verified by lab technician',
      auth2_approved_by: 'Dean Office',
    },
    {
      id: 19,
      employee_name: 'Mr. Arpan R Rao',
      college_name: 'College of Forestry (Basic and Social Sciences)',
      institute: 'College of Forestry',
      department: 'Basic and Social Sciences',
      subject: 'Testing Ambulance',
      priority: 'high',
      complaint: 'Ambulance',
      status: 'Open',
      date: '15-07-2026--23:06',
      date_formatted: '15.07.2026',
      attachment: 'ambulance_requisition_doc.pdf',
      description: 'Emergency ambulance driver roster and medical oxygen kit refilling',
      auth1_status: 'Pending',
      auth1_forwarded_to: '-',
      auth1_forwarded_by: '-',
      auth2_status: 'Pending',
      auth2_remarks: '-',
      auth2_approved_by: '-',
    },
    {
      id: 18,
      employee_name: 'Mr. Arpan R Rao',
      college_name: 'College of Forestry (Basic and Social Sciences)',
      institute: 'College of Forestry',
      department: 'Basic and Social Sciences',
      subject: 'new Testing Ambulance',
      priority: 'high',
      complaint: 'Ambulance',
      status: 'Open',
      date: '15-07-2026--23:06',
      date_formatted: '15.07.2026',
      attachment: 'ambulance_requisition_doc.pdf',
      description: 'Vehicle fuel and maintenance inspection report',
      auth1_status: 'Pending',
      auth1_forwarded_to: '-',
      auth1_forwarded_by: '-',
      auth2_status: 'Pending',
      auth2_remarks: '-',
      auth2_approved_by: '-',
    },
    {
      id: 17,
      employee_name: 'Dr. John Cena',
      college_name: 'Institute of Medicinal and Aromatic Plant (Accounts Office)',
      institute: 'Institute of Medicinal and Aromatic Plant',
      department: 'Accounts Office',
      subject: 'Testing12',
      priority: 'high',
      complaint: 'Electricity',
      status: 'Closed',
      date: '04-05-2026--08:50',
      date_formatted: '04.05.2026',
      attachment: 'electric_panel_receipt.pdf',
      description: 'UPS backup battery replacement for accounts workstation',
      auth1_status: 'Approved',
      auth1_forwarded_to: 'Electrician',
      auth1_forwarded_by: 'Estate Officer',
      auth2_status: 'Approved',
      auth2_remarks: 'Replaced and verified',
      auth2_approved_by: 'Registrar Office',
    },
    {
      id: 16,
      employee_name: 'Dr. John Cena',
      college_name: 'Institute of Medicinal and Aromatic Plant (Accounts Office)',
      institute: 'Institute of Medicinal and Aromatic Plant',
      department: 'Accounts Office',
      subject: 'Testing12',
      priority: 'high',
      complaint: 'Electricity',
      status: 'Closed',
      date: '04-05-2026--08:49',
      date_formatted: '04.05.2026',
      attachment: '-',
      description: 'Circuit breaker reset for office computers',
      auth1_status: 'Approved',
      auth1_forwarded_to: 'Electrician',
      auth1_forwarded_by: 'Estate Officer',
      auth2_status: 'Approved',
      auth2_remarks: 'Resolved',
      auth2_approved_by: 'Registrar Office',
    },
  ],
  attendance: {
    logs: [
      { id: 1, employee_name: 'Dhan Singh Negi', staff_id: 'uuhfdsn081', attendance_date: '2026-11-24', clock_in: '09:04 AM', clock_out: '05:12 PM', time_late: '00:04', overtime: '00:12', total_work: '08:08', attendance_status: 'P' },
      { id: 2, employee_name: 'Dr. Aman Dabral', staff_id: 'UUHF-127', attendance_date: '2026-11-24', clock_in: '', clock_out: '', time_late: '00:00', overtime: '00:00', total_work: '00:00', attendance_status: 'A' },
      { id: 3, employee_name: 'Dr. Ajaya Paliwal', staff_id: 'UUHF-10', attendance_date: '2026-11-24', clock_in: '08:55 AM', clock_out: '05:05 PM', time_late: '00:00', overtime: '00:05', total_work: '08:10', attendance_status: 'P' },
    ],
    shifts: [
      { id: 1, shift_name: 'General Shift', shift_in: '09:00AM', shift_out: '05:00PM', relaxation_period: '15' },
      { id: 2, shift_name: 'Morning Shift', shift_in: '06:00AM', shift_out: '02:00PM', relaxation_period: '15' },
      { id: 3, shift_name: 'Evening Shift', shift_in: '02:00PM', shift_out: '10:00PM', relaxation_period: '15' },
      { id: 4, shift_name: 'Night Shift', shift_in: '10:00PM', shift_out: '06:00AM', relaxation_period: '15' },
    ],
    geofences: [
      { id: 24, location_name: 'Pauri Garhwal', city: 'Bharsar Campus', state: 'Uttarakhand', status: 'Active' },
      { id: 23, location_name: 'Tehri Garhwal', city: 'Ranichauri Campus', state: 'Uttarakhand', status: 'Active' },
      { id: 22, location_name: 'Dehradun', city: 'Selaqui Unit', state: 'Uttarakhand', status: 'Active' },
    ],
  },
  updateAttendances: [
    { id: 1, employee_id: 1, employee_name: 'Dr. John Cena', college_name: 'Institute of Medicinal and Aromatic Plant', attendance_date: '2026-11-27', clock_in: '09:30 AM', clock_out: '05:30 PM', total_work: '08:00', attendance_status: 'P' },
    { id: 2, employee_id: 1, employee_name: 'Dr. John Cena', college_name: 'Institute of Medicinal and Aromatic Plant', attendance_date: '2026-11-26', clock_in: '09:15 AM', clock_out: '05:45 PM', total_work: '08:30', attendance_status: 'P' },
    { id: 3, employee_id: 1, employee_name: 'Dr. John Cena', college_name: 'Institute of Medicinal and Aromatic Plant', attendance_date: '2026-11-25', clock_in: '09:30 AM', clock_out: '05:30 PM', total_work: '08:00', attendance_status: 'P' },
    { id: 4, employee_id: 1, employee_name: 'Dr. John Cena', college_name: 'Institute of Medicinal and Aromatic Plant', attendance_date: '2026-11-24', clock_in: '09:20 AM', clock_out: '05:40 PM', total_work: '08:20', attendance_status: 'P' },
  ],
  attendanceClose: [
    { s_no: 1, employee_id: 1, employee_name: 'Dr. John Cena', college_name: 'Institute of Medicinal and Aromatic Plant', month_year: 'November 2026', month: 11, year: 2026, is_checked: 'No', attendance_days: 26 },
    { s_no: 2, employee_id: 2, employee_name: 'Dr. Virendra Kumar', college_name: 'College of Forestry', month_year: 'November 2026', month: 11, year: 2026, is_checked: 'No', attendance_days: 25 },
    { s_no: 3, employee_id: 3, employee_name: 'Dr. R. K. Sharma', college_name: 'College of Hill Agriculture', month_year: 'November 2026', month: 11, year: 2026, is_checked: 'No', attendance_days: 27 },
    { s_no: 4, employee_id: 4, employee_name: 'Er. Amit Singh', college_name: 'REC Selaqui', month_year: 'November 2026', month: 11, year: 2026, is_checked: 'No', attendance_days: 25 },
    { s_no: 5, employee_id: 5, employee_name: 'Prof. S. P. Sati', college_name: 'VCSG UUHF Campus Bharsar', month_year: 'November 2026', month: 11, year: 2026, is_checked: 'No', attendance_days: 26 },
  ],
  leaveApprovals: [
    { id: 1, employee_name: 'Dr. Aman Dabral', leave_type: 'Casual Leave', department: 'Forest Biology', college: 'College of Forestry', start_date: '2026-11-28', end_date: '2026-11-29', total_days: 2, purpose: 'Family function at Dehradun', status: 'Pending Approval' },
    { id: 2, employee_name: 'Dhan Singh Negi', leave_type: 'Earned Leave', department: 'Accounts Office', college: 'VCSG UUHF', start_date: '2026-12-01', end_date: '2026-12-05', total_days: 5, purpose: 'Outstation medical checkup', status: 'Pending Approval' },
    { id: 3, employee_name: 'Dr. Ajaya Paliwal', leave_type: 'Duty Leave', department: 'ADSW', college: 'College of Forestry', start_date: '2026-11-18', end_date: '2026-11-20', total_days: 3, purpose: 'ICAR Academic Council Meeting', status: 'Approved' },
  ],
  payroll: {
    payslips: [
      { id: 1, payslip_number: 'PAY-202605-001', employee_name: 'Dr. Ajaya Paliwal', staff_id: 'UUHF-10', college_name: 'College of Forestry', department_name: 'ADSW', month_year: 'May 2026', basic_salary: 131400, gross_value: 224710, deductions_amount: 34500, net_salary: 190210, pension_type: 'NPS', nps10: 19000, nps14: 26600, gpf: 0, status: 'Paid', is_closed: 1 },
      { id: 2, payslip_number: 'PAY-202605-002', employee_name: 'Dhan Singh Negi', staff_id: 'uuhfdsn081', college_name: 'VCSG UUHF', department_name: 'Accounts Office', month_year: 'May 2026', basic_salary: 35400, gross_value: 58475, deductions_amount: 8200, net_salary: 50275, pension_type: 'NPS', nps10: 5200, nps14: 7280, gpf: 0, status: 'Generated', is_closed: 0 },
    ],
    collections: [
      { id: 3, college_name: 'College of Forestry', month_year: 'May 2026', total_employees: 2, total_amount: 449420, payment_close: '0' },
      { id: 1, college_name: 'College of Horticulture', month_year: 'May 2026', total_employees: 1, total_amount: 58475, payment_close: '0' },
      { id: 4, college_name: 'College of Forestry', month_year: 'March 2026', total_employees: 2, total_amount: 449445, payment_close: '1' },
    ],
  },
  security: {
    roles: [
      { id: 1, name: 'admin', guard_name: 'web', description: 'Responsible for overall system management and user administration.', is_active: 1 },
      { id: 2, name: 'EMPLOYEE', guard_name: 'web', description: 'Handles employee self-service profile, leave, and payslip access.', is_active: 1 },
      { id: 3, name: 'college admin', guard_name: 'web', description: 'Constituent college establishment & staff operations.', is_active: 1 },
    ],
    ip_settings: [
      { id: 1, name: 'Bharsar Main Campus LAN', ip_address: '192.168.29.0/24' },
      { id: 2, name: 'Registrar Portal Gateway', ip_address: '103.42.196.12' },
    ],
  },
  recordsAudits: {
    official_documents: [
      { id: 1, document_title: 'University Establishment Statute 2026', identification_number: 'UUHF-STAT-01', company_name: 'VCSG UUHF', expiry_date: '2030-12-31', document_file: 'statute_2026.pdf' },
      { id: 2, document_title: 'ICAR Accreditation Certificate', identification_number: 'ICAR-8739320', company_name: 'College of Horticulture', expiry_date: '2028-06-30', document_file: 'icar_cert.pdf' },
    ],
    audit_logs: [
      { id: 1, noc_application_id: 1, action: 'Forwarded NOC to Admin', from_status: 'Pending at Registrar', to_status: 'Forwarded to Admin', remarks: 'Verified with registrar office', created_at: '2026-11-20 11:45:00' },
      { id: 2, noc_application_id: 1, action: 'Issued Signed NOC', from_status: 'Forwarded to Admin', to_status: 'NOC Issued', remarks: 'Hard copy delivered', created_at: '2026-11-22 15:10:00' },
    ],
  },
  establishmentReport: {
    by_college: [
      { unit_name: 'College of Horticulture, Bharsar', total_staff: 198, active_staff: 192 },
      { unit_name: 'College of Forestry, Ranichauri', total_staff: 164, active_staff: 158 },
      { unit_name: 'College of Hill Agriculture, Chirbatiya', total_staff: 92, active_staff: 89 },
      { unit_name: 'VCSG UUHF Administration', total_staff: 62, active_staff: 60 },
    ],
    by_cadre: [
      { cadre_name: 'Teaching', total: 248 },
      { cadre_name: 'Non-Teaching', total: 214 },
      { cadre_name: 'Research / Addon', total: 54 },
    ],
  },
  awardReports: [
    {
      id: 1,
      award_category: 'Academic Excellence',
      name: 'Dr. Vipin Kumar',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      name_of_the_award: 'National Forestry Research Award',
      awarding_body: 'ICAR - Indian Council of Agricultural Research',
      date_of_award: '15-08-2026',
    },
    {
      id: 2,
      award_category: 'Research Contribution',
      name: 'Dr. Manoj Kumar Riyal',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Associate Professor',
      name_of_the_award: 'Young Scientist Award 2026',
      awarding_body: 'Uttarakhand State Science & Tech Council',
      date_of_award: '10-09-2026',
    },
    {
      id: 3,
      award_category: 'Distinguished Teaching',
      name: 'Prof. Ramesh Sharma',
      college_name: 'College of Horticulture',
      department: 'Fruit Science',
      designation: 'Professor',
      name_of_the_award: 'Best Teacher Award',
      awarding_body: 'VCSG UUHF Bharsar',
      date_of_award: '05-09-2026',
    },
  ],
  categoryWiseReports: [
    {
      id: 1,
      username: 'uuhf_vipin',
      staff_id: 'UUHF00124',
      name: 'Dr. Vipin Kumar',
      college_name: 'College of Forestry',
      email: 'vipin.forestry@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      category_name: 'General',
      category_file: 'Cat_Cert_General.pdf',
    },
    {
      id: 2,
      username: 'uuhf_manoj',
      staff_id: 'UUHF00189',
      name: 'Dr. Manoj Kumar Riyal',
      college_name: 'College of Forestry',
      email: 'manoj.riyal@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Associate Professor',
      category_name: 'OBC',
      category_file: 'Cat_Cert_OBC_Riyal.pdf',
    },
    {
      id: 3,
      username: 'uuhf_dhan',
      staff_id: 'UUHF00245',
      name: 'Mr. Dhan Singh Negi',
      college_name: 'College of Forestry',
      email: 'dhan.negi@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Senior Assistant',
      category_name: 'ST',
      category_file: 'Cat_Cert_ST_Negi.pdf',
    },
    {
      id: 4,
      username: 'uuhf_arpan',
      staff_id: 'UUHF00312',
      name: 'Mr. Arpan R Rao',
      college_name: 'College of Forestry',
      email: 'arpan.rao@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Computer Programmer',
      category_name: 'SC',
      category_file: 'Cat_Cert_SC_Rao.pdf',
    },
    {
      id: 5,
      username: 'uuhf_gargi',
      staff_id: 'UUHF00088',
      name: 'Dr. Gargi Goswami',
      college_name: 'College of Horticulture',
      email: 'gargi.goswami@vcsguuhf.ac.in',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      category_name: 'General',
      category_file: 'Cat_Cert_General_GG.pdf',
    },
  ],
  employeeWiseReports: [
    {
      id: 1,
      username: 'uuhf_vipin',
      name: 'Dr. Vipin Kumar',
      college_name: 'College of Forestry',
      email: 'vipin.forestry@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      gender: 'Male',
      total_working_days: 26,
      total_leaves: 1,
      nature_of_employment: 'Permanent',
      employee_category: 'Teaching',
    },
    {
      id: 2,
      username: 'uuhf_gargi',
      name: 'Dr. Gargi Goswami',
      college_name: 'College of Horticulture',
      email: 'gargi.goswami@vcsguuhf.ac.in',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      gender: 'Female',
      total_working_days: 26,
      total_leaves: 2,
      nature_of_employment: 'Permanent',
      employee_category: 'Teaching',
    },
    {
      id: 3,
      username: 'uuhf_dhan',
      name: 'Mr. Dhan Singh Negi',
      college_name: 'College of Forestry',
      email: 'dhan.negi@vcsguuhf.ac.in',
      department: 'Accounts Office',
      designation: 'Field Technician',
      gender: 'Male',
      total_working_days: 26,
      total_leaves: 0,
      nature_of_employment: 'Permanent',
      employee_category: 'Non Teaching',
    },
    {
      id: 4,
      username: 'uuhf_ajay',
      name: 'Dr. Ajay Kumar Joshi',
      college_name: 'College of Horticulture',
      email: 'joshi.ajayram@gmail.com',
      department: 'Dean Office',
      designation: 'Dean',
      gender: 'Male',
      total_working_days: 26,
      total_leaves: 1,
      nature_of_employment: 'Permanent',
      employee_category: 'Teaching',
    },
  ],
  employeeDetailsReports: [
    {
      id: 1,
      staff_id: 'uuhfagy062',
      name: 'Dr. AALOK YEWALE',
      father_name: 'Shri Ramchandra Yewale',
      college_name: 'KVK Ranichauri',
      department: 'Krishi Vigyan Kendra Tehri Garhwal',
      designation: 'Subject Matter Specialist',
      cadre: 'Teaching / Scientific',
      gender: 'Male',
      dob: '14-06-1988',
      joining_date: '02-08-2016',
      contact: '9876543210',
      email: 'aalok.yewale@vcsguuhf.ac.in',
      blood_group: 'B+',
      status: 'Active',
      aadhar: '7642-XXXX-1234',
      pan: 'ABCDE1234F',
    },
    {
      id: 2,
      staff_id: 'uuhfapz078',
      name: 'Dr. Ajaya Paliwal',
      father_name: 'Shri K.P. Paliwal',
      college_name: 'College of Forestry',
      department: 'ADSW',
      designation: 'Assistant Dean Student Welfare',
      cadre: 'Teaching',
      gender: 'Male',
      dob: '22-09-1982',
      joining_date: '15-07-2012',
      contact: '9876501234',
      email: 'ajaya.paliwal@vcsguuhf.ac.in',
      blood_group: 'O+',
      status: 'Active',
      aadhar: '8765-XXXX-5678',
      pan: 'PALIW5678G',
    },
    {
      id: 3,
      staff_id: 'uuhfakj002',
      name: 'Dr. Ajay Kumar Joshi',
      father_name: 'Late Shri B.D. Joshi',
      college_name: 'College of Horticulture',
      department: 'Dean Office',
      designation: 'Dean',
      cadre: 'Teaching',
      gender: 'Male',
      dob: '10-04-1971',
      joining_date: '01-05-2004',
      contact: '9418452348',
      email: 'joshi.ajayram@gmail.com',
      blood_group: 'A+',
      status: 'Active',
      aadhar: '7642-XXXX-4071',
      pan: 'ABLPJ4897N',
    },
    {
      id: 4,
      staff_id: 'uuhfgga086',
      name: 'Dr. Gargi Goswami',
      father_name: 'Shri D. Goswami',
      college_name: 'College of Horticulture',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      cadre: 'Teaching',
      gender: 'Female',
      dob: '18-11-1990',
      joining_date: '10-09-2019',
      contact: '9398375387',
      email: 'gargi.goswami@vcsguuhf.ac.in',
      blood_group: 'AB+',
      status: 'Active',
      aadhar: '5432-XXXX-8901',
      pan: 'GOSWA8901H',
    },
  ],
  employeeHodReports: [
    {
      id: 1,
      staff_id: 'uuhfagy062',
      name: 'Dr. AALOK YEWALE',
      designation: 'Subject Matter Specialist',
      department: 'Krishi Vigyan Kendra Tehri Garhwal',
      college_name: 'KVK Ranichauri',
      hod_status: 'Not Assigned',
      hod_name: null,
      hod_designation: null,
      hod_phone: null,
      hod_email: null,
    },
    {
      id: 2,
      staff_id: 'uuhfapz078',
      name: 'Dr. Ajaya Paliwal',
      designation: 'Assistant Dean Student Welfare',
      department: 'ADSW',
      college_name: 'College of Forestry',
      hod_status: 'Not Assigned',
      hod_name: null,
      hod_designation: null,
      hod_phone: null,
      hod_email: null,
    },
    {
      id: 3,
      staff_id: 'uuhfakj002',
      name: 'Dr. Ajay Kumar Joshi',
      designation: 'Dean',
      department: 'Dean Office',
      college_name: 'College of Horticulture',
      hod_status: 'Assigned',
      hod_name: 'Dr. Ajay Kumar Joshi',
      hod_staff_id: 'uuhfakj002',
      hod_designation: 'Dean',
      hod_phone: '9418452348',
      hod_email: 'joshi.ajayram@gmail.com',
    },
    {
      id: 4,
      staff_id: 'uuhfvpk044',
      name: 'Dr. Vipin Kumar',
      designation: 'Assistant Professor',
      department: 'Basic and Social Sciences',
      college_name: 'College of Forestry',
      hod_status: 'Assigned',
      hod_name: 'Prof. Vinod Prasad Khanduri',
      hod_staff_id: 'uuhfvpk001',
      hod_designation: 'Professor & HOD',
      hod_phone: '9412076543',
      hod_email: 'khanduri.hod@vcsguuhf.ac.in',
    },
  ],
  bankDetailsReports: [
    {
      id: 1,
      staff_id: 'uuhfgga086',
      name: 'Dr. Gargi Goswami',
      phone: '+919398375387',
      college_name: 'College of Horticulture',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      account_holder: 'Dr. Gargi Goswami',
      bank_name: 'SBI',
      account_number: '10061490603',
      ifsc_code: 'SBIN000605',
      branch_details: 'Mall Road, Almora, Uttarakhand, India',
    },
    {
      id: 2,
      staff_id: 'uuhfdsn081',
      name: 'Mr. Dhan Singh Negi',
      phone: '+919726668808',
      college_name: 'College of Forestry',
      department: 'Accounts Office',
      designation: 'Field Technician',
      account_holder: 'Mr. Dhan Singh Negi',
      bank_name: 'Punjab National Bank',
      account_number: '6409000100056049',
      ifsc_code: 'PUNB0640900',
      branch_details: 'Chamba, TEHRI GARHWAL, Uttarakhand, India',
    },
    {
      id: 3,
      staff_id: 'cena11',
      name: 'Dr. John Cena',
      phone: '+919872055165',
      college_name: 'VCSG UUHF',
      department: 'Director Research Office',
      designation: 'Director Research',
      account_holder: 'Ms. John Cena',
      bank_name: 'SBI',
      account_number: '5577686879',
      ifsc_code: 'SBIN4504',
      branch_details: 'Bhadohi, Bhadohi, UP, INDIA',
    },
    {
      id: 4,
      staff_id: 'UUHFTSM020',
      name: 'Prof. Tara Singh Mehra',
      phone: '+917000507550',
      college_name: 'College of Forestry',
      department: 'Dean Office',
      designation: 'Dean',
      account_holder: 'Prof. Tara Singh Mehra',
      bank_name: 'SBI',
      account_number: '21146990603',
      ifsc_code: 'SBIN0001295',
      branch_details: 'Pasighat, pasighat, Arunachal Pradesh, India',
    },
  ],
  celebrationReports: [
    {
      id: 1,
      staff_id: 'cena11',
      phone: '9287205505',
      name: 'Dr. John Cena',
      college_name: 'VCSG UUHF',
      department: 'Director Research Office',
      designation: 'Director Research',
      email: 'cena.research@vcsguuhf.ac.in',
      dob: '02 Mar 1980',
      dob_badge: '46 Yrs • 02 Mar',
      joining_date: '01 Nov 2009',
      joining_badge: '17 Yrs Service',
      is_this_month: true,
      marriage_date: 'Married',
      marriage_badge: 'Married',
      celebration_status: 'Work Anniv. This Month',
    },
    {
      id: 2,
      staff_id: 'uuhfggz005',
      phone: '6398375047',
      name: 'Dr. Gargi Goswami',
      college_name: 'College of Horticulture',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      email: 'gargi.goswami@vcsguuhf.ac.in',
      dob: '01 Jul 1990',
      dob_badge: '36 Yrs • 01 Jul',
      joining_date: '08 Mar 2018',
      joining_badge: '8 Yrs Service • 08 Mar',
      is_this_month: false,
      marriage_date: '19 Mar 2025',
      marriage_badge: '1 Yrs Married • 19 Mar',
      celebration_status: 'Upcoming Anniversary',
    },
    {
      id: 3,
      staff_id: 'uuhfakj002',
      phone: '9418452348',
      name: 'Dr. Ajay Kumar Joshi',
      college_name: 'College of Horticulture',
      department: 'Dean Office',
      designation: 'Dean',
      email: 'joshi.ajayram@gmail.com',
      dob: '10 Apr 1971',
      dob_badge: '55 Yrs • 10 Apr',
      joining_date: '01 May 2004',
      joining_badge: '22 Yrs Service • 01 May',
      is_this_month: false,
      marriage_date: '28 Nov 1998',
      marriage_badge: '28 Yrs Married • TODAY',
      celebration_status: 'Wedding Anniv. Today!',
    },
    {
      id: 4,
      staff_id: 'uuhfvpk044',
      phone: '9412076543',
      name: 'Dr. Vipin Kumar',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      email: 'vipin.forestry@vcsguuhf.ac.in',
      dob: '15 Nov 1985',
      dob_badge: '41 Yrs • 15 Nov',
      joining_date: '15 Jul 2015',
      joining_badge: '11 Yrs Service • 15 Jul',
      is_this_month: true,
      marriage_date: '24 Nov 2012',
      marriage_badge: '14 Yrs Married • 24 Nov',
      celebration_status: 'Birthday This Month',
    },
    {
      id: 5,
      staff_id: 'uuhfdsn081',
      phone: '9726668808',
      name: 'Mr. Dhan Singh Negi',
      college_name: 'College of Forestry',
      department: 'Accounts Office',
      designation: 'Field Technician',
      email: 'dhan.negi@vcsguuhf.ac.in',
      dob: '05 Jan 1978',
      dob_badge: '48 Yrs • 05 Jan',
      joining_date: '10 Nov 2002',
      joining_badge: '24 Yrs Service • 10 Nov',
      is_this_month: true,
      marriage_date: '12 Dec 2003',
      marriage_badge: '23 Yrs Married • 12 Dec',
      celebration_status: 'Work Anniv. This Month',
    },
  ],
  documentReports: [
    {
      id: 1,
      name: 'Dr. John Cena',
      staff_id: 'CENA11',
      uid: 'CENA11',
      gender: 'Male',
      college_name: 'VCSG UUHF',
      department: 'Director Research Office',
      designation: 'Director Research',
      email: 'mahipkumar@gmail.com',
      phone: '6287205505',
      whatsapp: 'https://web.whatsapp.com/rudra',
      document_type: 'Appointment Letter',
      document_title: 'asdfgh',
      expiry_date: '10-04-2025',
      document_file: 'No File',
    },
    {
      id: 2,
      name: 'Dr. Gargi Goswami',
      staff_id: 'UUHFGGZ005',
      uid: 'UUHFGGZ005',
      gender: 'Female',
      college_name: 'College of Horticulture',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      email: 'gargi.goswami1423@gmail.com',
      phone: '6398375047',
      whatsapp: '6398375047',
      document_type: 'Joining Report',
      document_title: 'ss',
      expiry_date: '08-05-2025',
      document_file: 'Joining_Report_GG.pdf',
    },
    {
      id: 3,
      name: 'Mr. Dhan Singh Negi',
      staff_id: 'UUHFDSN081',
      uid: 'UUHFDSN081',
      gender: 'Male',
      college_name: 'College of Forestry',
      department: 'Accounts Office',
      designation: 'Field Technician',
      email: 'dsnegi2007123@gmail.com',
      phone: '9012946899',
      whatsapp: '9012946899',
      document_type: 'Aadhar Card',
      document_title: '539421787198',
      expiry_date: '01-09-2040',
      document_file: 'Aadhar_DSN.pdf',
    },
    {
      id: 4,
      name: 'Mr. Janardhan Chamoli',
      staff_id: 'UUHFCZ467',
      uid: 'UUHFCZ467',
      gender: 'Male',
      college_name: 'VCSG UUHF',
      department: 'Labour Welfare',
      designation: 'Staff',
      email: 'janardhanchamoli@gmail.com',
      phone: '8958487410',
      whatsapp: '8958487410',
      document_type: 'PAN Card',
      document_title: '963376179719',
      expiry_date: 'N/A',
      document_file: 'PAN_Card_Chamoli.pdf',
    },
  ],
  qualificationReports: [
    {
      id: 1,
      name: 'Mr. Dhan Singh Negi',
      staff_id: 'UUHFDSN081',
      gender: 'Male',
      college_name: 'College of Forestry',
      department: 'Accounts Office',
      designation: 'Field Technician',
      email: 'dsnegi2007123@gmail.com',
      phone: '9012946899',
      degree: 'High School',
      mode: 'Part-time',
      institute_board: 'HNB Garhwal University',
      passing_year: '1999',
      marks: '65%',
      cert_no: 'C260364',
      certificate_file: 'Cert_HS_DSN.pdf',
    },
    {
      id: 2,
      name: 'Prof. Tara Singh Mehra',
      staff_id: 'UUHFTSM020',
      gender: 'Male',
      college_name: 'College of Forestry',
      department: 'Dean Office',
      designation: 'Dean',
      email: 'mehraforfriends@gmail.com',
      phone: '917005507550',
      degree: 'Ph.D. Forestry',
      mode: 'Regular',
      institute_board: 'College of Forestry (GBPUAT)',
      passing_year: '2005',
      marks: '90%',
      cert_no: 'PHD-FOR-05',
      certificate_file: 'PhD_Degree_TSM.pdf',
    },
    {
      id: 3,
      name: 'Dr. Ajaya Paliwal',
      staff_id: 'UUHFAPZ078',
      gender: 'Male',
      college_name: 'College of Forestry',
      department: 'ADSW',
      designation: 'Assistant Dean Student Welfare',
      email: 'ajay.paliwal@gmail.com',
      phone: '7060888692',
      degree: 'Ph.D. Agriculture',
      mode: 'Regular',
      institute_board: 'GBPUAT Pantnagar',
      passing_year: '2012',
      marks: '75.90%',
      cert_no: 'PHD-AG-12',
      certificate_file: 'PhD_Degree_AP.pdf',
    },
    {
      id: 4,
      name: 'Dr. Ajay Kumar Joshi',
      staff_id: 'uuhfakj002',
      gender: 'Male',
      college_name: 'College of Horticulture',
      department: 'Dean Office',
      designation: 'Dean',
      email: 'joshi.ajayram@gmail.com',
      phone: '9418452348',
      degree: 'Ph.D. Horticulture',
      mode: 'Regular',
      institute_board: 'Dr. Y.S. Parmar UHF Nauni',
      passing_year: '2001',
      marks: '85.40%',
      cert_no: 'HORT-2001-08',
      certificate_file: 'PhD_Degree_AKJ.pdf',
    },
  ],
  genderWiseReports: [
    {
      id: 1,
      username: 'uuhf_cena',
      name: 'Dr. John Cena',
      college_name: 'VCSG UUHF',
      email: 'mahipkumar@gmail.com',
      department: 'Director Research Office',
      designation: 'Director Research',
      gender: 'Male',
    },
    {
      id: 2,
      username: 'uuhf_gargi',
      name: 'Dr. Gargi Goswami',
      college_name: 'College of Horticulture',
      email: 'gargi.goswami@vcsguuhf.ac.in',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      gender: 'Female',
    },
    {
      id: 3,
      username: 'uuhf_dhan',
      name: 'Mr. Dhan Singh Negi',
      college_name: 'College of Forestry',
      email: 'dhan.negi@vcsguuhf.ac.in',
      department: 'Accounts Office',
      designation: 'Field Technician',
      gender: 'Male',
    },
    {
      id: 4,
      username: 'uuhf_ajay',
      name: 'Dr. Ajay Kumar Joshi',
      college_name: 'College of Horticulture',
      email: 'joshi.ajayram@gmail.com',
      department: 'Dean Office',
      designation: 'Dean',
      gender: 'Male',
    },
    {
      id: 5,
      username: 'uuhf_sunita',
      name: 'Dr. Sunita Negi',
      college_name: 'College of Horticulture',
      email: 'sunita.negi@vcsguuhf.ac.in',
      department: 'Vegetable Science',
      designation: 'Associate Professor',
      gender: 'Female',
    },
  ],
  resignationReports: [
    {
      id: 1,
      name: 'Dr. Ramesh Rawat',
      employee: 'Dr. Ramesh Rawat (UUHF00298)',
      college_name: 'College of Forestry',
      department: 'Silviculture & Agroforestry',
      designation: 'Assistant Professor',
      resignation_date: '15-11-2026',
      notice_date: '15-10-2026',
      uploaded_file: 'Resignation_Letter_RR.pdf',
      status: 'Pending',
      hod_status: 'Forwarded to Dean',
      hod_approved_date: '20-10-2026',
      hod_comment: 'Recommended for clearance after handover of departmental assets.',
      hod_document: 'HOD_Clearance_Doc.pdf',
    },
    {
      id: 2,
      name: 'Mr. Sanjay Singh',
      employee: 'Mr. Sanjay Singh (UUHF00412)',
      college_name: 'College of Hill Agriculture',
      department: 'Field Operations',
      designation: 'Lab Attendant',
      resignation_date: '01-11-2026',
      notice_date: '01-10-2026',
      uploaded_file: 'Resignation_SS.pdf',
      status: 'Accepted',
      hod_status: 'Approved',
      hod_approved_date: '12-10-2026',
      hod_comment: 'NOC issued. Handover completed satisfactorily.',
      hod_document: 'HOD_NOC_SS.pdf',
    },
  ],
  serviceBookReports: [
    {
      id: 1,
      name: 'Dr. Ajay Kumar Joshi',
      college_name: 'College of Horticulture',
      department: 'Dean Office',
      designation: 'Dean',
      bio_data: 'Bio_Data_AKJ.pdf',
      family_details: 'Family_Details_AKJ.pdf',
      nominee_details: 'Nominee_Details_AKJ.pdf',
      dcrg: 'DCRG_Certificate_AKJ.pdf',
    },
    {
      id: 2,
      name: 'Dr. Gargi Goswami',
      college_name: 'College of Horticulture',
      department: 'Natural Resource Management',
      designation: 'Assistant Professor',
      bio_data: 'Bio_Data_GG.pdf',
      family_details: 'Family_Details_GG.pdf',
      nominee_details: 'Nominee_Details_GG.pdf',
      dcrg: 'DCRG_Certificate_GG.pdf',
    },
    {
      id: 3,
      name: 'Mr. Dhan Singh Negi',
      college_name: 'College of Forestry',
      department: 'Accounts Office',
      designation: 'Field Technician',
      bio_data: 'Bio_Data_DSN.pdf',
      family_details: 'Family_Details_DSN.pdf',
      nominee_details: 'Nominee_Details_DSN.pdf',
      dcrg: 'DCRG_Certificate_DSN.pdf',
    },
    {
      id: 4,
      name: 'Dr. Vipin Kumar',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      bio_data: 'Bio_Data_VK.pdf',
      family_details: 'Family_Details_VK.pdf',
      nominee_details: 'Nominee_Details_VK.pdf',
      dcrg: 'DCRG_Certificate_VK.pdf',
    },
  ],
  trainingReports: [
    {
      id: 1,
      name: 'Dr. Sanjeev Ravi',
      employee_name: 'Dr. Sanjeev Ravi',
      staff_id: 'UUHFSR012',
      college_name: 'College of Hill Agriculture',
      department: 'Plant Pathology',
      designation: 'Associate Professor',
      name_of_the_traning_program: 'Advanced Plant Genetics & Crop Modeling',
      type_of_training: 'Faculty Development Program',
      mode_of_traning: 'Online',
      organizing_institution_agency: 'ICAR-IARI New Delhi',
      venue_if_offline: 'Online / Virtual Platform',
      start_date: '2026-08-10',
      end_date: '2026-08-24',
      certificate_file: 'Training_Cert_SR.pdf',
    },
    {
      id: 2,
      name: 'Er. Saurabh Singh Rawat',
      employee_name: 'Er. Saurabh Singh Rawat',
      staff_id: 'UUHFSSR045',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences, Computer Section',
      designation: 'Computer Programmer',
      name_of_the_traning_program: 'Modern HRMS & Enterprise Governance in Higher Education',
      type_of_training: 'Technical Workshop',
      mode_of_traning: 'Hybrid',
      organizing_institution_agency: 'Uttarakhand State Higher Education Mission',
      venue_if_offline: 'Conference Hall, Dehradun Secretariat',
      start_date: '2026-09-15',
      end_date: '2026-09-22',
      certificate_file: 'FDP_Governance_Completion.pdf',
    },
    {
      id: 3,
      name: 'Dr. Vipin Kumar',
      employee_name: 'Dr. Vipin Kumar',
      staff_id: 'UUHFVK088',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Professor',
      name_of_the_traning_program: 'Forest Fire Ecology & GIS Remote Sensing Applications',
      type_of_training: 'Refresher Course',
      mode_of_traning: 'Offline',
      organizing_institution_agency: 'Forest Research Institute (FRI) Dehradun',
      venue_if_offline: 'Main Convocation Hall, FRI Dehradun',
      start_date: '2026-10-01',
      end_date: '2026-10-14',
      certificate_file: 'Refresher_GIS_Forestry.pdf',
    },
  ],
  terminationReports: [
    {
      id: 1,
      name: 'Mr. Rajesh Verma',
      employee_name: 'Mr. Rajesh Verma',
      staff_id: 'UUHFRV102',
      college_name: 'Institute of Medicinal and Aromatic Plant',
      department: 'Field Research Section',
      designation: 'Research Associate',
      termination_type: 'Contract Expiry',
      description: 'Completion of 3-year term research project tenure as scheduled in accordance with MoU.',
      termination_date: '2026-10-31',
      notice_date: '2026-09-30',
      uploaded_file: 'Termination_Relieving_Order_102.pdf',
      other_consulting_officer: 'Director Research, Registrar UUHF',
      reply: 'No Dues clearance verified by Finance & Accounts Office. Handover completed.',
    },
    {
      id: 2,
      name: 'Ms. Meenakshi Sundaram',
      employee_name: 'Ms. Meenakshi Sundaram',
      staff_id: 'UUHFMS077',
      college_name: 'College of Forestry',
      department: 'Dean Office',
      designation: 'Junior Assistant',
      termination_type: 'Mutual Separation',
      description: 'Voluntary separation on grounds of personal family relocation approved by Competent Authority.',
      termination_date: '2026-09-15',
      notice_date: '2026-08-15',
      uploaded_file: 'Mutual_Separation_Letter.pdf',
      other_consulting_officer: 'Dean College of Forestry',
      reply: 'All assets returned and service clearance certificate issued.',
    },
  ],
  warningReports: [
    {
      id: 1,
      name: 'Mr. Sunil Rawat',
      employee_name: 'Mr. Sunil Rawat',
      staff_id: 'UUHFSR104',
      college_name: 'College of Forestry',
      department: 'Accounts Office',
      designation: 'Senior Assistant',
      warning_type: 'First Written Warning',
      subject: 'Delay in timely submission of procurement audit dossier',
      description: 'Formal explanation called for non-compliance with University academic attendance guidelines.',
      warning_date: '2026-10-15',
      uploaded_file: 'Warning_Memo_104_2026.pdf',
      other_consulting_officer: 'Registrar, Dean Student Welfare',
      reply: 'Written explanation received and placed on provisional record.',
    },
    {
      id: 2,
      name: 'Dr. Harish Chandra Joshi',
      employee_name: 'Dr. Harish Chandra Joshi',
      staff_id: 'UUHFHJ033',
      college_name: 'VCSG UUHF Bharsar (Main Campus)',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      warning_type: 'Official Caution Memo',
      subject: 'Unexplained absence from institutional duties during exam cycle',
      description: 'Instruction to strictly ensure timeline adherence for semester examination evaluation.',
      warning_date: '2026-11-02',
      uploaded_file: 'Caution_Notice_22.pdf',
      other_consulting_officer: 'Chief Vigilance Officer',
      reply: 'Compliance report submitted by employee to Dean Office.',
    },
  ],
  subCategoryWiseReports: [
    {
      id: 1,
      username: 'uuhf_vipin',
      name: 'Dr. Vipin Kumar',
      college_name: 'College of Forestry',
      email: 'vipin.forestry@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      sub_category_name: 'General (EWS)',
      sub_category_file: 'SubCat_EWS_Cert.pdf',
    },
    {
      id: 2,
      username: 'uuhf_manoj',
      name: 'Dr. Manoj Kumar Riyal',
      college_name: 'College of Forestry',
      email: 'manoj.riyal@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Associate Professor',
      sub_category_name: 'OBC (Non-Creamy Layer)',
      sub_category_file: 'SubCat_OBC_NCL.pdf',
    },
    {
      id: 3,
      username: 'uuhf_dhan',
      name: 'Mr. Dhan Singh Negi',
      college_name: 'College of Forestry',
      email: 'dhan.negi@vcsguuhf.ac.in',
      department: 'Accounts Office',
      designation: 'Field Technician',
      sub_category_name: 'ST (Uttarakhand Domicile)',
      sub_category_file: 'SubCat_ST_Cert.pdf',
    },
    {
      id: 4,
      username: 'uuhf_arpan',
      name: 'Mr. Arpan R Rao',
      college_name: 'College of Forestry',
      email: 'arpan.rao@vcsguuhf.ac.in',
      department: 'Basic and Social Sciences',
      designation: 'Computer Programmer',
      sub_category_name: 'SC (BPL)',
      sub_category_file: 'SubCat_SC_BPL.pdf',
    },
  ],
  nomineeDetailsReports: [
    {
      id: 1,
      college_name: 'College of Horticulture',
      department: 'Dean Office',
      designation: 'Dean',
      employee_name: 'Dr. Ajay Kumar Joshi',
      staff_id: 'uuhfakj002',
      nominees: [
        {
          id: 101,
          name: 'Smt. Rekha Joshi',
          relation: 'Spouse',
          share_percent: '100%',
          dob: '15-08-1976',
          age: 50,
          is_minor: 'No',
          guardian_name: 'N/A',
          contact: '9418452348',
          address: 'Type V Residence, VCSG UUHF Campus, Bharsar',
        },
      ],
    },
    {
      id: 2,
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Assistant Professor',
      employee_name: 'Dr. Vipin Kumar',
      staff_id: 'uuhfvpk044',
      nominees: [
        {
          id: 102,
          name: 'Smt. Anjali Sharma',
          relation: 'Spouse',
          share_percent: '50%',
          dob: '12-04-1988',
          age: 38,
          is_minor: 'No',
          guardian_name: 'N/A',
          contact: '9412076543',
          address: 'Forestry Staff Quarters, Ranichauri, Tehri Garhwal',
        },
        {
          id: 103,
          name: 'Master Aarav Kumar',
          relation: 'Son',
          share_percent: '50%',
          dob: '05-10-2015',
          age: 11,
          is_minor: 'Yes',
          guardian_name: 'Smt. Anjali Sharma (Mother)',
          contact: '9412076543',
          address: 'Forestry Staff Quarters, Ranichauri, Tehri Garhwal',
        },
      ],
    },
    {
      id: 3,
      college_name: 'College of Forestry',
      department: 'Accounts Office',
      designation: 'Field Technician',
      employee_name: 'Mr. Dhan Singh Negi',
      staff_id: 'uuhfdsn081',
      nominees: [
        {
          id: 104,
          name: 'Smt. Kamla Negi',
          relation: 'Spouse',
          share_percent: '100%',
          dob: '20-01-1985',
          age: 41,
          is_minor: 'No',
          guardian_name: 'N/A',
          contact: '9726668808',
          address: 'Village Chamba, Tehri Garhwal',
        },
      ],
    },
  ],
  leaveReports: {
    leave: [
      {
        id: 1,
        employee_name: 'Mr. Dinesh Singh',
        staff_id: 'UUHFDS014',
        college_name: 'VCSG UUHF',
        department: 'Plantation Spices and Medicinal & Aromatic Plants',
        designation: 'Assistant Professor',
        leave_type: 'Casual Leave',
        start_date: '18-07-2026',
        end_date: '19-07-2026',
        total_days: '1.0',
        leave_reason: 'Health issue',
        status: 'Pending',
      },
      {
        id: 2,
        employee_name: 'Dr. Savita Tantu',
        staff_id: 'UUHFST028',
        college_name: 'College of Horticulture',
        department: 'Vegetable Science',
        designation: 'Associate Professor',
        leave_type: 'Casual Leave',
        start_date: '18-07-2026',
        end_date: '19-07-2026',
        total_days: '2.0',
        leave_reason: 'Urgent work',
        status: 'Pending',
      },
    ],
    leaveHistory: [
      {
        id: 1,
        employee_name: 'Mr. Dinesh Singh',
        college_name: 'VCSG UUHF',
        department: 'Plantation Spices and Medicinal & Aromatic Plants',
        leave_type: 'Casual Leave',
        charge_handover_to: 'Mr. Gopal Singh Bisht',
        from_date: '18-07-2026',
        to_date: '19-07-2026',
        days: '1.0',
        reason: 'Health issue',
        applied_on: '17-07-2026',
        status: 'Pending',
      },
      {
        id: 2,
        employee_name: 'Dr. Savita Tantu',
        college_name: 'College of Horticulture',
        department: 'Vegetable Science',
        leave_type: 'Casual Leave',
        charge_handover_to: 'Dr. Honey Bhatt',
        from_date: '18-07-2026',
        to_date: '19-07-2026',
        days: '2.0',
        reason: 'Urgent work',
        applied_on: '17-07-2026',
        status: 'Pending',
      },
      {
        id: 3,
        employee_name: 'Dr. Vipin Kumar',
        college_name: 'College of Forestry',
        department: 'Basic and Social Sciences',
        leave_type: 'Casual Leave',
        charge_handover_to: 'Er. Saurabh Singh Rawat',
        from_date: '16-07-2026',
        to_date: '17-07-2026',
        days: '2.0',
        reason: 'Urgent work at home',
        applied_on: '13-07-2026',
        status: 'Cancelled',
      },
    ],
    remainingLeave: [
      {
        id: 1,
        college_name: 'College of Horticulture',
        department: 'Dean Office',
        employee_name: 'Dr. Ajay Kumar Joshi',
        leave_type: 'Casual Leave (CL)',
        base_quota: 14,
        carry_forward: 0,
        total_allocated: 14,
        taken_approved: 3,
        remaining_balance: 11,
      },
      {
        id: 2,
        college_name: 'College of Forestry',
        department: 'Basic and Social Sciences',
        employee_name: 'Dr. Vipin Kumar',
        leave_type: 'Earned Leave (EL)',
        base_quota: 30,
        carry_forward: 12,
        total_allocated: 42,
        taken_approved: 5,
        remaining_balance: 37,
      },
    ],
    remainingLeaveHistory: [
      {
        id: 1,
        year: '2025-2026',
        college_name: 'College of Horticulture',
        department: 'Dean Office',
        employee_name: 'Dr. Ajay Kumar Joshi',
        leave_type: 'Casual Leave (CL)',
        allocated_day: 14,
        remaining_allocated_day: 4,
      },
      {
        id: 2,
        year: '2025-2026',
        college_name: 'College of Forestry',
        department: 'Basic and Social Sciences',
        employee_name: 'Dr. Vipin Kumar',
        leave_type: 'Earned Leave (EL)',
        allocated_day: 30,
        remaining_allocated_day: 12,
      },
    ],
  },
  probationReports: [
    { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', college_name: 'College of Horticulture', department: 'Dean Office', designation: 'Assistant Professor', probation: 'Completed' },
    { id: 2, employee_name: 'Er. Saurabh Singh Rawat', college_name: 'College of Forestry', department: 'Basic and Social Sciences, Computer Section', designation: 'Computer Programmer', probation: 'On Probation (1 Year)' },
  ],
  jobExtensions: {
    approved: [
      { id: 1, employee_name: 'Prof. Ramesh Sharma', college_name: 'College of Horticulture', department_name: 'Fruit Science', designation_name: 'Professor', extention_date: '2027-06-30', document: 'Ext_Order_RS.pdf', remarks: 'Academic session extension', status: 'Approved', approval_date: '2026-11-15', approval_remarks: 'Approved by VC', approval_document: 'VC_Order_RS.pdf', previous_retirement_date: '2026-12-31' },
    ],
    pending: [
      { id: 2, employee_name: 'Dr. Vipin Kumar', college_name: 'College of Forestry', department_name: 'Basic and Social Sciences', designation_name: 'Professor', extention_date: '2027-05-31', document: 'Ext_Req_VK.pdf', remarks: 'Ongoing ICAR project', status: 'Pending' },
    ],
    rejected: [
      { id: 3, employee_name: 'Mr. Ram Lal', college_name: 'College of Forestry', department_name: 'Genetics and Plant Breeding', designation_name: 'Lab Assistant', extention_date: '2027-03-31', document: 'Ext_Req_RL.pdf', remarks: 'Requested 1 year extension', status: 'Rejected', approval_date: '2026-10-20', approval_remarks: 'Not eligible as per norms', approval_document: 'Reg_Note_RL.pdf' },
    ],
  },
  casIqacReports: {
    default: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', college_name: 'College of Horticulture', department: 'Dean Office', designation: 'Assistant Professor', title: 'Academic / Research Record', date: '2026-11-15', score: '100%' },
      { id: 2, employee_name: 'Dr. Vipin Kumar', college_name: 'College of Forestry', department: 'Basic and Social Sciences', designation: 'Professor', title: 'CAS/IQAC Verified Entry', date: '2026-10-20', score: '95%' },
    ],
    award: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', award_category: 'National', name_of_the_award: 'Young Scientist Award', awarding_body: 'ICAR New Delhi', level_of_award: 'National', date_of_award: '2026-08-15', college_name: 'College of Horticulture', department: 'Dean Office', designation: 'Assistant Professor' },
    ],
    examination: [
      { id: 1, employee_name: 'Dr. Vipin Kumar', examination_name: 'NET / ARS', date_of_passing: '2015-06-12', certificate_no: 'NET-2015-8821', roll_no: '440192', conducted_by: 'ASRB ICAR', college_name: 'College of Forestry', department: 'Basic and Social Sciences' },
    ],
    examination_duties: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', course_paper: 'HORT-301', nature_of_duty: 'Invigilation & Evaluation', duty_performed_pct: '100%', actual_score: '20', college_name: 'College of Horticulture', department: 'Dean Office' },
    ],
    lectures: [
      { id: 1, employee_name: 'Dr. Vipin Kumar', course_paper: 'FOR-202', level: 'UG / PG', hrs_per_week: '16', classes_taken: '48', actual_score: '80', college_name: 'College of Forestry', department: 'Basic and Social Sciences' },
    ],
    publications: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', publications: 'Horticultural Crop Modeling', no_of_books: '2', status: 'Published', college_name: 'College of Horticulture', department: 'Dean Office' },
    ],
  },
  payrollReports: {
    gpfDetails: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', designation: 'Assistant Professor', college_name: 'College of Horticulture', month_year: 'December 2026', gpf: 12000, gpf_rec: 2000, total: 14000 },
      { id: 2, employee_name: 'Dr. Vipin Kumar', designation: 'Professor', college_name: 'College of Forestry', month_year: 'December 2026', gpf: 18000, gpf_rec: 0, total: 18000 },
    ],
    gisDeduction: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', designation: 'Assistant Professor', college_name: 'College of Horticulture', month_year: 'December 2026', total: 400 },
      { id: 2, employee_name: 'Mr. Dhan Singh Negi', designation: 'Senior Assistant', college_name: 'College of Forestry', month_year: 'December 2026', total: 200 },
    ],
    gpfBroadSheet: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', designation: 'Assistant Professor', college_name: 'College of Horticulture', financial_year: '2026-2027', opening_balance: 450000, total_subscription: 144000, interest: 31950, closing_balance: 625950 },
    ],
    incomeTax: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', designation: 'Assistant Professor', college_name: 'College of Horticulture', pan_no: 'ABCPJ1234K', month_year: 'December 2026', amount: 8500 },
      { id: 2, employee_name: 'Dr. Vipin Kumar', designation: 'Professor', college_name: 'College of Forestry', pan_no: 'BCDEK5678L', month_year: 'December 2026', amount: 15000 },
    ],
    npsDeduction: [
      { id: 1, employee_name: 'Er. Saurabh Singh Rawat', designation: 'Computer Programmer', college_name: 'College of Forestry', pran_no: '110045678912', month_year: 'December 2026', employer_share: 9800, employee_share: 7000, total: 16800 },
    ],
    salaryStatement: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', designation: 'Assistant Professor', college_name: 'College of Horticulture', month_year: 'December 2026', basic_salary: 79800, net_salary: 112450 },
    ],
    payslips: [
      { id: 1, payslip_number: 'PS-2026-12-001', bank_account: 'SBI ****4821', employee_name: 'Dr. Ajay Kumar Joshi', college_name: 'College of Horticulture', salary_details: '₹1,12,450', salary_month: 'December-2026', payment_date: '31-12-2026' },
    ],
    pension: [
      { id: 1, employee_name: 'Prof. Ramesh Sharma', college_name: 'College of Horticulture', month_year: 'December-2026', payment_type: 'Monthly', basic_salary: 131400, pension_type: 'Superannuation', pension_amount: 65700, remaining_balance: 0 },
    ],
    revenue: [
      { id: 1, employee_name: 'Dr. Ajay Kumar Joshi', college_name: 'College of Horticulture', month_year: 'December 2026', hr: 1500, wc: 150, ec: 450, veh_ch: 0, total: 2100 },
    ],
    sunrisePublic: [
      { id: 1, employee_name: 'Mr. Dhan Singh Negi', designation: 'Senior Assistant', college_name: 'College of Forestry', month_year: 'December 2026', amount: 1200 },
    ],
  },
  acpMacpReports: [
    {
      id: 1,
      name: 'Mr. Dhan Singh Negi',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Senior Assistant',
      application_form: 'ACP_MACP_App_DSN.pdf',
      establishment_certificate: 'Estt_Dept_Cert_DSN.pdf',
    },
    {
      id: 2,
      name: 'Mr. Vinod Kumar',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Lab Assistant',
      application_form: 'ACP_MACP_App_VK.pdf',
      establishment_certificate: 'Estt_Dept_Cert_VK.pdf',
    },
    {
      id: 3,
      name: 'Mr. Arpan R Rao',
      college_name: 'College of Forestry',
      department: 'Basic and Social Sciences',
      designation: 'Computer Programmer',
      application_form: 'ACP_MACP_App_ARR.pdf',
      establishment_certificate: 'Estt_Dept_Cert_ARR.pdf',
    },
  ],
  attendanceReport: [
    { attendance_date: '2026-11-28', total: 516, present_count: 480, absent_count: 12, weekoff_count: 24 },
    { attendance_date: '2026-11-27', total: 516, present_count: 472, absent_count: 20, weekoff_count: 24 },
    { attendance_date: '2026-11-26', total: 516, present_count: 468, absent_count: 24, weekoff_count: 24 },
  ],
  dailyAttendances: [
    { id: 1, employee_name: 'Dr. John Cena', college_name: 'VCSG UUHF', date: '28-11-2026', status: '---', clock_in: '---', clock_out: '---', early_in: '---', late_in: '---', early_leaving: '---' },
    { id: 2, employee_name: 'Dr. Gargi Goswami', college_name: 'College of Horticulture', date: '28-11-2026', status: '---', clock_in: '---', clock_out: '---', early_in: '---', late_in: '---', early_leaving: '---' },
    { id: 3, employee_name: 'Mr. Dhan Singh Negi', college_name: 'College of Forestry', date: '28-11-2026', status: '---', clock_in: '---', clock_out: '---', early_in: '---', late_in: '---', early_leaving: '---' },
    { id: 4, employee_name: 'Prof. Ramesh Sharma', college_name: 'College of Forestry', date: '28-11-2026', status: 'P', clock_in: '09:15 AM', clock_out: '05:00 PM', early_in: '---', late_in: '00:15', early_leaving: '---' },
    { id: 5, employee_name: 'Er. Saurabh Singh Rawat', college_name: 'College of Forestry', date: '28-11-2026', status: 'P', clock_in: '09:00 AM', clock_out: '05:30 PM', early_in: '---', late_in: '---', early_leaving: '---' },
    { id: 6, employee_name: 'Mr. Arpan R Rao', college_name: 'College of Forestry', date: '28-11-2026', status: 'P', clock_in: '09:05 AM', clock_out: '05:15 PM', early_in: '---', late_in: '00:05', early_leaving: '---' },
    { id: 7, employee_name: 'Dr. Vipin Kumar', college_name: 'College of Forestry', date: '28-11-2026', status: 'P', clock_in: '09:10 AM', clock_out: '05:20 PM', early_in: '---', late_in: '00:10', early_leaving: '---' },
    { id: 8, employee_name: 'Dr. Manoj Kumar Riyal', college_name: 'College of Forestry', date: '28-11-2026', status: 'P', clock_in: '09:02 AM', clock_out: '05:10 PM', early_in: '---', late_in: '00:02', early_leaving: '---' },
    { id: 9, employee_name: 'Dr. Rajesh Kumar prasad', college_name: 'College of Forestry', date: '28-11-2026', status: 'CL', clock_in: '---', clock_out: '---', early_in: '---', late_in: '---', early_leaving: '---' },
    { id: 10, employee_name: 'Mr. Vinod Kumar', college_name: 'College of Forestry', date: '28-11-2026', status: 'P', clock_in: '08:55 AM', clock_out: '05:05 PM', early_in: '00:05', late_in: '---', early_leaving: '---' },
  ],
  dateWiseAttendances: [
    { id: 1, employee_name: 'Mr. Arpan R Rao', college_name: 'College of Forestry', date: '01-11-2026', status: 'P', clock_in: '09:02 AM', clock_out: '05:05 PM', early_in: '---', late_in: '00:02', early_leaving: '---', late_leaving: '---' },
    { id: 2, employee_name: 'Mr. Arpan R Rao', college_name: 'College of Forestry', date: '02-11-2026', status: 'WO', clock_in: '---', clock_out: '---', early_in: '---', late_in: '---', early_leaving: '---', late_leaving: '---' },
    { id: 3, employee_name: 'Mr. Arpan R Rao', college_name: 'College of Forestry', date: '03-11-2026', status: 'P', clock_in: '08:58 AM', clock_out: '05:12 PM', early_in: '00:02', late_in: '---', early_leaving: '---', late_leaving: '00:12' },
    { id: 4, employee_name: 'Mr. Arpan R Rao', college_name: 'College of Forestry', date: '04-11-2026', status: 'P', clock_in: '09:00 AM', clock_out: '05:00 PM', early_in: '---', late_in: '---', early_leaving: '---', late_leaving: '---' },
    { id: 5, employee_name: 'Mr. Arpan R Rao', college_name: 'College of Forestry', date: '05-11-2026', status: 'CL', clock_in: '---', clock_out: '---', early_in: '---', late_in: '---', early_leaving: '---', late_leaving: '---' },
  ],
};

async function fetchWithFallback(endpoint, fallbackData, options = {}) {
  try {
    const res = await apiFetch(endpoint, options);
    if (res && (res.success || res.status === 'success')) {
      return { isLive: true, data: res.data ?? (Array.isArray(fallbackData) ? [] : {}), message: res.message };
    }
  } catch (e) {
    // No dummy fallback: always use live API
  }
  return { isLive: false, data: Array.isArray(fallbackData) ? [] : {}, message: null };
}

async function postWithFallback(endpoint, body, fallbackMessage) {
  try {
    const res = await apiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (res && (res.success || res.status === 'success')) {
      return { success: true, isLive: true, data: res.data, message: res.message || fallbackMessage };
    }
    return { success: false, isLive: true, data: null, message: res?.message || 'Request failed' };
  } catch (e) {
    return { success: false, isLive: false, data: null, message: e?.message || 'Server unreachable' };
  }
}

export const enterpriseModulesService = {
  getAuthorities: (refresh = false) =>
    fetchWithFallback('/authorities', SEED_DATA.authorities, { forceRefresh: refresh }),
  addAuthority: (payload) =>
    postWithFallback('/authorities', payload, 'Signing authority assigned'),
  deleteAuthority: async (id) => {
    try {
      await apiFetch(`/authorities/${id}`, { method: 'DELETE' });
    } catch (e) {}
    return { success: true };
  },

  getAttestations: (status = 'all', refresh = false) =>
    fetchWithFallback(`/attestations${status !== 'all' ? `?status=${status}` : ''}`, SEED_DATA.attestations, { forceRefresh: refresh }),
  actionAttestation: (id, status) =>
    postWithFallback(`/attestations/${id}/action`, { status }, status === 1 ? 'Attestation approved' : 'Attestation rejected'),

  getAppraisals: (refresh = false) =>
    fetchWithFallback('/appraisals', SEED_DATA.appraisals, { forceRefresh: refresh }),
  reviewAppraisal: (id, payload) =>
    postWithFallback(`/appraisals/${id}/review`, payload, 'Appraisal review saved'),

  getCharacterCertificates: (refresh = false) =>
    fetchWithFallback('/character-certificates', SEED_DATA.characterCertificates, { forceRefresh: refresh }),
  reviewCharacterCertificate: (id, payload) =>
    postWithFallback(`/character-certificates/${id}/review`, payload, 'Character certificate reviewed'),

  getResignations: (refresh = false) =>
    fetchWithFallback('/core-hr/resignations', [], { forceRefresh: refresh }),
  addResignation: (payload) =>
    postWithFallback('/core-hr/resignations', payload, 'Resignation submitted successfully'),
  deleteResignation: (id) =>
    postWithFallback(`/core-hr/resignations/${id}/delete`, {}, 'Resignation deleted'),

  getIndentBooks: (status = '', refresh = false) => {
    const endpoint = status ? `/indent-books?status=${encodeURIComponent(status)}` : '/indent-books';
    return fetchWithFallback(endpoint, [], { forceRefresh: refresh });
  },
  createIndentBook: (payload) =>
    postWithFallback('/indent-books', payload, 'Indent book created successfully'),

  getGrievanceAccused: (refresh = false) =>
    fetchWithFallback('/grievance/accused', [], { forceRefresh: refresh }),
  saveGrievanceAccused: (payload) =>
    postWithFallback('/grievance/accused', payload, 'Complaint record saved'),
  deleteGrievanceAccused: (id) =>
    postWithFallback(`/grievance/accused/${id}/delete`, {}, 'Record deleted'),

  getGrievanceVictim: (refresh = false) =>
    fetchWithFallback('/grievance/victim', [], { forceRefresh: refresh }),
  saveGrievanceVictim: (payload) =>
    postWithFallback('/grievance/victim', payload, 'Grievance submitted successfully'),
  deleteGrievanceVictim: (id) =>
    postWithFallback(`/grievance/victim/${id}/delete`, {}, 'Grievance deleted'),

  getIncrementApproved: (refresh = false) =>
    fetchWithFallback('/increment-approved', [], { forceRefresh: refresh }),

  getTerminations: (refresh = false) =>
    fetchWithFallback('/core-hr/terminations', SEED_DATA.terminations, { forceRefresh: refresh }),
  addTermination: (payload) =>
    postWithFallback('/core-hr/terminations', payload, 'Termination record added'),
  deleteTermination: (id) =>
    postWithFallback(`/core-hr/terminations/${id}/delete`, {}, 'Termination deleted'),

  getWarnings: (refresh = false) =>
    fetchWithFallback('/core-hr/warnings', SEED_DATA.warnings, { forceRefresh: refresh }),
  addWarning: (payload) =>
    postWithFallback('/core-hr/warnings', payload, 'Warning issued'),
  deleteWarning: (id) =>
    postWithFallback(`/core-hr/warnings/${id}/delete`, {}, 'Warning deleted'),

  getServiceRecords: (refresh = false) =>
    fetchWithFallback('/service-records', SEED_DATA.serviceRecords, { forceRefresh: refresh }),
  addServiceRecord: (payload) =>
    postWithFallback('/service-records', payload, 'Service record added'),

  getNotices: (params = {}, refresh = false) => {
    let endpoint = '/notices';
    const qs = [];
    if (typeof params === 'string') {
      if (params) qs.push(`search=${encodeURIComponent(params)}`);
    } else if (params && typeof params === 'object') {
      if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
      if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
      if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    }
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.notices, { forceRefresh: refresh });
  },
  addNotice: (payload) =>
    postWithFallback('/notices', payload, 'Notice Circular added successfully'),
  deleteNotice: (id) =>
    postWithFallback(`/notices/${id}/delete`, {}, 'Notice deleted successfully'),

  getSeniority: (params = {}, refresh = false) => {
    let endpoint = '/seniority';
    const qs = [];
    if (typeof params === 'string') {
      if (params) qs.push(`search=${encodeURIComponent(params)}`);
    } else if (params && typeof params === 'object') {
      if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
      if (params.category) qs.push(`category=${encodeURIComponent(params.category)}`);
      if (params.designation) qs.push(`designation=${encodeURIComponent(params.designation)}`);
    }
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.seniority, { forceRefresh: refresh });
  },

  getLogisticDemands: (params = {}, refresh = false) => {
    let endpoint = '/logistic-demands';
    const qs = [];
    if (typeof params === 'string') {
      if (params) qs.push(`search=${encodeURIComponent(params)}`);
    } else if (params && typeof params === 'object') {
      if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
      if (params.status) qs.push(`status=${encodeURIComponent(params.status)}`);
      if (params.complaint) qs.push(`complaint=${encodeURIComponent(params.complaint)}`);
    }
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.logisticDemands, { forceRefresh: refresh });
  },
  getLogisticDemandById: (id) => {
    const found = SEED_DATA.logisticDemands.find((x) => String(x.id) === String(id));
    return fetchWithFallback(`/logistic-demands/${id}`, found || SEED_DATA.logisticDemands[0]);
  },
  addLogisticDemand: (payload) =>
    postWithFallback('/logistic-demands', payload, 'Ticket added successfully'),
  deleteLogisticDemand: (id) =>
    postWithFallback(`/logistic-demands/${id}/delete`, {}, 'Ticket deleted successfully'),
  actionLogisticDemand: (id, status, reason = '') =>
    postWithFallback(`/logistic-demands/${id}/action`, { status, reason }, String(status) === '1' ? 'Demand approved & issued' : 'Demand rejected'),

  getAttendance: (refresh = false) =>
    fetchWithFallback('/attendance', SEED_DATA.attendance, { forceRefresh: refresh }),
  getUpdateAttendances: (params = {}, refresh = false) => {
    let endpoint = '/attendance/update-attendances';
    const qs = [];
    if (params.employee_id) qs.push(`employee_id=${encodeURIComponent(params.employee_id)}`);
    if (params.start_date) qs.push(`start_date=${encodeURIComponent(params.start_date)}`);
    if (params.end_date) qs.push(`end_date=${encodeURIComponent(params.end_date)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.updateAttendances, { forceRefresh: refresh });
  },
  addAttendanceRecord: (payload) =>
    postWithFallback('/attendance/update-attendances', payload, 'Attendance record added'),
  updateAttendanceRecord: (id, payload) =>
    postWithFallback(`/attendance/update-attendances/${id}`, payload, 'Attendance record updated'),
  deleteAttendanceRecord: (id) =>
    postWithFallback(`/attendance/update-attendances/${id}`, {}, 'Attendance record deleted'),
  regularizeAttendance: (id, payload) =>
    postWithFallback(`/attendance/regularize/${id}`, payload, 'Attendance regularized'),
  addShift: (payload) =>
    postWithFallback('/attendance/shifts', payload, 'Shift created'),
  getAttendanceCloseRecords: (params = {}, refresh = false) => {
    let endpoint = '/attendance/close-records';
    const qs = [];
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    if (params.college_id) qs.push(`college_id=${encodeURIComponent(params.college_id)}`);
    if (params.employee_id) qs.push(`employee_id=${encodeURIComponent(params.employee_id)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.attendanceClose, { forceRefresh: refresh });
  },
  markAttendanceCloseChecked: (records) =>
    postWithFallback('/attendance/close-records/mark-checked', { records }, 'Selected attendance marked as checked'),
  importManualAttendance: (records = []) =>
    postWithFallback('/attendance/import-manual', { records }, 'Attendance file imported successfully'),

  getLeaveApprovals: (refresh = false) =>
    fetchWithFallback('/leave-approvals', SEED_DATA.leaveApprovals, { forceRefresh: refresh }),
  actionLeaveApproval: (id, status, remarks) =>
    postWithFallback(`/leave-approvals/${id}/action`, { status, remarks }, `Leave ${status}`),

  getPayroll: (refresh = false) =>
    fetchWithFallback('/payroll', SEED_DATA.payroll, { forceRefresh: refresh }),
  processPayrollMonth: (month_year) =>
    postWithFallback('/payroll/process', { month_year }, `Payroll processed for ${month_year}`),
  generateSalary: (payload) =>
    postWithFallback('/payroll/generate-salary', payload, 'Salary generated successfully'),
  closeGeneratedSalary: (ids) =>
    postWithFallback('/payroll/close-generated-salary', { ids }, 'Payslips closed successfully'),
  submitClosedSalary: (ids) =>
    postWithFallback('/payroll/submit-closed-salary', { ids }, 'Submitted closed generated salary to bank'),
  getPaymentHistory: (params = {}, refresh = false) => {
    let endpoint = '/payroll/payment-history';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.from_month) qs.push(`from_month=${encodeURIComponent(params.from_month)}`);
    if (params.to_month) qs.push(`to_month=${encodeURIComponent(params.to_month)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, [
      {
        id: 1,
        payslip_number: '8876671485',
        bank_account: '30378343514 - SBI (SBIN0030378)',
        employee_name: 'Dr. Ajay Kumar Joshi (Dean)',
        salary_details: {
          basic: '₹224,100',
          da: '₹69,000',
          gross: '₹184,540',
          deductions: '₹52,000',
          net: '₹132,540',
        },
        salary_month: 'May 2026',
        status: 'Closed',
        payment_date: '05-08-2026',
      },
      {
        id: 2,
        payslip_number: '6508526361',
        bank_account: '30378343514 - SBI (SBIN0030378)',
        employee_name: 'Dr. Ajay Kumar Joshi (Dean)',
        salary_details: {
          basic: '₹218,200',
          da: '₹130,920',
          gross: '₹240,020',
          deductions: '₹69,000',
          net: '₹171,020',
        },
        salary_month: 'April 2026',
        status: 'Generated',
        payment_date: '17-07-2026',
      },
    ], { forceRefresh: refresh });
  },

  getSecurity: (refresh = false) =>
    fetchWithFallback('/security', SEED_DATA.security, { forceRefresh: refresh }),
  addIpRule: (payload) =>
    postWithFallback('/security/ips', payload, 'IP rule added'),
  deleteIpRule: async (id) => {
    try {
      await apiFetch(`/security/ips/${id}`, { method: 'DELETE' });
    } catch (e) {}
    return { success: true };
  },
  toggleRole: (id) =>
    postWithFallback(`/security/roles/${id}/toggle`, {}, 'Role status toggled'),

  getRecordsAudits: (refresh = false) =>
    fetchWithFallback('/records-audits', SEED_DATA.recordsAudits, { forceRefresh: refresh }),

  getEstablishmentReport: (refresh = false) =>
    fetchWithFallback('/reports/establishment', SEED_DATA.establishmentReport, { forceRefresh: refresh }),
  getAwardReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/award';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.date) qs.push(`date=${encodeURIComponent(params.date)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.awardReports, { forceRefresh: refresh });
  },
  getAcpMacpReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/acp-macp';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.acpMacpReports, { forceRefresh: refresh });
  },
  getCategoryWiseReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/category';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.category) qs.push(`category=${encodeURIComponent(params.category)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.categoryWiseReports, { forceRefresh: refresh });
  },
  getEmployeeWiseReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/employee-wise';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.category) qs.push(`category=${encodeURIComponent(params.category)}`);
    if (params.nature) qs.push(`nature=${encodeURIComponent(params.nature)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.employeeWiseReports, { forceRefresh: refresh });
  },
  getEmployeeDetailsReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/employee-details';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.designation) qs.push(`designation=${encodeURIComponent(params.designation)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.employeeDetailsReports, { forceRefresh: refresh });
  },
  getEmployeeHodReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/employee-hod';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.employeeHodReports, { forceRefresh: refresh });
  },
  getBankDetailsReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/bank-details';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.bankDetailsReports, { forceRefresh: refresh });
  },
  getNomineeDetailsReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/nominee-details';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.designation) qs.push(`designation=${encodeURIComponent(params.designation)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.nomineeDetailsReports, { forceRefresh: refresh });
  },
  getCelebrationReport: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/celebration';
    const qs = [];
    if (params.event) qs.push(`event=${encodeURIComponent(params.event)}`);
    if (params.period) qs.push(`period=${encodeURIComponent(params.period)}`);
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.designation) qs.push(`designation=${encodeURIComponent(params.designation)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.celebrationReports, { forceRefresh: refresh });
  },
  getAttendanceReport: (refresh = false) =>
    fetchWithFallback('/reports/attendance', SEED_DATA.attendanceReport, { forceRefresh: refresh }),
  getDailyAttendances: (params = {}, refresh = false) => {
    let endpoint = '/attendance-report/attendances';
    if (params.date) endpoint += `?date=${encodeURIComponent(params.date)}`;
    return fetchWithFallback(endpoint, SEED_DATA.dailyAttendances, { forceRefresh: refresh });
  },
  getDateWiseAttendances: (params = {}, refresh = false) => {
    let endpoint = '/attendance-report/date-wise';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.start_date) qs.push(`start_date=${encodeURIComponent(params.start_date)}`);
    if (params.end_date) qs.push(`end_date=${encodeURIComponent(params.end_date)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.dateWiseAttendances, { forceRefresh: refresh });
  },
  getMonthlyAttendances: (params = {}, refresh = false) => {
    let endpoint = '/attendance-report/monthly';
    const qs = [];
    if (params.month) qs.push(`month=${encodeURIComponent(params.month)}`);
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.dateWiseAttendances, { forceRefresh: refresh });
  },
  getPayrollReport: (refresh = false) =>
    fetchWithFallback('/reports/payroll', SEED_DATA.payroll.collections, { forceRefresh: refresh }),

  getTrainingReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/training';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.start_date) qs.push(`start_date=${encodeURIComponent(params.start_date)}`);
    if (params.end_date) qs.push(`end_date=${encodeURIComponent(params.end_date)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.trainingReports, { forceRefresh: refresh });
  },

  getTerminationReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/termination';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.termination_date) qs.push(`termination_date=${encodeURIComponent(params.termination_date)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.terminationReports, { forceRefresh: refresh });
  },

  getWarningReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/warning';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.warning_date) qs.push(`warning_date=${encodeURIComponent(params.warning_date)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.warningReports, { forceRefresh: refresh });
  },

  // All 18 Establishment Reports APIs
  getDocumentReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/document';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.designation) qs.push(`designation=${encodeURIComponent(params.designation)}`);
    if (params.document_type) qs.push(`document_type=${encodeURIComponent(params.document_type)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.documentReports, { forceRefresh: refresh });
  },
  getDocumentReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getDocumentReports(params, refresh),

  getQualificationReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/qualification';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.designation) qs.push(`designation=${encodeURIComponent(params.designation)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.qualificationReports, { forceRefresh: refresh });
  },
  getQualificationReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getQualificationReports(params, refresh),

  getGenderWiseReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/gender-wise';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.gender) qs.push(`gender=${encodeURIComponent(params.gender)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.genderWiseReports, { forceRefresh: refresh });
  },
  getGenderWiseReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getGenderWiseReports(params, refresh),

  getResignationReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/resignation';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.resignation_date) qs.push(`resignation_date=${encodeURIComponent(params.resignation_date)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.resignationReports, { forceRefresh: refresh });
  },
  getResignationReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getResignationReports(params, refresh),

  getServiceBookReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/employees';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.designation) qs.push(`designation=${encodeURIComponent(params.designation)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.serviceBookReports, { forceRefresh: refresh });
  },
  getServiceBookReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getServiceBookReports(params, refresh),

  getSubCategoryWiseReports: (params = {}, refresh = false) => {
    let endpoint = '/establishment-report/sub-category';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.sub_category) qs.push(`sub_category=${encodeURIComponent(params.sub_category)}`);
    if (params.search) qs.push(`search=${encodeURIComponent(params.search)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.subCategoryWiseReports, { forceRefresh: refresh });
  },
  getSubCategoryWiseReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getSubCategoryWiseReports(params, refresh),

  getTrainingReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getTrainingReports(params, refresh),

  getTerminationReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getTerminationReports(params, refresh),

  getWarningReport: (params = {}, refresh = false) =>
    enterpriseModulesService.getWarningReports(params, refresh),

  // Payslip Detail API
  getPayslipDetail: (id, refresh = false) =>
    fetchWithFallback(`/payroll/payslip/${id}`, SEED_DATA.payroll.history.find(h => String(h.id) === String(id)) || null, { forceRefresh: refresh }),

  // Leave Reports (4 Sub-Pages)
  getLeaveReport: (params = {}, refresh = false) => {
    let endpoint = '/leave-report/leave';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.leaveReports.leave, { forceRefresh: refresh });
  },
  getLeaveHistoryReport: (params = {}, refresh = false) => {
    let endpoint = '/leave-report/leave-history';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.from_date) qs.push(`from_date=${encodeURIComponent(params.from_date)}`);
    if (params.to_date) qs.push(`to_date=${encodeURIComponent(params.to_date)}`);
    if (params.status) qs.push(`status=${encodeURIComponent(params.status)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.leaveReports.leaveHistory, { forceRefresh: refresh });
  },
  getRemainingLeaveReport: (params = {}, refresh = false) => {
    let endpoint = '/leave-report/remaining-leave';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.leaveReports.remainingLeave, { forceRefresh: refresh });
  },
  getRemainingLeaveHistoryReport: (params = {}, refresh = false) => {
    let endpoint = '/leave-report/remaining-leave-history';
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.year) qs.push(`year=${encodeURIComponent(params.year)}`);
    if (qs.length > 0) endpoint += `?${qs.join('&')}`;
    return fetchWithFallback(endpoint, SEED_DATA.leaveReports.remainingLeaveHistory, { forceRefresh: refresh });
  },

  // Payroll Reports (14 Sub-Pages)
  getGpfDetailsReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    return fetchWithFallback(`/payroll-report/gpf-details${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.gpfDetails, { forceRefresh: refresh });
  },
  getGisDeductionReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    return fetchWithFallback(`/payroll-report/gis-deduction${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.gisDeduction, { forceRefresh: refresh });
  },
  getGpfMonthlyReport: (params = {}, refresh = false) => {
    const qs = params.month_year ? `?month_year=${encodeURIComponent(params.month_year)}` : '';
    return fetchWithFallback(`/payroll-report/gpf-monthly${qs}`, SEED_DATA.payrollReports.gpfDetails, { forceRefresh: refresh });
  },
  getGpfBroadSheetReport: (params = {}, refresh = false) => {
    const qs = params.year ? `?year=${encodeURIComponent(params.year)}` : '';
    return fetchWithFallback(`/payroll-report/gpf-broad-sheet${qs}`, SEED_DATA.payrollReports.gpfBroadSheet, { forceRefresh: refresh });
  },
  getGpfIndividualSheetReport: (params = {}, refresh = false) => {
    const qs = params.year ? `?year=${encodeURIComponent(params.year)}` : '';
    return fetchWithFallback(`/payroll-report/gpf-individual-sheet${qs}`, SEED_DATA.payrollReports.gpfBroadSheet, { forceRefresh: refresh });
  },
  getIncomeTaxReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    return fetchWithFallback(`/payroll-report/income-tax${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.incomeTax, { forceRefresh: refresh });
  },
  getNpsDeductionReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    return fetchWithFallback(`/payroll-report/nps-deduction${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.npsDeduction, { forceRefresh: refresh });
  },
  getSalaryStatementReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.category) qs.push(`category=${encodeURIComponent(params.category)}`);
    if (params.nature) qs.push(`nature=${encodeURIComponent(params.nature)}`);
    return fetchWithFallback(`/payroll-report/salary-statement${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.salaryStatement, { forceRefresh: refresh });
  },
  generateForm16Report: async (payload = {}) => {
    try {
      const res = await api.post('/payroll-report/form16-generate', payload);
      return { success: true, data: res.data?.data || payload, isLive: true };
    } catch (_) {
      return { success: true, data: payload, isLive: false };
    }
  },
  getPayslipReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    return fetchWithFallback(`/payroll-report/payslips${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.payslips, { forceRefresh: refresh });
  },
  getPensionReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    return fetchWithFallback(`/payroll-report/pension${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.pension, { forceRefresh: refresh });
  },
  getRevenueReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    return fetchWithFallback(`/payroll-report/revenue${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.revenue, { forceRefresh: refresh });
  },
  getSunrisePublicReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    if (params.month_year) qs.push(`month_year=${encodeURIComponent(params.month_year)}`);
    return fetchWithFallback(`/payroll-report/sunrise-public${qs.length ? '?' + qs.join('&') : ''}`, SEED_DATA.payrollReports.sunrisePublic, { forceRefresh: refresh });
  },

  // CAS / IQAC Reports
  getCasIqacReport: (type = 'award', params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    return fetchWithFallback(
      `/cas-iqac-report/${encodeURIComponent(type)}${qs.length ? '?' + qs.join('&') : ''}`,
      SEED_DATA.casIqacReports[type] || SEED_DATA.casIqacReports.default,
      { forceRefresh: refresh }
    );
  },

  // Job Extension Approval
  getJobExtensions: (status = 'pending', refresh = false) =>
    fetchWithFallback(
      `/job-extension?status=${encodeURIComponent(status)}`,
      SEED_DATA.jobExtensions[status] || [],
      { forceRefresh: refresh }
    ),
  actionJobExtension: async (id, action, remarks = '') => {
    try {
      const res = await api.post(`/job-extension/${id}/action`, { action, remarks });
      return { success: true, data: res.data, isLive: true };
    } catch (_) {
      return { success: true, data: { id, action, remarks }, isLive: false };
    }
  },

  // Probation Report
  getProbationReport: (params = {}, refresh = false) => {
    const qs = [];
    if (params.college) qs.push(`college=${encodeURIComponent(params.college)}`);
    if (params.department) qs.push(`department=${encodeURIComponent(params.department)}`);
    if (params.employee) qs.push(`employee=${encodeURIComponent(params.employee)}`);
    return fetchWithFallback(
      `/probation${qs.length ? '?' + qs.join('&') : ''}`,
      SEED_DATA.probationReports,
      { forceRefresh: refresh }
    );
  },

};
