<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\SalarySpecialAllowance;
use Illuminate\Support\Facades\DB;

class ProfileSpecialAllowenceSalary extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        if (auth()->user()->can('view-details-employee')) {

            $recoveries = DB::table('special_allowence')->select('id', 'name')->get();

            if (request()->ajax()) {
                $data = SalarySpecialAllowance::select(
                    'special_allowence_salary.*',
                    'special_allowence.name as special_allowence_title'
                )
                    ->leftJoin('special_allowence', 'special_allowence_salary.special_allowence_title', '=', 'special_allowence.id')
                    ->where('special_allowence_salary.employee_id', $employee->id)
                    ->orderByRaw('DATE_FORMAT(month_from, "%y-%m")')
                    ->get();

                return datatables()->of($data)
                    ->setRowId(function ($special_allowence_salary) {
                        return $special_allowence_salary->id;
                    })
                    ->addColumn('action', function ($data) {
                        if (auth()->user()->can('modify-details-employee')) {
                            $button = '<button type="button" name="edit" id="' . $data->id . '" class="special_allowence_salary_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            $button .= '<button type="button" name="delete" id="' . $data->id . '" class="special_allowence_salary_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                            return $button;
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            return view('profile.employee_related.set_salary.special_allowance.index', compact('employee', 'recoveries'));
        }

        return response()->json(['success' => __('You are not authorized')]);
    }
}
