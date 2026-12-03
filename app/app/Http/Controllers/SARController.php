<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SARController extends Controller
{



    public function index()
    {
        $colleges = DB::table('colleges')->get();
        $departments = DB::table('departments')->get();
        $designations = DB::table('designations')->get();
        $nature_of_employment = DB::table('statuses')->get();
        $employee_categories = DB::table('employee_types')->get();

        $employee_teaching_experience_with_organization_details = DB::table('employee_teaching_experience_with_organization_details')
            ->leftjoin('colleges', 'employee_teaching_experience_with_organization_details.college_id', '=', 'colleges.id')
            ->leftjoin('designations', 'employee_teaching_experience_with_organization_details.designation_id', '=', 'designations.id')
            ->leftjoin('statuses', 'employee_teaching_experience_with_organization_details.nature_of_post', '=', 'statuses.id')
            ->leftjoin('employee_types', 'employee_teaching_experience_with_organization_details.employee_category', '=', 'employee_types.id')
            ->where('employee_teaching_experience_with_organization_details.employee_id', auth()->user()->id)
            ->select(
                'employee_teaching_experience_with_organization_details.*',
                'colleges.name as college_name',
                'designations.designation_name',
                'statuses.status_title',
                'employee_types.name as employee_category_name',
            )
            ->get();

        $employee_teaching_experience_outside_the_parent_institution_details = DB::table('employee_teaching_experience_outside_the_parent_institution')
            ->leftjoin('colleges', 'employee_teaching_experience_outside_the_parent_institution.college_id', '=', 'colleges.id')
            ->leftjoin('designations', 'employee_teaching_experience_outside_the_parent_institution.designation_id', '=', 'designations.id')
            ->leftjoin('statuses', 'employee_teaching_experience_outside_the_parent_institution.nature_of_post', '=', 'statuses.id')
            ->leftjoin('employee_types', 'employee_teaching_experience_outside_the_parent_institution.employee_category', '=', 'employee_types.id')
            ->where('employee_teaching_experience_outside_the_parent_institution.employee_id', auth()->user()->id)
            ->select(

                'employee_teaching_experience_outside_the_parent_institution.*',
                'colleges.name as college_name',
                'statuses.status_title',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
            )
            ->get();

        $employee_administrative_experience_details = DB::table('employee_administrative_experience_details')
            ->leftjoin('colleges', 'employee_administrative_experience_details.college_id', '=', 'colleges.id')
            ->leftjoin('designations', 'employee_administrative_experience_details.designation_id', '=', 'designations.id')
            ->where('employee_administrative_experience_details.employee_id', auth()->user()->id)
            ->select(
                'employee_administrative_experience_details.*',
                'colleges.name as college_name',
                'designations.designation_name',
            )
            ->get();


        $employee_administrative_experience_outside_details = DB::table('employee_administrative_experience_outside_details')
            ->leftjoin('colleges', 'employee_administrative_experience_outside_details.college_id', '=', 'colleges.id')
            ->leftjoin('designations', 'employee_administrative_experience_outside_details.designation_id', '=', 'designations.id')
            ->where('employee_administrative_experience_outside_details.employee_id', auth()->user()->id)
            ->select(
                'employee_administrative_experience_outside_details.*',
                'colleges.name as college_name',
                'designations.designation_name',
            )
            ->get();


        $employee_teaching_activities_details = DB::table('employee_teaching_activities_details')
            ->where('employee_teaching_activities_details.employee_id', auth()->user()->id)
            ->select(
                'employee_teaching_activities_details.*',
            )
            ->get();


        $employee_involvement_in_university_details = DB::table('employee_involvement_in_university_details')
            ->where('employee_involvement_in_university_details.employee_id', auth()->user()->id)
            ->select(
                'employee_involvement_in_university_details.*',
            )
            ->get();


        $employee_exam_duty_details = DB::table('employee_exam_duty_details')
            ->leftJoin('sar_exam_duties', function($join) {
                $join->on(DB::raw('FIND_IN_SET(sar_exam_duties.id, employee_exam_duty_details.duties_assigned)'), '>', DB::raw('0'));
            })
            ->leftJoin('colleges', 'employee_exam_duty_details.college_id', '=', 'colleges.id')
            ->where('employee_exam_duty_details.employee_id', auth()->user()->id)
            ->select(
                'employee_exam_duty_details.*',
                DB::raw('GROUP_CONCAT(sar_exam_duties.duty_name) as duty_names'),
                'colleges.name as college_name'
            )
            ->groupBy('employee_exam_duty_details.id')
            ->get();


        $employee_mous_undertaken_details = DB::table('employee_mous_undertaken_details')
            ->where('employee_mous_undertaken_details.employee_id', auth()->user()->id)
            ->select(
                'employee_mous_undertaken_details.*',
            )
            ->get();


        $employee_collaborations_details = DB::table('employee_collaborations_details')
            ->where('employee_collaborations_details.employee_id', auth()->user()->id)
            ->select(
                'employee_collaborations_details.*',
            )
            ->get();


        $employee_mentorship_details = DB::table('employee_mentorship_details')
            ->leftjoin('departments', 'employee_mentorship_details.department_id', '=', 'departments.id')
            ->where('employee_mentorship_details.employee_id', auth()->user()->id)
            ->select(
                'employee_mentorship_details.*',
                'departments.department_name',
            )
            ->get();


        $employee_association_with_professional_boddies_details = DB::table('employee_association_with_professional_boddies_details')
            ->where('employee_association_with_professional_boddies_details.employee_id', auth()->user()->id)
            ->select(
                'employee_association_with_professional_boddies_details.*',
            )
            ->get();


        $employee_library_experience_details = DB::table('employee_library_experience_details')
            ->leftjoin('colleges', 'employee_library_experience_details.college_id', '=', 'colleges.id')
            ->where('employee_library_experience_details.employee_id', auth()->user()->id)
            ->select(
                'employee_library_experience_details.*',
                'colleges.name as college_name',
            )
            ->get();



        return view('process.sar', compact(
            'employee_teaching_experience_with_organization_details',
            'nature_of_employment',
            'colleges',
            'departments',
            'designations',
            'employee_categories',
            'employee_teaching_experience_outside_the_parent_institution_details',
            'employee_administrative_experience_details',
            'employee_administrative_experience_outside_details',
            'employee_teaching_activities_details',
            'employee_involvement_in_university_details',
            'employee_exam_duty_details',
            'employee_mous_undertaken_details',
            'employee_collaborations_details',
            'employee_mentorship_details',
            'employee_association_with_professional_boddies_details',
            'employee_library_experience_details',
        ));
    }


    public function getNatureOfPost($employee_category_id)
    {
        $statuses = DB::table('statuses')
            ->where('employee_type_id', $employee_category_id)
            ->orderBy('status_title', 'asc')
            ->get();

        return response()->json($statuses);
    }



    // teaching-experience start
    public function teaching_experience_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'employee_category' => 'required',
            'nature_of_post' => 'required',
            'college_id' => 'required',
            'organization_unit' => 'required',
            'designation_id' => 'required',
            'presently_working' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',
            'remarks' => 'nullable',

        ]);

        // Check if a Teaching Experience (With Organization) with the same name and category already exists
        $exists = DB::table('employee_teaching_experience_with_organization_details')
            ->where('employee_category', $request->employee_category)
            ->where('nature_of_post', $request->nature_of_post)
            ->where('college_id', $request->college_id)
            ->where('organization_unit', $request->organization_unit)
            ->where('designation_id', $request->designation_id)
            ->where('presently_working', $request->presently_working)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('remarks', $request->remarks)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('error', 'Teaching Experience (With Organization) already exists for this category.');
        }


        $data = [
            'employee_category' => $request->employee_category,
            'nature_of_post' => $request->nature_of_post,
            'college_id'    => $request->college_id,
            'organization_unit'    => $request->organization_unit,
            'designation_id' => $request->designation_id,
            'presently_working' => $request->presently_working,
            'from_date'     => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'remarks'     => $request->remarks,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_teaching_experience_with_organization_details')->where('id', $request->id)->update($data);
            $message = 'Teaching Experience (With Organization) updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_teaching_experience_with_organization_details')->insert($data);
            $message = 'Teaching Experience (With Organization) added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('success', $message);
    }

    public function teaching_experience_edit($id)
    {
        $experience = DB::table('employee_teaching_experience_with_organization_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('error', 'Teaching Experience not found.');
        }

        return response()->json($experience);
    }

    public function teaching_experience_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_teaching_experience_with_organization_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('success', 'Teaching Experience (With Organization) deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('error', 'Failed to delete Teaching Experience (With Organization).');
        }
    }
    // teaching-experience end




    // teaching-experience-outside-the-parent-institution start
    public function teaching_experience_outsidethe_parent_institution_store(Request $request)
    {
        // Validate
        $request->validate([
            'employee_category' => 'required',
            'nature_of_post' => 'required',
            'college_id' => 'required',
            'organization_unit' => 'required',
            'designation_id' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',

            'previous_service_book' => 'nullable',
            'previous_application_letter' => 'nullable',
            'previous_joining_letter' => 'nullable',
            'previous_relieving_letter' => 'nullable',
            'previous_salary_slip' => 'nullable',
            'remarks' => 'nullable',
        ]);

        // Check if already exists
        $exists = DB::table('employee_teaching_experience_outside_the_parent_institution')
            ->where([
                'employee_category' => $request->employee_category,
                'nature_of_post' => $request->nature_of_post,
                'college_id' => $request->college_id,
                'organization_unit' => $request->organization_unit,
                'designation_id' => $request->designation_id,
                'from_date' => $request->from_date,
                'to_date' => $request->to_date,
                'remarks' => $request->remarks,
                'employee_id' => auth()->id(),
            ])
            ->where('id', '!=', $request->id)
            ->exists();

        if ($exists) {
            return back()->with('error', 'Teaching Experience Outside The Parent Institution already exists for this category.');
        }

        // Data array
        $data = [
            'employee_category' => $request->employee_category,
            'nature_of_post' => $request->nature_of_post,
            'college_id' => $request->college_id,
            'organization_unit' => $request->organization_unit,
            'designation_id' => $request->designation_id,
            'from_date' => $request->from_date,
            'to_date' => $request->to_date ?? 'Present Working',
            'remarks' => $request->remarks,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        // --- Helper Function for Uploading & Replacing Files ---
        $fileFields = [
            'previous_service_book',
            'previous_application_letter',
            'previous_joining_letter',
            'previous_relieving_letter',
            'previous_salary_slip'
        ];

        $path = public_path('uploads/teaching_experience');
        if (!is_dir($path)) {
            mkdir($path, 0777, true);
        }

        foreach ($fileFields as $field) {
            $data[$field] = $this->uploadOrKeepOld($request, $field, $path);
        }

        if ($request->id) {
            DB::table('employee_teaching_experience_outside_the_parent_institution')
                ->where('id', $request->id)
                ->update($data);

            $msg = 'Teaching Experience Outside The Parent Institution updated successfully.';
        } else {
            $data['created_at'] = now();
            DB::table('employee_teaching_experience_outside_the_parent_institution')->insert($data);

            $msg = 'Teaching Experience Outside The Parent Institution added successfully.';
        }

        return redirect()->to(route('employee.sar.index') . '#TeachingExperience')
            ->with('success', $msg);
    }

    /**
     * Upload file or return old file.
     */
    private function uploadOrKeepOld($request, $field, $path)
    {
        // If new file uploaded
        if ($request->hasFile($field)) {
            $fileName = time() . '_' . $request->file($field)->getClientOriginalName();
            $request->file($field)->move($path, $fileName);

            // delete old file
            if ($request->id && $request->{'old_' . $field}) {
                $old = $path . '/' . $request->{'old_' . $field};
                if (file_exists($old)) unlink($old);
            }

            return $fileName;
        }

        // return old file name if no new upload
        return $request->{'old_' . $field} ?? null;
    }


    public function teaching_experience_outsidethe_parent_institution_edit($id)
    {
        $experience = DB::table('employee_teaching_experience_outside_the_parent_institution')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('error', 'Teaching Experience not found.');
        }

        return response()->json($experience);
    }

    public function teaching_experience_outsidethe_parent_institution_destroy($id)
    {
        DB::beginTransaction();

        try {
            // Get record to delete associated files
            $experience = DB::table('employee_teaching_experience_outside_the_parent_institution')->where('id', $id)->first();

            if ($experience) {
                $fileFields = [
                    'previous_service_book',
                    'previous_application_letter',
                    'previous_joining_letter',
                    'previous_relieving_letter',
                    'previous_salary_slip'
                ];

                $destinationPath = public_path('uploads/teaching_experience');

                // Delete associated files
                foreach ($fileFields as $field) {
                    if ($experience->$field && file_exists($destinationPath . '/' . $experience->$field)) {
                        unlink($destinationPath . '/' . $experience->$field);
                    }
                }
            }

            DB::table('employee_teaching_experience_outside_the_parent_institution')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('success', 'Teaching Experience Outside The Parent Institution deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#TeachingExperience')->with('error', 'Failed to delete Teaching Experience Outside The Parent Institution.');
        }
    }

    // teaching-experience-outside-the-parent-institution end




    // Administrative-experience start
    public function administrative_experience_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'college_id' => 'required',
            'designation_id' => 'required',
            'currently_working' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',
            'work_details' => 'required',
            'remarks' => 'required',

        ]);

        // Check if a Administrative Experience with the same name and category already exists
        $exists = DB::table('employee_administrative_experience_details')
            ->where('college_id', $request->college_id)
            ->where('designation_id', $request->designation_id)
            ->where('currently_working', $request->currently_working)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('work_details', $request->work_details)
            ->where('remarks', $request->remarks)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('error', 'Administrative Experience already exists for this category.');
        }


        $data = [
            'college_id'    => $request->college_id,
            'designation_id' => $request->designation_id,
            'currently_working' => $request->currently_working,
            'from_date'     => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'work_details' => $request->work_details,
            'remarks' => $request->remarks,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_administrative_experience_details')->where('id', $request->id)->update($data);
            $message = 'Administrative Experience updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_administrative_experience_details')->insert($data);
            $message = 'Administrative Experience added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('success', $message);
    }

    public function administrative_experience_edit($id)
    {
        $experience = DB::table('employee_administrative_experience_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('error', 'Administrative Experience not found.');
        }

        return response()->json($experience);
    }

    public function administrative_experience_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_administrative_experience_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('success', 'Administrative Experience deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('error', 'Failed to delete Administrative Experience.');
        }
    }
    // Administrative-experience end



    // Administrative-experience outside start

    public function administrative_experience_outside_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'college_id' => 'required',
            'designation_id' => 'required',
            'type' => 'required',
            'currently_working' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',
            'work_details' => 'required',
            'remarks' => 'required',

        ]);

        // Check if a Administrative Experience Outside The Parent Institution with the same name and category already exists
        $exists = DB::table('employee_administrative_experience_outside_details')
            ->where('college_id', $request->college_id)
            ->where('designation_id', $request->designation_id)
            ->where('type', $request->type)
            ->where('currently_working', $request->currently_working)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('work_details', $request->work_details)
            ->where('remarks', $request->remarks)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('error', 'Administrative Experience Outside The Parent Institution already exists for this category.');
        }


        $data = [
            'college_id'    => $request->college_id,
            'designation_id' => $request->designation_id,
            'type' => $request->type,
            'currently_working' => $request->currently_working,
            'from_date'     => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'work_details' => $request->work_details,
            'remarks' => $request->remarks,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_administrative_experience_outside_details')->where('id', $request->id)->update($data);
            $message = 'Administrative Experience Outside The Parent Institution updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_administrative_experience_outside_details')->insert($data);
            $message = 'Administrative Experience Outside The Parent Institution added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('success', $message);
    }

    public function administrative_experience_outside_edit($id)
    {
        $experience = DB::table('employee_administrative_experience_outside_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('error', 'Administrative Experience Outside The Parent Institution not found.');
        }

        return response()->json($experience);
    }

    public function administrative_experience_outside_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_administrative_experience_outside_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('success', 'Administrative Experience Outside The Parent Institution deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#AdministrativeExperience')->with('error', 'Failed to delete Administrative Experience Outside The Parent Institution.');
        }
    }

    // Administrative-experience outside end



    // teaching-activities start

    public function teaching_activities_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'course_activity_structure' => 'required',
            'semester' => 'nullable',
            'year' => 'nullable',
            'course_title' => 'required',
            'activity_type' => 'required',
            'credits' => 'required',
            'total_classes_assigned' => 'required',
            'number_of_classes_taught' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',
            'description' => 'required',

        ]);

        // Check if a Teaching Activities with the same name and category already exists
        $exists = DB::table('employee_teaching_activities_details')
            ->where('course_activity_structure', $request->course_activity_structure)
            ->where('semester', $request->semester)
            ->where('year', $request->year)
            ->where('course_title', $request->course_title)
            ->where('activity_type', $request->activity_type)
            ->where('credits', $request->year)
            ->where('total_classes_assigned', $request->total_classes_assigned)
            ->where('number_of_classes_taught', $request->number_of_classes_taught)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('description', $request->description)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'Teaching Activities already exists for this category.');
        }

        $data = [
            'course_activity_structure' => $request->course_activity_structure,

            // Only store semester if structure is 'Semester', else null
            'semester' => $request->course_activity_structure == 'Semester' ? $request->semester : null,

            // Only store year if structure is 'Annual', else null
            'year' => $request->course_activity_structure == 'Annual' ? $request->year : null,

            'course_title' => $request->course_title,
            'activity_type' => $request->activity_type,
            'credits' => $request->credits,
            'total_classes_assigned' => $request->total_classes_assigned,
            'number_of_classes_taught' => $request->number_of_classes_taught,
            'from_date' => $request->from_date,

            // Default to 'Present Working' if null or empty
            'to_date' => $request->to_date ?: 'Present Working',

            'description' => $request->description,
            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ];


        if ($request->id) {
            // Update existing record
            DB::table('employee_teaching_activities_details')->where('id', $request->id)->update($data);
            $message = 'Teaching Activities updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_teaching_activities_details')->insert($data);
            $message = 'Teaching Activities added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#Duties')->with('success', $message);
    }

    public function teaching_activities_edit($id)
    {
        $experience = DB::table('employee_teaching_activities_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'Teaching Activities not found.');
        }

        return response()->json($experience);
    }

    public function teaching_activities_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_teaching_activities_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#Duties')->with('success', 'Teaching Activities deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'Failed to delete Teaching Activities.');
        }
    }

    // teaching-activities end




    // involvement-in-university start

    public function involvement_in_university_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'from_date' => 'required',
            'to_date' => 'nullable',
            'nature_of_activity' => 'required',
            'level' => 'nullable',
            'administrative_responsibilities' => 'required',
            'description' => 'required',

        ]);

        // Check if a University/College Student-Releted Activities/Research Activities with the same name and category already exists
        $exists = DB::table('employee_involvement_in_university_details')
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('nature_of_activity', $request->nature_of_activity)
            ->where('administrative_responsibilities', $request->administrative_responsibilities)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'University/College Student-Releted Activities/Research Activities already exists for this category.');
        }


        $data = [
            'from_date'     => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'nature_of_activity'    => $request->nature_of_activity,
            'level' => $request->nature_of_activity == 'Administrative Responsibilities' ? $request->level : null,
            'administrative_responsibilities' => $request->administrative_responsibilities,
            'description' => $request->description,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_involvement_in_university_details')->where('id', $request->id)->update($data);
            $message = 'University/College Student-Releted Activities/Research Activities updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_involvement_in_university_details')->insert($data);
            $message = 'University/College Student-Releted Activities/Research Activities added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#Duties')->with('success', $message);
    }

    public function involvement_in_university_edit($id)
    {
        $experience = DB::table('employee_involvement_in_university_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'University/College Student-Releted Activities/Research Activities not found.');
        }

        return response()->json($experience);
    }

    public function involvement_in_university_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_involvement_in_university_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#Duties')->with('success', 'University/College Student-Releted Activities/Research Activities deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'Failed to delete University/College Student-Releted Activities/Research Activities.');
        }
    }

    public function getAdminResponsibilities(Request $request)
    {
        $nature = $request->nature_of_activity;
        $level = $request->level;

        $query = DB::table('sar_administrative_responsbilities')
                    ->where('nature_of_activity', $nature);

        // Only filter by level if it is provided
        if ($level) {
            $query->where('level', $level);
        } else {
            $query->whereNull('level'); // If no level selected, fetch null-level entries
        }

        // Get administrative responsibilities as key => value pairs for select
        $data = $query->pluck('administrative_responsibilities', 'administrative_responsibilities');

        return response()->json($data);
    }

    // involvement-in-university end




    // exam-duty start
    public function exam_duty_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'college_id' => 'required',
            'semester' => 'required',
            'academinc_year' => 'required',
            'level' => 'required',
            'duties_assigned' => 'required',
            'no_of_duties_assigned' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',
            'remarks' => 'required',

        ]);

        // Check if a Exam Duty with the same name and category already exists
        $exists = DB::table('employee_exam_duty_details')
            ->where('college_id', $request->college_id)
            ->where('semester', $request->semester)
            ->where('academinc_year', $request->academinc_year)
            ->where('level', $request->level)
            ->where('no_of_duties_assigned', $request->no_of_duties_assigned)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('remarks', $request->remarks)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'Exam Duty already exists for this category.');
        }


        $data = [
            'college_id'    => $request->college_id,
            'semester' => $request->semester,
            'academinc_year' => $request->academinc_year,
            'level' => $request->level,
            'duties_assigned' => implode(',', $request->duties_assigned),
            'no_of_duties_assigned' => $request->no_of_duties_assigned,
            'from_date'     => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'remarks' => $request->remarks,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_exam_duty_details')->where('id', $request->id)->update($data);
            $message = 'Exam Duty updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_exam_duty_details')->insert($data);
            $message = 'Exam Duty added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#Duties')->with('success', $message);
    }

    public function exam_duty_edit($id)
    {
        $experience = DB::table('employee_exam_duty_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'Exam Duty not found.');
        }

        return response()->json($experience);
    }

    public function exam_duty_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_exam_duty_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#Duties')->with('success', 'Exam Duty deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#Duties')->with('error', 'Failed to delete Exam Duty.');
        }
    }

    public function getDutiesByLevel(Request $request)
    {
        $level = $request->level;
        $duties = DB::table('sar_exam_duties')
                    ->where('level', $level)
                    ->select('id', 'duty_name')
                    ->get();
        return response()->json($duties);
    }

    // exam-duty end




    // mous-undertaken start
    public function mous_undertaken_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'title_of_mou' => 'required',
            'collaborating_agency' => 'required',
            'date' => 'required',
            'duration_of_the_mou' => 'required',

        ]);

        // Check if a MoUS Undertaken with the same name and category already exists
        $exists = DB::table('employee_mous_undertaken_details')
            ->where('title_of_mou', $request->title_of_mou)
            ->where('collaborating_agency', $request->collaborating_agency)
            ->where('date', $request->date)
            ->where('duration_of_the_mou', $request->duration_of_the_mou)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#MoUSUndertaken')->with('error', 'MoUS Undertaken already exists for this category.');
        }


        $data = [
            'title_of_mou'    => $request->title_of_mou,
            'collaborating_agency' => $request->collaborating_agency,
            'date' => $request->date,
            'duration_of_the_mou' => $request->duration_of_the_mou,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_mous_undertaken_details')->where('id', $request->id)->update($data);
            $message = 'MoUS Undertaken updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_mous_undertaken_details')->insert($data);
            $message = 'MoUS Undertaken added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#MoUSUndertaken')->with('success', $message);
    }

    public function mous_undertaken_edit($id)
    {
        $experience = DB::table('employee_mous_undertaken_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#MoUSUndertaken')->with('error', 'MoUS Undertaken not found.');
        }

        return response()->json($experience);
    }

    public function mous_undertaken_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_mous_undertaken_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#MoUSUndertaken')->with('success', 'MoUS Undertaken deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#MoUSUndertaken')->with('error', 'Failed to delete MoUS Undertaken.');
        }
    }
    // mous-undertaken end




    // collaborations start

    public function collaborations_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name_of_the_collaborative_agency' => 'required',
            'title_of_the_collaboration' => 'required',
            'name_of_the_activity' => 'required',
            'year_of_collaboration' => 'required',
            'duration' => 'required',

        ]);

        // Check if a Collaborations with the same name and category already exists
        $exists = DB::table('employee_collaborations_details')
            ->where('name_of_the_collaborative_agency', $request->name_of_the_collaborative_agency)
            ->where('title_of_the_collaboration', $request->title_of_the_collaboration)
            ->where('name_of_the_activity', $request->name_of_the_activity)
            ->where('year_of_collaboration', $request->year_of_collaboration)
            ->where('duration', $request->duration)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#Collaborations')->with('error', 'Collaborations already exists for this category.');
        }

        $data = [
            'name_of_the_collaborative_agency'    => $request->name_of_the_collaborative_agency,
            'title_of_the_collaboration' => $request->title_of_the_collaboration,
            'name_of_the_activity' => $request->name_of_the_activity,
            'year_of_collaboration' => $request->year_of_collaboration,
            'duration'     => $request->duration,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_collaborations_details')->where('id', $request->id)->update($data);
            $message = 'Collaborations updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_collaborations_details')->insert($data);
            $message = 'Collaborations added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#Collaborations')->with('success', $message);
    }

    public function collaborations_edit($id)
    {
        $experience = DB::table('employee_collaborations_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#Collaborations')->with('error', 'Collaborations not found.');
        }

        return response()->json($experience);
    }

    public function collaborations_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_collaborations_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#Collaborations')->with('success', 'Collaborations deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#Collaborations')->with('error', 'Failed to delete Collaborations.');
        }
    }

    // collaborations end




    // mentorship start
    public function mentorship_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name_of_the_student' => 'required',
            'qualification' => 'required',
            'department_id' => 'required',
            'roll_no' => 'required',
            'affiliation_of_the_student' => 'required',
            'mentorship_status' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',
            'extra_details' => 'nullable',

        ]);

        // Check if a Mentorship with the same name and category already exists
        $exists = DB::table('employee_mentorship_details')
            ->where('name_of_the_student', $request->name_of_the_student)
            ->where('qualification', $request->qualification)
            ->where('department_id', $request->department_id)
            ->where('roll_no', $request->roll_no)
            ->where('affiliation_of_the_student', $request->affiliation_of_the_student)
            ->where('mentorship_status', $request->mentorship_status)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('extra_details', $request->extra_details)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#Mentorship')->with('error', 'Mentorship already exists for this category.');
        }

        $data = [
            'name_of_the_student'    => $request->name_of_the_student,
            'qualification' => $request->qualification,
            'department_id' => $request->department_id,
            'roll_no' => $request->roll_no,
            'affiliation_of_the_student' => $request->affiliation_of_the_student,
            'mentorship_status' => $request->mentorship_status,

            'from_date'     => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'extra_details' => $request->extra_details,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_mentorship_details')->where('id', $request->id)->update($data);
            $message = 'Mentorship updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_mentorship_details')->insert($data);
            $message = 'Mentorship added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#Mentorship')->with('success', $message);
    }

    public function mentorship_edit($id)
    {
        $experience = DB::table('employee_mentorship_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#Mentorship')->with('error', 'Mentorship not found.');
        }

        return response()->json($experience);
    }

    public function mentorship_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_mentorship_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#Mentorship')->with('success', 'Mentorship deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#Mentorship')->with('error', 'Failed to delete Mentorship.');
        }
    }
    // mentorship end




    // association-with-professional-boddies start

    public function association_with_professional_boddies_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'type' => 'required',
            'name_of_the_professional_agency' => 'required',
            'name_of_the_activity' => 'required',
            'year_of_association' => 'required',
            'duration' => 'required',

        ]);

        // Check if a Association with Professional bodies with the same name and category already exists
        $exists = DB::table('employee_association_with_professional_boddies_details')
            ->where('type', $request->type)
            ->where('name_of_the_professional_agency', $request->name_of_the_professional_agency)
            ->where('name_of_the_activity', $request->name_of_the_activity)
            ->where('year_of_association', $request->year_of_association)
            ->where('duration', $request->duration)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#AssociationWithProfessionalBoddies')->with('error', 'Association with Professional bodies already exists for this category.');
        }


        $data = [
            'type'    => $request->type,
            'name_of_the_professional_agency' => $request->name_of_the_professional_agency,
            'name_of_the_activity' => $request->name_of_the_activity,
            'year_of_association' => $request->year_of_association,
            'duration'     => $request->duration,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_association_with_professional_boddies_details')->where('id', $request->id)->update($data);
            $message = 'Association with Professional bodies updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_association_with_professional_boddies_details')->insert($data);
            $message = 'Association with Professional bodies added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#AssociationWithProfessionalBoddies')->with('success', $message);
    }

    public function association_with_professional_boddies_edit($id)
    {
        $experience = DB::table('employee_association_with_professional_boddies_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#AssociationWithProfessionalBoddies')->with('error', 'Association with Professional bodies not found.');
        }

        return response()->json($experience);
    }

    public function association_with_professional_boddies_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_association_with_professional_boddies_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#AssociationWithProfessionalBoddies')->with('success', 'Association with Professional bodies deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#AssociationWithProfessionalBoddies')->with('error', 'Failed to delete Association with Professional bodies.');
        }
    }

    // association-with-professional-boddies end




    // library-experience start
    public function library_experience_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'activity' => 'required',
            'college_id' => 'required',
            'resource_type' => 'required',
            'assisted_institute_website' => 'required',
            'conducted_other_library_activity' => 'required',
            'library_database_computerization_status' => 'required',
            'missing_books_status' => 'required',
            'from_date' => 'required',
            'to_date' => 'required',
            'days' => 'nullable',
            'description' => 'nullable',

        ]);

        // Check if a Library Experience with the same name and category already exists
        $exists = DB::table('employee_library_experience_details')
            ->where('activity', $request->activity)
            ->where('college_id', $request->college_id)
            ->where('resource_type', $request->resource_type)
            ->where('assisted_institute_website', $request->assisted_institute_website)
            ->where('conducted_other_library_activity', $request->conducted_other_library_activity)
            ->where('library_database_computerization_status', $request->library_database_computerization_status)
            ->where('missing_books_status', $request->missing_books_status)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('days', $request->days)
            ->where('description', $request->description)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.sar.index') . '#LibraryExperience')->with('error', 'Library Experience already exists for this category.');
        }


        $data = [
            'activity' => $request->activity,
            'college_id'    => $request->college_id,
            'resource_type' => $request->resource_type,
            'assisted_institute_website' => $request->assisted_institute_website,
            'conducted_other_library_activity' => $request->conducted_other_library_activity,
            'library_database_computerization_status' => $request->library_database_computerization_status,
            'missing_books_status' => $request->missing_books_status,
            'from_date'     => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'days' => $request->days,
            'description' => $request->description,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_library_experience_details')->where('id', $request->id)->update($data);
            $message = 'Library Experience updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_library_experience_details')->insert($data);
            $message = 'Library Experience added successfully.';
        }


        return redirect()->to(route('employee.sar.index') . '#LibraryExperience')->with('success', $message);
    }

    public function library_experience_edit($id)
    {
        $experience = DB::table('employee_library_experience_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.sar.index') . '#LibraryExperience')->with('error', 'Library Experience not found.');
        }

        return response()->json($experience);
    }

    public function library_experience_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_library_experience_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.sar.index') . '#LibraryExperience')->with('success', 'Library Experience deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.sar.index') . '#LibraryExperience')->with('error', 'Failed to delete Library Experience.');
        }
    }
    // library-experience end


}
