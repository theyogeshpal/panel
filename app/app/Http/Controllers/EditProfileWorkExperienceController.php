<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeWorkExperience;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EditProfileWorkExperienceController extends Controller
{
    public function show()
    {
        $logged_user = auth()->user();

        if (request()->ajax()) {

            if ($logged_user->role_users_id == 1) {
                // Admin: show all pending approvals
                $work_experience = EmployeeWorkExperience::join('employees', 'employees.id', '=', 'employee_work_experience.employee_id')
                    ->leftJoin('name_prefixes', 'name_prefixes.id', '=', 'employees.prefix_id')
                    ->leftJoin('departments', 'departments.id', '=', 'employees.department_id')
                    ->leftJoin('designations', 'designations.id', '=', 'employees.designation_id')
                    ->leftJoin('colleges', 'colleges.id', '=', 'employees.college_id')
                    ->leftJoin('users', 'users.id', '=', 'employees.id')
                    ->select(
                        'employee_work_experience.*',
                        'name_prefixes.prefix_name',
                        'employees.first_name',
                        'employees.last_name',
                        'employees.staff_id',
                        'users.profile_photo',
                        'users.username',
                        'departments.department_name as department_name',
                        'designations.designation_name as designation_name',
                        'colleges.name as college_name'
                    )
                    ->where('employee_work_experience.for_approval', 1)
                    ->where('employee_work_experience.approval_status', 2);
            } else {
                // Regular employee: show only their data
                $work_experience = EmployeeWorkExperience::join('employees', 'employees.id', '=', 'employee_work_experience.employee_id')
                    ->leftJoin('name_prefixes', 'name_prefixes.id', '=', 'employees.prefix_id')
                    ->leftJoin('departments', 'departments.id', '=', 'employees.department_id')
                    ->leftJoin('designations', 'designations.id', '=', 'employees.designation_id')
                    ->leftJoin('colleges', 'colleges.id', '=', 'employees.college_id')
                    ->leftJoin('users', 'users.id', '=', 'employees.id')
                    ->select(
                        'employee_work_experience.*',
                        'name_prefixes.prefix_name',
                        'employees.first_name',
                        'employees.last_name',
                        'employees.staff_id',
                        'users.profile_photo',
                        'users.username',
                        'departments.department_name as department_name',
                        'designations.designation_name as designation_name',
                        'colleges.name as college_name'
                    )
                    ->where('employee_work_experience.employee_id', $logged_user->id)
                    ->where('employee_work_experience.for_approval', 1);
            }

            return datatables()->eloquent($work_experience)
                ->setRowId(function ($work_experience) {
                    return $work_experience->id;
                })
                ->addColumn('employee_name', function ($row) {
                    $fullName = trim(($row->prefix_name ? $row->prefix_name . ' ' : '') . $row->first_name . ' ' . $row->last_name);

                    if (!empty($row->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $row->profile_photo))) {
                        $avatarUrl = asset('uploads/profile_photos/' . $row->profile_photo);
                    } else {
                        $avatarUrl = asset('uploads/profile_photos/avatar.jpg');
                    }

                    $avatar = '<img src="' . $avatarUrl . '" class="profile-photo avatar-img" style="width:42px; height:42px; border-radius:50%; object-fit:cover; flex-shrink:0; border:2.5px solid #8B5CF6; box-shadow:0 0 10px rgba(139,92,246,0.35);"/>';

                    $staffId = e($row->staff_id ?? $row->username ?? '');
                    $desig = e($row->designation_name ?? '');

                    $metaHtml = '';
                    if ($staffId !== '' && $staffId !== 'N/A') {
                        $metaHtml .= '<span class="employee-meta-badge"><i class="fa fa-id-badge"></i> ' . $staffId . '</span>';
                    }
                    if ($desig && $desig !== 'N/A') {
                        $metaHtml .= '<span class="employee-meta-sub">' . $desig . '</span>';
                    }

                    return '<div class="employee-profile-card">
                                <div class="employee-avatar-wrapper">' . $avatar . '</div>
                                <div class="employee-details-wrapper">
                                    <span class="employee-full-name">' . e($fullName) . '</span>
                                    <div class="employee-meta-row">' . $metaHtml . '</div>
                                </div>
                            </div>';
                })
                ->addColumn('college', function ($row) {
                    return $row->college_name ?? 'N/A';
                })
                ->addColumn('designation_name', function ($row) {
                    return $row->designation_name ?? 'N/A';
                })
                ->addColumn('department', function ($row) {
                    return $row->department_name ?? 'N/A';
                })

                ->addColumn('action', function ($data) use ($logged_user) {
                    $button = '';

                    if ($data->approval_status == 2) {
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="work_experience_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                    }

                    if ($data->approval_status == 2 && $logged_user->role_users_id != 1) {
                        $button .= '&nbsp;&nbsp;';
                        $button .= '<button type="button" name="delete" id="' . $data->id . '" class="work_experience_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    }

                    return $button ?: '<span class="text-muted">No Actions</span>';
                })
                ->rawColumns(['employee_name', 'approval_status', 'action'])
                ->make(true);
        }
    }


    public function store(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->role_users_id != 1) {
            $validator = Validator::make(
                $request->only('institute_name', 'designation', 'status', 'post', 'emp_group', 'scalecat', 'current_pay_scale', 'mode_entry', 'promotion', 'promotion_date', 'basic_pay', 'from_date', 'to_date', 'description', 'place'),
                [
                    'institute_name' => 'required',
                    'designation' => 'required',
                    'from_date' => 'required',
                    'to_date' => 'required',
                    'status' => 'required',
                    'post' => 'required',
                    'emp_group' => 'required',
                    'scalecat' => 'required',
                    'current_pay_scale' => 'required',
                    'mode_entry' => 'required',
                    'promotion' => 'required',
                    'promotion_date' => 'required',
                    'basic_pay' => 'required',
                    'place' => 'required',
                    // 'description'=>'required'
                ]
            );



            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }
        }


        $data = [];

        if ($logged_user->role_users_id != 1) {

            $data['institute_name'] =  $request->institute_name;
            $data['employee_id'] = auth()->user()->id;
            $data['designation'] = $request->designation;

            $data['status'] = $request->status;
            $data['post'] = $request->post;
            $data['emp_group'] = $request->emp_group;
            $data['scalecat'] = $request->scalecat;
            $data['current_pay_scale'] = $request->current_pay_scale;

            $data['from_year'] = $request->from_date;
            $data['to_year'] = $request->to_date;

            $data['mode_entry'] = $request->mode_entry;
            $data['promotion'] = $request->promotion;
            $data['promotion_date'] = $request->promotion_date;
            $data['basic_pay'] = $request->basic_pay;

            $data['description'] = $request->description;
            $data['place'] = $request->place;
        }
        if (auth()->user()->role_users_id == 1) {
            $data['approval_status'] = $request->approval_status;
            $data['approval_remarks'] = $request->approval_remarks;
            $data['for_approval'] = 1;
        } else {
            $data['approval_status'] = 2;
            $data['for_approval'] = 1;
        }

        EmployeeWorkExperience::create($data);

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    public function edit($id)
    {
        if (request()->ajax()) {
            $data = EmployeeWorkExperience::findOrFail($id);

            return response()->json(['data' => $data]);
        }
    }

    public function update(Request $request)
    {
        $id = $request->hidden_id;
        $logged_user = auth()->user();

        if ($logged_user->role_users_id != 1) {
            $validator = Validator::make(
                $request->only('institute_name', 'designation', 'status', 'post', 'emp_group', 'scalecat', 'current_pay_scale', 'mode_entry', 'promotion', 'promotion_date', 'basic_pay', 'from_date', 'to_date', 'description', 'place'),
                [
                    'institute_name' => 'required',
                    'designation' => 'required',
                    'from_date' => 'required',
                    'to_date' => 'required',
                    'status' => 'required',
                    'post' => 'required',
                    'emp_group' => 'required',
                    'scalecat' => 'required',
                    'current_pay_scale' => 'required',
                    'mode_entry' => 'required',
                    'promotion' => 'required',
                    'promotion_date' => 'required',
                    'basic_pay' => 'required',
                    'place' => 'required',
                    // 'description'=>'required'
                ]

            );



            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }
        }


        $data = [];

        if ($logged_user->role_users_id != 1) {
            $data['institute_name'] =  $request->institute_name;
            $data['designation'] = $request->designation;

            $data['status'] = $request->status;
            $data['post'] = $request->post;
            $data['emp_group'] = $request->emp_group;
            $data['scalecat'] = $request->scalecat;
            $data['current_pay_scale'] = $request->current_pay_scale;

            $data['from_year'] = $request->from_date;
            $data['to_year'] = $request->to_date;

            $data['mode_entry'] = $request->mode_entry;
            $data['promotion'] = $request->promotion;
            $data['promotion_date'] = $request->promotion_date;
            $data['basic_pay'] = $request->basic_pay;

            $data['description'] = $request->description;
            $data['place'] = $request->place;
        }
        if (auth()->user()->role_users_id == 1) {

            $data['approval_status'] = $request->approval_status;
            $data['approval_remarks'] = $request->approval_remarks;
            $data['for_approval'] = 1;
        } else {

            $data['approval_status'] = 2;
            $data['for_approval'] = 1;
        }

        EmployeeWorkExperience::find($id)->update($data);

        return response()->json(['success' => __('Data is successfully updated')]);
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        $logged_user = auth()->user();

        EmployeeWorkExperience::whereId($id)->delete();
        return response()->json(['success' => __('Data is successfully deleted')]);
    }
}
