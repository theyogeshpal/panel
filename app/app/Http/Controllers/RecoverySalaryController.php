<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\RecoverySalary;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;


class RecoverySalaryController extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        if (auth()->user()->can('view-details-employee') || auth()->user()->role_users_id == 3) {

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
                    ->setRowId(function ($recovery_salary) {
                        return $recovery_salary->id;
                    })
                    ->addColumn('action', function ($data) {
                        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
                            $button = '<button type="button" name="edit" id="' . $data->id . '" class="recovery_salary_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            // $button .= '<button type="button" name="delete" id="' . $data->id . '" class="recovery_salary_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                            return $button;
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            return view('employee.salary.recovery.index', compact('employee', 'recoveries'));
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    // Store
    public function store(Request $request, Employee $employee)
    {
        if (auth()->user()->can('store-details-employee') || auth()->user()->role_users_id == 3) {
            $validator = Validator::make(
                $request->only(
                    'month_from',
                    'month_to',
                    'recovery_title',
                    'recovery_type',
                    'recovery_amount'
                ),
                [
                    'month_from' => 'required|date',
                    'month_to' => 'required|date',
                    'recovery_title' => 'required|exists:recovery,id',
                    'recovery_type' => 'required|string',
                    'recovery_amount' => 'required|numeric',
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
                'recovery_title'  => $request->recovery_title,
                'recovery_type'   => $request->recovery_type,
                'recovery_amount' => $request->recovery_amount,
            ];

            RecoverySalary::create($data);

            return response()->json(['success' => __('Recovery Salary added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function edit($id)
    {
        if (request()->ajax()) {
            $data = RecoverySalary::findOrFail($id);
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
                    'recovery_title',
                    'recovery_type',
                    'recovery_amount'
                ),
                [
                    'month_from' => 'required|date',
                    'month_to' => 'required|date',
                    'recovery_title' => 'required|exists:recovery,id',
                    'recovery_type' => 'required|string',
                    'recovery_amount' => 'required|numeric',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            // Prepare data for insertion
            $data = [
                'month_from'      => $request->month_from,
                'month_to'        => $request->month_to,
                'recovery_title'  => $request->recovery_title,
                'recovery_type'   => $request->recovery_type,
                'recovery_amount' => $request->recovery_amount,
            ];

            RecoverySalary::whereId($id)->update($data);

            return response()->json(['success' => __('Recovery Salary is successfully updated')]);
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

			RecoverySalary::whereId($id)->delete();

			return response()->json(['success' => __('Recovery Salary is successfully deleted')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}
}
