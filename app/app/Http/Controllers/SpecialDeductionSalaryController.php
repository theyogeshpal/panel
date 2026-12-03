<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\SpecialDeductionSalary;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class SpecialDeductionSalaryController extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        if (auth()->user()->can('view-details-employee') || auth()->user()->role_users_id == 3) {

            $recoveries = DB::table('special_deduction')->select('id', 'name')->get();

            if (request()->ajax()) {
                $data = SpecialDeductionSalary::select(
                    'special_salary_deduction.*',
                    'special_deduction.name as special_salary_deduction_title'
                )
                    ->leftJoin('special_deduction', 'special_salary_deduction.special_salary_deduction_title', '=', 'special_deduction.id')
                    ->where('special_salary_deduction.employee_id', $employee->id)
                    ->orderByRaw('DATE_FORMAT(month_from, "%y-%m")')
                    ->get();

                return datatables()->of($data)
                    ->setRowId(function ($special_salary_deduction) {
                        return $special_salary_deduction->id;
                    })
                    ->addColumn('action', function ($data) {
                        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
                            $button = '<button type="button" name="edit" id="' . $data->id . '" class="special_salary_deduction_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            // $button .= '<button type="button" name="delete" id="' . $data->id . '" class="special_salary_deduction_salary_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                            return $button;
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            return view('employee.salary.special_deduction.index', compact('employee', 'recoveries'));
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    // Store
    public function store(Request $request, Employee $employee)
    {
        // dd($request->all());
        if (auth()->user()->can('store-details-employee') || auth()->user()->role_users_id == 3) {
            $validator = Validator::make(
                $request->only(
                    'month_from',
                    'month_to',
                    'special_salary_deduction_title',
                    'special_salary_deduction_type',
                    'special_salary_deduction_amount'
                ),
                [
                    'month_from' => 'required|date',
                    'month_to' => 'required|date',
                    'special_salary_deduction_title' => 'required|exists:special_deduction,id',
                    'special_salary_deduction_type' => 'required|string',
                    'special_salary_deduction_amount' => 'required|numeric',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            // Prepare data for insertion
            $data = [
                'employee_id'     => $employee->id,
                'month_from'      => $request->month_from,
                'month_to'        => $request->month_to,
                'special_salary_deduction_title'  => $request->special_salary_deduction_title,
                'special_salary_deduction_type'   => $request->special_salary_deduction_type,
                'special_salary_deduction_amount' => $request->special_salary_deduction_amount,
            ];

            SpecialDeductionSalary::create($data);

            return response()->json(['success' => __('Special Deduction added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function edit($id)
    {
        if (request()->ajax()) {
            $data = SpecialDeductionSalary::findOrFail($id);
            return response()->json(['data' => $data]);
        }
    }

    public function update(Request $request)
    {
        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only(
                    'month_from',
                    'month_to',
                    'special_salary_deduction_title',
                    'special_salary_deduction_type',
                    'special_salary_deduction_amount'
                ),
                [
                    'month_from' => 'required|date',
                    'month_to' => 'required|date',
                    'special_salary_deduction_title' => 'required|exists:special_deduction,id',
                    'special_salary_deduction_type' => 'required|string',
                    'special_salary_deduction_amount' => 'required|numeric',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            // Prepare data for insertion
            $data = [
                'month_from'      => $request->month_from,
                'month_to'        => $request->month_to,
                'special_salary_deduction_title'  => $request->special_salary_deduction_title,
                'special_salary_deduction_type'   => $request->special_salary_deduction_type,
                'special_salary_deduction_amount' => $request->special_salary_deduction_amount,
            ];

            SpecialDeductionSalary::whereId($id)->update($data);

            return response()->json(['success' => __('Special Deduction Salary is successfully updated')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }



    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {

            SpecialDeductionSalary::whereId($id)->delete();

            return response()->json(['success' => __('Special Deduction Salary is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }
}
