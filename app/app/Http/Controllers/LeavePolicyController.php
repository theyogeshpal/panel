<?php

namespace App\Http\Controllers;

use App\Models\LeavePolicy;
use App\Models\LeaveType;
use App\Models\EmployeeType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Yajra\DataTables\Facades\DataTables;

class LeavePolicyController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */

    public function index()
    {
        $leave_types = LeaveType::get();
        $employee_types = EmployeeType::get();

        if (request()->ajax()) {
            $leave_policies = LeavePolicy::with(['employeeType', 'leaveType'])->orderBy('id', 'desc')->select('leave_policies.*');

            return DataTables::of($leave_policies)
                ->addColumn('employee_type_name', function ($row) {
                    return $row->employeeType ? $row->employeeType->name : '';
                })
                ->addColumn('leave_type_name', function ($row) {
                    return $row->leaveType ? $row->leaveType->leave_type : '';
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-employee-type')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-employee-type')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('organization.leave_policy.index', compact('leave_types', 'employee_types'));
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-employee-type')) {
            $validator = Validator::make(
                $request->only('employee_type_id', 'leave_type_id', 'total_days', 'carry_forward', 'carry_forward_limit', 'remarks', 'status'),
                [
                    // 'employee_type_id' => 'required',
                    'leave_type_id' => 'required',
                    'total_days' => 'required',
                    'carry_forward' => 'required',
                    'carry_forward_limit' => 'required',
                    'remarks' => 'required',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];

            // $data['employee_type_id'] = $request->employee_type_id;
            $data['leave_type_id'] = $request->leave_type_id;
            $data['total_days'] = $request->total_days;
            $data['carry_forward'] = $request->carry_forward;
            $data['carry_forward_limit'] = $request->carry_forward_limit;
            $data['remarks'] = $request->remarks;
            $data['status'] = $request->status;

            LeavePolicy::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = LeavePolicy::findOrFail($id);
            return response()->json([
                'data' => $data,
            ]);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('edit-employee-type')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('employee_type_id', 'leave_type_id', 'total_days', 'carry_forward', 'carry_forward_limit', 'remarks', 'status'),
                [
                    // 'employee_type_id' => 'required',
                    'leave_type_id' => 'required',
                    'total_days' => 'required',
                    'carry_forward' => 'required',
                    'carry_forward_limit' => 'required',
                    'remarks' => 'required',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];
            // $data['employee_type_id'] = $request->employee_type_id;
            $data['leave_type_id'] = $request->leave_type_id;
            $data['total_days'] = $request->total_days;
            $data['carry_forward'] = $request->carry_forward;
            $data['carry_forward_limit'] = $request->carry_forward_limit;
            $data['remarks'] = $request->remarks;
            $data['status'] = $request->status;

            LeavePolicy::whereId($id)->update($data);

            return response()->json(['success' => __('Data is successfully updated')]);
        } else {
            return response()->json(['success' => __('You are not authorized')]);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-employee-type')) {
            LeavePolicy::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-employee-type')) {

            $leave_policy_id = $request['namePrefixIdArray'];
            $leave_policy = LeavePolicy::whereIntegerInRaw('id', $leave_policy_id);
            if ($leave_policy->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => __('Name Prefix')])]);
            } else {
                return response()->json(['error' => 'Error selected name prefix can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
