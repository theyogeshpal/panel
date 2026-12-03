<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\Employee;
use Illuminate\Http\Request;
use App\Models\Payslip;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Yajra\DataTables\Facades\DataTables;
use Carbon\Carbon;

class PayrollLedgerController extends Controller
{

    // public function payrolllaser_form_16(Request $request)
    // {
    //     $logged_user = auth()->user();

    //     // ---------- Employee list for dropdown ----------
    //     if ($logged_user->role_users_id == 1) {
    //         $employees = DB::table('employees')
    //             ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //             ->select('employees.id', 'employees.first_name', 'employees.last_name', 'name_prefixes.prefix_name')
    //             ->get();
    //     } elseif ($logged_user->role_users_id == 3) {
    //         $employees = DB::table('employees')
    //             ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //             ->whereIn('employees.college_id', explode(',', $logged_user->college_id))
    //             ->select('employees.id', 'employees.first_name', 'employees.last_name', 'name_prefixes.prefix_name')
    //             ->get();
    //     } else {
    //         $employees = DB::table('employees')
    //             ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //             ->select('employees.id', 'employees.first_name', 'employees.last_name', 'name_prefixes.prefix_name')
    //             ->where('employees.id', $logged_user->id)
    //             ->get();
    //     }

    //     // Default variables
    //     $payslips = collect();
    //     $grandTotals = [];
    //     $employeeDetails = null;
    //     $financialYear = '';
    //     $fromDate = null;
    //     $toDate = null;
    //     $submitted = false;
    //     $selectedEmployee = null;
    //     $fromMonth = null;
    //     $toMonth = null;

    //     // Process POST request
    //     if ($request->isMethod('post')) {
    //         $submitted = true;
    //         $request->validate([
    //             'employee_id'   => 'nullable|exists:employees,id',
    //             'month_year'    => 'required|date_format:F Y',
    //             'to_month_year' => 'required|date_format:F Y',
    //         ]);

    //         $selectedEmployee = $request->employee_id;
    //         $fromMonth = $request->month_year;
    //         $toMonth = $request->to_month_year;

    //         // Fetch employee details for header & dummy rows
    //         $employeeDetails = DB::table('employees')
    //             ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //             ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
    //             ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
    //             ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
    //             ->select(
    //                 'employees.id',
    //                 'employees.first_name',
    //                 'employees.last_name',
    //                 'employees.pan_number',
    //                 'name_prefixes.prefix_name',
    //                 'designations.designation_name',
    //                 'departments.department_name',
    //                 'colleges.name as college_name'
    //             )
    //             ->where('employees.id', $request->employee_id)
    //             ->first();

    //         if (!$employeeDetails) {
    //             return back()->with('error', 'Employee not found.');
    //         }

    //         $fromDate = Carbon::createFromFormat('F Y', $request->month_year)->startOfMonth();
    //         $toDate   = Carbon::createFromFormat('F Y', $request->to_month_year)->endOfMonth();

    //         // Get existing payslips (closed) for this employee within range
    //         $existingPayslips = Payslip::with(['employee.designation'])
    //             ->where('employee_id', $request->employee_id)
    //             ->where('is_closed', 1)
    //             ->whereBetween(
    //                 DB::raw("STR_TO_DATE(CONCAT('01 ', month_year), '%d %M %Y')"),
    //                 [$fromDate, $toDate]
    //             )
    //             ->orderByRaw("STR_TO_DATE(CONCAT('01 ', month_year), '%d %M %Y') ASC")
    //             ->get()
    //             ->keyBy('month_year');

    //         // Generate all months between fromDate and toDate
    //         $allMonths = [];
    //         $current = $fromDate->copy();
    //         while ($current <= $toDate) {
    //             $allMonths[] = $current->format('F Y');
    //             $current->addMonth();
    //         }

    //         // Build final payslip collection with dummy rows for missing months
    //         $finalPayslips = collect();
    //         foreach ($allMonths as $month) {
    //             if (isset($existingPayslips[$month])) {
    //                 $finalPayslips->push($existingPayslips[$month]);
    //             } else {
    //                 // Dummy payslip – all values zero, empty JSON arrays
    //                 $dummy = new Payslip();
    //                 $dummy->month_year = $month;
    //                 $dummy->basic_salary = 0;
    //                 $dummy->allowances = '[]';
    //                 $dummy->special_allowence = '[]';
    //                 $dummy->recovery = '[]';
    //                 $dummy->deductions = '[]';
    //                 $dummy->special_deduction = '[]';
    //                 $dummy->total_college_donation = '[]';
    //                 $dummy->special_donation = '[]';
    //                 $dummy->nps14 = 0;
    //                 $dummy->gross_value = 0;
    //                 $dummy->gpf = 0;
    //                 $dummy->nps10 = 0;
    //                 $dummy->hr = 0;
    //                 $dummy->elct = 0;
    //                 $dummy->wc = 0;
    //                 $dummy->deductions_amount = 0;
    //                 $dummy->net_salary = 0;

    //                 // Attach dummy employee object so view doesn't break
    //                 $dummyEmployee = new \stdClass();
    //                 $dummyEmployee->full_name = $employeeDetails->prefix_name . ' ' . $employeeDetails->first_name . ' ' . $employeeDetails->last_name;
    //                 $dummyEmployee->designation = new \stdClass();
    //                 $dummyEmployee->designation->designation_name = $employeeDetails->designation_name ?? 'N/A';
    //                 $dummy->employee = $dummyEmployee;

    //                 $finalPayslips->push($dummy);
    //             }
    //         }

    //         $payslips = $finalPayslips;

    //         if ($payslips->isEmpty()) {
    //             return back()->with('error', 'No records found for the selected period.');
    //         }

    //         // Calculate grand totals (your existing method works because dummy rows have zeros)
    //         $grandTotals = $this->calculateGrandTotalsform16($payslips);

    //         // Determine Financial Year
    //         $fyStartYear = $fromDate->month >= 4 ? $fromDate->year : $fromDate->year - 1;
    //         $fyEndYear   = $fyStartYear + 1;
    //         $financialYear = $fyStartYear . '-' . substr($fyEndYear, -2);
    //     }

    //     // Dynamic columns data (same as your original Form 16)
    //     $allowances = DB::table('allowence')->select('name')->get();
    //     $Special_allowance = DB::table('special_allowence')->select('name')->get();
    //     $recovery = DB::table('recovery')->select('name')->get();
    //     $deduction_value = DB::table('deduction')->select('name')->get();
    //     $special_deduction = DB::table('special_deduction')->select('name')->get();
    //     $college_donation = DB::table('college_donation')->select('college_tittle')->get();
    //     $special_donation = DB::table('donation')->select('name')->get();

    //     return view('payroll_report.form16', compact(
    //         'employees',
    //         'payslips',
    //         'grandTotals',
    //         'allowances',
    //         'Special_allowance',
    //         'recovery',
    //         'deduction_value',
    //         'special_deduction',
    //         'college_donation',
    //         'special_donation',
    //         'employeeDetails',
    //         'financialYear',
    //         'fromDate',
    //         'toDate',
    //         'submitted',
    //         'selectedEmployee',
    //         'fromMonth',
    //         'toMonth'
    //     ));
    // }

    // private function calculateGrandTotalsform16($payslips)
    // {
    //     $grandTotals = [
    //         'basic_salary' => 0,
    //         'da' => 0,
    //         'nps14_allowance' => 0,
    //         'gross_value' => 0,
    //         'gpf' => 0,
    //         'nps10' => 0,
    //         'nps14_deduction' => 0,
    //         'hr' => 0,
    //         'elct' => 0,
    //         'wc' => 0,
    //         'deductions_amount' => 0,
    //         'net_salary' => 0
    //     ];

    //     // Initialize dynamic columns
    //     $recovery = DB::table('recovery')->select('name')->get();
    //     $allowances = DB::table('allowence')->select('name')->where('name', '!=', 'DA')->get();
    //     $Special_allowance = DB::table('special_allowence')->select('name')->get();
    //     $deduction_value = DB::table('deduction')->select('name')->get();
    //     $special_deduction = DB::table('special_deduction')->select('name')->get();
    //     $college_donation = DB::table('college_donation')->select('college_tittle')->get();
    //     $special_donation = DB::table('donation')->select('name')->get();

    //     foreach ($recovery as $item) {
    //         $grandTotals['recovery_' . $item->name] = 0;
    //     }

    //     foreach ($allowances as $item) {
    //         $grandTotals['allowance_' . $item->name] = 0;
    //     }

    //     foreach ($Special_allowance as $item) {
    //         $grandTotals['special_allowance_' . $item->name] = 0;
    //     }

    //     foreach ($deduction_value as $item) {
    //         $grandTotals['deduction_' . $item->name] = 0;
    //     }

    //     foreach ($special_deduction as $item) {
    //         $grandTotals['special_deduction_' . $item->name] = 0;
    //     }

    //     foreach ($college_donation as $item) {
    //         $grandTotals['college_donation_' . $item->college_tittle] = 0;
    //     }

    //     foreach ($special_donation as $item) {
    //         $grandTotals['special_donation_' . $item->name] = 0;
    //     }

    //     // Calculate totals
    //     foreach ($payslips as $item) {
    //         $grandTotals['basic_salary'] += floatval($item->basic_salary);

    //         // DA calculation
    //         $da = 0;
    //         $da_amount = 0;
    //         $allowances_array = json_decode($item->allowances, true) ?? [];
    //         foreach ($allowances_array as $allowance) {
    //             if (($allowance['allowance_title'] ?? '') === 'DA') {
    //                 $da = $allowance['allowance_amount'] ?? 0;
    //                 break;
    //             }
    //         }
    //         $da_amount = round($item->basic_salary * ($da / 100));
    //         $grandTotals['da'] += $da_amount;

    //         // Recovery
    //         $recovery_array = json_decode($item->recovery, true) ?? [];
    //         foreach ($recovery as $index => $recoveryItem) {
    //             $grandTotals['recovery_' . $recoveryItem->name] += floatval($recovery_array[$index]['recovery_amount'] ?? 0);
    //         }

    //         // Allowances (excluding DA)
    //         $allowances_map = collect($allowances_array)->mapWithKeys(function ($a) {
    //             return [$a['allowance_title'] => $a['allowance_amount'] ?? 0];
    //         });
    //         foreach ($allowances as $a) {
    //             if ($a->name !== 'DA') {
    //                 $grandTotals['allowance_' . $a->name] += floatval($allowances_map[$a->name] ?? 0);
    //             }
    //         }

    //         // Special Allowances
    //         $specialAllowances = json_decode($item->special_allowence, true) ?? [];
    //         foreach ($Special_allowance as $index => $s) {
    //             $grandTotals['special_allowance_' . $s->name] += floatval($specialAllowances[$index]['special_allowence_amount'] ?? 0);
    //         }

    //         $grandTotals['nps14_allowance'] += floatval($item->nps14);
    //         $grandTotals['gross_value'] += floatval($item->gross_value);

    //         // Deductions
    //         $deductions_array = json_decode($item->deductions, true) ?? [];
    //         foreach ($deduction_value as $index => $d) {
    //             $grandTotals['deduction_' . $d->name] += floatval($deductions_array[$index]['deduction_amount'] ?? 0);
    //         }

    //         // Special Deductions
    //         $specialDeductions = json_decode($item->special_deduction, true) ?? [];
    //         foreach ($special_deduction as $index => $sd) {
    //             $grandTotals['special_deduction_' . $sd->name] += floatval($specialDeductions[$index]['special_salary_deduction_amount'] ?? 0);
    //         }

    //         // College Donations
    //         $Collegedonation = json_decode($item->total_college_donation, true) ?? [];
    //         foreach ($college_donation as $index => $cd) {
    //             $grandTotals['college_donation_' . $cd->college_tittle] += floatval($Collegedonation[$index]['college_donation_amount'] ?? 0);
    //         }

    //         // Special Donations
    //         $special_donation_array = json_decode($item->special_donation, true) ?? [];
    //         foreach ($special_donation as $index => $sd) {
    //             $grandTotals['special_donation_' . $sd->name] += floatval($special_donation_array[$index]['donation_amount'] ?? 0);
    //         }

    //         $grandTotals['gpf'] += floatval($item->gpf);
    //         $grandTotals['nps10'] += floatval($item->nps10);
    //         $grandTotals['nps14_deduction'] += floatval($item->nps14);
    //         $grandTotals['hr'] += floatval($item->hr);
    //         $grandTotals['elct'] += floatval($item->elct);
    //         $grandTotals['wc'] += floatval($item->wc);
    //         $grandTotals['deductions_amount'] += floatval($item->deductions_amount ?? 0);
    //         $grandTotals['net_salary'] += floatval($item->net_salary ?? 0);
    //     }

    //     return $grandTotals;
    // }

    public function payrolllaser(Request $request)
    {
        $logged_user = auth()->user();

        // Colleges based on role
        if ($logged_user->role_users_id == 1) {
            $colleges = College::all();
        } elseif ($logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get();
        } else {
            $colleges = College::all();
        }

        $employees = Employee::with('designation')->get();
        $employeeTypes = DB::table('employee_types')->select('id', 'name')->get();

        // 👇 Default empty collection
        $payslips = collect();
        $grandTotals = [];
        $isPrivileged = in_array((int) $logged_user->role_users_id, [1, 3], true);
        $fromMonth = $request->input('month_year', '');
        $toMonth = $request->input('to_month_year', '');

        // 👇 Sirf jab search kiya ho tabhi data fetch hoga
        if ($request->isMethod('post')) {
            if ($logged_user->role_users_id == 1) {
                $query = Payslip::with(['employee.designation'])->where('is_closed', 1);
            } elseif ($logged_user->role_users_id == 3) {
                $query = Payslip::whereHas('employee', function ($q) use ($logged_user) {
                    $q->whereIn('college_id', explode(',', $logged_user->college_id));
                })->with(['employee.designation'])->where('is_closed', 1);
            } else {
                // Regular employee sees only their own payslips (both generated and closed)
                $query = Payslip::with(['employee.designation'])
                    ->where('employee_id', $logged_user->id);
            }

            if (!empty($request->month_year) && !empty($request->to_month_year)) {

                $fromDate = Carbon::parse(str_replace('-', ' ', $request->month_year))
                    ->startOfMonth()
                    ->format('Y-m-d');

                $toDate = Carbon::parse(str_replace('-', ' ', $request->to_month_year))
                    ->endOfMonth()
                    ->format('Y-m-d');

                $query->whereRaw(
                    "STR_TO_DATE(CONCAT('01 ', REPLACE(month_year, '-', ' ')), '%d %M %Y') BETWEEN ? AND ?",
                    [$fromDate, $toDate]
                );
            } elseif (!empty($request->month_year)) {

                $fromDate = Carbon::parse(str_replace('-', ' ', $request->month_year))
                    ->startOfMonth()
                    ->format('Y-m-d');

                $toDate = Carbon::parse(str_replace('-', ' ', $request->month_year))
                    ->endOfMonth()
                    ->format('Y-m-d');

                $query->whereRaw(
                    "STR_TO_DATE(CONCAT('01 ', REPLACE(month_year, '-', ' ')), '%d %M %Y') BETWEEN ? AND ?",
                    [$fromDate, $toDate]
                );
            } elseif (!empty($request->to_month_year)) {

                $toDate = Carbon::parse(str_replace('-', ' ', $request->to_month_year))
                    ->endOfMonth()
                    ->format('Y-m-d');

                $query->whereRaw(
                    "STR_TO_DATE(CONCAT('01 ', REPLACE(month_year, '-', ' ')), '%d %M %Y') <= ?",
                    [$toDate]
                );
            }

            if ($isPrivileged) {
                // Filter college
                if (!empty($request->filter_college)) {
                    $query->where('college_id', $request->filter_college);
                }

                // Filter employee type
                if (!empty($request->employee_type_id)) {
                    $query->where('employee_type_id', $request->employee_type_id);
                }

                // Filter status
                if (!empty($request->status_id)) {
                    $query->where('status_id', $request->status_id);
                }
            } else {
                $query->where('employee_id', $logged_user->id);
            }

            $payslips = $query->orderByDesc('id')->get();

            // Calculate grand totals
            $grandTotals = $this->calculateGrandTotals($payslips);
        }

        $allowances = DB::table('allowence')->select('name')->get();
        $Special_allowance = DB::table('special_allowence')->select('name')->get();
        $recovery = DB::table('recovery')->select('name')->get();
        $deduction_value = DB::table('deduction')->select('name')->get();
        $special_deduction = DB::table('special_deduction')->select('name')->get();
        $college_donation = DB::table('college_donation')->select('college_tittle')->get();
        $special_donation = DB::table('donation')->select('name')->get();

        return view('payroll_report.payroll_ledger', compact(
            'colleges',
            'employees',
            'employeeTypes',
            'payslips',
            'grandTotals',
            'allowances',
            'Special_allowance',
            'recovery',
            'deduction_value',
            'special_deduction',
            'college_donation',
            'special_donation',
            'fromMonth',
            'toMonth'
        ));
    }


    private function calculateGrandTotals($payslips)
    {
        $grandTotals = [
            'basic_salary' => 0,
            'da' => 0,
            'nps14_allowance' => 0,
            'gross_value' => 0,
            'gpf' => 0,
            'nps10' => 0,
            'nps14_deduction' => 0,
            'hr' => 0,
            'elct' => 0,
            'wc' => 0,
            'deductions_amount' => 0,
            'net_salary' => 0
        ];

        // Initialize dynamic columns
        $recovery = DB::table('recovery')->select('name')->get();
        $allowances = DB::table('allowence')->select('name')->where('name', '!=', 'DA')->get();
        $Special_allowance = DB::table('special_allowence')->select('name')->get();
        $deduction_value = DB::table('deduction')->select('name')->get();
        $special_deduction = DB::table('special_deduction')->select('name')->get();
        $college_donation = DB::table('college_donation')->select('college_tittle')->get();
        $special_donation = DB::table('donation')->select('name')->get();

        foreach ($recovery as $item) {
            $grandTotals['recovery_' . $item->name] = 0;
        }

        foreach ($allowances as $item) {
            $grandTotals['allowance_' . $item->name] = 0;
        }

        foreach ($Special_allowance as $item) {
            $grandTotals['special_allowance_' . $item->name] = 0;
        }

        foreach ($deduction_value as $item) {
            $grandTotals['deduction_' . $item->name] = 0;
        }

        foreach ($special_deduction as $item) {
            $grandTotals['special_deduction_' . $item->name] = 0;
        }

        foreach ($college_donation as $item) {
            $grandTotals['college_donation_' . $item->college_tittle] = 0;
        }

        foreach ($special_donation as $item) {
            $grandTotals['special_donation_' . $item->name] = 0;
        }

        // Calculate totals
        foreach ($payslips as $item) {
            $grandTotals['basic_salary'] += floatval($item->basic_salary);

            // DA calculation
            $da = 0;
            $da_amount = 0;
            $allowances_array = json_decode($item->allowances, true) ?? [];
            foreach ($allowances_array as $allowance) {
                if (($allowance['allowance_title'] ?? '') === 'DA') {
                    $da = $allowance['allowance_amount'] ?? 0;
                    break;
                }
            }
            $da_amount = round($item->basic_salary * ($da / 100));
            $grandTotals['da'] += $da_amount;

            // Recovery
            $recovery_array = json_decode($item->recovery, true) ?? [];
            foreach ($recovery as $index => $recoveryItem) {
                $grandTotals['recovery_' . $recoveryItem->name] += floatval($recovery_array[$index]['recovery_amount'] ?? 0);
            }

            // Allowances (excluding DA)
            $allowances_map = collect($allowances_array)->mapWithKeys(function ($a) {
                return [($a['allowance_title'] ?? '') => $a['allowance_amount'] ?? 0];
            });
            foreach ($allowances as $a) {
                if ($a->name !== 'DA') {
                    $grandTotals['allowance_' . $a->name] += floatval($allowances_map[$a->name] ?? 0);
                }
            }

            // Special Allowances
            $specialAllowances = json_decode($item->special_allowence, true) ?? [];
            foreach ($Special_allowance as $index => $s) {
                $grandTotals['special_allowance_' . $s->name] += floatval($specialAllowances[$index]['special_allowence_amount'] ?? 0);
            }

            $grandTotals['nps14_allowance'] += floatval($item->nps14);
            $grandTotals['gross_value'] += floatval($item->gross_value);

            // Deductions
            $deductions_array = json_decode($item->deductions, true) ?? [];
            foreach ($deduction_value as $index => $d) {
                $grandTotals['deduction_' . $d->name] += floatval($deductions_array[$index]['deduction_amount'] ?? 0);
            }

            // Special Deductions
            $specialDeductions = json_decode($item->special_deduction, true) ?? [];
            foreach ($special_deduction as $index => $sd) {
                $grandTotals['special_deduction_' . $sd->name] += floatval($specialDeductions[$index]['special_salary_deduction_amount'] ?? 0);
            }

            // College Donations
            $Collegedonation = json_decode($item->total_college_donation, true) ?? [];
            foreach ($college_donation as $index => $cd) {
                $grandTotals['college_donation_' . $cd->college_tittle] += floatval($Collegedonation[$index]['college_donation_amount'] ?? 0);
            }

            // Special Donations
            $special_donation_array = json_decode($item->special_donation, true) ?? [];
            foreach ($special_donation as $index => $sd) {
                $grandTotals['special_donation_' . $sd->name] += floatval($special_donation_array[$index]['donation_amount'] ?? 0);
            }

            $grandTotals['gpf'] += floatval($item->gpf);
            $grandTotals['nps10'] += floatval($item->nps10);
            $grandTotals['nps14_deduction'] += floatval($item->nps14);
            $grandTotals['hr'] += floatval($item->hr);
            $grandTotals['elct'] += floatval($item->elct);
            $grandTotals['wc'] += floatval($item->wc);
            $grandTotals['deductions_amount'] += floatval($item->deductions_amount ?? 0);
            $grandTotals['net_salary'] += floatval($item->net_salary ?? 0);
        }

        return $grandTotals;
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

    public function gpf(Request $request)
    {
        $logged_user = auth()->user();

        if (!$logged_user->can('payroll_report_')) {
            return abort(403, __('You are not authorized'));
        }

        if (!$request->ajax()) {
            return view('payroll_report.gpf_details');
        }

        $query = Payslip::query();
        $query->where('gpf', '!=', 'null');
        $query->where('gpf', '!=', 0);
        $query->where('is_closed', 1);

        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('college_id', $request->college_id);
        }

        if (!empty($request->employee_id) && $request->employee_id != 0) {
            $query->where('employee_id', $request->employee_id);
        }

        if (!empty($request->month_year)) {
            $query->where('month_year', $request->month_year);
        }

        $query->with(['employee.prefix', 'employee.designation', 'employee.department', 'college']);

        $payslips = $query->get();

        // Calculate grand totals
        $grandTotalGpf = $payslips->sum('gpf');
        $grandTotalGpfRec = 0; // Since it's always 0 for now
        $grandTotalOverall = $grandTotalGpf + $grandTotalGpfRec;

        return datatables()->of($payslips)
            ->addIndexColumn()
            ->addColumn('employee_name', function ($row) {
                return optional($row->employee->prefix)->prefix_name . ' ' . optional($row->employee)->first_name . ' ' . optional($row->employee)->last_name;
            })
            ->addColumn('college_name', function ($row) {
                return optional($row->college)->name;
            })
            ->addColumn('department_name', function ($row) {
                return optional($row->employee->department)->department_name;
            })
            ->addColumn('gpf', function ($row) {
                return $row->gpf;
            })
            ->addColumn('total', function ($row) {
                $gpf = floatval($row->gpf);
                $gpfRec = 0; // Since it's always 0 for now
                return $gpf + $gpfRec;
            })
            ->with([
                'grand_totals' => [
                    'gpf' => $grandTotalGpf,
                    'gpf_rec' => $grandTotalGpfRec,
                    'total' => $grandTotalOverall
                ]
            ])
            ->rawColumns(['employee_name', 'college_name', 'department_name'])
            ->make(true);
    }


    public function NpsDeduction(Request $request)
    {
        $logged_user = auth()->user();

        if (!$logged_user->can('payroll_report_')) {
            return abort(403, __('You are not authorized'));
        }

        if (!$request->ajax()) {
            return view('payroll_report.nps_deduction');
        }

        $query = Payslip::query();
        $query->where('nps10', '!=', 'null');
        $query->where('nps10', '!=', 0);
        $query->where('nps14', '!=', 'null');
        $query->where('nps14', '!=', 0);
        $query->where('is_closed', 1);

        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('college_id', $request->college_id);
        }

        if (!empty($request->employee_id) && $request->employee_id != 0) {
            $query->where('employee_id', $request->employee_id);
        }

        if (!empty($request->month_year)) {
            $query->where('month_year', $request->month_year);
        }

        $query->with(['employee.prefix', 'employee.designation', 'employee.department', 'employee.employee_nps', 'college']);

        // Calculate grand totals
        $grandTotals = $query->clone()->selectRaw(
            'SUM(CAST(nps14 as DECIMAL(10,2))) as total_nps14,
         SUM(CAST(nps10 as DECIMAL(10,2))) as total_nps10,
         SUM(CAST(nps14 as DECIMAL(10,2)) + CAST(nps10 as DECIMAL(10,2))) as total_overall'
        )->first();

        return datatables()->of($query)
            ->addIndexColumn()
            ->addColumn('employee_name', function ($row) {
                return optional($row->employee->prefix)->prefix_name . ' ' . optional($row->employee)->first_name . ' ' . optional($row->employee)->last_name;
            })
            ->addColumn('college_name', function ($row) {
                return optional($row->college)->name;
            })
            ->addColumn('department_name', function ($row) {
                return optional($row->employee->department)->department_name;
            })
            ->addColumn('acc_no', function ($row) {
                return optional($row->employee->employee_nps)->acc_no ?? 'N/A';
            })
            ->addColumn('total', function ($row) {
                $nps14 = floatval($row->nps14) ?? 0;
                $nps10 = floatval($row->nps10) ?? 0;
                return $nps14 + $nps10;
            })
            ->with('grand_totals', [
                'nps14' => $grandTotals->total_nps14 ?? 0,
                'nps10' => $grandTotals->total_nps10 ?? 0,
                'total' => $grandTotals->total_overall ?? 0
            ])
            ->rawColumns(['employee_name', 'college_name', 'department_name', 'acc_no'])
            ->make(true);
    }

    // public function IncomeTax(Request $request)
    // {
    //     $logged_user = auth()->user();

    //     // if (!$logged_user->can('payroll_report_')) {
    //     //     return abort(403, __('You are not authorized'));
    //     // }

    //     if (!$request->ajax()) {
    //         return view('payroll_report.income_tax');
    //     }

    //     $query = Payslip::query();

    //     if (!empty($request->college_id) && $request->college_id != 0) {
    //         $query->where('college_id', $request->college_id);
    //     }

    //     if (!empty($request->employee_id) && $request->employee_id != 0) {
    //         $query->where('employee_id', $request->employee_id);
    //     }

    //     if (!empty($request->month_year)) {
    //         $query->where('month_year', $request->month_year);
    //     }

    //     if (auth()->user()->role_users_id == 2) {
    //         $query->where('employee_id', auth()->user()->id);
    //     }


    //     $query->with(['employee.prefix', 'employee.designation', 'employee.department']);

    //     // ✅ FIX: Calculate grand total only when month_year is provided
    //     $grandTotal = 0;

    //     // Only calculate grand total if month_year is provided
    //     if (!empty($request->month_year)) {
    //         $allData = $query->get();


    //         foreach ($allData as $row) {
    //             $donations = $row->special_donation;
    //             if (is_string($donations)) {
    //                 $donations = json_decode($donations, true);
    //                 dd($donations);
    //             }

    //             if (is_array($donations)) {
    //                 foreach ($donations as $donation) {
    //                     if (isset($donation['donation_title']) && trim($donation['donation_title']) == 'Income Tax Deduction' && isset($donation['donation_amount'])) 
    //                     {
    //                         $grandTotal += floatval($donation['donation_amount']);
    //                     }
    //                 }
    //             }
    //         }
    //     }

    //     return datatables()->of($query)
    //         ->addIndexColumn()
    //         ->addColumn('employee_name', function ($row) {
    //             return optional($row->employee->prefix)->prefix_name . ' ' . optional($row->employee)->first_name . ' ' . optional($row->employee)->last_name;
    //         })
    //         ->addColumn('department_name', function ($row) {
    //             return optional($row->employee->department)->department_name;
    //         })
    //         ->addColumn('pan_number', function ($row) {
    //             return optional($row->employee)->pan_number ?? 'N/A';
    //         })
    //         ->with('grand_total', $grandTotal)
    //         ->rawColumns(['employee_name', 'department_name', 'pan_number'])
    //         ->make(true);
    // }

    public function IncomeTax(Request $request)
    {
        if (!$request->ajax()) {
            return view('payroll_report.income_tax');
        }

        $user = auth()->user();
        $query = Payslip::query();

        // Filters
        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('college_id', $request->college_id);
        }

        if (!empty($request->employee_id) && $request->employee_id != 0) {
            $query->where('employee_id', $request->employee_id);
        }

        if (!empty($request->month_year)) {
            $query->where('month_year', $request->month_year);
        }

        if ($user->role_users_id == 2) {
            $query->where('employee_id', $user->id);
        }

        $query->where('is_closed', 1);

        $query->with(['employee.prefix', 'employee.designation', 'employee.department']);

        /* =========================================
       FILTER + GRAND TOTAL
    ========================================= */
        $grandTotal = 0;
        $validPayslipIds = [];

        if (!empty($request->month_year)) {

            $allPayslips = $query->get();

            foreach ($allPayslips as $payslip) {

                $donations = $payslip->special_donation;

                if (is_string($donations)) {
                    $donations = json_decode($donations, true);
                }

                if (!is_array($donations)) {
                    continue;
                }

                foreach ($donations as $donation) {
                    if (
                        isset($donation['donation_title'], $donation['donation_amount']) &&
                        $donation['donation_title'] === 'Income Tax Deduction' &&
                        (float)$donation['donation_amount'] > 0
                    ) {
                        $validPayslipIds[] = $payslip->id;
                        $grandTotal += (float)$donation['donation_amount'];
                        break;
                    }
                }
            }

            if (!empty($validPayslipIds)) {
                $query->whereIn('id', $validPayslipIds);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        /* =========================================
       DATATABLE RESPONSE
    ========================================= */
        return datatables()->of($query)
            ->addIndexColumn()

            ->addColumn('employee_name', function ($row) {
                return
                    optional($row->employee->prefix)->prefix_name . ' ' .
                    optional($row->employee)->first_name . ' ' .
                    optional($row->employee)->last_name;
            })

            ->addColumn('department_name', function ($row) {
                return optional($row->employee->department)->department_name;
            })

            ->addColumn('pan_number', function ($row) {
                return optional($row->employee)->pan_number ?? 'N/A';
            })

            // ✅ ONLY DONATION AMOUNT
            ->addColumn('income_tax_amount', function ($row) {

                $donations = $row->special_donation;

                if (is_string($donations)) {
                    $donations = json_decode($donations, true);
                }

                if (!is_array($donations)) {
                    return 0;
                }

                foreach ($donations as $donation) {
                    if (
                        isset($donation['donation_title'], $donation['donation_amount']) &&
                        $donation['donation_title'] === 'Income Tax Deduction'
                    ) {
                        return (float)$donation['donation_amount'];
                    }
                }

                return 0;
            })

            ->with('grand_total', $grandTotal)
            ->make(true);
    }




    public function GisDeduction(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('payroll_report_')) {
            if ($request->ajax()) {
                $gis_query = Payslip::with(['employee.prefix', 'employee.designation', 'employee.department'])->where('is_closed', 1);

                // Apply filters before get()
                if (!empty($request->college_id) && $request->college_id != 0) {
                    $gis_query->where('college_id', $request->college_id);
                }

                if (!empty($request->employee_id) && $request->employee_id != 0) {
                    $gis_query->where('employee_id', $request->employee_id);
                }

                if (!empty($request->month_year)) {
                    $gis_query->where('month_year', $request->month_year);
                }

                $payslips = $gis_query->get();

                // Calculate grand total for GLIS
                $grandTotalGlis = 0;
                foreach ($payslips as $payslip) {
                    $deductions = json_decode($payslip->deductions, true);
                    if (is_array($deductions)) {
                        foreach ($deductions as $deduction) {
                            if (isset($deduction['name']) && $deduction['name'] === 'GLIS') {
                                $grandTotalGlis += floatval($deduction['deduction_amount']);
                                break;
                            }
                        }
                    }
                }

                return datatables()->of($payslips)
                    ->addIndexColumn()
                    ->addColumn('employee_name', function ($row) {
                        return optional($row->employee->prefix)->prefix_name . ' ' . optional($row->employee)->first_name . ' ' . optional($row->employee)->last_name;
                    })
                    ->addColumn('department_name', function ($row) {
                        return optional($row->employee->department)->department_name;
                    })
                    ->addColumn('pan_number', function ($row) {
                        return optional($row->employee)->pan_number ?? 'N/A';
                    })
                    ->addColumn('glis_amount', function ($row) {
                        $glisAmount = 0;
                        $deductions = json_decode($row->deductions, true);

                        if (is_array($deductions)) {
                            foreach ($deductions as $deduction) {
                                if (isset($deduction['name']) && $deduction['name'] === 'GLIS') {
                                    $glisAmount = floatval($deduction['deduction_amount']);
                                    break;
                                }
                            }
                        }

                        return $glisAmount;
                    })
                    ->with([
                        'grand_total' => $grandTotalGlis
                    ])
                    ->rawColumns(['employee_name', 'college_name', 'department_name', 'pan_number', 'glis_amount'])
                    ->make(true);
            }

            return view('payroll_report.gis_deduction');
        }

        return abort('403', __('You are not authorized'));
    }


    public function revenew(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('payroll_report_')) {
            if ($request->ajax()) {
                $revenew_query = Payslip::with(['employee.prefix', 'employee.designation', 'employee.department'])->where('is_closed', 1);

                if (!empty($request->college_id) && $request->college_id != 0) {
                    $revenew_query->where('college_id', $request->college_id);
                }

                if (!empty($request->employee_id) && $request->employee_id != 0) {
                    $revenew_query->where('employee_id', $request->employee_id);
                }

                if (!empty($request->month_year)) {
                    $revenew_query->where('month_year', $request->month_year);
                }

                $payslips = $revenew_query->get();

                // Calculate grand totals for all columns
                $grandTotalHr = 0;
                $grandTotalWc = 0;
                $grandTotalEc = 0;
                $grandTotalVeh = 0;
                $grandTotalOverall = 0;

                foreach ($payslips as $payslip) {
                    // Extract amounts from deductions JSON
                    $deductions = json_decode($payslip->deductions, true);

                    $hrAmount = 0;
                    $wcAmount = 0;
                    $ecAmount = 0;
                    $vehAmount = 0;

                    if (is_array($deductions)) {
                        foreach ($deductions as $deduction) {
                            if (isset($deduction['name'])) {
                                switch ($deduction['name']) {
                                    case 'HR':
                                        $hrAmount = floatval($deduction['deduction_amount'] ?? 0);
                                        break;
                                    case 'WC':
                                        $wcAmount = floatval($deduction['deduction_amount'] ?? 0);
                                        break;
                                    case 'EC':
                                        $ecAmount = floatval($deduction['deduction_amount'] ?? 0);
                                        break;
                                    case 'Veh.Ch.':
                                        $vehAmount = floatval($deduction['deduction_amount'] ?? 0);
                                        break;
                                }
                            }
                        }
                    }

                    $grandTotalHr += $hrAmount;
                    $grandTotalWc += $wcAmount;
                    $grandTotalEc += $ecAmount;
                    $grandTotalVeh += $vehAmount;
                }

                $grandTotalOverall = $grandTotalHr + $grandTotalWc + $grandTotalEc + $grandTotalVeh;

                return datatables()->of($payslips)
                    ->addIndexColumn()
                    ->addColumn('employee_name', function ($row) {
                        return optional($row->employee->prefix)->prefix_name . ' ' . optional($row->employee)->first_name . ' ' . optional($row->employee)->last_name;
                    })
                    ->addColumn('hr', function ($row) {
                        $deductions = json_decode($row->deductions, true);
                        $hrAmount = 0;

                        if (is_array($deductions)) {
                            foreach ($deductions as $deduction) {
                                if (isset($deduction['name']) && $deduction['name'] === 'HR') {
                                    $hrAmount = floatval($deduction['deduction_amount'] ?? 0);
                                    break;
                                }
                            }
                        }

                        return $hrAmount;
                    })
                    ->addColumn('wc', function ($row) {
                        $deductions = json_decode($row->deductions, true);
                        $wcAmount = 0;

                        if (is_array($deductions)) {
                            foreach ($deductions as $deduction) {
                                if (isset($deduction['name']) && $deduction['name'] === 'WC') {
                                    $wcAmount = floatval($deduction['deduction_amount'] ?? 0);
                                    break;
                                }
                            }
                        }

                        return $wcAmount;
                    })
                    ->addColumn('ec', function ($row) {
                        $deductions = json_decode($row->deductions, true);
                        $ecAmount = 0;

                        if (is_array($deductions)) {
                            foreach ($deductions as $deduction) {
                                if (isset($deduction['name']) && $deduction['name'] === 'EC') {
                                    $ecAmount = floatval($deduction['deduction_amount'] ?? 0);
                                    break;
                                }
                            }
                        }

                        return $ecAmount;
                    })
                    ->addColumn('veh', function ($row) {
                        $deductions = json_decode($row->deductions, true);
                        $vehAmount = 0;

                        if (is_array($deductions)) {
                            foreach ($deductions as $deduction) {
                                if (isset($deduction['name']) && $deduction['name'] === 'Veh.Ch.') {
                                    $vehAmount = floatval($deduction['deduction_amount'] ?? 0);
                                    break;
                                }
                            }
                        }

                        return $vehAmount;
                    })
                    ->addColumn('total', function ($row) {
                        $deductions = json_decode($row->deductions, true);
                        $totalAmount = 0;

                        if (is_array($deductions)) {
                            foreach ($deductions as $deduction) {
                                if (isset($deduction['name']) && in_array($deduction['name'], ['HR', 'WC', 'EC', 'Veh.Ch.'])) {
                                    $totalAmount += floatval($deduction['deduction_amount'] ?? 0);
                                }
                            }
                        }

                        return $totalAmount;
                    })
                    ->with([
                        'grand_totals' => [
                            'hr' => $grandTotalHr,
                            'wc' => $grandTotalWc,
                            'ec' => $grandTotalEc,
                            'veh' => $grandTotalVeh,
                            'total' => $grandTotalOverall
                        ]
                    ])
                    ->rawColumns(['employee_name'])
                    ->make(true);
            }

            return view('payroll_report.revenew');
        }

        return abort('403', __('You are not authorized'));
    }

    public function SunRise(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('payroll_report_')) {
            if ($request->ajax()) {
                $sun_query = Payslip::with(['employee.prefix', 'employee.designation', 'employee.department'])->where('is_closed', 1);

                if (!empty($request->college_id) && $request->college_id != 0) {
                    $sun_query->where('college_id', $request->college_id);
                }

                if (!empty($request->employee_id) && $request->employee_id != 0) {
                    $sun_query->where('employee_id', $request->employee_id);
                }

                if (!empty($request->month_year)) {
                    $sun_query->where('month_year', $request->month_year);
                }

                return datatables()->of($sun_query)
                    ->addIndexColumn()
                    ->addColumn('employee_name', function ($row) {
                        return optional($row->employee->prefix)->prefix_name . ' ' . optional($row->employee)->first_name . ' ' . optional($row->employee)->last_name;
                    })
                    ->rawColumns(['employee_name'])
                    ->make(true);
            }

            return view('payroll_report.sun_rise');
        }

        return abort('403', __('You are not authorized'));
    }


    public function getEmployeesByCollege(Request $request)
    {
        $college_id = $request->college_id;
        $employees = DB::table('employees')
            ->where('college_id', $college_id)
            ->select('id', 'first_name', 'last_name')
            ->get();

        return response()->json($employees);
    }
}
