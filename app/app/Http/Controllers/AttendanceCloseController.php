<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Attendance;
use App\Models\College;
use App\Models\Employee;
use DataTables;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AttendanceCloseController extends Controller
{
    public function index(Request $request)
    {

        if (auth()->user()->role_users_id == 1) {
            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all();
        }


        if ($request->ajax()) {

            $filterMonth = null;
            $filterYear = null;
            $parsedDate = null;

            // dd($request->filter_month_year);
            // Parse filter_month_year (mandatory field)
            if ($request->filter_month_year) {
                try {
                    $parsedDate = Carbon::parse(str_replace('-', ' ', $request->filter_month_year));
                } catch (\Exception $e1) {
                    try {
                        $parsedDate = Carbon::createFromFormat('m-Y', $request->filter_month_year);
                    } catch (\Exception $e2) {
                        try {
                            $parsedDate = Carbon::createFromFormat('F-Y', $request->filter_month_year);
                        } catch (\Exception $e3) {
                            // invalid format
                        }
                    }
                }

                if ($parsedDate) {
                    $filterMonth = (int)$parsedDate->format('m');
                    $filterYear = (int)$parsedDate->format('Y');
                }
            }

            // dd($filterMonth, $filterYear);
            // If no valid month-year, return empty
            if (!$filterMonth || !$filterYear) {
                return datatables()->of(collect([]))->make(true);
            }

            // Build base query
            $query = DB::table('attendances')
                ->join('employees', 'attendances.employee_id', '=', 'employees.id')
                ->select(
                    'attendances.employee_id',
                    'employees.college_id',
                    'employees.first_name',
                    'employees.last_name',
                    DB::raw("COUNT(DISTINCT DATE(attendances.attendance_date)) as attendance_days"),
                    DB::raw("MONTH(attendances.attendance_date) as month"),
                    DB::raw("YEAR(attendances.attendance_date) as year")
                )

                ->whereMonth('attendance_date', $filterMonth)
                ->whereYear('attendance_date', $filterYear)
                ->where('attendances.is_checked', 0);

            // Apply company filter if provided and not '0'
            if ($request->has('filter_company') && $request->filter_company != '0') {
                $query->where('employees.college_id', $request->filter_company);
            }

            // Apply employee filter if provided and not '0'
            if ($request->has('filter_employee') && $request->filter_employee != '0') {
                $query->where('attendances.employee_id', $request->filter_employee);
            }

            // Group and apply having clause
            $query->groupBy(
                'attendances.employee_id',
                'employees.first_name',
                'employees.last_name',
                'employees.college_id',
                DB::raw("MONTH(attendances.attendance_date)"),
                DB::raw("YEAR(attendances.attendance_date)")
            );

            // Only apply having clause if not filtering by specific employee
            if (!$request->has('filter_employee') || $request->filter_employee == '0') {

                $query->having('attendance_days', '>=', 25);
            }

            return datatables()->of($query)
                ->addIndexColumn()
                ->addColumn('employee_name', function ($row) {
                    return $row->first_name . ' ' . $row->last_name;
                })

                ->addColumn('month_year', function ($row) {
                    return Carbon::createFromDate($row->year, $row->month, 1)->format('F Y');
                })

                ->addColumn('checkbox', function ($row) {
                    return '<input type="checkbox" class="row_checkbox" data-employee="' . $row->employee_id . '" data-month="' . $row->month . '" data-year="' . $row->year . '" style="width: 18px; height: 18px; cursor: pointer; accent-color: #6d28d9;" />';
                })

                ->editColumn('is_checked', function () {
                    return 'No';
                })

                ->rawColumns(['checkbox', 'is_checked'])
                ->make(true);
        }

        return view('attendance-close.index', [
            'companies' => $colleges,
        ]);
    }


    public function markChecked(Request $request)
    {
        // Support bulk records array
        $records = $request->input('records');
        if (is_array($records) && count($records) > 0) {
            $updatedTotal = 0;
            DB::beginTransaction();
            try {
                foreach ($records as $item) {
                    $empId = $item['employee_id'] ?? null;
                    $m = (int)($item['month'] ?? 0);
                    $y = (int)($item['year'] ?? 0);
                    if ($empId && $m && $y) {
                        $cnt = Attendance::where('employee_id', $empId)
                            ->whereMonth('attendance_date', $m)
                            ->whereYear('attendance_date', $y)
                            ->update([
                                'is_checked' => 1,
                                'Is_checked' => '1'
                            ]);
                        $updatedTotal += $cnt;
                    }
                }
                DB::commit();
                return response()->json([
                    'success' => true,
                    'message' => count($records) . ' employee attendance record(s) marked as checked successfully.'
                ]);
            } catch (\Exception $e) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Error updating records: ' . $e->getMessage()
                ]);
            }
        }

        $employeeId = $request->input('employee_id');
        $month = (int)$request->input('month');
        $year = (int)$request->input('year');

        if ($employeeId && $month && $year) {
            try {
                $updated = Attendance::where('employee_id', $employeeId)
                    ->whereMonth('attendance_date', $month)
                    ->whereYear('attendance_date', $year)
                    ->update([
                        'is_checked' => 1,
                        'Is_checked' => '1'
                    ]);

                return response()->json([
                    'success' => true,
                    'message' => $updated > 0
                        ? 'Attendance marked as checked for selected month.'
                        : 'No records found to update.'
                ]);
            } catch (\Exception $e) {
                return response()->json([
                    'success' => false,
                    'message' => 'Error updating attendance: ' . $e->getMessage()
                ]);
            }
        }

        return response()->json([
            'success' => false,
            'message' => 'Invalid parameters provided.'
        ]);
    }
}
