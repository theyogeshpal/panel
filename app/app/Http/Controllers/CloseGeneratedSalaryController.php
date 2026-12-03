<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Attendance;
use App\Models\College;
use App\Models\Employee;
use App\Models\Payslip;
use App\Models\SalaryBasic;
use App\Services\SalaryLockService;
use DataTables;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class CloseGeneratedSalaryController extends Controller
{
    public function index(Request $request)
    {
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

        if (($request->filter_college) || ($request->employee_type_id) || ($request->status_id) || ($request->month_year)) {
            $monthInput = $request->month_year ? trim($request->month_year) : null;
            $monthSpace = $monthInput ? str_replace('-', ' ', $monthInput) : null;
            $monthHyphen = $monthInput ? str_replace(' ', '-', $monthInput) : null;

            $query = Payslip::with(['employee.designation'])
                ->where('college_id', $request->filter_college)
                ->where('employee_type_id', $request->employee_type_id)
                ->where('status_id', $request->status_id)
                ->where(function ($q) {
                    $q->where('is_closed', '!=', 1)
                      ->orWhereNull('is_closed');
                });

            if ($monthInput) {
                $query->where(function ($q) use ($monthInput, $monthSpace, $monthHyphen) {
                    $q->where('month_year', $monthInput)
                      ->orWhere('month_year', $monthSpace)
                      ->orWhere('month_year', $monthHyphen);
                });
            }

            $payslips = $query->get();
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

            return view('salary.pay_list.close_generated_salary', compact('colleges', 'employees', 'employeeTypes', 'payslips'));
        }

        return abort('403', __('You are not authorized'));
    }

    public function store(Request $request)
    {
        $ids = $request->payslip_ids;

        if (!$ids) {
            return back()->with('error', 'No payslip selected');
        }

        $salaryLockService = app(SalaryLockService::class);
        $closedCount = $salaryLockService->closeMultipleByIds($ids, auth()->id());

        return back()->with('success', "{$closedCount} selected payslip(s) closed and locked successfully.");
    }

    /**
     * Dedicated method / API endpoint to close and lock salary for a specific employee and period.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function closeSalary(Request $request)
    {
        $request->validate([
            'employee_id' => 'required|integer',
            'month'       => 'nullable',
            'month_year'  => 'nullable',
            'year'        => 'nullable',
        ]);

        $month = $request->input('month', $request->input('month_year'));
        if (empty($month)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'The month or month_year field is required.',
            ], 422);
        }

        try {
            $salaryLockService = app(SalaryLockService::class);
            $result = $salaryLockService->closeSalary(
                (int)$request->employee_id,
                $month,
                $request->year,
                auth()->id()
            );

            return response()->json([
                'status'  => 'success',
                'message' => $result['message'],
                'data'    => $result,
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            return response()->json([
                'status'  => 'error',
                'message' => $ve->getMessage(),
                'errors'  => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Failed to close salary: ' . $e->getMessage(),
            ], 500);
        }
    }
}
