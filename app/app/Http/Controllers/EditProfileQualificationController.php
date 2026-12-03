<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeQualificaiton;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EditProfileQualificationController extends Controller
{
    public function show()
    {
        $logged_user = auth()->user();

        if (request()->ajax()) {

            if ($logged_user->role_users_id == 1) {
                // Admin: show all pending for approval
                $qualifications = EmployeeQualificaiton::with('EducationLevel')
                    ->join('employees', 'employees.id', '=', 'employee_qualificaitons.employee_id')
                    ->leftJoin('name_prefixes', 'name_prefixes.id', '=', 'employees.prefix_id')
                    ->leftJoin('departments', 'departments.id', '=', 'employees.department_id')
                    ->leftJoin('designations', 'designations.id', '=', 'employees.designation_id')
                    ->leftJoin('colleges', 'colleges.id', '=', 'employees.college_id')
                    ->leftJoin('users', 'users.id', '=', 'employees.id')
                    ->select(
                        'employee_qualificaitons.*',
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
                    ->where('employee_qualificaitons.for_approval', 1)
                    ->where('employee_qualificaitons.approval_status', 2);
            } else {
                // Regular employee: only their own qualifications
                $qualifications = EmployeeQualificaiton::with('EducationLevel')
                    ->join('employees', 'employees.id', '=', 'employee_qualificaitons.employee_id')
                    ->leftJoin('name_prefixes', 'name_prefixes.id', '=', 'employees.prefix_id')
                    ->leftJoin('departments', 'departments.id', '=', 'employees.department_id')
                    ->leftJoin('designations', 'designations.id', '=', 'employees.designation_id')
                    ->leftJoin('colleges', 'colleges.id', '=', 'employees.college_id')
                    ->leftJoin('users', 'users.id', '=', 'employees.id')
                    ->select(
                        'employee_qualificaitons.*',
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
                    ->where('employee_qualificaitons.employee_id', $logged_user->id)
                    ->where('employee_qualificaitons.for_approval', 1);
            }

            return datatables()->eloquent($qualifications)
                ->setRowId(function ($qualification) {
                    return $qualification->id;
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
                ->addColumn('education_level', function ($row) {
                    return $row->EducationLevel->name ?? 'N/A';
                })

                ->addColumn('action', function ($data) use ($logged_user) {
                    $button = '';
                    if ($data->approval_status == 2) {
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="qualification_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                    }

                    if ($data->approval_status == 2 && $logged_user->role_users_id != 1) {
                        $button .= '&nbsp;&nbsp;';
                        $button .= '<button type="button" name="delete" id="' . $data->id . '" class="qualification_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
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
                $request->only(
                    'institution_name',
                    'education_level_id',
                    'passing_year',
                    'board',
                    'mode_of_education',
                    'status',
                    'marks',
                    'description',
                    'language_skill_id',
                    'general_skill_id',
                    // 'qualification_remarks',
                    'qualification_document'
                ),
                [
                    'institution_name' => 'required',
                    'education_level_id' => 'required|exists:qualification_education_levels,id',
                    'board' => 'required',
                    'marks' => 'required',
                    'status' => 'required',
                    'mode_of_education' => 'required',
                    'passing_year' => 'required|numeric',
                    // 'language_skill_id' => 'required|exists:qualification_languages,id',
                    // 'general_skill_id' => 'required|exists:qualification_skills,id',
                    // 'description' => 'required',
                    // 'qualification_remarks' => 'nullable',
                    'qualification_document' => 'required|mimes:pdf',

                ]

            );



            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }
        }


        $data = [];
        if ($logged_user->role_users_id != 1) {

            $data['institution_name'] =  $request->institution_name;
            $data['employee_id'] =  auth()->user()->id;
            $data['education_level_id'] = $request->education_level_id;
            $data['language_skill_id'] = $request->language_skill_id;
            $data['general_skill_id'] = $request->general_skill_id;
            $data['description'] = $request->description;
            $data['passing_year'] = $request->passing_year;
            $data['board'] = $request->board;
            $data['marks'] = $request->marks;
            $data['status'] = $request->status;
            $data['mode_of_education'] = $request->mode_of_education;
            // $data['qualification_remarks'] = $request->qualification_remarks;
            $data['qualification_document'] = $request->qualification_document;

            $data['degree_certificate_no'] = $request->degree_certificate_no;
			$data['date_of_registration'] = $request->date_of_registration;
			$data['date_of_submission'] = $request->date_of_submission;
			$data['date_of_award'] = $request->date_of_award;
			$data['title'] = $request->title;

            if ($request->hasFile('qualification_document')) {

                $destinationPath = public_path('uploads/qualifications');

                if (!file_exists($destinationPath)) {
                    mkdir($destinationPath);
                }
                $fileName = time() . '_' . $request->qualification_document->getClientOriginalName();
                $request->qualification_document->move($destinationPath, $fileName);

                $data['qualification_document'] = $fileName;
            }
        }

        if (auth()->user()->role_users_id == 1) {
            $data['approval_status'] = $request->approval_status;
            $data['approval_remarks'] = $request->approval_remarks;
            $data['for_approval'] = 1;
        } else {
            $data['approval_status'] = 2;
            $data['for_approval'] = 1;
        }


        EmployeeQualificaiton::create($data);

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    public function edit($id)
    {
        if (request()->ajax()) {
            $data = EmployeeQualificaiton::findOrFail($id);
            return response()->json(['data' => $data]);
        }
    }

    public function update(Request $request)
    {
        $id = $request->hidden_id;
        $logged_user = auth()->user();

        if ($logged_user->role_users_id != 1) {
            $validator = Validator::make(
                $request->only(
                    'institution_name',
                    'education_level_id',
                    'passing_year',
                    'board',
                    'mode_of_education',
                    'status',
                    'marks',
                    'description',
                    'language_skill_id',
                    'general_skill_id',
                    // 'qualification_remarks',
                    'qualification_document'
                ),
                [
                    'institution_name' => 'required',
                    'education_level_id' => 'required|exists:qualification_education_levels,id',
                    'board' => 'required',
                    'marks' => 'required',
                    'status' => 'required',
                    'mode_of_education' => 'required',
                    'passing_year' => 'required|numeric',
                    // 'language_skill_id' => 'required|exists:qualification_languages,id',
                    // 'general_skill_id' => 'required|exists:qualification_skills,id',
                    // 'description' => 'required',
                    // 'qualification_remarks' => 'nullable',
                    'qualification_document' => 'nullable|mimes:pdf',
                ]
                // ,
                // [

                //         'qualification_document.max' => 'The qualification document may not be greater than 1 MB.'
                // 	]
                //				,
                //				[
                //					'institution_name.required' => 'Institution Name can not be empty',
                //					'from_date.required' => 'From Date can not be empty',
                //					'to_date.required' => 'To Date can not be empty',
                //					'education_level_id.required' => 'Please select Education Level',
                //				]
            );



            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }
        }


        $data = [];

        if ($logged_user->role_users_id != 1) {

            $data['institution_name'] =  $request->institution_name;
            $data['education_level_id'] = $request->education_level_id;
            $data['language_skill_id'] = $request->language_skill_id;
            $data['general_skill_id'] = $request->general_skill_id;
            $data['description'] = $request->description;
            $data['passing_year'] = $request->passing_year;
            $data['board'] = $request->board;
            $data['marks'] = $request->marks;
            $data['status'] = $request->status;
            $data['mode_of_education'] = $request->mode_of_education;
            // $data['qualification_remarks'] = $request->qualification_remarks;
            $data['qualification_document'] = $request->qualification_document;

            $data['degree_certificate_no'] = $request->degree_certificate_no;
			$data['date_of_registration'] = $request->date_of_registration;
			$data['date_of_submission'] = $request->date_of_submission;
			$data['date_of_award'] = $request->date_of_award;
			$data['title'] = $request->title;

            if ($request->hasFile('qualification_document')) {
                $qualification = EmployeeQualificaiton::find($id);
                if ($qualification->qualification_document && file_exists(public_path('uploads/qualifications/' . $qualification->qualification_document))) {
                    unlink(public_path('uploads/qualifications/' . $qualification->qualification_document));
                }
                $fileName = time() . '_' . $request->qualification_document->getClientOriginalName();
                $request->qualification_document->move(public_path('uploads/qualifications'), $fileName);
                $data['qualification_document'] = $fileName;
            }
        }
        if (auth()->user()->role_users_id == 1) {
            $data['approval_status'] = $request->approval_status;
            $data['approval_remarks'] = $request->approval_remarks;
            $data['for_approval'] = 1;
        } else {
            $data['approval_status'] = 2;
            $data['for_approval'] = 1;
        }

        EmployeeQualificaiton::find($id)->update($data);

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


        $qualification = EmployeeQualificaiton::find($id);

        if ($qualification) {
            $filePath = public_path('uploads/qualifications/' . $qualification->qualification_document); // Fixed path issue

            // Check if file exists before unlinking
            if (file_exists($filePath) && is_file($filePath)) {
                unlink($filePath);
            }

            $qualification->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['error' => __('Qualification not found')], 404);
    }
}
