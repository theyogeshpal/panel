<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\RecoverySalary;
use Illuminate\Support\Facades\DB;

class ProfileRecoverySalary extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('view-details-employee')) {
            $recoveries = DB::table('recovery')->select('id', 'name')->get();

            if (request()->ajax()) {
                $data = RecoverySalary::select(
                        'recovery_salary.*',
                        'recovery.name as recovery_title'
                    )
                    ->leftJoin('recovery', 'recovery_salary.recovery_title', '=', 'recovery.id')
                    ->where('recovery_salary.employee_id', $employee->id)
                    ->orderByRaw('DATE_FORMAT(month_from, "%y-%m")')
                    ->get();

                return datatables()->of($data)
                    ->setRowId(fn($row) => $row->id)
                    ->addColumn('from_month', fn($row) => \Carbon\Carbon::parse($row->month_from)->format('F Y'))
                    ->addColumn('to_month', fn($row) => \Carbon\Carbon::parse($row->month_to)->format('F Y'))
                    ->addColumn('action', function ($row) {
                        if (auth()->user()->can('modify-details-employee')) {
                            return '<button type="button" name="edit" id="' . $row->id . '" class="recovery_salary_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>
                                    &nbsp;
                                    <button type="button" name="delete" id="' . $row->id . '" class="recovery_salary_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            return view('profile.employee_related.set_salary.recovery.index', compact('employee', 'recoveries'));
        }

        return response()->json(['success' => __('You are not authorized')], 403);
    }
}
