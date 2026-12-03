<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeType;
use App\Http\traits\TotalSalaryTrait;
use App\Models\Payslip;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Http\traits\MonthlyWorkedHours;
use App\Models\SalaryBasic;
use App\Models\College;
use App\Models\EmployeeNPS;
use App\Models\EmployeeGPF;
use Carbon\Carbon;
use App\Services\SalaryLockService;
use Illuminate\Validation\ValidationException;

class PayrollController extends Controller
{
    use TotalSalaryTrait;
    use MonthlyWorkedHours;

    public function index(Request $request)
    {
        // dd($request->all());
        // Fetch colleges and employees
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }
        $employees = Employee::all();
        $employeeTypes = DB::table('employee_types')->select('id', 'name')->get();

        $employees = Employee::with(['designation'])->get();

        // "filter_college" => "3"
        // "employee_type_id" => "1"
        // "status_id" => "13"
        // "month_year" => "October 2025"

        if (($request->filter_college) || ($request->employee_type_id) || ($request->status_id) || ($request->month_year)) {
            $payslips = Payslip::with(['employee.designation'])
                ->where('college_id', $request->filter_college)
                ->where('employee_type_id', $request->employee_type_id)
                ->where('status_id', $request->status_id)
                ->where('month_year', $request->month_year)
                ->get(); // if you're using payslip to loop

            // dd($payslips);

        } else {
            $payslips = []; // if you're using payslip to loop
        }

        $selected_date = empty($request->filter_month_year) ? now()->format('F-Y') : $request->filter_month_year;
        $first_date = date('Y-m-d', strtotime('first day of ' . $selected_date));
        $last_date = date('Y-m-d', strtotime('last day of ' . $selected_date));

        if ($logged_user->can('view-paylist') || auth()->user()->role_users_id == 3) {
            if (request()->ajax()) {
                // Filter logic for employees
                $paid_employees = Payslip::where('month_year', $selected_date)->pluck('employee_id');
                $salary_basic_employees = SalaryBasic::where('first_date', '<=', $first_date)->distinct()->pluck('employee_id');

                if (!empty($request->filter_college && $request->filter_department)) {
                    $employees = Employee::with([/* relationships */])
                        ->where('company_id', $request->filter_college)
                        ->where('department_id', $request->filter_department)
                        ->where('is_active', 1)
                        // ->where('exit_date', NULL)
                        ->get();
                } else {
                    $employees = Employee::with([/* relationships */])
                        ->where('is_active', 1)
                        // ->where('exit_date', NULL)
                        ->get();
                }
            }

            return view('salary.pay_list.index', compact('colleges', 'employees', 'employeeTypes', 'payslips'));
        }

        return abort('403', __('You are not authorized'));
    }



    public function getEmployeeStatuses(Request $request)
    {
        $employeeTypeId = $request->employee_type_id;

        $query = DB::table('statuses');
        if (!empty($employeeTypeId)) {
            $query->where('employee_type_id', $employeeTypeId);
        }

        $statuses = $query->select('id', 'status_title')->get();

        return response()->json($statuses);
    }


    /**
     * Build raw salary data for a single employee.
     *
     * @param Employee $employe
     * @param Carbon $date
     * @return array|null
     */
    public function buildSingleEmployeeSalaryData(Employee $employe, Carbon $date): ?array
    {
        $emp_id = $employe->id;
            // 🔍 Step 1: Latest verified/checked attendance record of employee for the month
            $attendance = DB::table('attendances')
                ->where('employee_id', $emp_id)
                ->whereMonth('attendance_date', $date->month)
                ->whereYear('attendance_date', $date->year)
                ->where(function ($q) {
                    $q->where('Is_checked', 1)
                      ->orWhere('is_checked', 1);
                })
                ->orderByDesc('attendance_date')
                ->first();

            // Step 2: Agar attendance record nahi mila ya Is_checked != 1 hai to skip
            if (!$attendance) { return null; }


            $department_idd = $employe->department_id;
            $college_idd = $employe->college_id ?: $employe->department?->college_id;
            // Basic Salary - always fetch the latest active/added basic salary record
            $basic_salary = DB::table('salary_basics')
                ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
                ->select('salary_basics.*', 'gradepayvalues.gradepayvalue_name')
                ->where('salary_basics.employee_id', $emp_id)
                ->orderByDesc('salary_basics.id')
                ->first();

            $basic_salary_value = 0;
            if ($basic_salary) {
                $basic_salary_value = !empty($basic_salary->gradepayvalue_name)
                    ? (float)$basic_salary->gradepayvalue_name
                    : (float)$basic_salary->basic_salary;
            }
            $payslip_type = $basic_salary ? $basic_salary->payslip_type : 'N/A';
            $gradepay_value = $basic_salary ? ($basic_salary->gradepayvalue_name ?: $basic_salary->basic_salary) : 'N/A';

            // $da_table_data = DB::table('da')
            // ->where('status', 'Active')
            // ->first();

            // // Salary Allowances
            // $salary_allowances = DB::table('salary_allowances')
            //     ->where('employee_id', $emp_id)
            //     ->select('id', 'employee_id', 'allowance_title', 'allowance_type', 'allowance_amount')
            //     ->get();

            $da_table_data = DB::table('da')
                ->where('status', 'Active')
                ->first();

            // Salary Allowances
            $salary_allowances = DB::table('salary_allowances')
                ->where('employee_id', $emp_id)
                ->select('id', 'employee_id', 'allowance_title', 'allowance_type', 'allowance_amount')
                ->get();

            // If DA record exists, merge it as an allowance entry
            if ($da_table_data) {

                $da_allowance = [
                    'id' => null,
                    'employee_id' => $emp_id,
                    'allowance_title' => 'DA',
                    'allowance_type' => $da_table_data->da_type,
                    'allowance_amount' => $da_table_data->name
                ];

                // Merge
                $salary_allowances->push((object) $da_allowance);
            }

            // dd($salary_allowances);



            // dd($salary_allowances);

            // Fetch Salary Deductions
            $salary_deduction = DB::table('salary_deductions')
                ->join('deduction', 'salary_deductions.deduction_title', '=', 'deduction.id')
                ->where('salary_deductions.employee_id', $emp_id)
                ->select('salary_deductions.*', 'deduction.name')
                ->get();

            // Fetch College Donation
            $salary_college_donation = DB::table('salary_college_donations')
                ->join('college_donation', 'salary_college_donations.college_donation_title', '=', 'college_donation.id')
                ->where('salary_college_donations.employee_id', $emp_id)
                ->select(
                    'salary_college_donations.college_donation_amount',
                    'college_donation.college_tittle as college_donation_title',
                    'salary_college_donations.college_donation_type',
                    'salary_college_donations.employee_id'
                )
                ->get();

            // dd($salary_college_donation);

            // Fetch Special Donation
            $special_donation_salary = DB::table('salary_donation')
                ->where('employee_id', $emp_id)
                ->join('donation', 'salary_donation.donation_title', '=', 'donation.id')
                ->select(
                    'donation.name as donation_title',
                    'salary_donation.donation_type',
                    'salary_donation.donation_amount',
                    'salary_donation.month_year',
                )
                ->get();

            // dd($special_donation_salary);


            // Fetch Special Allowance
            $special_allowence_salary = DB::table('special_allowence_salary')
                ->where('employee_id', $emp_id)
                ->join('special_allowence', 'special_allowence_salary.special_allowence_title', '=', 'special_allowence.id')
                ->select(
                    'special_allowence_salary.*',
                    'special_allowence.name as special_allowence_title'
                )
                ->get();

            // dd($special_allowence_salary);

            // Fetch Special Deduction
            $special_deduction_salary = DB::table('special_salary_deduction')
                ->where('employee_id', $emp_id)
                ->join('special_deduction', 'special_salary_deduction.special_salary_deduction_title', '=', 'special_deduction.id')
                ->select(
                    'special_salary_deduction.*',
                    'special_deduction.name as special_salary_deduction_title'
                )
                ->get();

            // dd($special_deduction_salary);

            // Fetch GPF Contribution
            $gpf_contribution = DB::table('employee_gpf')
                ->where('employee_id', $emp_id)
                ->select('id', 'acc_no_gpf', 'select_date_gpf', 'Employee_contribution', 'status')
                ->get();

            // Recovery
            $recovery_salary = DB::table('recovery_salary')
                ->join('recovery', 'recovery_salary.recovery_title', '=', 'recovery.id')
                ->where('recovery_salary.employee_id', $emp_id)
                ->select(
                    'recovery_salary.id',
                    'recovery_salary.month_from',
                    'recovery_salary.month_to',
                    'recovery.name as recovery_title', // <-- gets the actual title
                    'recovery_salary.recovery_type',
                    'recovery_salary.recovery_amount'
                )
                ->get();

            // dd($recovery_salary);



            // Pension Scheme

            $type = '';
            $joining_date = DB::table('employees')
                ->where('id', $emp_id)
                ->value('joining_date');

            $year = \Carbon\Carbon::parse($joining_date)->year;

            // Step 1: Get status_id
            $status_id = DB::table('employees')
                ->where('id', $emp_id)
                ->value('status_id');

            // Step 2: Get status_title
            $status_title = DB::table('statuses')
                ->where('id', $status_id)
                ->value('status_title');

            // dd($status_title);

            // Step 3: Only continue if status_title is 'Permanent' or 'Deputation'
            if (in_array($status_title, ['Permanent', 'Deputation'])) {

                $emp_basic_salary = DB::table('salary_basics')
                    ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
                    ->select('salary_basics.*', 'gradepayvalues.gradepayvalue_name')
                    ->where('salary_basics.employee_id', $emp_id)
                    ->orderByDesc('salary_basics.id')
                    ->first();

                $emp_basic_salary_value = 0;
                if ($emp_basic_salary) {
                    $emp_basic_salary_value = !empty($emp_basic_salary->gradepayvalue_name)
                        ? (float)$emp_basic_salary->gradepayvalue_name
                        : (float)$emp_basic_salary->basic_salary;
                }

                $gpf_value = 0;
                $nps_data = 0;
                $employee_percent = 0;
                $employer_percent = 0;

                if ($year <= 2005) {
                    $type = 'GPF';

                    $gpf_data = DB::table('employee_gpf')
                        ->where('employee_id', $emp_id)
                        ->where('status', 'Active')
                        ->first();

                    $gpf_value = $gpf_data ? $gpf_data->Employee_contribution : 0;
                } else {
                    $type = 'NPS';

                    $nps_data = DB::table('employee_nps')
                        ->where('employee_id', $emp_id)
                        ->first();

                    if ($nps_data) {
                        $employee_contribution = $nps_data->Employee_contribution;
                        $employer_contribution = $nps_data->Employer_contribution;

                        $employee_percent = round((($employee_contribution * $emp_basic_salary_value) / 100), 0);
                        $employer_percent = round((($employer_contribution * $emp_basic_salary_value) / 100), 0);
                    }
                }
            } else {
                // Not Permanent or Deputation → all zero/default
                $type = 'None';
                $gpf_value = 0;
                $nps_data = 0;
                $employee_percent = 0;
                $employer_percent = 0;
            }

            $results_nps_gpf[] = [
                'employee_id' => $emp_id,
                'type' => $type,
                'gpf_data' => $gpf_value,
                'nps_data' => $nps_data,
                'nps_employee_contribution' => $employee_percent,
                'nps_employer_contribution' => $employer_percent,
            ];




            // dd($results_nps_gpf);

            // ***** FIX: Goverment Vehicle Alloted - सिर्फ current employee का डेटा *****
                $results_goverment_varical_allowted = [];
                
                // सिर्फ CURRENT EMPLOYEE का डेटा लें
                if ($employe->goverment_varical_allowted === 'Yes') {
                    $goverment_varical_allowted = DB::table('goverment_varical_allowted')
                        ->where('employee_id', $emp_id)  // ← current employee की ID
                        ->where('status', 'Active')
                        ->first();

                    $results_goverment_varical_allowted[$emp_id] = $goverment_varical_allowted 
                        ? $goverment_varical_allowted->Goverment_Varical_Allowted 
                        : 0;
                } else {
                    $results_goverment_varical_allowted[$emp_id] = 0;
                }

            // ***** FIX END *****

            // dd($results_goverment_varical_allowted);


            // Final employee record
            return [
                'employee_id' => $emp_id,
                'employee_type_id' => $employe->employee_type_id,
                'status_id' => $employe->status_id,
                'employee_name' => $employe->first_name,
                'designation_name' => optional($employe->designation)->designation_name,
                'department_name' => optional($employe->department)->department_name,
                'basic_salary' => $basic_salary_value,
                'payslip_type' => $payslip_type,
                'allowances' => $salary_allowances,
                'deductions' => $salary_deduction,
                'college_donations' => $salary_college_donation,
                'special_donation_salary' => $special_donation_salary,
                'gpf_contributions' => $gpf_contribution,
                'recovery_salary' => $recovery_salary,
                'results_nps_gpf' => $results_nps_gpf,
                'special_allowence_salary' => $special_allowence_salary,
                'special_deduction_salary' => $special_deduction_salary,
                'results_goverment_varical_allowted' => $results_goverment_varical_allowted,  // सिर्फ एक vehicle record
                'employee' => $employe,
                'department_id' => $department_idd,
                'college_id' => $college_idd,
                'status_title' => $status_title,
                'working_days_info' => $this->resolveWorkingDaysInfo($emp_id, $date->month, $date->year, $status_title, $status_id),
            ];

            // dd($employeeData);
    }

    /**
     * Store and calculate a single employee payslip, including GPF progressive reports.
     *
     * @param array $employeeData
     * @param string $monthYear
     * @return Payslip
     */
    public function storeSingleEmployeePayslip(array $employeeData, string $monthYear): Payslip
    {
        $employeeData = json_decode(json_encode($employeeData), true);

            // Permanent (Non-Teaching: Permanent, Teaching: Regular) and Deputation always count full month.
            // All other statuses calculate salary proportionally by actual working days in the month.
            $workingDaysInfo = $employeeData['working_days_info'] ?? null;
            if (!is_array($workingDaysInfo)) {
                try {
                    $parsedPeriod = Carbon::parse(str_replace('-', ' ', $monthYear));
                } catch (\Throwable $e) {
                    $parsedPeriod = Carbon::now();
                }
                $workingDaysInfo = $this->resolveWorkingDaysInfo(
                    (int) $employeeData['employee_id'],
                    (int) $parsedPeriod->month,
                    (int) $parsedPeriod->year,
                    $employeeData['status_title'] ?? null,
                    $employeeData['status_id'] ?? null
                );
            }
            $isFullMonth = !empty($workingDaysInfo['is_full_month']);
            $prorationRatio = $isFullMonth ? 1.0 : (float) ($workingDaysInfo['ratio'] ?? 1.0);

            $fullBasicSalary = (float) ($employeeData['basic_salary'] ?? 0);
            $employeeData['basic_salary'] = $isFullMonth ? $fullBasicSalary : round($fullBasicSalary * $prorationRatio);

            //allAllowances

            $allAllowances = [];
            $total_allowance = 0;
            $basic_salary = $employeeData['basic_salary'] ?? 0;

            if (!empty($employeeData['allowances'])) {
                foreach ($employeeData['allowances'] as $allowance) {
                    $allAllowances[] = [
                        'employee_id'       => $employeeData['employee_id'],
                        'allowance_title'   => $allowance['allowance_title'] ?? ($allowance->title ?? ''),
                        'allowance_type'   => $allowance['allowance_type'] ?? ($allowance->type ?? ''),
                        'allowance_amount'  => (float)($allowance['allowance_amount'] ?? ($allowance->amount ?? 0)),
                    ];
                }
            }
            // dd($allAllowances);



            if (in_array($employeeData['status_title'], ['Pay-Pension'])) {
                
                $total_allowance = 0;
                if (!empty($allAllowances)) {
                    foreach ($allAllowances as $key => $allowance) {
                        $type = $allowance['allowance_type'] ?? '';
                        $amount = (float)($allowance['allowance_amount'] ?? 0);
                        $title = strtolower(trim($allowance['allowance_title'] ?? ''));
                        if ($type == 'Fixed') {
                            $calculated = $isFullMonth ? $amount : round($amount * $prorationRatio);
                        } elseif ($type == 'Percentage') {
                            if ($title == 'da') {
                                // DA ke liye pehle total recovery nikalo
                                $totalRecovery_amount = 0;
                                if (!empty($employeeData['recovery_salary'])) {
                                    foreach ($employeeData['recovery_salary'] as $recovery) {
                                        if ($recovery['recovery_type'] == 'Fixed') {
                                            $totalRecovery_amount += (float)$recovery['recovery_amount'];
                                        } elseif ($recovery['recovery_type'] == 'Percentage') {
                                            $totalRecovery_amount += ($basic_salary * (float)$recovery['recovery_amount']) / 100;
                                        }
                                    }
                                }
                                // DA = (Basic Salary - Total Recovery) * %
                                $daBasic = max(0, $basic_salary - $totalRecovery_amount);
                                $calculated = ($daBasic * $amount) / 100;
                            } else {
                                // Baaki allowances
                                $calculated = ($basic_salary * $amount) / 100;
                            }
                            if (!$isFullMonth) {
                                $calculated = round($calculated);
                            }
                        } else {
                            $calculated = 0;
                        }
                        $total_allowance += $calculated;
                        $allAllowances[$key]['calculated_amount'] = $calculated;
                    }
                }

            } else {

             // Step 2: Loop through $allAllowances to calculate total
                if (!empty($allAllowances)) {
                    foreach ($allAllowances as $key => $allowance) {
                        $type = $allowance['allowance_type'] ?? 'sds';
                        $amount = (float)($allowance['allowance_amount'] ?? 0);
                        if ($type === 'Fixed') {
                            $calculated = $isFullMonth ? $amount : round($amount * $prorationRatio);
                        } elseif ($type === 'Percentage') {
                            $calculated = ($basic_salary * $amount) / 100;
                            if (!$isFullMonth) {
                                $calculated = round($calculated);
                            }
                        } else {
                            $calculated = 0;
                        }
                        // Add to total
                        $total_allowance += $calculated;
                        // Store calculated value
                        $allAllowances[$key]['calculated_amount'] = $calculated;
                    }
                }
            }

            // Deductions
            $allDeductions = [];
            $basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

            if (!empty($employeeData['deductions'])) {
                foreach ($employeeData['deductions'] as $deduction) {
                    $amount = (float)($deduction['deduction_amount'] ?? 0);
                    $type = $deduction['deduction_type'] ?? '';

                    if ($type === 'Percentage') {
                        $deductionAmount = ($basicSalary * $amount) / 100;
                    } else {
                        $deductionAmount = $amount;
                    }

                    $allDeductions[] = [
                        'employee_id' => $employeeData['employee_id'],
                        'name' => $deduction['name'],
                        'deduction_title' => $deduction['deduction_title'] ?? '',
                        'deduction_type' => $type,
                        'deduction_amount' => $deductionAmount,
                    ];
                }
            }

            // college_donations

            $college_donation_array = [];
            $basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

            if (!empty($employeeData['college_donations'])) {
                foreach ($employeeData['college_donations'] as $donation) {
                    $key = Str::slug($donation['college_donation_title'], '_');
                    $amount = (float)($donation['college_donation_amount'] ?? 0);
                    $type = $donation['college_donation_type'] ?? 'Fixed';

                    if ($type === 'Percentage') {
                        $calculatedAmount = ($basicSalary * $amount) / 100;
                        if (!$isFullMonth) {
                            $calculatedAmount = round($calculatedAmount);
                        }
                    } else {
                        $calculatedAmount = $amount;
                    }
                    $college_donation_array[] = [
                        'employee_id' => $employeeData['employee_id'],
                        'college_donation_title' => $donation['college_donation_title'] ?? '',
                        'college_donation_type' => $type,
                        'college_donation_amount' => $calculatedAmount,
                    ];
                }
            }

            // dd($college_donation_array);

            // Special Allowance
            $specialallowance_array = [];
            $totalSpecialAllowance = 0; // Initialize total

            $basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

            if (!empty($employeeData['special_allowence_salary'])) {
                foreach ($employeeData['special_allowence_salary'] as $special_allowence) {
                    $key = Str::slug($special_allowence['special_allowence_title'], '_');
                    $amount = (float)($special_allowence['special_allowence_amount'] ?? 0);
                    $type = $special_allowence['special_allowence_type'] ?? 'Fixed';

                    if ($type === 'Percentage') {
                        $calculatedAmount = ($basicSalary * $amount) / 100;
                        if (!$isFullMonth) {
                            $calculatedAmount = round($calculatedAmount);
                        }
                    } else {
                        $calculatedAmount = $isFullMonth ? $amount : round($amount * $prorationRatio);
                    }

                    // Add to total
                    $totalSpecialAllowance += $calculatedAmount;

                    // Store each entry
                    $specialallowance_array[] = [
                        'employee_id' => $employeeData['employee_id'],
                        'special_allowence_title' => $special_allowence['special_allowence_title'] ?? '',
                        'special_allowence_type' => $type,
                        'special_allowence_amount' => $calculatedAmount,
                    ];
                }
            }
            // dd($specialallowance_array);
            // dd($totalSpecialAllowance);


            // Special Deduction
            $specialdeduction_array = [];
            $basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

            if (!empty($employeeData['special_deduction_salary'])) {
                foreach ($employeeData['special_deduction_salary'] as $special_allowence) {
                    $key = Str::slug($special_allowence['special_salary_deduction_title'], '_');
                    $amount = (float)($special_allowence['special_salary_deduction_amount'] ?? 0);
                    $type = $special_allowence['special_salary_deduction_type'] ?? 'Fixed';

                    if ($type === 'Percentage') {
                        $calculatedAmount = ($basicSalary * $amount) / 100;
                        if (!$isFullMonth) {
                            $calculatedAmount = round($calculatedAmount);
                        }
                    } else {
                        $calculatedAmount = $amount;
                    }

                    $specialdeduction_array[] = [
                        'employee_id' => $employeeData['employee_id'],
                        'special_salary_deduction_title' => $special_allowence['special_salary_deduction_title'] ?? '',
                        'special_salary_deduction_type' => $type,
                        'special_salary_deduction_amount' => $calculatedAmount,
                    ];
                }
            }
            // dd($specialdeduction_array);

            // Special Donation Salary
            $specialdonation_array = [];
            $basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

            if (!empty($employeeData['special_donation_salary'])) {
                foreach ($employeeData['special_donation_salary'] as $special_donation) {
                    $key = Str::slug($special_donation['donation_title'], '_');
                    $amount = (float)($special_donation['donation_amount'] ?? 0);
                    $type = $special_donation['donation_type'] ?? 'Fixed';

                    if ($type === 'Percentage') {
                        $calculatedAmount = ($basicSalary * $amount) / 100;
                        if (!$isFullMonth) {
                            $calculatedAmount = round($calculatedAmount);
                        }
                    } else {
                        $calculatedAmount = $amount;
                    }

                    $specialdonation_array[] = [
                        'employee_id' => $employeeData['employee_id'],
                        'donation_title' => $special_donation['donation_title'] ?? '',
                        'donation_type' => $type,
                        'donation_amount' => $calculatedAmount,
                    ];
                }
            }

            // dd($specialdonation_array);




            // Recovery
            $recovery_salary_array = [];
            $recovery_salary_amount = 0;

            $basic_salary = $employeeData['basic_salary'] ?? 0;

            if (!empty($employeeData['recovery_salary'])) {
                foreach ($employeeData['recovery_salary'] as $recovery) {
                    $type = $recovery['recovery_type'];
                    $amount = 0;

                    if ($type === 'Fixed') {
                        $amount = floatval($recovery['recovery_amount']);
                    } elseif ($type === 'Percentage') {
                        $percentage = floatval($recovery['recovery_amount']);
                        $amount = ($basic_salary * $percentage) / 100;
                    }

                    $recovery_salary_amount += $amount;

                    $recovery_salary_array[] = [
                        'month_from'       => Str::slug($recovery['month_from'], '_'),
                        'month_to'         => Str::slug($recovery['month_to'], '_'),
                        // 'recovery_title'   => Str::slug($recovery['recovery_title'], '_'),
                        'recovery_title'   => $recovery['recovery_title'],
                        'recovery_type'    => $type,
                        'recovery_amount'  => $amount,
                    ];
                }
            }
            // dd($recovery_salary_array);

            // Calculate months count using Carbon::createFromFormat('Y_m', ...)
            $months_count = 0;
            $start_month = '';
            $end_month = '';
            $amount_per_month = 0;

            if (!empty($recovery_salary_array)) {
                try {
                    $start = Carbon::createFromFormat('Y_m', $recovery_salary_array[0]['month_from']);
                    $end   = Carbon::createFromFormat('Y_m', $recovery_salary_array[0]['month_to']);

                    $months_count = $start->diffInMonths($end) + 1;
                    $start_month = $start->format('F Y');
                    $end_month = $end->format('F Y');

                    // Calculate amount per month
                    if ($months_count > 0) {
                        $amount_per_month  = round($recovery_salary_amount / $months_count, 2);
                        // $amount_per_month = $recovery_salary_amount / $months_count;

                        // dd($amount_per_month);
                    }
                } catch (\Exception $e) {
                    $months_count = 0;
                    $start_month = 'Invalid';
                    $end_month = 'Invalid';
                }
            }
            $recovery_salary_array[0]['recovery_amount'] = - ($amount_per_month);
            // dd($amount_per_month);
            // dd($recovery_salary_array[0]['recovery_amount']);
















            //  Pension Scheme
            $groupedPensionData = [];

            // dd($employeeData['results_nps_gpf']);
            if (!empty($employeeData['results_nps_gpf'])) {
                foreach ($employeeData['results_nps_gpf'] as $emp_pension) {

                    $employeeId = $emp_pension['employee_id'];

                    if ($emp_pension['type'] == 'NPS') {
                        $groupedPensionData[$employeeId] = [
                            'type' => 'NPS',
                            'gpf_data' => $emp_pension['gpf_data'] ?? '',
                            'nps_data' => $emp_pension['nps_data'] ?? '',
                            'nps_employee_contribution' => round($emp_pension['nps_employee_contribution'], 2),
                            'nps_employer_contribution' => round($emp_pension['nps_employer_contribution'], 2),
                        ];
                    } elseif ($emp_pension['type'] == 'GPF') {
                        $groupedPensionData[$employeeId] = [
                            'type' => 'GPF',
                            'gpf_data' => $emp_pension['gpf_data'] ?? '',
                            'nps_data' => $emp_pension['nps_data'] ?? '',
                            'nps_employee_contribution' => $emp_pension['nps_employee_contribution'] ?? '',
                            'nps_employer_contribution' => $emp_pension['nps_employer_contribution'] ?? '',
                        ];
                    }
                }
            }
            // dd($groupedPensionData);
            // dd($groupedPensionData[$employeeId]['nps_data']['Employer_contribution']);


            // Salary calculations
            $basic_salary = (float) $employeeData['basic_salary'];
            // dd($basic_salary);

            // $total_allowance = array_sum(array_column($allAllowances, 'allowance_amount'));
            $total_allowance = array_sum(array_column($allAllowances, 'calculated_amount'));
            // dd($total_allowance);
            // nps 14 %
            // $nps_employer_contribution = $groupedPensionData[$employeeId]['nps_employer_contribution']; // 14%
            // $nps_employee_contribution = $groupedPensionData[$employeeId]['nps_employee_contribution']; // 10%
            // dd($nps_employer_contribution);


            // DA 53%

            $da_amount = 0; // default 0

            // Yaha assume kar rahe hain ki $allAllowances ek array hai
            foreach ($allAllowances as $allowance) {
                if (($allowance['allowance_title'] ?? '') === 'DA') {
                    $amount = $allowance['allowance_amount'] ?? 0;
                    $type   = $allowance['allowance_type'] ?? 'Percentage'; // default Percentage

                    if (strtolower($type) === 'fixed') {
                        $da_amount = (float)$amount;
                    } else {
                        $da_amount = round($basic_salary * ((float)$amount / 100));
                    }
                    break; // DA mil gaya to loop band
                }
            }

            // Output check

            $basic_salary_da = $basic_salary + $da_amount;

            // dd($basic_salary_da);


            // echo "DA Amount: " . $da_amount;
            if (
                isset($groupedPensionData[$employeeId]) &&
                isset($groupedPensionData[$employeeId]['nps_data'])
            ) {
                $npsData = $groupedPensionData[$employeeId]['nps_data'];

                if (is_string($npsData)) {
                    $npsData = json_decode($npsData, true); // agar JSON string hai to array banao
                }

                if (isset($npsData['Employer_contribution'], $npsData['Employee_contribution'])) {
                    $total_nps_employer_contribution = round(($npsData['Employer_contribution'] * $basic_salary_da) / 100);
                    $total_nps_employee_contribution = round(($npsData['Employee_contribution'] * $basic_salary_da) / 100);
                } else {
                    $total_nps_employer_contribution = 0;
                    $total_nps_employee_contribution = 0;
                }
            } else {
                $total_nps_employer_contribution = 0;
                $total_nps_employee_contribution = 0;
            }





            // dd($total_nps_employer_contribution,$total_nps_employee_contribution);
            // dd($groupedPensionData[$employeeId]['gpf_data']);






            // Estate bill calculation start here

            $month_match_data = Carbon::parse($monthYear)->format('Y-m');

            // Default values
            $employee_electric_charge = 0;
            $employee_water_charge = 0;
            $employee_room_charge = 0;

            // Employee
            $employee_data_for_estate = DB::table('employees')
                ->where('id', $employeeData['employee_id'])
                ->first();

            // Electric charges
            try {
                if (config('database.connections.mysql_third')) {
                    $house_electric_charges = DB::connection('mysql_third')
                        ->table('house_electric_charges')
                        ->where('employee_id', $employeeData['employee_id'])
                        ->where('month', $month_match_data)
                        ->first();

                    $net = $house_electric_charges->net_amount ?? 0;
                    $min = $house_electric_charges->minimum_charge ?? 0;

                    $employee_electric_charge = max($net, $min);

                    // Room allocation
                    $room_allocation_data = DB::connection('mysql_third')
                        ->table('room_allocations')
                        ->where('employee_id', $employeeData['employee_id'])
                        ->first();

                    if ($room_allocation_data) {

                        // House data
                        $room_house_data = DB::connection('mysql_third')
                            ->table('residential_houses')
                            ->where('building_id', $room_allocation_data->building_id)
                            ->where('floor_level_id', $room_allocation_data->floor_id)
                            ->where('id', $room_allocation_data->room_id)
                            ->first();

                        if ($room_house_data) {

                            // Water charges
                            $house_water_charges = DB::connection('mysql_third')
                                ->table('house_water_charges')
                                ->where('college_id', $employee_data_for_estate->college_id ?? 0)
                                ->where('house_type_id', $room_house_data->house_type_id ?? 0)
                                ->where('building_id', $room_house_data->building_id ?? 0)
                                ->where('status', 1)
                                ->first();

                            $employee_water_charge = $house_water_charges->water_charge ?? 0;

                            // Room charges
                            $house_room_charges = DB::connection('mysql_third')
                                ->table('house_room_charges')
                                ->where('college_id', $employee_data_for_estate->college_id ?? 0)
                                ->where('house_type_id', $room_house_data->house_type_id ?? 0)
                                ->where('building_id', $room_house_data->building_id ?? 0)
                                ->where('status', 1)
                                ->first();

                            $employee_room_charge = $house_room_charges->house_room_charge ?? 0;
                        }
                    }
                }
            } catch (\Throwable $e) {
                $employee_electric_charge = 0;
                $employee_water_charge = 0;
                $employee_room_charge = 0;
            }

            // Estate bill calculation End here


            $gross_value = $basic_salary + $total_allowance + $total_nps_employer_contribution + $totalSpecialAllowance + $recovery_salary_array[0]['recovery_amount'];
            // dd($gross_value); //24676

            $results_goverment_varical_allowted_data = $employeeData['results_goverment_varical_allowted'];


            $total_deduction_value = array_sum(array_column($allDeductions, 'deduction_amount'))
                + array_sum(array_column($college_donation_array, 'college_donation_amount'))
                + array_sum(array_column($specialdonation_array, 'donation_amount'))
                + array_sum(array_column($specialdeduction_array, 'special_salary_deduction_amount'))
                + ($results_goverment_varical_allowted_data[$employeeData['employee_id']] ?? 0)
                + $total_nps_employer_contribution
                + $total_nps_employee_contribution
                + ($groupedPensionData[$employeeId]['gpf_data'] ?? 0)
                + $employee_electric_charge
                + $employee_water_charge
                + $employee_room_charge;

            // dd($total_deduction_value);
            // dd([
            //         'allDeductions' => array_sum(array_column($allDeductions, 'deduction_amount')),
            //         'collegeDonation' => array_sum(array_column($college_donation_array, 'college_donation_amount')),
            //         'specialDonation' => array_sum(array_column($specialdonation_array, 'donation_amount')),
            //         'specialDeduction' => array_sum(array_column($specialdeduction_array, 'special_salary_deduction_amount')),
            //         'governmentVerticalAllowed' => $results_goverment_varical_allowted_data[$employeeData['employee_id']] ?? 0,
            //         'npsEmployerContribution' => $total_nps_employer_contribution,
            //         'npsEmployeeContribution' => $total_nps_employee_contribution,
            //         'gpfData' => $groupedPensionData[$employeeId]['gpf_data'] ?? 0,
            //         $total_deduction_value,
            //     ]);

            // Initial net salary calculation
            $net_salary = $gross_value - $total_deduction_value;
            // dd($net_salary);



            // $monthly_net_salaries = [];
            // $start = \Carbon\Carbon::parse($start_month);
            // $end = \Carbon\Carbon::parse($end_month);
            // $current = $start->copy();
            // $all_months = [];

            // while ($current->lte($end)) {
            //     $all_months[] = $current->format('Y-m');
            //     $current->addMonth();
            // }

            // foreach ($all_months as $month) {
            //     // Default: full net salary
            //     $monthly_net_salaries[$month] = $net_salary;

            //     // Check if recovery applies in this month
            //     if ($months_count > 0) {
            //         $recovery_start = \Carbon\Carbon::parse($start_month);
            //         $recovery_end = $recovery_start->copy()->addMonths($months_count - 1);
            //         $this_month = \Carbon\Carbon::parse($month);

            //         if ($this_month->betweenIncluded($recovery_start, $recovery_end)) {
            //             $monthly_net_salaries[$month] = $net_salary - $amount_per_month;
            //         }
            //     }
            // }

            $results_goverment_varical_allowted = $employeeData['results_goverment_varical_allowted'] ?? [];

            // dd($results_goverment_varical_allowted[$employeeData['employee_id']]);

            // dd(Str::random(20));
            // Save Payslip - Reuse/replace existing unclosed payslip so duplicate slips are never created
            $normalizedMonth = \Carbon\Carbon::parse(str_replace('-', ' ', $monthYear))->format('F Y');
            $altMonth = str_replace(' ', '-', $normalizedMonth);

            $payslip = Payslip::where('employee_id', $employeeData['employee_id'])
                ->where(function ($q) use ($normalizedMonth, $altMonth) {
                    $q->where('month_year', $normalizedMonth)
                      ->orWhere('month_year', $altMonth);
                })
                ->where(function ($q) {
                    $q->where('is_closed', '!=', 1)
                      ->orWhereNull('is_closed');
                })
                ->first();

            if (!$payslip) {
                $payslip = new Payslip();
                $payslip->payslip_key = Str::random(20);
                $payslip->payslip_number = mt_rand(1000000000, 9999999999);
            }

            $payslip->employee_type_id = $employeeData['employee_type_id'];
            $payslip->status_id = $employeeData['status_id'];
            $payslip->employee_id = $employeeData['employee_id'];
            $payslip->month_year = $normalizedMonth;
            $payslip->basic_salary = $basic_salary;
            $payslip->salary_type = $employeeData['payslip_type']; // salary_type use kar rahe hain
            $payslip->payment_type = $employeeData['payslip_type']; // salary_type ko hi payment_type bhi maan liya

            // allowances
            $payslip->allowances = json_encode($allAllowances);
            // Deduction
            $payslip->deductions = json_encode($allDeductions);
            $payslip->deductions_amount = $total_deduction_value;
            // College Donation
            $payslip->total_college_donation = json_encode($college_donation_array);
            // special_allowence
            $payslip->special_allowence = json_encode($specialallowance_array);
            // special_deduction
            $payslip->special_deduction = json_encode($specialdeduction_array);
            // special_donation
            $payslip->special_donation = json_encode($specialdonation_array);
            // recovery_salary
            $payslip->recovery = json_encode($recovery_salary_array);

            $payslip->net_salary = $net_salary;
            $payslip->gross_value = $gross_value;
            $payslip->recovery_salary = $recovery_salary_amount;

            $payslip->results_goverment_varical_allowted = $results_goverment_varical_allowted[$employeeData['employee_id']] ?? 0;  // FIXED
            

            $payslip->gpf = $groupedPensionData[$employeeId]['gpf_data'] ?? '0';
            $payslip->nps10 = $total_nps_employee_contribution;
            $payslip->nps14 = $total_nps_employer_contribution;



            // Ensure department_id and college_id are set properly (prioritize employee's own college_id)
            $empModel = Employee::find($employeeData['employee_id']);
            $department = $empModel ? $empModel->department : null;
            $college = $department ? $department->college : null;

            $payslip->department_id = $empModel && $empModel->department_id ? $empModel->department_id : ($department ? $department->id : null);
            $payslip->college_id = $empModel && $empModel->college_id ? $empModel->college_id : ($college ? $college->id : null);

            $payslip->employee_electric_charge = $employee_electric_charge;
            $payslip->employee_water_charge = $employee_water_charge;
            $payslip->employee_room_charge = $employee_room_charge;

            $payslip->save();

            // payslip saved







            // GPF Report data calculation and store and update table


            if (isset($groupedPensionData[$employeeId]['gpf_data']) && $groupedPensionData[$employeeId]['gpf_data'] != 0 && $groupedPensionData[$employeeId]['gpf_data'] != null) {

                // Convert month & year
                $month = Carbon::parse($monthYear)->format('F');
                $year  = Carbon::parse($monthYear)->format('Y');

                // FIX: Determine Financial Year
                $financialYear = $year;
                if (in_array($month, ['January', 'February', 'March'])) {
                    $financialYear = $year - 1; // Jan-Mar belongs to previous financial year
                }

                // Interest Rates from Database Table - only name column has rate
                $quarterRates = DB::table('gpf_interest_rate')
                    ->where('status', 'Active')
                    ->orderBy('created_at', 'desc')
                    ->first();

                // Set rates based on available data
                if (!$quarterRates) {
                    $commonRate = 7.8; // Common rate for all quarters
                } else {
                    // Get rate from name column (assuming name contains the rate value)
                    $rateName = $quarterRates->name;

                    // Extract numeric rate from name (if name is like "7.8%" or "7.8")
                    preg_match('/(\d+\.?\d*)/', $rateName, $matches);
                    $commonRate = isset($matches[1]) ? (float)$matches[1] : 7.8;

                    // If name doesn't contain number, use a default rate
                    if ($commonRate === 7.8 && !isset($matches[1])) {
                        $commonRate = 7.8; // Default rate
                    }
                }

                // Employee Opening GPF
                $employeeOpening = DB::table('employee_gpf')
                    ->where('employee_id', $employeeId)
                    ->where('status', 'Active')
                    ->first();

                // Month → Database Column Mapping (Financial Year Order: April to March)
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
                    'March' => 'march_gpf',
                ];

                $currentMonthColumn = $monthColumnMap[$month];
                $currentMonthDeposit = (float) ($groupedPensionData[$employeeId]['gpf_data'] ?? 0);

                //  FIX: Get Current FINANCIAL Year Row
                $currentYearRow = DB::table('gpf_report_data')
                    ->where('employee_id', $employeeId)
                    ->where('year', $financialYear) // Use financial year, not calendar year
                    ->first();

                //  FIX: Previous Financial Year Closing → Opening of This Financial Year
                $lastYearRow = DB::table('gpf_report_data')
                    ->where('employee_id', $employeeId)
                    ->where('year', $financialYear - 1) // Previous financial year
                    ->first();

                $openingBalance = $lastYearRow
                    ? (float)$lastYearRow->closing_balance
                    : (float) ($employeeOpening->opening_balance ?? 0);

                // If Financial Year Does Not Exist → Create New
                if (!$currentYearRow) {
                    DB::table('gpf_report_data')->insert([
                        'college_id' => $college ? $college->id : null,
                        'department_id' => $department ? $department->id : null,
                        'employee_type_id' => $employeeData['employee_type_id'],
                        'status_id' => $employeeData['status_id'],
                        'acc_no_gpf' => $employeeOpening->acc_no_gpf,
                        'employee_id' => $employeeId,
                        'year' => $financialYear, // Store financial year
                        'opening_balance' => $openingBalance,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                    $currentYearRow = DB::table('gpf_report_data')
                        ->where('employee_id', $employeeId)
                        ->where('year', $financialYear)
                        ->first();
                }

                // Update Current Month Deposit
                DB::table('gpf_report_data')->where('id', $currentYearRow->id)->update([
                    $currentMonthColumn => $currentMonthDeposit,
                    'updated_at' => now(),
                ]);

                // Fetch Updated Row
                $data = DB::table('gpf_report_data')->where('id', $currentYearRow->id)->first();

                // Monthly Deposit Array in Financial Year Order (April to March)
                $monthlyDeposit = [
                    'April' => (float)$data->april_gpf,
                    'May' => (float)$data->may_gpf,
                    'June' => (float)$data->june_gpf,
                    'July' => (float)$data->july_gpf,
                    'August' => (float)$data->august_gpf,
                    'September' => (float)$data->sep_gpf,
                    'October' => (float)$data->oct_gpf,
                    'November' => (float)$data->nov_gpf,
                    'December' => (float)$data->dec_gpf,
                    'January' => (float)$data->jan_gpf,
                    'February' => (float)$data->feb_gpf,
                    'March' => (float)$data->march_gpf
                ];

                // Withdrawal & Months - Use Financial Year
                $withdrawalStartDate = Carbon::create($financialYear, 4, 1); // April 1 of financial year
                $withdrawalEndDate = Carbon::create($financialYear + 1, 3, 31); // March 31 of next calendar year

                $totalWithdrawal = (float) DB::table('gpf_withdrawal')
                    ->where('employee_id', $employeeId)
                    ->where('status', 1)
                    ->whereBetween('created_at', [$withdrawalStartDate, $withdrawalEndDate])
                    ->sum('expected_final_withdrawal');

                $withdrawalMonths = DB::table('gpf_withdrawal')
                    ->where('employee_id', $employeeId)
                    ->where('status', 1)
                    ->whereBetween('created_at', [$withdrawalStartDate, $withdrawalEndDate])
                    ->pluck('created_at')
                    ->map(fn($d) => Carbon::parse($d)->format('F'))
                    ->unique()
                    ->implode(', ');

                // --------- EXCEL STYLE QUARTERLY INTEREST CALCULATION ---------

                //  FIX: CORRECT PROGRESSIVE BALANCE CALCULATION - HAR MONTH OPENING BALANCE ADD HOGA
                $monthlyProgressive = [];

                // Financial Year Months Order (April to March)
                $financialYearMonths = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];

                foreach ($financialYearMonths as $monthName) {
                    // Current month ka deposit
                    $currentMonthDepositValue = $monthlyDeposit[$monthName] ?? 0;

                    // Progressive balance = Opening Balance + All previous months deposits + Current month deposit
                    $progressiveBalanceForMonth = $openingBalance;

                    // Add all deposits from April to current month
                    foreach ($financialYearMonths as $prevMonth) {
                        if ($prevMonth === $monthName) {
                            break; // Current month tak
                        }
                        $progressiveBalanceForMonth += $monthlyDeposit[$prevMonth] ?? 0;
                    }

                    // Add current month deposit
                    $progressiveBalanceForMonth += $currentMonthDepositValue;

                    $monthlyProgressive[$monthName] = $progressiveBalanceForMonth;

                    // Stop at current month (don't calculate future months)
                    if ($monthName === $month) {
                        break;
                    }
                }

                // Get existing interests and rates from database
                $existingQ1Interest = (float)$data->first_quarter_interest ?? 0;
                $existingQ2Interest = (float)$data->second_quarter_interest ?? 0;
                $existingQ3Interest = (float)$data->third_quarter_interest ?? 0;
                $existingQ4Interest = (float)$data->fourth_quarter_interest ?? 0;

                $existingQ1Rate = (float)$data->first_quarter_rate ?? 0;
                $existingQ2Rate = (float)$data->second_quarter_rate ?? 0;
                $existingQ3Rate = (float)$data->third_quarter_rate ?? 0;
                $existingQ4Rate = (float)$data->fourth_quarter_rate ?? 0;

                // Initialize with existing values
                $firstQuarterInterest = $existingQ1Interest;
                $secondQuarterInterest = $existingQ2Interest;
                $thirdQuarterInterest = $existingQ3Interest;
                $fourthQuarterInterest = $existingQ4Interest;

                // Initialize rates with existing values, keep others as NULL/0 if not calculated yet
                $q1Rate = $existingQ1Rate;
                $q2Rate = $existingQ2Rate;
                $q3Rate = $existingQ3Rate;
                $q4Rate = $existingQ4Rate;

                //  FIX: Calculate only for current quarter based on FINANCIAL YEAR months - NOW 4 QUARTERS
                if (in_array($month, ['April', 'May', 'June'])) {
                    // Quarter 1 (April-June) - Financial Year Q1
                    $q1ProgressiveSums = [];
                    $q1Months = ['April', 'May', 'June'];

                    foreach ($q1Months as $q1Month) {
                        if (isset($monthlyProgressive[$q1Month])) {
                            $q1ProgressiveSums[] = $monthlyProgressive[$q1Month];
                        } else {
                            break; // Stop if month not calculated yet
                        }
                    }

                    $q1Sum = array_sum($q1ProgressiveSums);
                    // $q1MonthlyAverage = $q1Sum / count($q1ProgressiveSums); // Divide by actual months calculated
                    $q1MonthlyAverage = $q1Sum / 12;
                    $firstQuarterInterest = ($q1MonthlyAverage * $commonRate) / 100;
                    $q1Rate = $commonRate;

                } elseif (in_array($month, ['July', 'August', 'September'])) {
                    // Quarter 2 (July-September) - Financial Year Q2
                    $q2ProgressiveSums = [];
                    $q2Months = ['July', 'August', 'September'];

                    foreach ($q2Months as $q2Month) {
                        if (isset($monthlyProgressive[$q2Month])) {
                            $q2ProgressiveSums[] = $monthlyProgressive[$q2Month];
                        } else {
                            break; // Stop if month not calculated yet
                        }
                    }

                    $q2Sum = array_sum($q2ProgressiveSums);
                    // $q2MonthlyAverage = $q2Sum / count($q2ProgressiveSums); // Divide by actual months calculated
                    $q2MonthlyAverage = $q2Sum / 12;
                    $secondQuarterInterest = ($q2MonthlyAverage * $commonRate) / 100;
                    $q2Rate = $commonRate;

                    // Keep other quarters as existing
                    $q1Rate = $existingQ1Rate;
                    $q3Rate = $existingQ3Rate;
                    $q4Rate = $existingQ4Rate;

                } elseif (in_array($month, ['October', 'November', 'December'])) {
                    // Quarter 3 (October-December) - Financial Year Q3
                    $q3ProgressiveSums = [];
                    $q3Months = ['October', 'November', 'December'];

                    foreach ($q3Months as $q3Month) {
                        if (isset($monthlyProgressive[$q3Month])) {
                            $q3ProgressiveSums[] = $monthlyProgressive[$q3Month];
                        } else {
                            break; // Stop if month not calculated yet
                        }
                    }

                    $q3Sum = array_sum($q3ProgressiveSums);
                    // $q3MonthlyAverage = $q3Sum / count($q3ProgressiveSums); // Divide by actual months calculated
                    $q3MonthlyAverage = $q3Sum / 12;
                    $thirdQuarterInterest = ($q3MonthlyAverage * $commonRate) / 100;
                    $q3Rate = $commonRate;

                    // Keep other quarters as existing
                    $q1Rate = $existingQ1Rate;
                    $q2Rate = $existingQ2Rate;
                    $q4Rate = $existingQ4Rate;

                } elseif (in_array($month, ['January', 'February', 'March'])) {
                    // Quarter 4 (January-March) - Financial Year Q4
                    $q4ProgressiveSums = [];
                    $q4Months = ['January', 'February', 'March'];

                    foreach ($q4Months as $q4Month) {
                        if (isset($monthlyProgressive[$q4Month])) {
                            $q4ProgressiveSums[] = $monthlyProgressive[$q4Month];
                        } else {
                            break; // Stop if month not calculated yet
                        }
                    }

                    $q4Sum = array_sum($q4ProgressiveSums);
                    // $q4MonthlyAverage = $q4Sum / count($q4ProgressiveSums); // Divide by actual months calculated
                    $q4MonthlyAverage = $q4Sum / 12;
                    $fourthQuarterInterest = ($q4MonthlyAverage * $commonRate) / 100;
                    $q4Rate = $commonRate;

                    // Keep other quarters as existing
                    $q1Rate = $existingQ1Rate;
                    $q2Rate = $existingQ2Rate;
                    $q3Rate = $existingQ3Rate;
                }

                $totalInterest = $firstQuarterInterest + $secondQuarterInterest + $thirdQuarterInterest + $fourthQuarterInterest;

                //  CORRECT TOTAL DEPOSIT = OPENING BALANCE + ALL MONTHLY DEPOSITS
                $totalDeposit = $openingBalance + array_sum($monthlyDeposit);

                //  CORRECT CLOSING BALANCE = TOTAL DEPOSIT + TOTAL INTEREST - TOTAL WITHDRAWAL
                $closingBalance = $totalDeposit + $totalInterest - $totalWithdrawal;

                // Save Final Result - only update current quarter rate
                DB::table('gpf_report_data')->where('id', $currentYearRow->id)->update([
                    // Store individual quarter rates (only update current quarter rate)
                    'first_quarter_rate' => $q1Rate,
                    'second_quarter_rate' => $q2Rate,
                    'third_quarter_rate' => $q3Rate,
                    'fourth_quarter_rate' => $q4Rate,

                    // Quarterly interests
                    'first_quarter_interest' => round($firstQuarterInterest, 2),
                    'second_quarter_interest' => round($secondQuarterInterest, 2),
                    'third_quarter_interest' => round($thirdQuarterInterest, 2),
                    'fourth_quarter_interest' => round($fourthQuarterInterest, 2),
                    'total_quarter_interest' => round($totalInterest, 2),

                    //  CORRECT CALCULATIONS
                    'total_deposit' => round($totalDeposit, 2), // Opening + All deposits
                    'total_withdrawal' => round($totalWithdrawal, 2),
                    'withdrawal_months' => $withdrawalMonths,
                    'closing_balance' => round($closingBalance, 2),
                    'updated_at' => now(),
                ]);
            }

        return $payslip;
    }

    /**
     * Value generation method for payroll filter form.
     */
    public function value(Request $request)
    {
        $date = Carbon::parse(str_replace('-', ' ', $request->month_year))->day(1);
        $monthYear = $date->format('F Y');
        $formattedDate = $date->format('Y-m');
        $formattedMonthYear_for_match = $monthYear;

        $employee = Employee::where('employee_type_id', $request->employee_type_id)
            ->where('status_id', $request->status_id)
            ->where('college_id', $request->filter_college)
            ->with('designation', 'department.college')
            ->get();

        if ($employee->isEmpty()) {
            return redirect()->back()->withInput()->with('error', 'No employee found');
        }

        $payslips = DB::table('payslips')
            ->whereIn('employee_id', $employee->pluck('id'))
            ->where('month_year', $formattedMonthYear_for_match)
            ->get()
            ->keyBy('employee_id');

        // Check if salary already finalized and closed
        $closedEmployees = [];
        foreach ($employee as $employe) {
            $emp_id = $employe->id;
            if (isset($payslips[$emp_id]) && ($payslips[$emp_id]->is_closed == 1 || $payslips[$emp_id]->status === 'CLOSED')) {
                $closedEmployees[] = $employe;
            }
        }

        // If single employee targeted and it's closed:
        if (count($employee) === 1 && count($closedEmployees) === 1) {
            $empName = $closedEmployees[0]->full_name ?: ($closedEmployees[0]->first_name . ' ' . $closedEmployees[0]->last_name);
            return redirect()->back()->withInput()->with('error', "Salary for {$empName} for {$formattedMonthYear_for_match} is already finalized and closed. It cannot be regenerated.");
        }

        // If all selected employees are closed:
        if (count($employee) > 0 && count($employee) === count($closedEmployees)) {
            $names = $employee->map(fn($e) => $e->full_name ?: ($e->first_name . ' ' . $e->last_name))->implode(', ');
            return redirect()->back()->withInput()->with('error', "Salary for [{$names}] for {$formattedMonthYear_for_match} is already finalized and closed. It cannot be regenerated.");
        }

        $employeeData = [];
        $skippedClosed = [];

        foreach ($employee as $employe) {
            $emp_id = $employe->id;

            if (isset($payslips[$emp_id]) && ($payslips[$emp_id]->is_closed == 1 || $payslips[$emp_id]->status === 'CLOSED')) {
                $skippedClosed[] = $employe->full_name ?: ($employe->first_name . ' ' . $employe->last_name);
                continue;
            }

            // NOTE: Deletion of old unclosed salary is deferred to storeSingleEmployeePayslip inside DB::transaction for atomicity.
            $empData = $this->buildSingleEmployeeSalaryData($employe, $date);
            if ($empData) {
                $employeeData[] = $empData;
            }
        }

        if (empty($employeeData)) {
            if (!empty($skippedClosed)) {
                return redirect()->back()->withInput()->with('error', "Salary for " . implode(', ', $skippedClosed) . " for {$formattedMonthYear_for_match} is already finalized and closed. It cannot be regenerated.");
            }
            return redirect()->back()->withInput()->with('error', "No verified attendance found for the selected employee(s) for {$formattedMonthYear_for_match}.");
        }

        $res = $this->payslipstore($employee, $monthYear, $employeeData);

        if (!empty($skippedClosed)) {
            return redirect()->route('payroll.index')->with('success', 'Payslips generated successfully. Note: ' . implode(', ', $skippedClosed) . ' already finalized and skipped.');
        }

        return $res;
    }

    public function parseMonthYear($slug)
    {
        $dateStr = str_replace('_', ' ', $slug);
        $formats = ['M Y', 'F Y'];

        foreach ($formats as $format) {
            try {
                return Carbon::createFromFormat($format, ucwords($dateStr));
            } catch (\Exception $e) {
                continue;
            }
        }

        throw new \Exception("Invalid date format: " . $slug);
    }

    /**
     * Dedicated method / API endpoint to generate or regenerate salary for a specific employee and period.
     *
     * @param Request|int $employeeId
     * @param string|int|null $month
     * @param string|int|null $year
     * @return \Illuminate\Http\JsonResponse|\Illuminate\Http\RedirectResponse
     */
    public function generateSalary($employeeId, $month = null, $year = null)
    {
        $isJson = ($employeeId instanceof Request && ($employeeId->expectsJson() || $employeeId->is('api/*') || $employeeId->ajax() || $employeeId->wantsJson()))
            || request()->expectsJson() || request()->is('api/*');

        if ($employeeId instanceof Request) {
            $request = $employeeId;
            $request->validate([
                'employee_id' => 'required|integer',
                'month'       => 'nullable',
                'month_year'  => 'nullable',
                'year'        => 'nullable',
            ]);

            $empId = (int)$request->input('employee_id');
            $monthInput = $request->input('month', $request->input('month_year'));
            $yearInput = $request->input('year');
        } else {
            $empId = (int)$employeeId;
            $monthInput = $month;
            $yearInput = $year;
        }

        if (empty($monthInput)) {
            $errorMsg = 'Month or month_year is required to generate salary.';
            if ($isJson) {
                return response()->json(['status' => 'error', 'message' => $errorMsg], 422);
            }
            return redirect()->back()->withInput()->with('error', $errorMsg);
        }

        $period = SalaryLockService::normalizePeriod($monthInput, $yearInput);
        $monthYear = $period['month_year'];
        $date = $period['carbon'];

        $employe = Employee::with('designation', 'department.college')->find($empId);
        if (!$employe) {
            $errorMsg = "Employee #{$empId} not found.";
            if ($isJson) {
                return response()->json(['status' => 'error', 'message' => $errorMsg], 404);
            }
            return redirect()->back()->withInput()->with('error', $errorMsg);
        }

        $empName = $employe->full_name ?: ($employe->first_name . ' ' . $employe->last_name);

        // 1. Regeneration Check:
        // Check if an existing record exists for (employee_id, month, year)
        // If it exists and status === 'CLOSED' (or is_closed === true):
        // Block the action immediately.
        // Return an error/validation message: "Salary for [Employee Name/ID] for [Month/Year] is already finalized and closed. It cannot be regenerated."
        if (SalaryLockService::isSalaryLocked($empId, $monthYear)) {
            $lockMsg = "Salary for {$empName} for {$monthYear} is already finalized and closed. It cannot be regenerated.";
            if ($isJson) {
                return response()->json([
                    'status'  => 'error',
                    'message' => $lockMsg,
                ], 422);
            }
            return redirect()->back()->withInput()->with('error', $lockMsg);
        }

        // 2. Atomicity & Safety:
        // Wrap delete-and-replace / insert inside Database Transaction
        try {
            $payslip = DB::transaction(function () use ($employe, $empId, $monthYear, $date, $empName) {
                $existingPayslip = DB::table('payslips')
                    ->where('employee_id', $empId)
                    ->where('month_year', $monthYear)
                    ->lockForUpdate()
                    ->first();

                if ($existingPayslip) {
                    if ($existingPayslip->is_closed == 1 || $existingPayslip->status === 'CLOSED') {
                        throw ValidationException::withMessages([
                            'salary_lock' => ["Salary for {$empName} for {$monthYear} is already finalized and closed. It cannot be regenerated."]
                        ]);
                    }

                    // Safely delete previous unclosed calculation before generating new one
                    DB::table('payslips')->where('id', $existingPayslip->id)->delete();
                }

                $employeeData = $this->buildSingleEmployeeSalaryData($employe, $date);
                if (!$employeeData) {
                    throw new \Exception("Cannot generate salary: Attendance for {$empName} for {$monthYear} is either missing or not verified (Is_checked != 1).");
                }

                return $this->storeSingleEmployeePayslip($employeeData, $monthYear);
            });

            if ($isJson) {
                return response()->json([
                    'status'  => 'success',
                    'message' => "Salary for {$empName} for {$monthYear} generated successfully.",
                    'data'    => $payslip,
                ], 200);
            }

            return redirect()->back()->with('success', "Salary for {$empName} for {$monthYear} generated successfully.");

        } catch (ValidationException $ve) {
            $msg = $ve->validator->errors()->first('salary_lock') ?: $ve->getMessage();
            if ($isJson) {
                return response()->json(['status' => 'error', 'message' => $msg, 'errors' => $ve->errors()], 422);
            }
            return redirect()->back()->withInput()->with('error', $msg);
        } catch (\Throwable $e) {
            if ($isJson) {
                return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
            }
            return redirect()->back()->withInput()->with('error', $e->getMessage());
        }
    }

    /**
     * Store payslips in database with atomic transactional safety and lock enforcement.
     */
    public function payslipstore($employee, $monthYear, $employeeData)
    {
        if ($employee instanceof Request) {
            $monthYear = $employee->input('month_year', $monthYear);
            $employeeData = $employee->input('employees', $employeeData);
        }

        $date = Carbon::parse(str_replace('-', ' ', $monthYear))->day(1);
        $normalizedMonthYear = $date->format('F Y');
        $altMonthYear = str_replace(' ', '-', $normalizedMonthYear);

        $decodedEmployees = is_array($employeeData) ? $employeeData : (json_decode($employeeData, true) ?? []);
        $payslips = [];
        $skippedClosedInStore = [];

        foreach ($decodedEmployees as $empData) {
            $emp_id = $empData['employee_id'];

            try {
                $savedPayslip = DB::transaction(function () use ($empData, $normalizedMonthYear, $altMonthYear, $emp_id) {
                    $existingPayslips = DB::table('payslips')
                        ->where('employee_id', $emp_id)
                        ->where(function ($q) use ($normalizedMonthYear, $altMonthYear) {
                            $q->where('month_year', $normalizedMonthYear)
                              ->orWhere('month_year', $altMonthYear);
                        })
                        ->lockForUpdate()
                        ->get();

                    foreach ($existingPayslips as $ep) {
                        if ($ep->is_closed == 1 || $ep->status === 'CLOSED') {
                            $empName = $empData['employee_name'] ?? "ID #{$emp_id}";
                            throw ValidationException::withMessages([
                                'salary_lock' => ["Salary for {$empName} for {$normalizedMonthYear} is already finalized and closed. It cannot be regenerated."]
                            ]);
                        }
                    }

                    // Safely delete ALL previous unclosed calculations for this employee and month so no duplicate slips exist
                    if ($existingPayslips->isNotEmpty()) {
                        DB::table('payslips')
                            ->where('employee_id', $emp_id)
                            ->where(function ($q) use ($normalizedMonthYear, $altMonthYear) {
                                $q->where('month_year', $normalizedMonthYear)
                                  ->orWhere('month_year', $altMonthYear);
                            })
                            ->where(function ($q) {
                                $q->where('is_closed', '!=', 1)
                                  ->orWhereNull('is_closed');
                            })
                            ->delete();
                    }

                    return $this->storeSingleEmployeePayslip($empData, $normalizedMonthYear);
                });

                $payslips[] = $savedPayslip;
            } catch (ValidationException $ve) {
                $skippedClosedInStore[] = $empData['employee_name'] ?? "ID #{$emp_id}";
            }
        }

        $successMsg = 'Payslip stored successfully!';
        if (!empty($skippedClosedInStore)) {
            $successMsg .= ' Note: ' . implode(', ', $skippedClosedInStore) . ' already finalized and closed.';
        }

        return redirect()->route('payroll.index')->with('success', $successMsg);
    }


    /**
     * Determine whether an employee status is entitled to full-month salary regardless of leave/attendance.
     * Permanent (Non-Teaching: 'Permanent', Teaching: 'Regular') and 'Deputation' always get full month.
     */
    public static function isFullMonthStatus(?string $statusTitle, $statusId = null): bool
    {
        $normalized = strtolower(trim((string) $statusTitle));
        if (in_array($normalized, ['permanent', 'regular', 'deputation'], true)) {
            return true;
        }
        return in_array((int) $statusId, [13, 14, 17, 18], true);
    }

    /**
     * Resolve working days and proration ratio for an employee in a given month/year.
     *
     * @param int $employeeId
     * @param int $month
     * @param int $year
     * @param string|null $statusTitle
     * @param int|string|null $statusId
     * @return array{working_days:int,total_days:int,is_full_month:bool,ratio:float}
     */
    public function resolveWorkingDaysInfo(int $employeeId, int $month, int $year, ?string $statusTitle = null, $statusId = null): array
    {
        $totalDaysInMonth = Carbon::createFromDate($year, $month, 1)->daysInMonth;

        if (self::isFullMonthStatus($statusTitle, $statusId)) {
            return [
                'working_days' => $totalDaysInMonth,
                'total_days' => $totalDaysInMonth,
                'is_full_month' => true,
                'ratio' => 1.0,
            ];
        }

        $payableDays = $this->countPayableDays($employeeId, $month, $year);
        $payableDays = max(0, min($totalDaysInMonth, $payableDays));

        return [
            'working_days' => $payableDays,
            'total_days' => $totalDaysInMonth,
            'is_full_month' => false,
            'ratio' => $totalDaysInMonth > 0 ? ($payableDays / $totalDaysInMonth) : 0.0,
        ];
    }

    /**
     * Count distinct payable working days for an employee in a given month.
     * Counts: 'P', 'WO', 'H', 'CL', 'ML', 'EL', 'OD', and wildcard 'LP%'.
     * Excludes: 'A', 'ABSENT', and 'LUP%'.
     *
     * @param int $employeeId
     * @param int $month
     * @param int $year
     * @return int
     */
    public function countPayableDays(int $employeeId, int $month, int $year): int
    {
        return (int) DB::table('attendances')
            ->where('employee_id', $employeeId)
            ->whereMonth('attendance_date', $month)
            ->whereYear('attendance_date', $year)
            ->where(function ($q) {
                $q->whereIn(DB::raw('UPPER(TRIM(attendance_status))'), [
                    'P', 'PRESENT', 'WO', 'WEEK OFF', 'WO-I', 'WO-II', 'WO-III', 'WO-IV', 'WO-V',
                    'H', 'HOLIDAY', 'CL', 'ML', 'EL', 'OD', 'L', 'LEAVE'
                ])
                ->orWhere(DB::raw('UPPER(TRIM(attendance_status))'), 'LIKE', 'LP%');
            })
            ->where(function ($q) {
                $q->whereNotIn(DB::raw('UPPER(TRIM(attendance_status))'), ['A', 'ABSENT'])
                  ->where(DB::raw('UPPER(TRIM(attendance_status))'), 'NOT LIKE', 'LUP%');
            })
            ->selectRaw('COUNT(DISTINCT DATE(attendance_date)) as total_days')
            ->value('total_days');
    }
}
