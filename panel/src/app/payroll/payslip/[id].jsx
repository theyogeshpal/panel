import React from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import PayslipCertificateView from '../../../components/PayslipCertificateView';

export default function PayslipDetailRoute() {
  const { id } = useLocalSearchParams();

  // Standard payslip data matching media_1795843811676_0a0ff262.png
  const payslipData = {
    payslip_number: '8876671485',
    date: '05/08/2026',
    employee_name: 'Dr. Ajay Kumar Joshi',
    pay_scale: '67000-79000',
    designation: 'Dean',
    college: 'College of Horticulture',
    department: 'Dean Office',
    working_days: '3 / 31',
    aadhar_no: '764266784071',
    nps_no: '—',
    pan_no: 'ABLPJ4897N',
    bank_name: 'SBI',
    bank_account: '30378343514',
    employee_type: 'Teaching',
    salary_month: 'May 2026',
    payments: [
      { head: 'Basic Salary', amount: 224100 },
      { head: 'H.D.A.', amount: 540 },
      { head: 'DA', amount: 69000 },
      { head: 'Pension', amount: -109100 },
    ],
    gross_pay: '₹184540',
    deductions: [
      { head: 'Income tax', amount: 50000 },
      { head: 'Vehicle Charge', amount: 2000 },
    ],
    total_deduction: '₹52000',
    net_pay: '₹132540',
    net_pay_words: '₹ One Lakh Thirty Two Thousand Five Hundred Forty Rupees only',
    asst_section: 'Asstt. Estt. Section',
    officer_title: 'Account Officer',
    officer_college: 'College of Horticulture',
  };

  return (
    <PayslipCertificateView
      slip={payslipData}
      onClose={() => router.back()}
    />
  );
}
