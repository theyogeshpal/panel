<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\College;
use App\Models\SalarySource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class SalarySourceController extends Controller
{
    /**
     * Display a listing of the salary sources for an employee.
     *
     * @param Employee $employee
     * @return \Illuminate\Http\JsonResponse|\Illuminate\View\View
     */
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('view-details-employee') || $logged_user->can('set-salary') || in_array($logged_user->role_users_id, [1, 3]) || $logged_user->id == $employee->id) {
            if (request()->ajax()) {
                $data = SalarySource::with('college')
                    ->where('employee_id', $employee->id)
                    ->orderBy('id', 'desc')
                    ->get();

                return datatables()->of($data)
                    ->setRowId(function ($row) {
                        return 'source_salary_row_' . $row->id;
                    })
                    ->addColumn('college_name', function ($row) {
                        $cName = optional($row->college)->name ?? 'N/A';
                        return '<div class="font-weight-bold text-dark"><i class="fa fa-university text-primary mr-1"></i> ' . e($cName) . '</div>';
                    })
                    ->addColumn('status_badge', function ($row) {
                        if (strcasecmp($row->status, 'Active') === 0) {
                            return '<span class="badge badge-success px-2 py-1" style="font-size:0.8rem; background: #10b981; color: #fff;">' . __('Active') . '</span>';
                        }
                        return '<span class="badge badge-secondary px-2 py-1" style="font-size:0.8rem; background: #6b7280; color: #fff;">' . e($row->status ?? 'Inactive') . '</span>';
                    })
                    ->addColumn('created_date', function ($row) {
                        return $row->created_at ? $row->created_at->format('d-m-Y') : 'N/A';
                    })
                    ->addColumn('action', function ($row) use ($logged_user) {
                        if ($logged_user->can('modify-details-employee') || $logged_user->can('store-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
                            $btn = '<button type="button" name="edit" data-id="' . $row->id . '" class="salary_source_edit btn btn-primary btn-sm mr-1" title="' . __('Edit') . '" style="border-radius:6px; padding: 4px 10px;"><i class="fa fa-pencil"></i></button>';
                            $btn .= '<button type="button" name="delete" data-id="' . $row->id . '" class="salary_source_delete btn btn-danger btn-sm" title="' . __('Delete') . '" style="border-radius:6px; padding: 4px 10px;"><i class="fa fa-trash"></i></button>';
                            return $btn;
                        }
                        return '';
                    })
                    ->rawColumns(['college_name', 'status_badge', 'action'])
                    ->make(true);
            }

            return view('employee.salary.source_salary.index', compact('employee'));
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Store a newly created salary source in storage.
     *
     * @param Request $request
     * @param Employee $employee
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(Request $request, Employee $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('store-details-employee') || $logged_user->can('modify-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
            $validator = Validator::make(
                $request->all(),
                [
                    'college_id' => 'required|exists:colleges,id',
                ],
                [
                    'college_id.required' => __('Please select a College.'),
                    'college_id.exists' => __('Selected College is invalid.'),
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $status = $request->status ?? 'Active';

            // If new status is Active, mark previous ones Inactive
            if (strcasecmp($status, 'Active') === 0) {
                SalarySource::where('employee_id', $employee->id)
                    ->where('status', 'Active')
                    ->update(['status' => 'Inactive']);
            }

            SalarySource::create([
                'employee_id' => $employee->id,
                'college_id' => $request->college_id,
                'status' => $status,
                'remarks' => $request->remarks,
            ]);

            return response()->json(['success' => __('Source Salary added successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Show the form for editing the specified salary source.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = SalarySource::with('college')->findOrFail($id);
            return response()->json(['data' => $data]);
        }
        return response()->json(['error' => __('Invalid Request')], 400);
    }

    /**
     * Update the specified salary source in storage.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || $logged_user->can('store-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
            $validator = Validator::make(
                $request->all(),
                [
                    'hidden_id' => 'required',
                    'college_id' => 'required|exists:colleges,id',
                ],
                [
                    'college_id.required' => __('Please select a College.'),
                    'college_id.exists' => __('Selected College is invalid.'),
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $source = SalarySource::findOrFail($request->hidden_id);
            $status = $request->status ?? 'Active';

            if (strcasecmp($status, 'Active') === 0) {
                SalarySource::where('employee_id', $source->employee_id)
                    ->where('id', '!=', $source->id)
                    ->where('status', 'Active')
                    ->update(['status' => 'Inactive']);
            }

            $source->update([
                'college_id' => $request->college_id,
                'status' => $status,
                'remarks' => $request->remarks,
            ]);

            return response()->json(['success' => __('Source Salary updated successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Remove the specified salary source from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || in_array($logged_user->role_users_id, [1, 3])) {
            $source = SalarySource::findOrFail($id);
            $source->delete();

            return response()->json(['success' => __('Source Salary deleted successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }
}
