<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeAdditionalCharge;
use App\Models\College;
use App\Models\department;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EmployeeAdditionalChargeController extends Controller
{
    /**
     * Display a listing of additional charges for an employee.
     *
     * @param Employee $employee
     * @return \Illuminate\Http\JsonResponse
     */
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        $employee_id = $employee->id;

        if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id || in_array($logged_user->role_users_id, [1, 3])) {
            if (request()->ajax()) {
                $charges = EmployeeAdditionalCharge::with(['college', 'department', 'chargeType'])
                    ->where('employee_id', $employee->id)
                    ->orderBy('id', 'desc')
                    ->get();

                return datatables()->of($charges)
                    ->setRowId(function ($row) {
                        return $row->id;
                    })
                    ->addColumn('college_name', function ($row) {
                        return optional($row->college)->name ?? 'N/A';
                    })
                    ->addColumn('department_name', function ($row) {
                        return optional($row->department)->department_name ?? 'N/A';
                    })
                    ->addColumn('charge_type', function ($row) {
                        return $row->charge_type_name;
                    })
                    ->addColumn('charge_type_name', function ($row) {
                        return $row->charge_type_name;
                    })
                    ->addColumn('charge_type_badge', function ($row) {
                        $name = $row->charge_type_name;
                        return '<span class="badge badge-primary px-2 py-1" style="font-size: 0.85rem; font-weight: 600; background: #6366f1; color: #ffffff;">' . e($name) . '</span>';
                    })
                    ->addColumn('period', function ($row) {
                        $start = $row->start_date ? date('d-m-Y', strtotime($row->start_date)) : null;
                        $end = $row->end_date ? date('d-m-Y', strtotime($row->end_date)) : null;
                        if ($start && $end) {
                            return $start . ' ' . __('to') . ' ' . $end;
                        } elseif ($start) {
                            return __('From') . ' ' . $start;
                        } elseif ($end) {
                            return __('Till') . ' ' . $end;
                        }
                        return '<span class="text-muted">' . __('Current / Ongoing') . '</span>';
                    })
                    ->addColumn('status_badge', function ($row) {
                        $status = $row->status ?? 'Active';
                        if (strcasecmp($status, 'Active') === 0) {
                            return '<span class="badge badge-success px-2 py-1" style="font-size:0.8rem; background: #10b981; color: #fff;">' . __('Active') . '</span>';
                        }
                        return '<span class="badge badge-secondary px-2 py-1" style="font-size:0.8rem; background: #6b7280; color: #fff;">' . e($status) . '</span>';
                    })
                    ->addColumn('action', function ($data) use ($logged_user) {
                        if ($logged_user->can('store-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
                            $button = '<button type="button" name="edit" id="' . $data->id . '" class="additional_charge_edit btn btn-primary btn-sm" title="Edit" style="border-radius:6px; padding: 4px 10px;"><i class="fa fa-pencil"></i></button>';
                            $button .= '&nbsp;';
                            $button .= '<button type="button" name="delete" id="' . $data->id . '" class="additional_charge_delete btn btn-danger btn-sm" title="Delete" style="border-radius:6px; padding: 4px 10px;"><i class="fa fa-trash"></i></button>';
                            return $button;
                        }
                        return '';
                    })
                    ->rawColumns(['charge_type_badge', 'period', 'status_badge', 'action'])
                    ->make(true);
            }
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Store a newly created additional charge.
     *
     * @param Request $request
     * @param int $employee
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(Request $request, $employee)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
            $validator = Validator::make(
                $request->all(),
                [
                    'college_id' => 'required',
                    'department_id' => 'required',
                    'charge_type_id' => 'nullable',
                    'start_date' => 'nullable|date',
                    'end_date' => 'nullable|date',
                    'status' => 'nullable|string',
                    'remarks' => 'nullable|string',
                ],
                [
                    'college_id.required' => 'Please select a college.',
                    'department_id.required' => 'Please select a department.',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $chargeTypeId = $request->charge_type_id;
            $chargeTypeName = null;

            if ($request->has('custom_charge_type') && !empty(trim($request->custom_charge_type))) {
                $customName = trim($request->custom_charge_type);
                $typeRecord = \App\Models\AdditionalChargeType::firstOrCreate(
                    ['charge_type_name' => $customName],
                    ['status' => 'Active']
                );
                $chargeTypeId = $typeRecord->id;
                $chargeTypeName = $typeRecord->charge_type_name;
            } elseif ($chargeTypeId && is_numeric($chargeTypeId)) {
                $typeRecord = \App\Models\AdditionalChargeType::find($chargeTypeId);
                if ($typeRecord) {
                    $chargeTypeName = $typeRecord->charge_type_name;
                }
            } elseif ($request->has('charge_type') && !empty($request->charge_type)) {
                if (is_numeric($request->charge_type)) {
                    $chargeTypeId = $request->charge_type;
                    $chargeTypeName = optional(\App\Models\AdditionalChargeType::find($chargeTypeId))->charge_type_name;
                } else {
                    $typeRecord = \App\Models\AdditionalChargeType::firstOrCreate(
                        ['charge_type_name' => trim($request->charge_type)],
                        ['status' => 'Active']
                    );
                    $chargeTypeId = $typeRecord->id;
                    $chargeTypeName = $typeRecord->charge_type_name;
                }
            }

            if (!$chargeTypeId) {
                return response()->json(['errors' => ['Please select an Additional Charge Type.']]);
            }

            EmployeeAdditionalCharge::create([
                'employee_id' => $employee,
                'college_id' => $request->college_id,
                'department_id' => $request->department_id,
                'charge_type_id' => $chargeTypeId,
                'charge_type' => null,
                'start_date' => $request->start_date ? date('Y-m-d', strtotime($request->start_date)) : null,
                'end_date' => $request->end_date ? date('Y-m-d', strtotime($request->end_date)) : null,
                'status' => $request->status ?? 'Active',
                'remarks' => $request->remarks,
            ]);

            return response()->json(['success' => __('Additional Charge added successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Show the form for editing the specified additional charge.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = EmployeeAdditionalCharge::with(['college', 'department', 'chargeType'])->findOrFail($id);
            return response()->json(['data' => $data]);
        }
        return response()->json(['error' => __('Invalid Request')], 400);
    }

    /**
     * Update the specified additional charge.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
            $id = $request->hidden_charge_id;

            $validator = Validator::make(
                $request->all(),
                [
                    'college_id' => 'required',
                    'department_id' => 'required',
                    'start_date' => 'nullable|date',
                    'end_date' => 'nullable|date',
                    'status' => 'nullable|string',
                    'remarks' => 'nullable|string',
                ],
                [
                    'college_id.required' => 'Please select a college.',
                    'department_id.required' => 'Please select a department.',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $chargeTypeId = $request->charge_type_id;
            $chargeTypeName = null;

            if ($request->has('custom_charge_type') && !empty(trim($request->custom_charge_type))) {
                $customName = trim($request->custom_charge_type);
                $typeRecord = \App\Models\AdditionalChargeType::firstOrCreate(
                    ['charge_type_name' => $customName],
                    ['status' => 'Active']
                );
                $chargeTypeId = $typeRecord->id;
                $chargeTypeName = $typeRecord->charge_type_name;
            } elseif ($chargeTypeId && is_numeric($chargeTypeId)) {
                $typeRecord = \App\Models\AdditionalChargeType::find($chargeTypeId);
                if ($typeRecord) {
                    $chargeTypeName = $typeRecord->charge_type_name;
                }
            } elseif ($request->has('charge_type') && !empty($request->charge_type)) {
                if (is_numeric($request->charge_type)) {
                    $chargeTypeId = $request->charge_type;
                    $chargeTypeName = optional(\App\Models\AdditionalChargeType::find($chargeTypeId))->charge_type_name;
                } else {
                    $typeRecord = \App\Models\AdditionalChargeType::firstOrCreate(
                        ['charge_type_name' => trim($request->charge_type)],
                        ['status' => 'Active']
                    );
                    $chargeTypeId = $typeRecord->id;
                    $chargeTypeName = $typeRecord->charge_type_name;
                }
            }

            if (!$chargeTypeId) {
                return response()->json(['errors' => ['Please select an Additional Charge Type.']]);
            }

            $charge = EmployeeAdditionalCharge::findOrFail($id);
            $charge->update([
                'college_id' => $request->college_id,
                'department_id' => $request->department_id,
                'charge_type_id' => $chargeTypeId,
                'charge_type' => null,
                'start_date' => $request->start_date ? date('Y-m-d', strtotime($request->start_date)) : null,
                'end_date' => $request->end_date ? date('Y-m-d', strtotime($request->end_date)) : null,
                'status' => $request->status ?? 'Active',
                'remarks' => $request->remarks,
            ]);

            return response()->json(['success' => __('Additional Charge updated successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Remove the specified additional charge from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
            $charge = EmployeeAdditionalCharge::findOrFail($id);
            $charge->delete();

            return response()->json(['success' => __('Additional Charge deleted successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }
}
