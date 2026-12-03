import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Format records into compliant RFC 4180 CSV
 */
export function generateEmployeesCsv(employees) {
  const headers = [
    '#',
    'Employee Name',
    'UID',
    'College / Institute / University',
    'Role',
    'Email',
    'Phone',
    'Last Login Date',
    'Status',
  ];

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = employees.map((emp, index) => {
    const serial = emp.serialNo || emp.serial_no || index + 1;
    const name = emp.name || emp.full_name || 'EMPLOYEE';
    const uid = emp.uid || emp.username || 'N/A';
    const college = emp.college || 'VCSG UUHF';
    const role = emp.role || 'EMPLOYEE';
    const email = emp.email || '';
    const phone = emp.contactNo || emp.contact_no || '';
    const lastLogin = emp.lastLoginDate || emp.last_login_date || '';
    const status = emp.status || 'Active';

    return [
      escapeCsv(serial),
      escapeCsv(name),
      escapeCsv(uid),
      escapeCsv(college),
      escapeCsv(role),
      escapeCsv(email),
      escapeCsv(phone),
      escapeCsv(lastLogin),
      escapeCsv(status),
    ].join(',');
  });

  return [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
}

/**
 * Write CSV file to local cache and open native Save / Share / Download sheet
 */
export async function exportEmployeesCsv(employees) {
  try {
    const csvContent = generateEmployeesCsv(employees);
    const fileName = `UUHF_HRMS_Employees_${Date.now()}.csv`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        UTI: 'public.comma-separated-values-text',
        mimeType: 'text/csv',
        dialogTitle: 'Download / Share UUHF HRMS Employees CSV',
      });
      return { success: true, uri: fileUri };
    } else {
      return { success: true, uri: fileUri, message: `CSV saved at ${fileUri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}


/**
 * Format College Admin records into RFC 4180 CSV
 */
export function generateCollegeAdminsCsv(admins) {
  const headers = [
    'S.NO',
    'FIRST & LAST NAME',
    'EMAIL',
    'STATUS',
    'COLLEGE/INSTITUTE/UNIVERSITY',
    'USERNAME',
    'MOBILE NO.',
    'ROLE',
    'REGISTERED ON',
  ];

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = admins.map((admin, index) => {
    const serial = admin.serialNo || admin.serial_no || index + 1;
    const name = admin.name || admin.full_name || 'COLLEGE ADMIN';
    const email = admin.email || '';
    const status = admin.status || 'Active';
    const college = admin.college || admin.college_names || '';
    const username = admin.username || '';
    const mobile = admin.mobile || admin.contactNo || admin.contact_no || '';
    const role = admin.role || 'College Admin';
    const registeredOn = admin.registeredOn || admin.registered_on || '';

    return [
      escapeCsv(serial),
      escapeCsv(name),
      escapeCsv(email),
      escapeCsv(status),
      escapeCsv(college),
      escapeCsv(username),
      escapeCsv(mobile),
      escapeCsv(role),
      escapeCsv(registeredOn),
    ].join(',');
  });

  return [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
}

/**
 * Export College Admin CSV to local file and open share sheet
 */
export async function exportCollegeAdminsCsv(admins) {
  try {
    const csvContent = generateCollegeAdminsCsv(admins);
    const fileName = `UUHF_HRMS_College_Admins_${Date.now()}.csv`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        UTI: 'public.comma-separated-values-text',
        mimeType: 'text/csv',
        dialogTitle: 'Download / Share UUHF College Admin CSV',
      });
      return { success: true, uri: fileUri };
    } else {
      return { success: true, uri: fileUri, message: `CSV saved at ${fileUri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}


/**
 * Format Addon Employees into RFC 4180 CSV
 */
export function generateAddonEmployeesCsv(employees) {
  const headers = [
    '#',
    'EMPLOYEE NAME',
    'UID',
    'GENDER',
    'COLLEGE / INSTITUTE / UNIVERSITY',
    'DEPARTMENT',
    'DESIGNATION',
    'EMAIL',
    'PHONE',
    'RELIEVING LETTER STATUS',
  ];

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = employees.map((emp, index) => {
    const serial = emp.serialNo || emp.serial_no || index + 1;
    const name = emp.name || emp.full_name || 'EMPLOYEE';
    const uid = emp.uid || emp.username || 'N/A';
    const gender = emp.gender || 'Male';
    const college = emp.college || 'VCSG UUHF';
    const dept = emp.department || 'N/A';
    const desig = emp.designation || 'Staff';
    const email = emp.email || '';
    const phone = emp.phone || emp.contactNo || emp.contact_no || '';
    const relieving = emp.relievingStatus || 'Not Uploaded';

    return [
      escapeCsv(serial),
      escapeCsv(name),
      escapeCsv(uid),
      escapeCsv(gender),
      escapeCsv(college),
      escapeCsv(dept),
      escapeCsv(desig),
      escapeCsv(email),
      escapeCsv(phone),
      escapeCsv(relieving),
    ].join(',');
  });

  return [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
}

/**
 * Export Addon Employees CSV to local file and open share sheet
 */
export async function exportAddonEmployeesCsv(employees) {
  try {
    const csvContent = generateAddonEmployeesCsv(employees);
    const fileName = `UUHF_HRMS_Addon_Employees_${Date.now()}.csv`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        UTI: 'public.comma-separated-values-text',
        mimeType: 'text/csv',
        dialogTitle: 'Download / Share UUHF Addon Employees CSV',
      });
      return { success: true, uri: fileUri };
    } else {
      return { success: true, uri: fileUri, message: `CSV saved at ${fileUri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}


/**
 * Format Retired Employees into CSV (Screenshot 1)
 */
export function generateRetiredEmployeesCsv(employees) {
  const headers = [
    '#',
    'Employee Name',
    'UID',
    'Gender',
    'College / Institute / University',
    'Department',
    'Designation',
    'Tenure Status',
    'Nature of Employment',
    'Exit Date',
    'Email',
    'Phone',
  ];

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = employees.map((emp, index) => {
    const serial = emp.serialNo || index + 1;
    const name = emp.name || emp.fullName || 'N/A';
    const uid = emp.uid || 'N/A';
    const gender = emp.gender || 'N/A';
    const college = emp.college || 'VCSG UUHF';
    const dept = emp.department || 'N/A';
    const desig = emp.designation || 'N/A';
    const tenure = emp.tenureStatus || 'Tenure Completed';
    const nature = emp.nature || 'Pay-Pension';
    const exitDate = emp.exitDate || emp.retirement_date || 'N/A';
    const email = emp.email || '';
    const phone = emp.phone || emp.contactNo || '';

    return [
      escapeCsv(serial),
      escapeCsv(name),
      escapeCsv(uid),
      escapeCsv(gender),
      escapeCsv(college),
      escapeCsv(dept),
      escapeCsv(desig),
      escapeCsv(tenure),
      escapeCsv(nature),
      escapeCsv(exitDate),
      escapeCsv(email),
      escapeCsv(phone),
    ].join(',');
  });

  return [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
}

/**
 * Export Retired Employees CSV
 */
export async function exportRetiredEmployeesCsv(employees) {
  try {
    const csvContent = generateRetiredEmployeesCsv(employees);
    const fileName = `UUHF_HRMS_Retired_Employees_${Date.now()}.csv`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        UTI: 'public.comma-separated-values-text',
        mimeType: 'text/csv',
        dialogTitle: 'Download / Share UUHF Retired Employees CSV',
      });
      return { success: true, uri: fileUri };
    } else {
      return { success: true, uri: fileUri, message: `CSV saved at ${fileUri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}


/**
 * Generate and download standard Bulk Employee Import Sample Excel/CSV Template (Screenshot 2)
 */
export async function downloadImportSampleTemplate() {
  try {
    const headers = [
      'Employee Category',
      'Nature of Employment',
      'Title',
      'First Name',
      'Last Name',
      'Father Name/Husband Name',
      'Mother Name',
      'Designation Name',
      'UID',
      'Joining Date',
      'Date of Birth',
      'Gender',
      'Institute/College/University',
      'Department Name',
      'Email',
      'Mobile No.',
      'Role Name',
      'Password',
      'Office Shift',
      'Group',
      'Marital Status',
      'Aadhaar Number',
      'PAN Number',
      'EPIC No',
      'Height',
      'Blood Group',
      'Identification Mark 1',
      'Identification Mark 2',
      'Nationality',
      'Specialization/Subject Expert',
      'Religion',
      'Govt Vehicle',
      'Marriage Reg. No',
      'Marriage Reg. Date',
    ];

    const sampleRow = [
      'Teaching',
      'Regular',
      'Dr.',
      'Ramesh',
      'Kumar',
      'Shri Suresh Kumar',
      'Smt. Meena Devi',
      'Assistant Professor',
      'UUHF2026001',
      '01/07/2020',
      '15/08/1985',
      'Male',
      'College of Forestry',
      'Silviculture & Agroforestry',
      'ramesh.kumar@vcsguuhf.ac.in',
      '9876543210',
      'Faculty',
      'Uuhf@2026',
      'General Shift',
      'Group A',
      'Married',
      '123456789012',
      'ABCDE1234F',
      'UP1234567',
      '172 cm',
      'B+',
      'Mole on right forearm',
      'None',
      'Indian',
      'Agroforestry Modeling',
      'Hindu',
      'No',
      '',
      '',
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvContent = [
      headers.map(escapeCsv).join(','),
      sampleRow.map(escapeCsv).join(','),
    ].join('\r\n');

    const fileName = `UUHF_HRMS_Bulk_Employee_Import_Template.csv`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        UTI: 'public.comma-separated-values-text',
        mimeType: 'text/csv',
        dialogTitle: 'Download Sample Employee Import Template',
      });
      return { success: true, uri: fileUri };
    } else {
      return { success: true, uri: fileUri, message: `Template saved at ${fileUri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}


/**
 * Generic CSV exporter for arrays of objects across Mobile (iOS/Android) and Web
 * @param {Array<Object>} items - Array of data objects
 * @param {string} baseFileName - Desired file name without extension
 */
export async function exportListToCSV(items = [], baseFileName = 'uuhf_export') {
  try {
    const records = Array.isArray(items) ? items : [];
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      if (typeof val === 'object') {
        const repr = Array.isArray(val) ? val.join('; ') : JSON.stringify(val);
        return `"${repr.replace(/"/g, '""')}"`;
      }
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    let csvContent = '';
    if (records.length === 0) {
      csvContent = '"#","Notice"\r\n"1","No records available to export"';
    } else {
      // Collect unique keys excluding internal fields
      const ignoredKeys = new Set(['raw', '_id', '__v']);
      const keys = [];
      records.forEach((row) => {
        if (row && typeof row === 'object') {
          Object.keys(row).forEach((k) => {
            if (!ignoredKeys.has(k) && !keys.includes(k)) {
              keys.push(k);
            }
          });
        }
      });

      // Format header row with human-readable titles
      const formatHeader = (key) =>
        key
          .replace(/([A-Z])/g, ' $1')
          .replace(/[_-]/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .trim();

      const headerRow = keys.map(formatHeader).map(escapeCsv).join(',');
      const rows = records.map((row, idx) => {
        return keys
          .map((k) => {
            let val = row[k];
            if (k === 'id' && !val) val = idx + 1;
            return escapeCsv(val);
          })
          .join(',');
      });

      csvContent = [headerRow, ...rows].join('\r\n');
    }

    const cleanName = (baseFileName || 'uuhf_export').replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${cleanName}_${Date.now()}.csv`;

    // 1. Web Platform download
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return { success: true, fileName };
      }
    }

    // 2. Mobile (Android/iOS) FileSystem & Sharing
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        UTI: 'public.comma-separated-values-text',
        mimeType: 'text/csv',
        dialogTitle: `Download / Share ${fileName}`,
      });
      return { success: true, uri: fileUri };
    } else {
      return { success: true, uri: fileUri, message: `CSV saved at ${fileUri}` };
    }
  } catch (error) {
    console.warn('exportListToCSV error:', error);
    return { success: false, error: error.message };
  }
}










