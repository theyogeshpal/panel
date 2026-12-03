<?php


namespace App\Http\Controllers\Variables;

use App\Models\Employee;
use App\Models\EmployeeLeaveTypeDetail;
use App\Http\traits\LeaveTypeDataManageTrait;
use App\Models\LeaveType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class LeaveTypeController
{

    use LeaveTypeDataManageTrait;

    public function index()
    {

        if (request()->ajax()) {
            $data = LeaveType::with('employee_type')->get();
            return datatables()->of($data)
                ->setRowId(function ($data) {
                    return $data->id;
                })
                ->addColumn('employee_type_name', function ($data) {
                    return $data->employee_type->name ?? '';
                })
                ->addColumn('action', function ($data) {

                    if (auth()->user()->can('access-variable_type')) {
                        $button = "";
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="leave_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                        if (!($data->leave_type == "Others")) {
                            // $button .= '<button type="button" name="delete" id="' . $data->id . '" class="leave_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                        }
                        return $button;
                    } else {
                        return '';
                    }
                })
                ->rawColumns(['action'])
                ->make(true);
        }
    }

    public function store(Request $request)
    {

    // dd($request->all());

        $logged_user = auth()->user();
        if ($logged_user->can('access-variable_type')) {
            $validator = Validator::make(
                $request->only(
                    'leave_type', 
                    'short_name', 
                    'employee_type_id', 
                    'gender', 
                    'allocated_day', 
                    'leaves',
                    'paid',
                    'holiday_deduction',
                    'weekoff_deduction',
                    'applicable_for_pwd',
                    'rejoin_required',
                    'joining_document'
                    ),
                [
                    'leave_type' => 'required',
                    'short_name' => 'required',
                    'employee_type_id' => 'required',
                    'gender' => 'required',
                    'allocated_day' => 'required',
                    'leaves' => 'required',
                    'paid' => 'required',
                    'holiday_deduction' => 'required',
                    'weekoff_deduction' => 'required',
                    'applicable_for_pwd' => 'required',
                    'rejoin_required' => 'required',
                    'joining_document' => 'required'
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $newData = [];
            $newData['leave_type'] = $request->get('leave_type');
            $newData['short_name'] = $request->get('short_name');
            $newData['employee_type_id'] = $request->get('employee_type_id');
            $newData['gender'] = $request->get('gender');
            $newData['allocated_day'] = $request->get('allocated_day');
            $newData['leaves'] = $request->get('leaves');
            $newData['paid'] = $request->get('paid');
            $newData['holiday_deduction'] = $request->get('holiday_deduction');
            $newData['weekoff_deduction'] = $request->get('weekoff_deduction');
            $newData['applicable_for_pwd'] = $request->get('applicable_for_pwd');
            $newData['rejoin_required'] = $request->get('rejoin_required');
            $newData['joining_document'] = $request->get('joining_document');

            $leaveType = LeaveType::create($newData);

            // New
            $newData['leave_type_id'] = $leaveType->id;
            $newData['remaining_allocated_day'] = $request->get('allocated_day');

            $employees = Employee::with('employeeLeave', 'employeeLeaveTypeDetail')->where('employee_type_id', $request->get('employee_type_id'))->get();
            $leaveTypes = LeaveType::select('id','leave_type','short_name','employee_type_id','allocated_day')->get();

            $existingData = [];
            // $dataLeaveType = [];
            foreach ($employees as $employee) {
                if ($employee->employeeLeaveTypeDetail) {
                    $existingData = unserialize($employee->employeeLeaveTypeDetail->leave_type_detail);
                    array_push($existingData, $newData);
                    $employee->employeeLeaveTypeDetail->leave_type_detail = serialize($existingData);
                    $employee->employeeLeaveTypeDetail->update();
                } else {
                    $this->allLeaveTypeDataNewlyStore($employee);
                }
            }

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return abort('403', __('You are not authorized'));
    }


    public function edit($id)
    {
        if (request()->ajax()) {

            $data = LeaveType::findOrFail($id);

            return response()->json(['data' => $data]);
        }
    }


    public function update(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('access-variable_type')) {
            $id = $request->get('hidden_leave_id');

            $validator = Validator::make(
                $request->only(
                    'leave_type_edit',
                    'short_name_edit',
                    'employee_type_id_edit',
                    'gender_edit',
                    'allocated_day_edit', 
                    'leaves_edit',
                    'paid_edit',
                    'holiday_deduction_edit',
                    'weekoff_deduction_edit', 
                    'applicable_for_pwd_edit',
                    'rejoin_required_edit', 
                    'joining_document_edit'
                        
                    ),
                [
                    'leave_type_edit' => 'required',
                    'short_name_edit' => 'required',
                    'employee_type_id_edit' => 'required',
                    'gender_edit' => 'required',
                    'allocated_day_edit' => 'required',
                    'leaves_edit' => 'required',
                    'paid_edit' => 'required',
                    'holiday_deduction_edit' => 'required',
                    'weekoff_deduction_edit' => 'required',
                    'applicable_for_pwd_edit' => 'required',
                    'rejoin_required_edit' => 'required',
                    'joining_document_edit' => 'required'
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $data = [];
            $data['leave_type'] = $request->get('leave_type_edit');
            $data['short_name'] = $request->get('short_name_edit');
            $data['employee_type_id'] = $request->get('employee_type_id_edit');
            $data['gender']         = $request->get('gender_edit');
            $data['allocated_day'] = $request->get('allocated_day_edit');
            $data['leaves'] = $request->get('leaves_edit');
            $data['paid'] = $request->get('paid_edit');
            $data['holiday_deduction'] = $request->get('holiday_deduction_edit');
            $data['weekoff_deduction'] = $request->get('weekoff_deduction_edit');
            $data['applicable_for_pwd'] = $request->get('applicable_for_pwd_edit');
            $data['rejoin_required'] = $request->get('rejoin_required_edit');
            $data['joining_document'] = $request->get('joining_document_edit');


            LeaveType::whereId($id)->update($data);

            $this->leaveTypeManageUpdate($request, $id);

            return response()->json(['success' => __('Data is successfully updated')]);
        } else {

            return abort('403', __('You are not authorized'));
        }
    }


    private function leaveTypeManageUpdate($request, $leaveTypeId)
    {
        $employees = Employee::with('employeeLeave', 'employeeLeaveTypeDetail')->where('employee_type_id', $request->get('employee_type_id_edit'))->get();
        $leaveTypes = LeaveType::select('id','leave_type','short_name','employee_type_id','allocated_day')->get();
        $newAllocatedDay = $request->get('allocated_day_edit');

        foreach ($employees as $employee) {
            if ($employee->employeeLeaveTypeDetail) {
                $leave_type_details = unserialize($employee->employeeLeaveTypeDetail->leave_type_detail);
                $specificLeaveType = null;

                foreach ($leave_type_details as $value) {
                    if (isset($value["leave_type_id"]) && $value["leave_type_id"] == $leaveTypeId) {
                        $specificLeaveType = $value;
                        break;
                    }
                }

                $dataLeaveType = [];

                foreach ($leaveTypes as $key => $item) {
                    $dataLeaveType[$key]['leave_type_id'] = $item->id;
                    $dataLeaveType[$key]['leave_type'] = $item->leave_type;
                    $dataLeaveType[$key]['short_name'] = $item->short_name;
                    $dataLeaveType[$key]['employee_type_id'] = $item->employee_type_id;     
                    $dataLeaveType[$key]['allocated_day'] = $item->allocated_day;

                    if ($item->id == $leaveTypeId && $specificLeaveType !== null) {
                        $oldAllocatedDay = $specificLeaveType['allocated_day'] ?? null;
                        $oldRemainingDay = $specificLeaveType['remaining_allocated_day'] ?? null;

                        if (!is_null($oldAllocatedDay) && !is_null($oldRemainingDay)) {
                            // main logic with validation
                            if ($newAllocatedDay > $oldAllocatedDay) {
                                $dataLeaveType[$key]['remaining_allocated_day'] = $oldRemainingDay + ($newAllocatedDay - $oldAllocatedDay);
                            } elseif ($newAllocatedDay < $oldAllocatedDay) {
                                $remaining_leave = $oldRemainingDay - ($oldAllocatedDay - $newAllocatedDay);
                                $dataLeaveType[$key]['remaining_allocated_day'] = $remaining_leave < 0 ? 0 : $remaining_leave;
                            } else {
                                $dataLeaveType[$key]['remaining_allocated_day'] = $oldRemainingDay;
                            }
                        } else {
                            // fallback: just assign full allocation
                            $dataLeaveType[$key]['remaining_allocated_day'] = $newAllocatedDay;
                        }
                    } else {
                        // for other leave types
                        $totalPaidLeave = $employee->employeeLeave
                            ->where('leave_type_id', $item->id)
                            ->sum('total_days');

                        $remaining_leave = $item->allocated_day - $totalPaidLeave;
                        $dataLeaveType[$key]['remaining_allocated_day'] = $remaining_leave < 0 ? 0 : $remaining_leave;
                    }
                }

                EmployeeLeaveTypeDetail::updateOrCreate(
                    ['employee_id' => $employee->id],
                    ['leave_type_detail' => serialize($dataLeaveType)]
                );
            } else {
                $this->allLeaveTypeDataNewlyStore($employee); // fallback for new users
            }
        }
    }




    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('access-variable_type')) {
            LeaveType::whereId($id)->delete();

            $this->leaveTypeManageDelete($id);

            return response()->json(['success' => __('Data is successfully deleted')]);
        }
        return abort('403', __('You are not authorized'));
    }

    private function leaveTypeManageDelete($leaveTypeId)
    {
        $employees = Employee::with('employeeLeave', 'employeeLeaveTypeDetail')->get();
        $existingData = [];
        foreach ($employees as $employee) {
            if ($employee->employeeLeaveTypeDetail) {
                $existingData = unserialize($employee->employeeLeaveTypeDetail->leave_type_detail);
                foreach ($existingData as $key => $value) {
                    if ($value['leave_type_id'] == $leaveTypeId) {
                        unset($existingData[$key]);
                    }
                }
                $employee->employeeLeaveTypeDetail->leave_type_detail = serialize($existingData);
                $employee->employeeLeaveTypeDetail->update();
            } else {
                $this->allLeaveTypeDataNewlyStore($employee);
            }
        }
    }
}
