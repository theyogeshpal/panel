<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class Form16OldRegimeController extends Controller
{

    public function index()
    {
        $colleges = DB::table('colleges')->get();
        $financial_years = DB::table('financial_years')->get();

        return view('form16-old-regime.index', compact('colleges', 'financial_years'));
    }


    public function store(Request $request)
    {
        // dd($request->all());

        $data_final = DB::table('form16_data_old_regime')
        ->leftJoin('employees', 'form16_data_old_regime.employee_id', '=', 'employees.id')
        ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
        ->leftJoin('financial_years', 'form16_data_old_regime.financial_year_id', '=', 'financial_years.id')
        ->select(
                'form16_data_old_regime.*',
                'employees.first_name',
                'employees.last_name',
                'employees.pan_number as employee_pan_number',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'financial_years.name as financial_year_name',
            )
        ->where('form16_data_old_regime.college_id', $request->college_id)
        ->where('form16_data_old_regime.employee_id', $request->employee_id)
        ->where('form16_data_old_regime.financial_year_id', $request->financial_year_id)
        ->first();

        if (optional($data_final)->final_submit == 1) {

                $data = $data_final;

            return view('form16-old-regime.view_final_submit', compact('data'))->with('success', 'Form 16 Generated successfully.');
        }






        $limits = DB::table('form16_limits')
            ->where('status', 'Active')
            ->pluck('max', 'type');

        $request->validate([
            'college_id' => 'required',
            'employee_id' => 'required',
            'financial_year_id' => 'required',
            'tan_no' => 'required',
            'address_tds' => 'required',

            '_80d'   => 'nullable|numeric|max:' . ($limits['80_d'] ?? PHP_INT_MAX),
            '_80dd'  => 'nullable|numeric|max:' . ($limits['80_dd'] ?? PHP_INT_MAX),
            '_80u'   => 'nullable|numeric|max:' . ($limits['80_u'] ?? PHP_INT_MAX),
            '_80ccg' => 'nullable|numeric|max:' . ($limits['80_ccg'] ?? PHP_INT_MAX),
            '_80tta' => 'nullable|numeric|max:' . ($limits['80_tta'] ?? PHP_INT_MAX),
        ], [
            '_80d.max'   => '80D amount maximum ' . number_format($limits['80_d'] ?? 0) . ' allowed.',
            '_80dd.max'  => '80DD amount maximum ' . number_format($limits['80_dd'] ?? 0) . ' allowed.',
            '_80u.max'   => '80U amount maximum ' . number_format($limits['80_u'] ?? 0) . ' allowed.',
            '_80ccg.max' => '80CCG amount maximum ' . number_format($limits['80_ccg'] ?? 0) . ' allowed.',
            '_80tta.max' => '80TTA amount maximum ' . number_format($limits['80_tta'] ?? 0) . ' allowed.',
        ]);



        DB::table('form16_data_old_regime')->updateOrInsert(

            // Check Condition
            [
                'college_id' => $request->college_id,
                'employee_id' => $request->employee_id,
                'financial_year_id' => $request->financial_year_id,
            ],

            // Insert/Update Data
            [
                'pan_no' => $request->pan_no,
                'tan_no' => $request->tan_no,
                'address_tds' => $request->address_tds,

                'quarter_1_receipt_no' => $request->quarter_1_receipt_no,
                'quarter_1_amount_of_tax_deducted_employee' => $request->quarter_1_amount_of_tax_deducted_employee,
                'quarter_1_amount_of_tax_deducted_remitted_employee' => $request->quarter_1_amount_of_tax_deducted_remitted_employee,

                'quarter_2_receipt_no' => $request->quarter_2_receipt_no,
                'quarter_2_amount_of_tax_deducted_employee' => $request->quarter_2_amount_of_tax_deducted_employee,
                'quarter_2_amount_of_tax_deducted_remitted_employee' => $request->quarter_2_amount_of_tax_deducted_remitted_employee,

                'quarter_3_receipt_no' => $request->quarter_3_receipt_no,
                'quarter_3_amount_of_tax_deducted_employee' => $request->quarter_3_amount_of_tax_deducted_employee,
                'quarter_3_amount_of_tax_deducted_remitted_employee' => $request->quarter_3_amount_of_tax_deducted_remitted_employee,

                'quarter_4_receipt_no' => $request->quarter_4_receipt_no,
                'quarter_4_amount_of_tax_deducted_employee' => $request->quarter_4_amount_of_tax_deducted_employee,
                'quarter_4_amount_of_tax_deducted_remitted_employee' => $request->quarter_4_amount_of_tax_deducted_remitted_employee,



                'interest_paid_on_house_loan' => $request->interest_paid_on_house_loan,
                'house_rent_allow_exempt' => $request->house_rent_allow_exempt,

                'remuneration' => $request->remuneration,
                'income_fr_house_property' => $request->income_fr_house_property,
                'old_nsc' => $request->old_nsc,
                'other_income' => $request->other_income,
                'medical_reimb' => $request->medical_reimb,
                'other_income_if_tax_deduct' => $request->other_income_if_tax_deduct,
                'bank_int' => $request->bank_int,


                'tution_fee' => $request->tution_fee,
                'nsc' => $request->nsc,
                'ppf' => $request->ppf,
                'pli' => $request->pli,


                '_80d' => $request->_80d,
                '_80dd' => $request->_80dd,
                '_80ddb' => $request->_80ddb,
                '_80e' => $request->_80e,
                '_80u' => $request->_80u,
                '_80ccg' => $request->_80ccg,
                '_80tta' => $request->_80tta,


                // April
                'tax_deposited_employee_april' => $request->tax_deposited_employee_april,
                'bsr_code_bank_branch_april' => $request->bsr_code_bank_branch_april,
                'date_tax_deposited_april' => $request->date_tax_deposited_april,
                'challan_serial_number_april' => $request->challan_serial_number_april,

                // May
                'tax_deposited_employee_may' => $request->tax_deposited_employee_may,
                'bsr_code_bank_branch_may' => $request->bsr_code_bank_branch_may,
                'date_tax_deposited_may' => $request->date_tax_deposited_may,
                'challan_serial_number_may' => $request->challan_serial_number_may,

                // June
                'tax_deposited_employee_june' => $request->tax_deposited_employee_june,
                'bsr_code_bank_branch_june' => $request->bsr_code_bank_branch_june,
                'date_tax_deposited_june' => $request->date_tax_deposited_june,
                'challan_serial_number_june' => $request->challan_serial_number_june,

                // July
                'tax_deposited_employee_july' => $request->tax_deposited_employee_july,
                'bsr_code_bank_branch_july' => $request->bsr_code_bank_branch_july,
                'date_tax_deposited_july' => $request->date_tax_deposited_july,
                'challan_serial_number_july' => $request->challan_serial_number_july,

                // August
                'tax_deposited_employee_august' => $request->tax_deposited_employee_august,
                'bsr_code_bank_branch_august' => $request->bsr_code_bank_branch_august,
                'date_tax_deposited_august' => $request->date_tax_deposited_august,
                'challan_serial_number_august' => $request->challan_serial_number_august,

                // September
                'tax_deposited_employee_september' => $request->tax_deposited_employee_september,
                'bsr_code_bank_branch_september' => $request->bsr_code_bank_branch_september,
                'date_tax_deposited_september' => $request->date_tax_deposited_september,
                'challan_serial_number_september' => $request->challan_serial_number_september,

                // October
                'tax_deposited_employee_october' => $request->tax_deposited_employee_october,
                'bsr_code_bank_branch_october' => $request->bsr_code_bank_branch_october,
                'date_tax_deposited_october' => $request->date_tax_deposited_october,
                'challan_serial_number_october' => $request->challan_serial_number_october,

                // November
                'tax_deposited_employee_november' => $request->tax_deposited_employee_november,
                'bsr_code_bank_branch_november' => $request->bsr_code_bank_branch_november,
                'date_tax_deposited_november' => $request->date_tax_deposited_november,
                'challan_serial_number_november' => $request->challan_serial_number_november,

                // December
                'tax_deposited_employee_december' => $request->tax_deposited_employee_december,
                'bsr_code_bank_branch_december' => $request->bsr_code_bank_branch_december,
                'date_tax_deposited_december' => $request->date_tax_deposited_december,
                'challan_serial_number_december' => $request->challan_serial_number_december,

                // January
                'tax_deposited_employee_january' => $request->tax_deposited_employee_january,
                'bsr_code_bank_branch_january' => $request->bsr_code_bank_branch_january,
                'date_tax_deposited_january' => $request->date_tax_deposited_january,
                'challan_serial_number_january' => $request->challan_serial_number_january,

                // February
                'tax_deposited_employee_february' => $request->tax_deposited_employee_february,
                'bsr_code_bank_branch_february' => $request->bsr_code_bank_branch_february,
                'date_tax_deposited_february' => $request->date_tax_deposited_february,
                'challan_serial_number_february' => $request->challan_serial_number_february,

                // March
                'tax_deposited_employee_march' => $request->tax_deposited_employee_march,
                'bsr_code_bank_branch_march' => $request->bsr_code_bank_branch_march,
                'date_tax_deposited_march' => $request->date_tax_deposited_march,
                'challan_serial_number_march' => $request->challan_serial_number_march,

                'final_submit' => $request->final_submit,

                'updated_at' => now(),
                'created_at' => now(), // Insert ke time use hoga, update me ignore ho sakta hai
            ]
        );

        $data = DB::table('form16_data_old_regime')
        ->leftJoin('employees', 'form16_data_old_regime.employee_id', '=', 'employees.id')
        ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
        ->leftJoin('financial_years', 'form16_data_old_regime.financial_year_id', '=', 'financial_years.id')
        ->select(
                'form16_data_old_regime.*',
                'employees.first_name',
                'employees.last_name',
                'employees.pan_number as employee_pan_number',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'financial_years.name as financial_year_name',
            )
        ->where('form16_data_old_regime.college_id', $request->college_id)
        ->where('form16_data_old_regime.employee_id', $request->employee_id)
        ->where('form16_data_old_regime.financial_year_id', $request->financial_year_id)
        ->first();

        return view('form16-old-regime.view', compact('data'))->with('success', 'Form 16 Generated successfully.');
    }

    public function employeeByCollege(Request $request)
    {
        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.college_id', $request->college_id)
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
            )
            ->get();

        return response()->json($employees);
    }


    public function getForm16Data(Request $request)
    {
        $data = DB::table('form16_data_old_regime')
            ->where('college_id', $request->college_id)
            ->where('employee_id', $request->employee_id)
            ->where('financial_year_id', $request->financial_year_id)
            ->first();

        if (!$data) {
            $data = new \stdClass();
        }

        // Financial Year
        $fy = DB::table('financial_years')
            ->where('id', $request->financial_year_id)
            ->value('name');

        if ($fy) {

            list($startYear, $endYear) = explode('-', $fy);
            $endYear = '20' . trim($endYear);

            // =============================================
            // QUARTER AMOUNTS (Pehle waala logic - net_salary se)
            // =============================================
            $q1 = DB::table('payslips')
                ->where('college_id', $request->college_id)
                ->where('employee_id', $request->employee_id)
                ->whereIn('month_year', [
                    "April $startYear",
                    "May $startYear",
                    "June $startYear"
                ])
                ->sum('net_salary');

            $q2 = DB::table('payslips')
                ->where('college_id', $request->college_id)
                ->where('employee_id', $request->employee_id)
                ->whereIn('month_year', [
                    "July $startYear",
                    "August $startYear",
                    "September $startYear"
                ])
                ->sum('net_salary');

            $q3 = DB::table('payslips')
                ->where('college_id', $request->college_id)
                ->where('employee_id', $request->employee_id)
                ->whereIn('month_year', [
                    "October $startYear",
                    "November $startYear",
                    "December $startYear"
                ])
                ->sum('net_salary');

            $q4 = DB::table('payslips')
                ->where('college_id', $request->college_id)
                ->where('employee_id', $request->employee_id)
                ->whereIn('month_year', [
                    "January $endYear",
                    "February $endYear",
                    "March $endYear"
                ])
                ->sum('net_salary');

            // Set quarter amounts (Pehle waale logic se)
            $data->quarter_1_amount_of_tax_deducted_employee = $q1;
            $data->quarter_1_amount_of_tax_deducted_remitted_employee = $q1;
            $data->quarter_2_amount_of_tax_deducted_employee = $q2;
            $data->quarter_2_amount_of_tax_deducted_remitted_employee = $q2;
            $data->quarter_3_amount_of_tax_deducted_employee = $q3;
            $data->quarter_3_amount_of_tax_deducted_remitted_employee = $q3;
            $data->quarter_4_amount_of_tax_deducted_employee = $q4;
            $data->quarter_4_amount_of_tax_deducted_remitted_employee = $q4;

            // =============================================
            // MONTH-WISE INCOME TAX (Naya logic - special_deduction se)
            // =============================================
            $monthMapping = [
                'april' => "April $startYear",
                'may' => "May $startYear",
                'june' => "June $startYear",
                'july' => "July $startYear",
                'august' => "August $startYear",
                'september' => "September $startYear",
                'october' => "October $startYear",
                'november' => "November $startYear",
                'december' => "December $startYear",
                'january' => "January $endYear",
                'february' => "February $endYear",
                'march' => "March $endYear"
            ];

            // Calculate income tax for each month and set form fields directly
            foreach ($monthMapping as $key => $monthYear) {
                $payslip = DB::table('payslips')
                    ->where('college_id', $request->college_id)
                    ->where('employee_id', $request->employee_id)
                    ->where('month_year', $monthYear)
                    ->first();

                $incomeTax = 0;

                if ($payslip && !empty($payslip->special_deduction)) {
                    $specialDeductions = json_decode($payslip->special_deduction, true);
                    if (is_array($specialDeductions)) {
                        foreach ($specialDeductions as $deduction) {
                            if (isset($deduction['special_salary_deduction_title']) && 
                                strtolower(trim($deduction['special_salary_deduction_title'])) == 'income tax') {
                                if (strtolower($deduction['special_salary_deduction_type']) == 'fixed') {
                                    $incomeTax += (float)$deduction['special_salary_deduction_amount'];
                                } elseif (strtolower($deduction['special_salary_deduction_type']) == 'percentage') {
                                    $incomeTax += ($payslip->gross_salary * (float)$deduction['special_salary_deduction_amount']) / 100;
                                }
                            }
                        }
                    }
                }

                $incomeTax = round($incomeTax, 2);

                // Directly set the form fields for each month
                $fieldName = 'tax_deposited_employee_' . $key;
                $dateFieldName = 'date_tax_deposited_' . $key;
                
                $data->$fieldName = $incomeTax > 0 ? $incomeTax : null;
                $data->$dateFieldName = $monthYear;
            }
        }

        return response()->json($data);
    }

    public function getMasterData(Request $request)
    {
        $data = DB::table('form16_master')
            ->where('college_id', $request->college_id)
            ->first();

        return response()->json($data);
    }
}
