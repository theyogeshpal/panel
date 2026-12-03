<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;


class GPFReportController extends Controller
{


    public function gpf_monthly_report(Request $request)
    {
        // Initialize variables
        $employees = [];
        $financial_year_display = '';
        $monthlyDataArray = [];
        $selected_month_year = '';
        $allTotals = [];
        $monthsToShow = [];
        $selected_month_name = null;

        if ($request->month_year) {
            $selected_month_year = $request->month_year;

            // Input: 2025-03 → Output: Financial Year 2024-25
            $month_year_input = $request->month_year;
            $selected_year = date('Y', strtotime($month_year_input . '-01'));
            $selected_month = date('n', strtotime($month_year_input . '-01'));
            $selected_month_name = date('F', strtotime($month_year_input . '-01'));

            // Determine GPF Report Data Year (Database me stored year)
            $gpf_data_year = $selected_year;
            if (in_array($selected_month, [1, 2, 3])) { // Jan, Feb, Mar
                $gpf_data_year = $selected_year - 1;
            }

            $financial_year_display = $gpf_data_year . '-' . substr($gpf_data_year + 1, -2);

            // Define financial year months (April to March)
            $financialYearMonths = [
                'April' => 4,
                'May' => 5,
                'June' => 6,
                'July' => 7,
                'August' => 8,
                'September' => 9,
                'October' => 10,
                'November' => 11,
                'December' => 12,
                'January' => 1,
                'February' => 2,
                'March' => 3
            ];

            // Determine which months to show (April up to selected month)
            $monthsToShow = [];
            foreach ($financialYearMonths as $monthName => $monthNumber) {
                $monthsToShow[] = $monthName;
                if ($monthNumber == $selected_month) {
                    break;
                }
            }

            // Initialize totals for selected months
            foreach ($monthsToShow as $month) {
                $allTotals[$month] = [
                    'monthly_deposit' => 0,
                    'adv_ret' => 0,
                    'total' => 0,
                    'withdrawal' => 0
                ];
            }

            // Get all employees from gpf_report_data for the determined year
            $employees = DB::table('gpf_report_data')
                ->join('employees', 'gpf_report_data.employee_id', '=', 'employees.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftJoin('employee_gpf', 'employees.id', '=', 'employee_gpf.employee_id')
                ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
                ->select(
                    'employees.*',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',
                    'employee_gpf.acc_no_gpf',
                    'employee_gpf.opening_balance',
                    'employee_bank_accounts.account_number',
                    'employee_bank_accounts.bank_name',
                    'employee_bank_accounts.bank_code',
                    'employee_bank_accounts.branch_address',
                    'employee_bank_accounts.branch_city',
                    'employee_bank_accounts.branch_state',
                    'employee_bank_accounts.branch_country',
                    'employees.pan_number',
                    'gpf_report_data.*'
                )
                ->where('gpf_report_data.year', $gpf_data_year) // Use determined year
                ->get();

            // Get monthly data for each employee from gpf_report_data
            foreach ($employees as $employee) {
                $employeeMonthlyData = [];

                foreach ($monthsToShow as $month) {
                    // Map month name to database column
                    $monthColumnMap = [
                        'April' => 'april_gpf',
                        'May' => 'may_gpf',
                        'June' => 'june_gpf',
                        'July' => 'july_gpf',
                        'August' => 'august_gpf',
                        'September' => 'sep_gpf',
                        'October' => 'oct_gpf',
                        'November' => 'nov_gpf',
                        'December' => 'dec_gpf',
                        'January' => 'jan_gpf',
                        'February' => 'feb_gpf',
                        'March' => 'march_gpf'
                    ];

                    $monthColumn = $monthColumnMap[$month];

                    // Get withdrawal for this month
                    $monthNumberMap = [
                        'April' => 4,
                        'May' => 5,
                        'June' => 6,
                        'July' => 7,
                        'August' => 8,
                        'September' => 9,
                        'October' => 10,
                        'November' => 11,
                        'December' => 12,
                        'January' => 1,
                        'February' => 2,
                        'March' => 3
                    ];

                    $withdrawalMonth = $monthNumberMap[$month];

                    // Determine withdrawal year based on month
                    $withdrawalYear = $gpf_data_year;
                    if (in_array($month, ['January', 'February', 'March'])) {
                        $withdrawalYear = $gpf_data_year + 1;
                    }

                    $monthWithdrawal = DB::table('gpf_withdrawal')
                        ->where('employee_id', $employee->employee_id)
                        ->whereMonth('created_at', $withdrawalMonth)
                        ->whereYear('created_at', $withdrawalYear)
                        ->where('status', 1)
                        ->sum('expected_final_withdrawal');

                    // Get monthly deposit from gpf_report_data
                    $monthlyDeposit = $employee->$monthColumn ?? 0;

                    // For Adv.Ret (currently 0, can be added later)
                    $advRet = 0;

                    $total = $monthlyDeposit;

                    // Store employee data
                    $employeeMonthlyData[$month] = [
                        'monthly_deposit' => $monthlyDeposit,
                        'adv_ret' => $advRet,
                        'total' => $total,
                        'withdrawal' => $monthWithdrawal
                    ];

                    // Add to totals
                    $allTotals[$month]['monthly_deposit'] += $monthlyDeposit;
                    $allTotals[$month]['adv_ret'] += $advRet;
                    $allTotals[$month]['total'] += $total;
                    $allTotals[$month]['withdrawal'] += $monthWithdrawal;
                }

                $monthlyDataArray[$employee->employee_id] = $employeeMonthlyData;
            }
        }

        return view('gpf-report.gpf-monthly-report', compact(
            'employees',
            'financial_year_display',
            'monthlyDataArray',
            'allTotals',
            'selected_month_year',
            'monthsToShow',
            'selected_month_name' ?? ''
        ));
    }


    public function broad_sheet_with_calculating_interest(Request $request)
    {
        $year = $request->year;

        if (!$year) {
            return view('gpf-report.broad-sheet-with-calculating-interest', [
                'employees' => [],
                'year' => null
            ]);
        }

        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('employee_gpf', 'employees.id', '=', 'employee_gpf.employee_id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->join('gpf_report_data', 'employees.id', '=', 'gpf_report_data.employee_id')
            ->where('gpf_report_data.year', $year)
            ->select(
                'employees.*',
                'gpf_report_data.*',
                'name_prefixes.prefix_name',
                'designations.designation_name',
            )
            ->groupBy('employees.id')
            ->get();

        return view('gpf-report.broad-sheet-with-calculating-interest', compact('employees', 'year'));
    }




    public function indvidual_sheet_for_employee(Request $request)
    {
        $year = $request->year; // Selected Year

        // dd($year);

        // ✅ अगर year select नहीं किया गया → खाली view return कर दो
        if (!$year) {
            return view('gpf-report.individual-sheet-for-employee', [
                'employees' => [],
                'year' => null
            ]);
        }

        $cutoffDate = \Carbon\Carbon::createFromFormat('d-m-Y', '31-10-2005')->format('Y-m-d');

        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('employee_gpf', 'employees.id', '=', 'employee_gpf.employee_id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->join('payslips', 'employees.id', '=', 'payslips.employee_id')

            ->whereDate('employees.joining_date', '<=', $cutoffDate)

            // ✅ सिर्फ चुने गए साल के payslips
            ->whereRaw("YEAR(STR_TO_DATE(payslips.month_year, '%M %Y')) = ?", [$year])


            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'departments.department_name',
                'employee_gpf.acc_no_gpf',
                'employee_gpf.opening_balance',

                DB::raw("SUM(payslips.gpf) as total_gpf"),
                DB::raw("GROUP_CONCAT(CONCAT(payslips.month_year, ':', payslips.gpf) ORDER BY payslips.month_year) as month_gpf")
            )
            ->groupBy('employees.id')
            ->get();

        return view('gpf-report.individual-sheet-for-employee', compact('employees', 'year'));
    }



    public function indvidual_sheet_for_employee_view(Request $request, $id, $year)
    {
        // Get employee basic information with GPF data
        $employee = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->leftJoin('gpf_report_data', function ($join) use ($year) {
                $join->on('employees.id', '=', 'gpf_report_data.employee_id')
                    ->where('gpf_report_data.year', $year);
            })
            ->where('employees.id', $id)
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'departments.department_name',
                'employee_bank_accounts.account_number as bank_account_number',
                'gpf_report_data.*'
            )
            ->first();

        if (!$employee) {
            abort(404, 'Employee not found');
        }

        // Get monthly withdrawals data
        $monthlyWithdrawals = $this->getMonthlyWithdrawals($id, $year);

        // Combine employee and GPF data
        $employees = (object) array_merge((array) $employee, [
            'monthly_withdrawals' => $monthlyWithdrawals
        ]);

        return view('gpf-report.individual-sheet-for-employee-view', compact('employees', 'year'));
    }

    private function getMonthlyWithdrawals($employeeId, $year)
    {
        $withdrawals = DB::table('gpf_withdrawal')
            ->where('employee_id', $employeeId)
            ->where('status', 1) // Approved withdrawals
            ->whereBetween('created_at', [
                Carbon::create($year, 4, 1)->startOfDay(), // April 1 of financial year
                Carbon::create($year + 1, 3, 31)->endOfDay() // March 31 of next year
            ])
            ->select('created_at', 'expected_final_withdrawal')
            ->get();

        $monthlyWithdrawals = [
            'April' => 0,
            'May' => 0,
            'June' => 0,
            'July' => 0,
            'August' => 0,
            'September' => 0,
            'October' => 0,
            'November' => 0,
            'December' => 0,
            'January' => 0,
            'February' => 0,
            'March' => 0
        ];

        foreach ($withdrawals as $withdrawal) {
            $monthName = Carbon::parse($withdrawal->created_at)->format('F');
            if (isset($monthlyWithdrawals[$monthName])) {
                $monthlyWithdrawals[$monthName] += (float) $withdrawal->expected_final_withdrawal;
            }
        }

        return $monthlyWithdrawals;
    }
}
