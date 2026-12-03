<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Payslip;
use App\Models\SalaryBasic;
use App\Models\College;
use App\Services\SalaryLockService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PayrollEmployeeWiseController extends PayrollController
{
    public function employee_wise_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {
            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all();
        }
        $employeeTypes = DB::table('employee_types')->select('id', 'name')->get();
        $employees = Employee::with(['designation'])->get();

        if (($request->filter_college) || ($request->employee_type_id) || ($request->status_id) || ($request->month_year)) {
            $monthYearClean = str_replace('-', ' ', (string)$request->month_year);
            $monthYearAlt = str_replace(' ', '-', (string)$request->month_year);

            $payslipsQuery = Payslip::with(['employee.designation'])
                ->where('college_id', $request->filter_college)
                ->where('employee_type_id', $request->employee_type_id)
                ->where('status_id', $request->status_id)
                ->where(function($q) use ($request, $monthYearClean, $monthYearAlt) {
                    $q->where('month_year', $request->month_year)
                      ->orWhere('month_year', $monthYearClean)
                      ->orWhere('month_year', $monthYearAlt);
                });

            if ($request->filled('filter_employee')) {
                $payslipsQuery->whereIn('employee_id', (array)$request->filter_employee);
            }

            $payslips = $payslipsQuery->get();
        } else {
            $payslips = [];
        }

        $selected_date = empty($request->filter_month_year) ? now()->format('F-Y') : $request->filter_month_year;
        $first_date = date('Y-m-d', strtotime('first day of ' . $selected_date));
        $last_date = date('Y-m-d', strtotime('last day of ' . $selected_date));

        if ($logged_user->can('view-paylist') || auth()->user()->role_users_id == 3) {
            if (request()->ajax()) {
                $paid_employees = Payslip::where('month_year', $selected_date)->pluck('employee_id');
                $salary_basic_employees = SalaryBasic::where('first_date', '<=', $first_date)->distinct()->pluck('employee_id');

                if (!empty($request->filter_college && $request->filter_department)) {
                    $employees = Employee::with([])
                        ->where('company_id', $request->filter_college)
                        ->where('department_id', $request->filter_department)
                        ->where('is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::with([])
                        ->where('is_active', 1)
                        ->get();
                }
            }

            return view('salary.pay_list.employee-wise', compact('colleges', 'employees', 'employeeTypes', 'payslips'));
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

    public function getEmployees(Request $request)
    {
        $employees = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.*',
                'name_prefixes.prefix_name'
            )
            ->where('employees.college_id', $request->college_id)
            ->where('employees.employee_type_id', $request->employee_type_id)
            ->where('employees.status_id', $request->status_id)
            ->get();

        return response()->json($employees);
    }

    /**
     * Generate / regenerate salary employee-wise with atomic lock checks.
     */
    public function employee_wise_value(Request $request)
    {
        $rawMonthYear = $request->month_year;
        try {
            $date = Carbon::parse(str_replace('-', ' ', $rawMonthYear))->day(1);
        } catch (\Throwable $e) {
            try {
                $date = Carbon::createFromFormat('F Y', str_replace('-', ' ', $rawMonthYear))->day(1);
            } catch (\Throwable $e2) {
                $date = Carbon::now()->day(1);
            }
        }
        $formattedMonthYear_for_match = $date->format('F Y');
        $altMonthYear_for_match = $date->format('F-Y');

        $filterEmployees = (array)$request->filter_employee;
        if (empty($filterEmployees)) {
            return redirect()->back()->withInput()->with('error', 'Please select at least one employee.');
        }

        $employee = Employee::where('employee_type_id', $request->employee_type_id)
            ->where('status_id', $request->status_id)
            ->where('college_id', $request->filter_college)
            ->whereIn('id', $filterEmployees)
            ->with('designation', 'department.college')
            ->get();

        if ($employee->isEmpty()) {
            return redirect()->back()->withInput()->with('error', 'No employee found');
        }

        $payslips = DB::table('payslips')
            ->whereIn('employee_id', $employee->pluck('id'))
            ->where(function($q) use ($formattedMonthYear_for_match, $altMonthYear_for_match) {
                $q->where('month_year', $formattedMonthYear_for_match)
                  ->orWhere('month_year', $altMonthYear_for_match);
            })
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

            // Transactional safe delete is deferred to payslipstore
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

        // Process generation via parent controller
        $employeeData = json_decode(json_encode($employeeData), true);
        $this->payslipstore($employee, $formattedMonthYear_for_match, $employeeData);

        $successMsg = 'Payslip stored successfully!';
        if (!empty($skippedClosed)) {
            $successMsg .= ' Note: ' . implode(', ', $skippedClosed) . ' already finalized and skipped.';
        }

        return redirect()->route('payroll.index.employee.wise')->with('success', $successMsg);
    }
}
