<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\department;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

use App\Models\Employee;
class CASIQACReportController extends Controller
{


    public function profile_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }

        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }


        $employee = DB::table('employees')
            ->join('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftJoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')

            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')

            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')

            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->select(
                'employees.*',
                'employee_address.*',
                'religion.name as religion_name',
                'name_prefixes.prefix_name as prefix_name',

                'departments.department_name',
                'designations.designation_name',
                'category.name as category_name',

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',

                'subcategory.name as subcategory_name',
            )
            ->where('employees.id', $employee_id)
            ->first();

        $salary_basics = DB::table('employees')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->select(
                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'salary_basics.basic_salary',
                'salary_basics.created_at',
                'salary_basics.updated_at',
                DB::raw('COALESCE(salary_basics.updated_at, salary_basics.created_at) as effective_date') // 👈 नया field
            )
            ->where('employees.id', $employee_id)
            ->orderByRaw('COALESCE(salary_basics.updated_at, salary_basics.created_at) DESC') // 👈 latest के लिए
            ->first();


        // dd($employee);

        $dob = [
            'day' => '',
            'month' => '',
            'year' => ''
        ];

        if ($employee && $employee->date_of_birth) {
            $parts = explode('-', $employee->date_of_birth);
            $dob['year'] = $parts[0] ?? '';
            $dob['month'] = $parts[1] ?? '';
            $dob['day'] = $parts[2] ?? '';
        }

        return view('cas-iqac-report.Personal_details', compact('employee', 'dob', 'salary_basics', 'employee_id', 'colleges'));
    }

    public function qualifications_index(Request $request)
    {

        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $qualifications = collect([]);
        } else {

            $qualifications = DB::table('employee_qualificaitons')
                ->leftJoin('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
                ->where('employee_qualificaitons.employee_id', $employee_id)
                ->whereIn('employee_qualificaitons.approval_status', [1, 2])
                ->select('employee_qualificaitons.*', 'qualification_education_levels.name as education_level_name')
                ->orderBy('employee_qualificaitons.id', 'desc')
                ->get();
        }


        return view('cas-iqac-report.qualifications', compact('qualifications', 'colleges'));
    }

    public function examination_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $examination = collect([]);
        } else {

            $examination = DB::table('employee_examination_details')
                ->where('employee_id', $employee_id)
                ->get();
        }

        return view('cas-iqac-report.examination-details', compact('examination', 'colleges'));
    }

    public function award_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $award_details = collect([]);
        } else {

            $award_details = DB::table('award_details')
                ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
                ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
                ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
                ->select(
                    'award_details.*',
                    'employees.first_name',
                    'employees.last_name',
                    'designations.designation_name',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'awarding_body_organizations.name as awarding_body_organization',
                    'level_of_awards.name as level_of_award',
                    'category_of_awards.name as category_field_of_award',
                )
                ->where('award_details.user_id', $employee_id)
                // ->where('award_details.status', 2) // on if approval department head only 1 approval
                ->orderBy('award_details.id', 'DESC')
                ->get();
        }

        return view('cas-iqac-report.award-details', compact('award_details', 'colleges'));
    }

    public function training_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $traning_details = collect([]);
        } else {

            $traning_details = DB::table('traning_details')
                ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

                ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
                ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
                ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
                ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
                ->select(
                    'traning_details.*',
                    'employees.first_name',
                    'employees.last_name',
                    'designations.designation_name',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',

                    'type_of_tranings.name as type_of_traning',
                    'mode_of_tranings.name as mode_of_traning',
                    'organizing_institute_agency.name as organizing_institution_agency',
                    'platforms.name as platform',
                )
                ->where('traning_details.user_id', $employee_id)
                // ->where('traning_details.status', 2)
                ->orderBy('traning_details.id', 'DESC')
                ->get();
        }



        return view('cas-iqac-report.traning-details', compact('traning_details', 'colleges'));
    }

    public function professional_experience_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $employee_work_experience = collect([]);
        } else {

            $expQuery = DB::table('employee_work_experience')->where('employee_id', $employee_id);
            if (auth()->user()->role_users_id != 1 && auth()->user()->role_users_id != 3 && $logged_user->id != $employee_id) {
                $expQuery->where('employee_work_experience.approval_status', 1);
            }
            $employee_work_experience = $expQuery->get();
        }

        return view('cas-iqac-report.ProfessionalExperience', compact('employee_work_experience', 'colleges'));
    }

    public function present_position_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $PresentPosition = collect([]);
            $disciplines = collect([]);
            $teaching_experience = null;
            $disciplines_data = [];
            $selected_ids = [];
        } else {

            $PresentPosition = DB::table('employees')
                ->join('designations', 'employees.designation_id', '=', 'designations.id')
                ->join('colleges', 'employees.college_id', '=', 'colleges.id')
                ->join('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
                ->join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
                ->join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
                ->where('employees.id', $employee_id)
                ->select(
                    'employees.*',
                    'designations.designation_name',
                    'colleges.name as college_name',
                    'gradepays.grade_pay_level',
                    'gradepays.grade_pay_band',
                    'gradepayvalues.gradepayvalue_name'
                )
                ->get();
            // dd($PresentPosition);

            $disciplines = DB::table('disciplines')->get();

            $data = DB::table('employee_specialization')->where('employee_id', $employee_id)->first();

            $selected_ids = $data ? explode(',', $data->discipline_id) : [];

            $disciplines_data = [];

            if ($data) {
                $disciplines_data = DB::table('disciplines')
                    ->whereIn('id', $selected_ids)
                    ->get();
            }

            $teaching_experience = DB::table('employee_teaching_experience')->where('employee_id', $employee_id)->first();
        }

        return view('cas-iqac-report.PresentPosition', compact('PresentPosition', 'disciplines', 'disciplines_data', 'selected_ids', 'teaching_experience', 'colleges'));
    }

    public function employee_service_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $service_data = null;
        } else {


            $service_data = DB::table('employees')
                ->leftjoin('users', 'employees.id', '=', 'users.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('disciplines', 'employees.discipline', '=', 'disciplines.id')
                ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
                ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

                ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')

                ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')


                ->leftjoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
                ->leftjoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
                ->leftjoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
                ->where('employees.id', $employee_id)
                ->select(
                    'employees.*',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'designations.designation_name',
                    'gradepays.grade_pay_level',
                    'gradepays.grade_pay_band',
                    'gradepayvalues.gradepayvalue_name',
                    'users.profile_photo',
                    'disciplines.discipline_name',
                    'statuses.status_title',
                    'employee_types.name as employee_type_name',
                    'category.name as category_name',
                    'subcategory.name as subcategory_name',

                )
                ->first();
            // dd($service_data);
        }



        return view('cas-iqac-report.services', compact('service_data', 'colleges'));
    }

    public function employee_document_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $documents_data = null;
        } else {

            $documents_data = DB::table('employees')
                ->leftjoin('users', 'employees.id', '=', 'users.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('disciplines', 'employees.discipline', '=', 'disciplines.id')
                ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
                ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

                ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')

                ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')


                ->leftjoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
                ->leftjoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
                ->leftjoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
                ->where('employees.id', $employee_id)
                ->select(
                    'employees.*',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'designations.designation_name',
                    'gradepays.grade_pay_level',
                    'gradepays.grade_pay_band',
                    'gradepayvalues.gradepayvalue_name',
                    'users.profile_photo',
                    'disciplines.discipline_name',
                    'statuses.status_title',
                    'employee_types.name as employee_type_name',
                    'category.name as category_name',
                    'subcategory.name as subcategory_name',

                    'employee_certificate_attests.category_file',
                    'employee_certificate_attests.sub_category_file',

                )
                ->first();
            // dd($documents_data);
        }



        return view('cas-iqac-report.documents', compact('documents_data', 'colleges', 'employee_id'));
    }

    public function sar_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }

        $departments = DB::table('departments')->get();
        $designations = DB::table('designations')->get();
        $nature_of_employment = DB::table('statuses')->get();

        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        // If employee_id == null → return empty arrays immediately
        if ($employee_id == null) {

            // all empty collections
            $employee_teaching_experience_with_organization_details = collect([]);
            $employee_teaching_experience_outside_the_parent_institution_details = collect([]);
            $employee_administrative_experience_details = collect([]);
            $employee_administrative_experience_outside_details = collect([]);
            $employee_teaching_activities_details = collect([]);
            $employee_involvement_in_university_details = collect([]);
            $employee_exam_duty_details = collect([]);
            $employee_mous_undertaken_details = collect([]);
            $employee_collaborations_details = collect([]);
            $employee_mentorship_details = collect([]);
            $employee_association_with_professional_boddies_details = collect([]);
            $employee_library_experience_details = collect([]);
        } else {



            $employee_teaching_experience_with_organization_details = DB::table('employee_teaching_experience_with_organization_details')
                ->leftjoin('colleges', 'employee_teaching_experience_with_organization_details.college_id', '=', 'colleges.id')
                ->leftjoin('designations', 'employee_teaching_experience_with_organization_details.designation_id', '=', 'designations.id')
                ->leftjoin('statuses', 'employee_teaching_experience_with_organization_details.nature_of_post', '=', 'statuses.id')
                ->leftjoin('employee_types', 'employee_teaching_experience_with_organization_details.employee_category', '=', 'employee_types.id')
                ->where('employee_teaching_experience_with_organization_details.employee_id', $employee_id)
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
                ->where('employee_teaching_experience_outside_the_parent_institution.employee_id', $employee_id)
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
                ->where('employee_administrative_experience_details.employee_id', $employee_id)
                ->select(
                    'employee_administrative_experience_details.*',
                    'colleges.name as college_name',
                    'designations.designation_name',
                )
                ->get();


            $employee_administrative_experience_outside_details = DB::table('employee_administrative_experience_outside_details')
                ->leftjoin('colleges', 'employee_administrative_experience_outside_details.college_id', '=', 'colleges.id')
                ->leftjoin('designations', 'employee_administrative_experience_outside_details.designation_id', '=', 'designations.id')
                ->where('employee_administrative_experience_outside_details.employee_id', $employee_id)
                ->select(
                    'employee_administrative_experience_outside_details.*',
                    'colleges.name as college_name',
                    'designations.designation_name',
                )
                ->get();


            $employee_teaching_activities_details = DB::table('employee_teaching_activities_details')
                ->where('employee_teaching_activities_details.employee_id', $employee_id)
                ->select(
                    'employee_teaching_activities_details.*',
                )
                ->get();


            $employee_involvement_in_university_details = DB::table('employee_involvement_in_university_details')
                ->where('employee_involvement_in_university_details.employee_id', $employee_id)
                ->select(
                    'employee_involvement_in_university_details.*',
                )
                ->get();


            $employee_exam_duty_details = DB::table('employee_exam_duty_details')
                ->leftJoin('sar_exam_duties', function ($join) {
                    $join->on(DB::raw('FIND_IN_SET(sar_exam_duties.id, employee_exam_duty_details.duties_assigned)'), '>', DB::raw('0'));
                })
                ->leftJoin('colleges', 'employee_exam_duty_details.college_id', '=', 'colleges.id')
                ->where('employee_exam_duty_details.employee_id', $employee_id)
                ->select(
                    'employee_exam_duty_details.*',
                    DB::raw('GROUP_CONCAT(sar_exam_duties.duty_name) as duty_names'),
                    'colleges.name as college_name'
                )
                ->groupBy('employee_exam_duty_details.id')
                ->get();


            $employee_mous_undertaken_details = DB::table('employee_mous_undertaken_details')
                ->where('employee_mous_undertaken_details.employee_id', $employee_id)
                ->select(
                    'employee_mous_undertaken_details.*',
                )
                ->get();


            $employee_collaborations_details = DB::table('employee_collaborations_details')
                ->where('employee_collaborations_details.employee_id', $employee_id)
                ->select(
                    'employee_collaborations_details.*',
                )
                ->get();


            $employee_mentorship_details = DB::table('employee_mentorship_details')
                ->leftjoin('departments', 'employee_mentorship_details.department_id', '=', 'departments.id')
                ->where('employee_mentorship_details.employee_id', $employee_id)
                ->select(
                    'employee_mentorship_details.*',
                    'departments.department_name',
                )
                ->get();


            $employee_association_with_professional_boddies_details = DB::table('employee_association_with_professional_boddies_details')
                ->where('employee_association_with_professional_boddies_details.employee_id', $employee_id)
                ->select(
                    'employee_association_with_professional_boddies_details.*',
                )
                ->get();


            $employee_library_experience_details = DB::table('employee_library_experience_details')
                ->leftjoin('colleges', 'employee_library_experience_details.college_id', '=', 'colleges.id')
                ->where('employee_library_experience_details.employee_id', $employee_id)
                ->select(
                    'employee_library_experience_details.*',
                    'colleges.name as college_name',
                )
                ->get();
        }



        return view('cas-iqac-report.sar', compact(
            'employee_teaching_experience_with_organization_details',
            'nature_of_employment',
            'colleges',
            'departments',
            'designations',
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



    public function research_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }

        $departments = DB::table('departments')->get();
        $designations = DB::table('designations')->get();
        $nature_of_employment = DB::table('statuses')->get();
        $disciplines = DB::table('disciplines')->get();

        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        // If employee_id == null → return empty arrays immediately
        if ($employee_id == null) {

            // all empty collections
            $employee_research_projects_details = collect([]);
            $employee_phd_guidance_details = collect([]);
            $employee_pg_guidance_details = collect([]);
            $employee_fellowship_details = collect([]);
            $employee_academic_fellowship_details = collect([]);
            $employee_foreign_translation_details = collect([]);
            $employee_honour_and_awards_details = collect([]);
            $employee_other_research_activities_details = collect([]);
            $employee_for_organizational_membership_details = collect([]);
            $employee_for_publication_details = collect([]);
            $employee_for_event_details = collect([]);
            $employee_seed_money_for_research_details = collect([]);
            $employee_consultancy_details_details = collect([]);
        } else {

            $employee_research_projects_details = DB::table('employee_research_projects_details')
                ->where('employee_research_projects_details.employee_id', $employee_id)
                ->select(
                    'employee_research_projects_details.*',
                )
                ->get();

            $employee_phd_guidance_details = DB::table('employee_phd_guidance_details')
                ->leftjoin('colleges', 'employee_phd_guidance_details.college_id', '=', 'colleges.id')
                ->leftjoin('departments', 'employee_phd_guidance_details.department_id', '=', 'departments.id')
                ->leftjoin('disciplines', 'employee_phd_guidance_details.discipline_id', '=', 'disciplines.id')
                ->where('employee_phd_guidance_details.employee_id', $employee_id)
                ->select(
                    'employee_phd_guidance_details.*',
                    'colleges.name as college_name',
                    'departments.department_name as department_name',
                    'disciplines.discipline_name as discipline_name',

                )
                ->get();

            $employee_pg_guidance_details = DB::table('employee_pg_guidance_details')
                ->leftjoin('colleges', 'employee_pg_guidance_details.college_id', '=', 'colleges.id')
                ->leftjoin('departments', 'employee_pg_guidance_details.department_id', '=', 'departments.id')
                ->where('employee_pg_guidance_details.employee_id', $employee_id)
                ->select(
                    'employee_pg_guidance_details.*',
                    'colleges.name as college_name',
                    'departments.department_name as department_name',

                )
                ->get();

            $employee_fellowship_details = DB::table('employee_fellowship_details')
                ->where('employee_fellowship_details.employee_id', $employee_id)
                ->select(
                    'employee_fellowship_details.*',

                )
                ->get();

            $employee_academic_fellowship_details = DB::table('employee_academic_fellowship_details')
                ->where('employee_academic_fellowship_details.employee_id', $employee_id)
                ->select(
                    'employee_academic_fellowship_details.*',

                )
                ->get();

            $employee_foreign_translation_details = DB::table('employee_foreign_translation_details')
                ->where('employee_foreign_translation_details.employee_id', $employee_id)
                ->select(
                    'employee_foreign_translation_details.*',

                )
                ->get();

            $employee_honour_and_awards_details = DB::table('employee_honour_and_awards_details')
                ->where('employee_honour_and_awards_details.employee_id', $employee_id)
                ->select(
                    'employee_honour_and_awards_details.*',

                )
                ->get();

            $employee_other_research_activities_details = DB::table('employee_other_research_activities_details')
                ->where('employee_other_research_activities_details.employee_id', $employee_id)
                ->select(
                    'employee_other_research_activities_details.*',

                )
                ->get();

            $employee_for_organizational_membership_details = DB::table('employee_for_organizational_membership_details')
                ->where('employee_for_organizational_membership_details.employee_id', $employee_id)
                ->select(
                    'employee_for_organizational_membership_details.*',

                )
                ->get();

            $employee_for_publication_details = DB::table('employee_for_publication_details')
                ->where('employee_for_publication_details.employee_id', $employee_id)
                ->select(
                    'employee_for_publication_details.*',

                )
                ->get();


            $employee_for_event_details = DB::table('employee_for_event_details')
                ->where('employee_for_event_details.employee_id', $employee_id)
                ->select(
                    'employee_for_event_details.*',
                )
                ->get();

            $employee_seed_money_for_research_details = DB::table('employee_seed_money_for_research_details')
                ->where('employee_seed_money_for_research_details.employee_id', $employee_id)
                ->select(
                    'employee_seed_money_for_research_details.*',
                )
                ->get();


            $employee_consultancy_details_details = DB::table('employee_consultancy_details_details')
                ->where('employee_consultancy_details_details.employee_id', $employee_id)
                ->select(
                    'employee_consultancy_details_details.*',
                )
                ->get();
        }


        return view('cas-iqac-report.research', compact(
            'colleges',
            'departments',
            'designations',
            'nature_of_employment',
            'disciplines',
            'employee_research_projects_details',
            'employee_phd_guidance_details',
            'employee_pg_guidance_details',
            'employee_fellowship_details',
            'employee_academic_fellowship_details',
            'employee_foreign_translation_details',
            'employee_honour_and_awards_details',
            'employee_other_research_activities_details',
            'employee_for_organizational_membership_details',
            'employee_for_publication_details',
            'employee_for_event_details',
            'employee_seed_money_for_research_details',
            'employee_consultancy_details_details',
        ));
    }

    public function knowledge_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }

        $departments = DB::table('departments')->get();
        $designations = DB::table('designations')->get();
        $nature_of_employment = DB::table('statuses')->get();

        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        // If employee_id == null → return empty arrays immediately
        if ($employee_id == null) {

            // all empty collections
            $employee_research_publication_details = collect([]);
            $employee_publications_other_then_journal_articles_details = collect([]);
            $employee_patent_details = collect([]);
            $employee_e_content_course_development_details = collect([]);
            $employee_policy_document_details = collect([]);
        } else {


            $employee_research_publication_details = DB::table('employee_research_publication_details')
                ->where('employee_research_publication_details.employee_id', $employee_id)
                ->select(
                    'employee_research_publication_details.*',
                )
                ->get();


            $employee_publications_other_then_journal_articles_details = DB::table('employee_publications_other_then_journal_articles_details')
                ->where('employee_publications_other_then_journal_articles_details.employee_id', $employee_id)
                ->select(
                    'employee_publications_other_then_journal_articles_details.*',
                )
                ->get();


            $employee_patent_details = DB::table('employee_patent_details')
                ->where('employee_patent_details.employee_id', $employee_id)
                ->select(
                    'employee_patent_details.*',
                )
                ->get();

            $employee_e_content_course_development_details = DB::table('employee_e_content_course_development_details')
                ->where('employee_e_content_course_development_details.employee_id', $employee_id)
                ->select(
                    'employee_e_content_course_development_details.*',
                )
                ->get();


            $employee_policy_document_details = DB::table('employee_policy_document_details')
                ->where('employee_policy_document_details.employee_id', $employee_id)
                ->select(
                    'employee_policy_document_details.*',
                )
                ->get();
        }


        return view('cas-iqac-report.knowledge', compact(
            'colleges',
            'departments',
            'designations',
            'nature_of_employment',
            'employee_research_publication_details',
            'employee_publications_other_then_journal_articles_details',
            'employee_patent_details',
            'employee_e_content_course_development_details',
            'employee_policy_document_details',
        ));
    }

    public function publication_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }
        if ($employee_id == null) {

            // all empty collections
            $publications_employee = collect([]);
        } else {

            $publications_employee = DB::table('publications_employee')
                ->where('user_id', $employee_id)
                ->get();
        }


        return view('cas-iqac-report.Publications', compact('publications_employee', 'colleges'));
    }

    public function patent_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $patent_employee = collect([]);
        } else {

            $patent_employee = DB::table('patent_employee')
                ->where('user_id', $employee_id)
                ->get();
        }

        return view('cas-iqac-report.Patent', compact('patent_employee', 'colleges'));
    }


    public function professional_societies_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $professionalsocieties_employee = collect([]);
        } else {

            $professionalsocieties_employee = DB::table('professionalsocieties_employee')
                ->where('user_id', $employee_id)
                ->get();
        }

        return view('cas-iqac-report.ProfessionalSocieties', compact('professionalsocieties_employee', 'colleges'));
    }


    public function lectures_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $lectures = collect([]);
        } else {

            $lectures = DB::table('lectures')
                ->where('employee_id', $employee_id)
                ->get();

            // dd($lectures);
        }

        return view('cas-iqac-report.lectures', compact('lectures', 'colleges'));
    }

    public function examination_duties_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $examination = collect([]);
        } else {

            $examination = DB::table('examination')
                ->where('employee_id', $employee_id)
                ->get();

        }

        return view('cas-iqac-report.examinationduties', compact('examination', 'colleges'));
    }


    public function innovative_index(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $innovative = collect([]);

        } else {

        $innovative = DB::table('innovative')
            ->where('employee_id', $employee_id)
            ->get();
        }

        return view('cas-iqac-report.Innovative', compact('innovative','colleges'));
    }

    public function professional_development_index(Request $request)
    {
        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();

        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2){

            $employee_id = auth()->user()->id;
        } else {
                
            $employee_id = $request->filter_profile_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $professionaldevelopment = collect([]);

        } else {

            $professionaldevelopment = DB::table('professionaldevelopment')
                ->where('employee_id', $employee_id)
                ->get();
        }

        return view('cas-iqac-report.professional_development_activities', compact('professionaldevelopment','colleges'));
    }


    public function getDepartments($college_id)
    {
        $departments = department::where('college_id', $college_id)->get();
        return response()->json($departments);
    }

    public function getEmployees($department_id)
    {
        $employees = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.department_id', $department_id)
            ->select(
                'employees.id',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) AS employee_name")
            )
            ->get();

        return response()->json($employees);
    }



    public function main_report_index(Request $request){

        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2) {
            $employee_id = auth()->user()->id;
        }else{
            $employee_id = $request->filter_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $data = collect([]);
        } else {

            $data = DB::table('employees')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
                ->leftjoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                ->leftjoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
                
                ->select(
                    'employees.*',
                    'designations.designation_name',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'employee_address.correspond_address as correspondence_address',
                    'employee_address.temp_address as permanent_address',
                    'category.name as category_name',
                )
                ->where('employees.id', $employee_id)
                ->get();

        }

        return view('cas-iqac-report.main_report.index', compact('colleges', 'data'));
    }

    public function main_report_view(Request $request, $id)
    {

        $logged_user = auth()->user();


        $employee_data = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftjoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'employee_address.correspond_address as correspondence_address',
                'employee_address.temp_address as permanent_address',
                'category.name as category_name',
            )
            ->where('employees.id', $id)
            ->first();

        $salary_basics_data = DB::table('salary_basics')
            ->Join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->Join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->select(
                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level',
            )
            ->where('salary_basics.employee_id', $employee_data->id)
            ->first();



            if ($employee_data->id == null) {

                // all empty collections
                $PresentPosition = collect([]);
                $disciplines = collect([]);
                $teaching_experience = null;
                $qualifications = collect([]);
                $employee_work_experience = collect([]);
                $professionaldevelopment = collect([]);
                $disciplines_data = [];
                $selected_ids = [];
                
            } else {

                $PresentPosition = DB::table('employees')
                    ->join('designations', 'employees.designation_id', '=', 'designations.id')
                    ->join('colleges', 'employees.college_id', '=', 'colleges.id')
                    ->join('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
                    ->join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
                    ->join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
                    ->where('employees.id', $employee_data->id)
                    ->select(
                        'employees.*',
                        'designations.designation_name',
                        'colleges.name as college_name',
                        'gradepays.grade_pay_level',
                        'gradepays.grade_pay_band',
                        'gradepayvalues.gradepayvalue_name'
                    )
                    ->get();



                // dd($PresentPosition);

                $disciplines = DB::table('disciplines')->get();

                $data = DB::table('employee_specialization')->where('employee_id', $employee_data->id)->first();

                $selected_ids = $data ? explode(',', $data->discipline_id) : [];

                $disciplines_data = [];

                if ($data) {
                    $disciplines_data = DB::table('disciplines')
                        ->whereIn('id', $selected_ids)
                        ->get();
                }

                $teaching_experience = DB::table('employee_teaching_experience')->where('employee_id', $employee_data->id)->first();

                $qualifications = DB::table('employee_qualificaitons')
                ->join('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
                ->where('employee_qualificaitons.employee_id', $employee_data->id)
                ->where('employee_qualificaitons.approval_status', 1)
                ->select('employee_qualificaitons.*', 'qualification_education_levels.name as education_level_name')
                ->get();

                $expQuery = DB::table('employee_work_experience')->where('employee_id', $employee_data->id);
                if (auth()->user()->role_users_id != 1 && auth()->user()->role_users_id != 3) {
                    $expQuery->where('employee_work_experience.approval_status', 1);
                }
                $employee_work_experience = $expQuery->get();

                $professionaldevelopment = DB::table('professionaldevelopment')
                ->where('employee_id', $employee_data->id)
                ->get();
            }

        return view('cas-iqac-report.main_report.view', compact(
            'employee_data', 
            'salary_basics_data', 
            'PresentPosition', 
            'disciplines_data', 
            'teaching_experience',
            'qualifications',
            'employee_work_experience',
            'professionaldevelopment'
            ));
    }

}
