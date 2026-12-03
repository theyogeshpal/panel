<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\SalaryAllowance;
use DataTables;
use Carbon\Carbon;

class ProfileSalaryAllowance extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('view-details-employee')) {

            $salaryAllowance = SalaryAllowance::where('employee_id', $employee->id)
                ->orderByRaw('DATE_FORMAT(first_date, "%y-%m")')
                ->get();

            if (request()->ajax()) {
                return datatables()->of($salaryAllowance)
                    ->setRowId(fn($allowance) => $allowance->id)
                    ->addColumn('month_year', function ($row) {
                        return Carbon::parse($row->first_date)->format('F Y');
                    })
                    ->addColumn('action', function ($data) {
                        if (auth()->user()->can('modify-details-employee')) {
                            $editBtn = '<button type="button" name="edit" id="' . $data->id . '" class="allowance_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $deleteBtn = '<button type="button" name="delete" id="' . $data->id . '" class="allowance_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                            return $editBtn . '&nbsp;' . $deleteBtn;
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            return view('profile.employee_related.set_salary.allowance.index', compact('employee', 'salaryAllowance'));
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }
}
