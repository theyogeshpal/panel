<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeAppointmentJoiningLetter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EmployeeAppointmentJoiningLetterController extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        $employee_id = $employee->id;

        if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
            if (request()->ajax()) {
                return datatables()->of(EmployeeAppointmentJoiningLetter::where('employee_id', $employee->id)->orderBy('id', 'desc')->get())
                    ->setRowId(function ($row) {
                        return $row->id;
                    })
                    ->addColumn('letter_type', function ($row) {
                        return $row->letter_type ?? '-';
                    })
                    ->addColumn('order_no', function ($row) {
                        return $row->order_no ?? '-';
                    })
                    ->addColumn('letter_date', function ($row) {
                        return $row->letter_date ? date(env('Date_Format', 'Y-m-d'), strtotime($row->letter_date)) : '-';
                    })
                    ->addColumn('joining_date', function ($row) {
                        return $row->joining_date ? date(env('Date_Format', 'Y-m-d'), strtotime($row->joining_date)) : '-';
                    })
                    ->addColumn('description', function ($row) {
                        return $row->description ?? '-';
                    })
                    ->addColumn('letter_file', function ($row) {
                        if ($row->letter_file) {
                            $filePath = asset('uploads/appointment_joining_letters/' . $row->letter_file);
                            return '<div class="attached-file-btn-group d-inline-flex align-items-center" style="gap: 10px; white-space: nowrap;">
                                        <a href="' . $filePath . '" target="_blank" class="btn btn-sm btn-attached-view" style="padding: 5px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; text-decoration: none;" title="' . __('View File') . '">
                                            <i class="fa fa-file-pdf-o text-danger"></i> <span>' . __('View') . '</span>
                                        </a>
                                        <a href="' . route('appointment_joining_letters.download', $row->id) . '" class="btn btn-sm btn-attached-download" style="padding: 5px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; text-decoration: none;" title="' . __('Download File') . '">
                                            <i class="fa fa-download text-purple"></i> <span>' . __('Download') . '</span>
                                        </a>
                                    </div>';
                        }
                        return '<span class="badge badge-light border text-muted px-2 py-1" style="font-size: 11px;"><i class="fa fa-times-circle mr-1"></i> ' . __('No File') . '</span>';
                    })
                    ->addColumn('action', function ($data) use ($logged_user, $employee_id) {
                        if ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
                            $button = '<div class="d-inline-flex align-items-center justify-content-center" style="gap: 6px; white-space: nowrap;">';
                            $button .= '<button type="button" name="edit" id="' . $data->id . '" class="appointment_letter_edit btn btn-primary btn-sm" style="padding: 4px 9px; border-radius: 6px; font-size: 12px;" title="' . __('Edit') . '"><i class="fa fa-pencil"></i></button>';
                            $button .= '<button type="button" name="delete" id="' . $data->id . '" class="appointment_letter_delete btn btn-danger btn-sm" style="padding: 4px 9px; border-radius: 6px; font-size: 12px;" title="' . __('Delete') . '"><i class="fa fa-trash"></i></button>';
                            $button .= '</div>';
                            return $button;
                        }
                        return '';
                    })
                    ->rawColumns(['letter_file', 'action'])
                    ->make(true);
            }
        }
    }

    public function store(Request $request, $employee)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-details-employee') || $logged_user->id == $employee || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
            $validator = Validator::make(
                $request->all(),
                [
                    'letter_type' => 'required',
                    'order_no' => 'nullable|string|max:191',
                    'letter_date' => 'nullable|date',
                    'joining_date' => 'nullable|date',
                    'description' => 'nullable|string',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            try {
                $data = [
                    'employee_id' => $employee,
                    'letter_type' => $request->letter_type,
                    'order_no' => $request->order_no,
                    'letter_date' => $request->letter_date ?: null,
                    'joining_date' => $request->joining_date ?: null,
                    'description' => $request->description,
                ];

                if ($request->hasFile('letter_file')) {
                    $destinationPath = public_path('uploads/appointment_joining_letters');
                    if (!file_exists($destinationPath)) {
                        mkdir($destinationPath, 0777, true);
                    }
                    $file = $request->file('letter_file');
                    $fileName = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $file->getClientOriginalName());
                    $file->move($destinationPath, $fileName);
                    $data['letter_file'] = $fileName;
                }

                EmployeeAppointmentJoiningLetter::create($data);

                return response()->json(['success' => __('Data Added successfully.')]);
            } catch (\Exception $e) {
                return response()->json(['error' => 'Upload failed: ' . $e->getMessage()]);
            }
        }

        return response()->json(['error' => __('You are not authorized')]);
    }

    public function edit($id)
    {
        $data = EmployeeAppointmentJoiningLetter::findOrFail($id);

        return response()->json(['data' => [
            'id'           => $data->id,
            'letter_type'  => $data->letter_type,
            'order_no'     => $data->order_no,
            'letter_date'  => $data->letter_date ? date('Y-m-d', strtotime($data->letter_date)) : null,
            'joining_date' => $data->joining_date ? date('Y-m-d', strtotime($data->joining_date)) : null,
            'description'  => $data->description,
            'letter_file'  => $data->letter_file,
        ]]);
    }

    public function update(Request $request)
    {
        $id = $request->hidden_id;
        $letter = EmployeeAppointmentJoiningLetter::findOrFail($id);
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || $logged_user->id == $letter->employee_id || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
            $validator = Validator::make(
                $request->all(),
                [
                    'letter_type' => 'required',
                    'order_no' => 'nullable|string|max:191',
                    'letter_date' => 'nullable|date',
                    'joining_date' => 'nullable|date',
                    'description' => 'nullable|string',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            try {
                $data = [
                    'letter_type' => $request->letter_type,
                    'order_no' => $request->order_no,
                    'letter_date' => $request->letter_date ?: null,
                    'joining_date' => $request->joining_date ?: null,
                    'description' => $request->description,
                ];

                if ($request->hasFile('letter_file')) {
                    $destinationPath = public_path('uploads/appointment_joining_letters');
                    if (!file_exists($destinationPath)) {
                        mkdir($destinationPath, 0777, true);
                    }

                    if ($letter->letter_file && file_exists($destinationPath . '/' . $letter->letter_file)) {
                        @unlink($destinationPath . '/' . $letter->letter_file);
                    }

                    $file = $request->file('letter_file');
                    $fileName = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $file->getClientOriginalName());
                    $file->move($destinationPath, $fileName);
                    $data['letter_file'] = $fileName;
                }

                $letter->update($data);

                return response()->json(['success' => __('Data is successfully updated')]);
            } catch (\Exception $e) {
                return response()->json(['error' => 'Update failed: ' . $e->getMessage()]);
            }
        }

        return response()->json(['error' => __('You are not authorized')]);
    }

    public function destroy($id)
    {
        $letter = EmployeeAppointmentJoiningLetter::findOrFail($id);
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || $logged_user->id == $letter->employee_id || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
            if ($letter->letter_file) {
                $filePath = public_path('uploads/appointment_joining_letters/' . $letter->letter_file);
                if (file_exists($filePath)) {
                    @unlink($filePath);
                }
            }

            $letter->delete();

            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['error' => __('You are not authorized')]);
    }

    public function download($id)
    {
        $letter = EmployeeAppointmentJoiningLetter::findOrFail($id);
        $filePath = public_path('uploads/appointment_joining_letters/' . $letter->letter_file);

        if ($letter->letter_file && file_exists($filePath)) {
            return response()->download($filePath);
        }

        return abort(404, __('File not Found'));
    }

    public function summary(Employee $employee)
    {
        $appointmentLetter = EmployeeAppointmentJoiningLetter::where('employee_id', $employee->id)
            ->where('letter_type', 'Appointment Letter')
            ->orderBy('id', 'desc')
            ->first();

        $joiningLetter = EmployeeAppointmentJoiningLetter::where('employee_id', $employee->id)
            ->where('letter_type', 'Joining Letter')
            ->orderBy('id', 'desc')
            ->first();

        return response()->json([
            'appointment_letter' => $appointmentLetter,
            'joining_letter' => $joiningLetter,
        ]);
    }
}
