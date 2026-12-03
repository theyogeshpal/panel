<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\SalaryBasic;
class ProfileSalaryBasicController extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('view-details-employee'))
        {
            if (request()->ajax())
            {
                $salary_basics = SalaryBasic::with('payslipMonthYear')
                                            ->where('employee_id', $employee->id)
                                            ->orderByRaw('DATE_FORMAT(first_date, "%y-%m")')
                                            ->get();

                $salary_basics =  SalaryBasic::with('payslipMonthYear')
                                        // ->join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
                                        ->join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
                                        ->join('gradepayvalues','salary_basics.gradepayvalue_id','=','gradepayvalues.id')
                                        // ->join('gradepayvalues', 'gradepayvalues.gradepay_id', '=', 'gradepays.id')
                                        ->select('salary_basics.*', 'gradepayvalues.gradepayvalue_name', 'gradepayvalues.year', 'gradepays.grade_pay_name', 'gradepays.grade_pay_band', 'gradepays.grade_pay_level')
                                        ->orderByRaw('CAST(TRIM(gradepayvalues.gradepayvalue_name) AS UNSIGNED) ASC')
                                        // ->orderBy('gradepayvalues.gradepayvalue_name', 'asc')
                                        ->where('employee_id', $employee->id)
                                        ->get();

                            // dd($salary_basics);
                return datatables()->of($salary_basics)
                ->setRowId(function ($row)
                {
                    return $row->id;
                })
                ->addColumn('action', function ($row)
                {
                    if (auth()->user()->can('modify-details-employee'))
                    {
                        $paid = 0;
                        foreach ($row->payslipMonthYear as $key => $value) {
                            if ($row->month_year == $value->month_year) {
                                $paid = 1;
                            }
                        }
                        if ($paid==1) {
                            $button = '<button type="button" name="edit" data-id="'.$row->id.'" disabled class="salary_basic_edit btn btn-primary btn-sm" title="Can not edit"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            $button .= '<button type="button" name="delete" data-id="'.$row->id.'" disabled class="salary_basic_delete btn btn-danger btn-sm" title="Can not delete"><i class="dripicons-trash"></i></button>';
                        }else {
                            $button = '<button type="button" name="edit" data-id="'.$row->id.'" class="salary_basic_edit btn btn-primary btn-sm" title="Edit"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            $button .= '<button type="button" name="delete" data-id="'.$row->id.'" class="salary_basic_delete btn btn-danger btn-sm" title="Delete"><i class="dripicons-trash"></i></button>';
                        }

                        return $button;
                    } else
                    {
                        return '';
                    }
                })
                ->rawColumns(['action'])
                ->make(true);
            }
            // return view('employee.salary.basic.index',compact('employee'));
            return view('profile.employee_related.set_salary.basic.index',compact('employee'));
        }
        return response()->json(['success' => __('You are not authorized')]);

    }
}
