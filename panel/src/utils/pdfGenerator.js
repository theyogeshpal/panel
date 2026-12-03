import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Generates an HTML string mirroring the exact web portal PDF export from screenshot
 */
export function generateEmployeesHtml(employees) {
  const rowsHtml = employees
    .map((emp, index) => {
      const serial = emp.serialNo || emp.serial_no || index + 1;
      const name = (emp.name || emp.full_name || 'EMPLOYEE').toUpperCase();
      const uid = (emp.uid || emp.username || 'N/A').toUpperCase();
      const college = (emp.college || 'VCSG UUHF').toUpperCase();
      const role = (emp.role || 'EMPLOYEE').toUpperCase();
      const email = emp.email || '';
      const phone = emp.contactNo || emp.contact_no || '';
      const lastLogin = emp.lastLoginDate || emp.last_login_date || '';
      const status = emp.status || 'Active';

      return `
        <tr style="border-bottom: 1px solid #E5E7EB;">
          <td style="padding: 10px 8px; vertical-align: top; font-weight: bold; color: #111827;">${serial}</td>
          <td style="padding: 10px 8px; vertical-align: top;">
            <div style="font-weight: bold; color: #111827; margin-bottom: 3px;">${name}</div>
            <div style="font-size: 9.5px; color: #374151; line-height: 14px;">
              <b>UID :</b> &nbsp;${uid}
            </div>
            <div style="font-size: 9.5px; color: #374151; line-height: 14px;">
              <b>COLLEGE/INSTITUTE/UNIVERSITY :</b> &nbsp;${college}
            </div>
            <div style="font-size: 9.5px; color: #374151; line-height: 14px;">
              <b>ROLE :</b> ${role}
            </div>
          </td>
          <td style="padding: 10px 8px; vertical-align: top; color: #1F2937;">
            ${email ? `<div style="margin-bottom: 3px;">${email}</div>` : ''}
            ${phone ? `<div>${phone}</div>` : ''}
          </td>
          <td style="padding: 10px 8px; vertical-align: top; color: #1F2937; font-size: 10px;">
            ${lastLogin ? `Last Login Date : ${lastLogin}` : 'Last Login Date : '}
          </td>
          <td style="padding: 10px 8px; vertical-align: top; color: #111827; font-weight: 500;">
            ${status}
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>UUHF HRMS - Employees List</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 15mm 10mm 15mm 10mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            color: #111827;
            margin: 0;
            padding: 10px;
            background-color: #FFFFFF;
          }
          .title {
            text-align: center;
            font-size: 22px;
            font-weight: 800;
            margin-bottom: 22px;
            color: #111827;
            letter-spacing: 0.5px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
          }
          th {
            background-color: #EEF2FF;
            color: #4338CA;
            text-align: left;
            padding: 10px 8px;
            font-size: 11px;
            font-weight: 700;
            border-bottom: 2px solid #C7D2FE;
          }
          td {
            padding: 8px;
            font-size: 10px;
          }
          tr:nth-child(even) {
            background-color: #FAFAFA;
          }
        </style>
      </head>
      <body>
        <div class="title">UUHF HRMS</div>
        <table>
          <thead>
            <tr>
              <th style="width: 35px;">#</th>
              <th>Employee</th>
              <th>Contact</th>
              <th>Login Info</th>
              <th style="width: 65px;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * Generates and downloads / shares the PDF
 */
export async function exportEmployeesPdf(employees) {
  try {
    const html = generateEmployeesHtml(employees);

    // 1. Generate PDF file using expo-print
    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    // 2. Share or save the PDF file using expo-sharing
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Download / Share UUHF HRMS Employees PDF',
      });
      return { success: true, uri };
    } else {
      return { success: true, uri, message: `PDF generated at ${uri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Generates an HTML string mirroring the Addon Employee Directory table from screenshot
 */
export function generateAddonEmployeesHtml(employees) {
  const rowsHtml = employees
    .map((emp, index) => {
      const serial = emp.serialNo || emp.serial_no || index + 1;
      const name = emp.name || emp.full_name || 'EMPLOYEE';
      const uid = emp.uid || emp.username || 'N/A';
      const gender = emp.gender || 'Male';
      const college = emp.college || 'VCSG UUHF';
      const dept = emp.department || 'N/A';
      const desig = emp.designation || 'Staff';
      const email = emp.email || '—';
      const phone = emp.phone || emp.contactNo || emp.contact_no || '—';
      const relieving = emp.relievingStatus || 'Not Uploaded';

      return `
        <tr style="border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 10px 8px; vertical-align: top; text-align: center; font-weight: bold; color: #1E293B;">${serial}</td>
          <td style="padding: 10px 8px; vertical-align: top;">
            <div style="font-weight: 700; color: #1E293B; font-size: 11px;">${name}</div>
            <div style="font-size: 9.5px; color: #64748B; margin-top: 2px;"><b>UID:</b> ${uid}</div>
            <div style="font-size: 9.5px; color: #64748B;"><b>Gender:</b> ${gender}</div>
          </td>
          <td style="padding: 10px 8px; vertical-align: top;">
            <div style="font-size: 10px; color: #0284C7; font-weight: 600;"><b>College:</b> ${college}</div>
            <div style="font-size: 9.5px; color: #475569;"><b>Department:</b> ${dept}</div>
            <div style="font-size: 9.5px; color: #475569;"><b>Designation:</b> ${desig}</div>
          </td>
          <td style="padding: 10px 8px; vertical-align: top; font-size: 9.5px; color: #475569;">
            <div>${email}</div>
            <div>${phone}</div>
          </td>
          <td style="padding: 10px 8px; vertical-align: top; text-align: center;">
            <span style="background-color: #F1F5F9; color: #64748B; font-size: 9.5px; font-weight: 600; padding: 3px 8px; border-radius: 9999px; border: 1px solid #CBD5E1;">
              ${relieving}
            </span>
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>UUHF HRMS - Addon Employee Directory</title>
        <style>
          @page {
            size: A4 landscape;
            margin: 12mm 10mm 12mm 10mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            color: #1E293B;
            margin: 0;
            padding: 12px;
            background-color: #FFFFFF;
          }
          .header-box {
            text-align: center;
            padding-bottom: 12px;
            margin-bottom: 14px;
            border-bottom: 2px solid #4F46E5;
          }
          .title {
            font-size: 20px;
            font-weight: 800;
            color: #5B21B6;
            margin: 0;
          }
          .subtitle {
            font-size: 11.5px;
            color: #4338CA;
            margin-top: 4px;
            font-weight: 600;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
          }
          th {
            background-color: #4338CA;
            color: #FFFFFF;
            text-align: left;
            padding: 9px 8px;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.5px;
            text-transform: uppercase;
          }
          tr:nth-child(even) {
            background-color: #F8FAFC;
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="title">UUHF HRMS - Addon Employee Directory</div>
          <div class="subtitle">Manage, search, and filter all registered institution employees</div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">#</th>
              <th>EMPLOYEE</th>
              <th>INSTITUTE / COLLEGE / UNIVERSITY</th>
              <th>CONTACT</th>
              <th style="width: 120px; text-align: center;">RELIEVING LETTER</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * Export Addon Employee Directory PDF
 */
export async function exportAddonEmployeesPdf(employees) {
  try {
    const html = generateAddonEmployeesHtml(employees);

    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Download / Share UUHF Addon Employee Directory PDF',
      });
      return { success: true, uri };
    } else {
      return { success: true, uri, message: `PDF generated at ${uri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Generates an HTML string mirroring the College Admin table from web portal screenshot
 */
export function generateCollegeAdminsHtml(admins) {
  const rowsHtml = admins
    .map((admin, index) => {
      const serial = admin.serialNo || admin.serial_no || index + 1;
      const name = admin.name || admin.full_name || 'COLLEGE ADMIN';
      const email = admin.email || '—';
      const status = admin.status || 'Active';
      const college = admin.college || admin.college_names || '—';
      const username = admin.username || '—';
      const mobile = admin.mobile || admin.contactNo || admin.contact_no || '—';
      const role = admin.role || 'College Admin';

      return `
        <tr style="border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 10px 8px; vertical-align: middle; text-align: center; font-weight: bold; color: #1E293B;">${serial}</td>
          <td style="padding: 10px 8px; vertical-align: middle;">
            <div style="font-weight: 600; color: #1E293B; font-size: 11px;">${name}</div>
          </td>
          <td style="padding: 10px 8px; vertical-align: middle; color: #64748B; font-size: 10px;">${email}</td>
          <td style="padding: 10px 8px; vertical-align: middle; text-align: center;">
            <span style="background-color: #E6F7F5; color: #0D9488; font-weight: 600; font-size: 9.5px; padding: 3px 8px; border-radius: 9999px; border: 1px solid #CCFBF1;">
              ${status}
            </span>
          </td>
          <td style="padding: 10px 8px; vertical-align: middle;">
            <span style="background-color: #EEF2FF; color: #3730A3; font-weight: 600; font-size: 9.5px; padding: 3px 8px; border-radius: 6px; border: 1px solid #C7D2FE;">
              ${college}
            </span>
          </td>
          <td style="padding: 10px 8px; vertical-align: middle; color: #475569; font-weight: 500; font-size: 10px;">${username}</td>
          <td style="padding: 10px 8px; vertical-align: middle; color: #64748B; font-size: 10px;">${mobile}</td>
          <td style="padding: 10px 8px; vertical-align: middle;">
            <span style="background-color: #F8FAFC; color: #475569; font-weight: 600; font-size: 9.5px; padding: 3px 7px; border-radius: 6px; border: 1px solid #E2E8F0;">
              ${role}
            </span>
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>UUHF HRMS - College Admin Roster</title>
        <style>
          @page {
            size: A4 landscape;
            margin: 12mm 10mm 12mm 10mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            color: #1E293B;
            margin: 0;
            padding: 12px;
            background-color: #FFFFFF;
          }
          .header-box {
            text-align: center;
            padding-bottom: 14px;
            margin-bottom: 16px;
            border-bottom: 2px solid #4F46E5;
          }
          .title {
            font-size: 20px;
            font-weight: 800;
            color: #5B21B6;
            margin: 0;
          }
          .subtitle {
            font-size: 12px;
            color: #4338CA;
            margin-top: 4px;
            font-weight: 600;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
          }
          th {
            background-color: #4338CA;
            color: #FFFFFF;
            text-align: left;
            padding: 9px 8px;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.5px;
            text-transform: uppercase;
          }
          tr:nth-child(even) {
            background-color: #F8FAFC;
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="title">UUHF HRMS - College Admin</div>
          <div class="subtitle">Manage college administrators, account access, status and college assignments</div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">S.NO</th>
              <th>FIRST & LAST NAME</th>
              <th>EMAIL</th>
              <th style="width: 75px; text-align: center;">STATUS</th>
              <th>COLLEGE/INSTITUTE/UNIVERSITY</th>
              <th>USERNAME</th>
              <th>MOBILE NO.</th>
              <th>ROLE</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * Export College Admin PDF using expo-print & expo-sharing
 */
export async function exportCollegeAdminsPdf(admins) {
  try {
    const html = generateCollegeAdminsHtml(admins);

    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Download / Share UUHF College Admin Report',
      });
      return { success: true, uri };
    } else {
      return { success: true, uri, message: `PDF generated at ${uri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Generate Retired Employee Directory HTML report (Screenshot 1)
 */
export function generateRetiredEmployeesHtml(employees) {
  const rowsHtml = employees
    .map((emp, index) => {
      const serial = emp.serialNo || index + 1;
      const name = emp.name || emp.fullName || 'N/A';
      const uid = emp.uid || 'N/A';
      const gender = emp.gender || 'Male';
      const college = emp.college || 'VCSG UUHF';
      const dept = emp.department || 'N/A';
      const desig = emp.designation || 'N/A';
      const tenure = emp.tenureStatus || 'Tenure Completed';
      const nature = emp.nature || 'Pay-Pension';
      const exitDate = emp.exitDate || emp.retirement_date || 'N/A';
      const email = emp.email || '';
      const phone = emp.phone || emp.contactNo || '';

      return `
        <tr style="border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 10px 8px; vertical-align: top; text-align: center; font-weight: bold; color: #475569;">${serial}</td>
          <td style="padding: 10px 8px; vertical-align: top;">
            <div style="font-weight: 700; color: #1E293B; font-size: 13px;">${name}</div>
            <div style="font-size: 11px; color: #0284C7; margin-top: 2px;">UID: ${uid}</div>
            <div style="font-size: 11px; color: #64748B;">Gender: ${gender}</div>
          </td>
          <td style="padding: 10px 8px; vertical-align: top; font-size: 11px;">
            <div style="color: #0891B2;"><b>College/Institute/University:</b> ${college}</div>
            <div style="color: #0891B2; margin-top: 2px;"><b>Department:</b> ${dept}</div>
            <div style="color: #0891B2; margin-top: 2px;"><b>Designation:</b> ${desig}</div>
          </td>
          <td style="padding: 10px 8px; vertical-align: top; font-size: 11px;">
            <span style="display: inline-block; background-color: #EA580C; color: #FFFFFF; font-size: 10px; font-weight: bold; padding: 2px 8px; border-radius: 12px; margin-bottom: 4px;">⏱ ${tenure}</span>
            <div style="color: #334155;"><b>Nature:</b> ${nature}</div>
            <div style="color: #0284C7; font-weight: 600;"><b>Exit Date:</b> ${exitDate}</div>
          </td>
          <td style="padding: 10px 8px; vertical-align: top; font-size: 11px; color: #334155;">
            ${email ? `<div>✉ ${email}</div>` : ''}
            ${phone ? `<div style="margin-top: 3px;">📞 ${phone}</div>` : ''}
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>UUHF HRMS - Retired Employee Directory</title>
        <style>
          @page {
            size: A4 landscape;
            margin: 12mm 10mm 12mm 10mm;
          }
          body {
            font-family: Arial, Helvetica, sans-serif;
            margin: 0;
            padding: 0;
            color: #1F2937;
            font-size: 12px;
          }
          .header-box {
            background-color: #4338CA;
            color: #FFFFFF;
            padding: 16px 20px;
            border-radius: 8px;
            margin-bottom: 16px;
          }
          .title {
            font-size: 18px;
            font-weight: 800;
          }
          .subtitle {
            font-size: 11px;
            opacity: 0.9;
            margin-top: 4px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            background-color: #FFFFFF;
          }
          th {
            background-color: #4F46E5;
            color: #FFFFFF;
            font-size: 11px;
            font-weight: 700;
            text-align: left;
            padding: 10px 8px;
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="title">Retired Employee Directory</div>
          <div class="subtitle">View employees whose service has ended or retirement date has passed • UUHF HRMS</div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>EMPLOYEE</th>
              <th>INSTITUTE/COLLEGE/UNIVERSITY</th>
              <th>EXIT / TENURE DETAILS</th>
              <th>CONTACT</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * Export Retired Employees PDF
 */
export async function exportRetiredEmployeesPdf(employees) {
  try {
    const html = generateRetiredEmployeesHtml(employees);

    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Download / Share UUHF Retired Employee Directory',
      });
      return { success: true, uri };
    } else {
      return { success: true, uri, message: `PDF generated at ${uri}` };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}
