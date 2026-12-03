<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

use Carbon\Carbon;
class AnnualCharacterReportController extends Controller
{


    public function index(Request $request)
    {
        // dd($request->employee_id);
        $employee_id = auth()->user()->id;

        $employee = DB::table('employees')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

            )
            ->where('employees.id', $employee_id)
            ->first();

        $educationLevelNames = DB::table('employee_qualificaitons')
            ->join('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
            ->where('employee_qualificaitons.employee_id', $employee_id)
            ->where('employee_qualificaitons.approval_status', 1)
            ->pluck('qualification_education_levels.name')
            ->implode(', ');


        $AnnualCharacterReportEmployeeschedule = DB::table('annual_character_report_schedule')->where('schedule_type', 'Employee')->first();

        $sessionYear = '';

        if ($AnnualCharacterReportEmployeeschedule && $AnnualCharacterReportEmployeeschedule->start_date) {
            $startYear = \Carbon\Carbon::parse($AnnualCharacterReportEmployeeschedule->start_date)->year;
            $endYear = substr($startYear + 1, -2);

            $sessionYear = $startYear . '-' . $endYear;
        }

        $annual_character_report = DB::table('annual_character_reports')
            ->where('employee_id', $employee_id)
            ->where('session_year', $sessionYear)
            ->first();

        return view('annual-character-report.index', compact(
            'employee_id',
            'employee',
            'educationLevelNames',
            'AnnualCharacterReportEmployeeschedule',
            'sessionYear',
            'annual_character_report'

        ));
    }


    public function store(Request $request)
    {

        // 2. Prepare data array with conditional nullification
        $data = [];

        // Basic Information (always present)
        $data['employee_id'] = $request->employee_id;
        $data['session_year'] = $request->session_year;
        $data['is_submit'] = 1;

        DB::table('annual_character_reports')->insert($data);


        return redirect()->route('annual.character.report.index')->with('success', 'Data Added Successfully!');
    }



    public function employee_approved(Request $request)
    {

        $employees = DB::table('employees')
            ->leftjoin('annual_character_reports', 'employees.id', '=', 'annual_character_reports.employee_id')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

                'annual_character_reports.id as annual_character_report_id',
                'annual_character_reports.session_year as annual_character_report_session_year',
                'annual_character_reports.is_submit as annual_character_report_is_submit',
                'annual_character_reports.hod_status as annual_character_report_hod_status',
                'annual_character_reports.hod_approved_date as annual_character_report_hod_approved_date',
                'annual_character_reports.hod_approved_by as annual_character_report_hod_approved_by',

            )
            ->where('annual_character_reports.employee_id', auth()->user()->id)
            ->where('annual_character_reports.is_submit', 1)
            ->where('annual_character_reports.hod_status', 1)
            ->get();


        return view('annual-character-report.approved', compact(
            'employees',
        ));
    }


    public function preview($employee_id)
    {

        $employee = DB::table('employees')
            ->leftjoin('annual_character_reports', 'employees.id', '=', 'annual_character_reports.employee_id')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

                'annual_character_reports.id as annual_character_report_id',
                'annual_character_reports.session_year as annual_character_report_session_year',
                'annual_character_reports.is_submit as annual_character_report_is_submit',
                'annual_character_reports.hod_status as annual_character_report_hod_status',
                'annual_character_reports.hod_approved_date as annual_character_report_hod_approved_date',
                'annual_character_reports.hod_approved_by as annual_character_report_hod_approved_by',

                'annual_character_reports.general_health_and_energy',
                'annual_character_reports.punctuality_and_regularity',
                'annual_character_reports.initiative_and_drive',
                'annual_character_reports.capacity_for_hard_work_and_industry',
                'annual_character_reports.sense_of_responsibility_and_devotion_to_duty',
                'annual_character_reports.p_relationship_with_fellow_members',
                'annual_character_reports.intelligence',
                'annual_character_reports.tactfulness',
                'annual_character_reports.resourcefulness',
                'annual_character_reports.executive_capacity',
                'annual_character_reports.manners_and_behaviour',
                'annual_character_reports.g_relationship_with_fellow_members',
                'annual_character_reports.profeciency_in_office_work',
                'annual_character_reports.has_any_warning',
                'annual_character_reports.has_any_warning_remarks',
                'annual_character_reports.is_fit_for_appointment',
                'annual_character_reports.is_fit_for_appointment_remarks',
                'annual_character_reports.is_fit_for_accelerated_merit_promotion',
                'annual_character_reports.is_fit_for_accelerated_merit_promotion_remarks',
                'annual_character_reports.are_you_prepared_to_retain',
                'annual_character_reports.are_you_prepared_to_retain_remarks',
                'annual_character_reports.nothing_has_come_to_my_knowledge',
                'annual_character_reports.grading',
                'annual_character_reports.hod_remarks',
                'annual_character_reports.dean_remarks',

            )
            ->where('employees.id', $employee_id)
            ->first();

        $educationLevelNames = DB::table('employee_qualificaitons')
            ->join('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
            ->where('employee_qualificaitons.employee_id', $employee_id)
            ->where('employee_qualificaitons.approval_status', 1)
            ->pluck('qualification_education_levels.name')
            ->implode(', ');

        $AnnualCharacterReportEmployeeschedule = DB::table('annual_character_report_schedule')->where('schedule_type', 'Employee')->first();

        $sessionYear = '';

        if ($AnnualCharacterReportEmployeeschedule && $AnnualCharacterReportEmployeeschedule->start_date) {
            $startYear = \Carbon\Carbon::parse($AnnualCharacterReportEmployeeschedule->start_date)->year;
            $endYear = substr($startYear + 1, -2);

            $sessionYear = $startYear . '-' . $endYear;
        }


        return view('annual-character-report.preview', compact(
            'employee',
            'educationLevelNames',
            'sessionYear'
        ));
    }




    public function hod_pending(Request $request)
    {

        // Step 1: Get current employee
        $employee = DB::table('annual_character_report_hod_approval_authority')
            ->where('hod_employee_id', auth()->user()->id)
            ->first();

        // ✅ Convert "1,2,3" → [1,2,3]
        $departmentIds = explode(',', $employee->hod_department_id ?? '');

        $employees = DB::table('employees')
            ->leftjoin('annual_character_reports', 'employees.id', '=', 'annual_character_reports.employee_id')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

                'annual_character_reports.id as annual_character_report_id',
                'annual_character_reports.session_year as annual_character_report_session_year',
                'annual_character_reports.is_submit as annual_character_report_is_submit',
                'annual_character_reports.hod_status as annual_character_report_hod_status',
                'annual_character_reports.hod_approved_date as annual_character_report_hod_approved_date',
                'annual_character_reports.hod_approved_by as annual_character_report_hod_approved_by',

            )
            ->whereIn('employees.department_id', $departmentIds)
            ->where('annual_character_reports.is_submit', 1)
            ->whereNull('annual_character_reports.hod_status')
            ->get();


        return view('annual-character-report.hod.index', compact(
            'employees',
        ));
    }


    public function hod_edit(Request $request, $id)
    {

        $annual_character_report = DB::table('annual_character_reports')
            ->where('id', $id)
            ->first();

        $employee_id = $annual_character_report->employee_id;

        $employee = DB::table('employees')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

            )
            ->where('employees.id', $employee_id)
            ->first();

        $educationLevelNames = DB::table('employee_qualificaitons')
            ->join('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
            ->where('employee_qualificaitons.employee_id', $employee_id)
            ->where('employee_qualificaitons.approval_status', 1)
            ->pluck('qualification_education_levels.name')
            ->implode(', ');


        $sessionYear = $annual_character_report->session_year;


        return view('annual-character-report.hod.edit', compact(
            'employee_id',
            'employee',
            'annual_character_report',
            'educationLevelNames',
            'sessionYear'
        ));
    }

    public function hod_update(Request $request, $id)
    {

        // 2. Prepare data array with conditional nullification
        $data = [];

        // Basic Information
        $data['general_health_and_energy'] = $request->general_health_and_energy ?? '';
        $data['punctuality_and_regularity'] = $request->punctuality_and_regularity ?? '';
        $data['initiative_and_drive'] = $request->initiative_and_drive ?? '';
        $data['capacity_for_hard_work_and_industry'] = $request->capacity_for_hard_work_and_industry ?? '';
        $data['sense_of_responsibility_and_devotion_to_duty'] = $request->sense_of_responsibility_and_devotion_to_duty ?? '';
        $data['p_relationship_with_fellow_members'] = $request->p_relationship_with_fellow_members ?? '';
        $data['intelligence'] = $request->intelligence ?? '';
        $data['tactfulness'] = $request->tactfulness ?? '';
        $data['resourcefulness'] = $request->resourcefulness ?? '';
        $data['executive_capacity'] = $request->executive_capacity ?? '';
        $data['manners_and_behaviour'] = $request->manners_and_behaviour ?? '';
        $data['g_relationship_with_fellow_members'] = $request->g_relationship_with_fellow_members ?? '';
        $data['profeciency_in_office_work'] = $request->profeciency_in_office_work ?? '';

        // Warning
        $data['has_any_warning'] = $request->has_any_warning ?? '';
        $data['has_any_warning_remarks'] = $request->has_any_warning == 'Yes'
            ? $request->has_any_warning_remarks
            : null;

        // Next Higher Post
        $data['is_fit_for_appointment'] = $request->is_fit_for_appointment ?? '';
        $data['is_fit_for_appointment_remarks'] = $request->is_fit_for_appointment == 'Yes'
            ? $request->is_fit_for_appointment_remarks
            : null;

        // Merit Promotion
        $data['is_fit_for_accelerated_merit_promotion'] = $request->is_fit_for_accelerated_merit_promotion ?? '';
        $data['is_fit_for_accelerated_merit_promotion_remarks'] = $request->is_fit_for_accelerated_merit_promotion == 'Yes'
            ? $request->is_fit_for_accelerated_merit_promotion_remarks
            : null;

        // Retain
        $data['are_you_prepared_to_retain'] = $request->are_you_prepared_to_retain ?? '';
        $data['are_you_prepared_to_retain_remarks'] = $request->are_you_prepared_to_retain == 'Yes'
            ? $request->are_you_prepared_to_retain_remarks
            : null;

        $data['nothing_has_come_to_my_knowledge'] = $request->nothing_has_come_to_my_knowledge ?? '';
        $data['grading'] = $request->grading ?? '';

        $data['hod_status']   = 1;
        $data['hod_approved_date']   = now();
        $data['hod_approved_by']   = auth()->user()->id;
        $data['hod_remarks']   = $request->hod_remarks;


        DB::table('annual_character_reports')
            ->where('id', $id)
            ->update($data);


        return redirect()->route('annual.character.report.hod.pending')->with('success', 'Data Updated Successfully!');
    }

    public function hod_approved(Request $request)
    {

        // Step 1: Get current employee
        $employee = DB::table('annual_character_report_hod_approval_authority')
            ->where('hod_employee_id', auth()->user()->id)
            ->first();

        // ✅ Convert "1,2,3" → [1,2,3]
        $departmentIds = explode(',', $employee->hod_department_id ?? '');

        $employees = DB::table('employees')
            ->leftjoin('annual_character_reports', 'employees.id', '=', 'annual_character_reports.employee_id')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

                'annual_character_reports.id as annual_character_report_id',
                'annual_character_reports.session_year as annual_character_report_session_year',
                'annual_character_reports.is_submit as annual_character_report_is_submit',
                'annual_character_reports.hod_status as annual_character_report_hod_status',
                'annual_character_reports.hod_approved_date as annual_character_report_hod_approved_date',
                'annual_character_reports.hod_approved_by as annual_character_report_hod_approved_by',

            )
            ->whereIn('employees.department_id', $departmentIds)
            ->where('annual_character_reports.is_submit', 1)
            ->where('annual_character_reports.hod_status', 1)
            ->get();


        return view('annual-character-report.hod.approved', compact(
            'employees',
        ));
    }




    public function dean_pending(Request $request)
    {

        // Step 1: Get current employee
        $employee = DB::table('annual_character_report_dean_approval_authority')
            ->where('dean_employee_id', auth()->user()->id)
            ->first();

        // ✅ Convert "1,2,3" → [1,2,3]
        $collegeIds = explode(',', $employee->dean_college_id ?? '');

        $employees = DB::table('employees')
            ->leftjoin('annual_character_reports', 'employees.id', '=', 'annual_character_reports.employee_id')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

                'annual_character_reports.id as annual_character_report_id',
                'annual_character_reports.session_year as annual_character_report_session_year',
                'annual_character_reports.is_submit as annual_character_report_is_submit',
                'annual_character_reports.dean_status as annual_character_report_dean_status',
                'annual_character_reports.dean_approved_date as annual_character_report_dean_approved_date',
                'annual_character_reports.dean_approved_by as annual_character_report_dean_approved_by',

            )
            ->whereIn('employees.college_id', $collegeIds)
            ->where('annual_character_reports.is_submit', 1)
            ->where('annual_character_reports.hod_status', 1)
            ->whereNull('annual_character_reports.dean_status')
            ->get();


        return view('annual-character-report.dean.index', compact(
            'employees',
        ));
    }


    public function dean_edit(Request $request, $id)
    {

        $annual_character_report = DB::table('annual_character_reports')
            ->where('id', $id)
            ->first();

        $employee_id = $annual_character_report->employee_id;

        $employee = DB::table('employees')
            ->leftjoin('annual_character_reports', 'employees.id', '=', 'annual_character_reports.employee_id')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

                'annual_character_reports.id as annual_character_report_id',
                'annual_character_reports.session_year as annual_character_report_session_year',
                'annual_character_reports.is_submit as annual_character_report_is_submit',
                'annual_character_reports.hod_status as annual_character_report_hod_status',
                'annual_character_reports.hod_approved_date as annual_character_report_hod_approved_date',
                'annual_character_reports.hod_approved_by as annual_character_report_hod_approved_by',

                'annual_character_reports.general_health_and_energy',
                'annual_character_reports.punctuality_and_regularity',
                'annual_character_reports.initiative_and_drive',
                'annual_character_reports.capacity_for_hard_work_and_industry',
                'annual_character_reports.sense_of_responsibility_and_devotion_to_duty',
                'annual_character_reports.p_relationship_with_fellow_members',
                'annual_character_reports.intelligence',
                'annual_character_reports.tactfulness',
                'annual_character_reports.resourcefulness',
                'annual_character_reports.executive_capacity',
                'annual_character_reports.manners_and_behaviour',
                'annual_character_reports.g_relationship_with_fellow_members',
                'annual_character_reports.profeciency_in_office_work',
                'annual_character_reports.has_any_warning',
                'annual_character_reports.has_any_warning_remarks',
                'annual_character_reports.is_fit_for_appointment',
                'annual_character_reports.is_fit_for_appointment_remarks',
                'annual_character_reports.is_fit_for_accelerated_merit_promotion',
                'annual_character_reports.is_fit_for_accelerated_merit_promotion_remarks',
                'annual_character_reports.are_you_prepared_to_retain',
                'annual_character_reports.are_you_prepared_to_retain_remarks',
                'annual_character_reports.nothing_has_come_to_my_knowledge',
                'annual_character_reports.grading',
                'annual_character_reports.hod_remarks',
            

            )
            ->where('employees.id', $employee_id)
            ->first();

        $educationLevelNames = DB::table('employee_qualificaitons')
            ->join('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
            ->where('employee_qualificaitons.employee_id', $employee_id)
            ->where('employee_qualificaitons.approval_status', 1)
            ->pluck('qualification_education_levels.name')
            ->implode(', ');



        $sessionYear = $annual_character_report->session_year;


        return view('annual-character-report.dean.edit', compact(
            'employee_id',
            'employee',
            'annual_character_report',
            'educationLevelNames',
            'sessionYear'
        ));
    }

    public function dean_update(Request $request, $id)
    {

        // 2. Prepare data array with conditional nullification
        $data = [];

        $data['dean_status']   = 1;
        $data['dean_approved_date']   = now();
        $data['dean_approved_by']   = auth()->user()->id;
        $data['dean_remarks']   = $request->dean_remarks;


        DB::table('annual_character_reports')
            ->where('id', $id)
            ->update($data);


        return redirect()->route('annual.character.report.dean.pending')->with('success', 'Data Updated Successfully!');
    }

    public function dean_approved(Request $request)
    {

        // Step 1: Get current employee
        $employee = DB::table('annual_character_report_dean_approval_authority')
            ->where('dean_employee_id', auth()->user()->id)
            ->first();

        // ✅ Convert "1,2,3" → [1,2,3]
        $collegeIds = explode(',', $employee->dean_college_id ?? '');

        $employees = DB::table('employees')
            ->leftjoin('annual_character_reports', 'employees.id', '=', 'annual_character_reports.employee_id')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'employee_address.temp_address',
                'employee_address.temp_city',
                'employee_address.temp_state',
                'employee_address.temp_zip_code',
                'employee_address.temp_country',

                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'employee_address.pres_zip_code',
                'employee_address.pres_country',

                'users.profile_photo',

                'religion.name as religion_name',

                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_id as employee_category_id',

                'annual_character_reports.id as annual_character_report_id',
                'annual_character_reports.session_year as annual_character_report_session_year',
                'annual_character_reports.is_submit as annual_character_report_is_submit',
                'annual_character_reports.dean_status as annual_character_report_dean_status',
                'annual_character_reports.dean_approved_date as annual_character_report_dean_approved_date',
                'annual_character_reports.dean_approved_by as annual_character_report_dean_approved_by',

            )
            ->whereIn('employees.college_id', $collegeIds)
            ->where('annual_character_reports.is_submit', 1)
            ->where('annual_character_reports.dean_status', 1)
            ->get();


        return view('annual-character-report.dean.approved', compact(
            'employees',
        ));
    }
    
}
