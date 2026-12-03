<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\SalarySpecialAllowance;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class SalarySpecialAllowanceController extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        if (auth()->user()->can('view-details-employee') || auth()->user()->role_users_id == 3) {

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
                        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
                            $button = '<button type="button" name="edit" id="' . $data->id . '" class="special_allowence_salary_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            // $button .= '<button type="button" name="delete" id="' . $data->id . '" class="special_allowence_salary_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                            return $button;
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            return view('employee.salary.special_allowance.index', compact('employee', 'recoveries'));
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
                    'special_allowence_title',
                    'special_allowence_type',
                    'special_allowence_amount'
                ),
                [
                    'month_from' => 'required|date',
                    'month_to' => 'required|date',
                    'special_allowence_title' => 'required|exists:special_allowence,id',
                    'special_allowence_type' => 'required|string',
                    'special_allowence_amount' => 'required|numeric',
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
                'special_allowence_title'  => $request->special_allowence_title,
                'special_allowence_type'   => $request->special_allowence_type,
                'special_allowence_amount' => $request->special_allowence_amount,
            ];

            SalarySpecialAllowance::create($data);

            return response()->json(['success' => __('Special Allowence added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function edit($id)
    {
        if (request()->ajax()) {
            $data = SalarySpecialAllowance::findOrFail($id);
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
                    'special_allowence_title',
                    'special_allowence_type',
                    'special_allowence_amount'
                ),
                [
                    'month_from' => 'required|date',
                    'month_to' => 'required|date',
                    'special_allowence_title' => 'required|exists:special_allowence,id',
                    'special_allowence_type' => 'required|string',
                    'special_allowence_amount' => 'required|numeric',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            // Prepare data for insertion
            $data = [
                'month_from'      => $request->month_from,
                'month_to'        => $request->month_to,
                'special_allowence_title'  => $request->special_allowence_title,
                'special_allowence_type'   => $request->special_allowence_type,
                'special_allowence_amount' => $request->special_allowence_amount,
            ];

            SalarySpecialAllowance::whereId($id)->update($data);

            return response()->json(['success' => __('Special Allowance is successfully updated')]);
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

            SalarySpecialAllowance::whereId($id)->delete();

            return response()->json(['success' => __('Special Allowance Salary is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }
}
