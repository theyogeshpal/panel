<?php

namespace App\Http\Controllers;

use App\Models\EmployeeAttestationReport;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttestationFormApprovalControler extends Controller
{

    public function index()
    {

        $AttestationFormRegistrarApprovalEmployee = DB::table('attestation_form_approval_authority')
            ->where('employee_id', auth()->user()->id)
            ->first();


        $data = DB::table('employee_attestation_form_data')
        ->leftjoin('employees', 'employee_attestation_form_data.employee_id', '=', 'employees.id')
        ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
        ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
        ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
        ->leftjoin('employee_attetation_report', 'employees.id', '=', 'employee_attetation_report.employee_id')
        ->select(
            'employee_attestation_form_data.*',
            'name_prefixes.prefix_name',
            'employees.first_name',
            'employees.last_name',
            'colleges.name as college_name',
            'departments.department_name',
            'designations.designation_name',
            'employees.joining_date as date_of_joining',
            'employee_attetation_report.document_upload as attestation_form_document',
        )
        ->where('employee_attestation_form_data.is_agree', 1)
        ->where('employee_attestation_form_data.status', 2);
        // VCSG = college_id 1
        if ($AttestationFormRegistrarApprovalEmployee && $AttestationFormRegistrarApprovalEmployee->college_id != 1) {
            $data->where('employees.college_id', $AttestationFormRegistrarApprovalEmployee->college_id);
        }

        $data = $data->get();

        return view('attestation-form.approval.index', compact('data'));
    }

    public function edit($employee_id)
    {
        $data = DB::table('employee_attestation_form_data')
        ->where('employee_attestation_form_data.employee_id', $employee_id)
        ->first();

        return view('attestation-form.approval.edit', compact('data'));
    }


    public function store(Request $request)
    {
        // Validate the input
        $request->validate([
            'document_upload' => 'required',
        ]);

        $exists = DB::table('employee_attetation_report')
            ->where('employee_id', $request->employee_id)
            ->first();
        
        if($exists){
            return redirect()->back()->with('error', 'Data already exists.');
        }


        $data = [];

        if ($request->hasFile('document_upload')) {
            $destinationPath = public_path('uploads/attestations');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath);
            }
            $fileName = time() . '_' . $request->document_upload->getClientOriginalName();
            $request->document_upload->move($destinationPath, $fileName);
            $data['document_upload'] = $fileName;
        }

        $data['employee_id'] =  $request->employee_id;
        $data['approved_by'] =  auth()->user()->id;
        $data['approved_date'] =  now();
        $data['status'] =  1;

        EmployeeAttestationReport::create($data);



        $updateData = [
            'status' => 1,
            'updated_at' => now(),
        ];


        // Update the record
        DB::table('employee_attestation_form_data')->where('employee_id', $request->employee_id)->update($updateData);

        return redirect()->route('attestation.form.approval.index')->with('success', 'Data updated successfully.');
    }


    public function approved()
    {
        $AttestationFormRegistrarApprovalEmployee = DB::table('attestation_form_approval_authority')
            ->where('employee_id', auth()->user()->id)
            ->first();

        $data = DB::table('employee_attestation_form_data')
            ->leftjoin('employees', 'employee_attestation_form_data.employee_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_attetation_report', 'employees.id', '=', 'employee_attetation_report.employee_id')
            ->select(
                'employee_attestation_form_data.*',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employees.joining_date as date_of_joining',
                'employee_attetation_report.document_upload as attestation_form_document',
            )
            ->where('employee_attestation_form_data.is_agree', 1)
            ->where('employee_attestation_form_data.status', 1);


            if ($AttestationFormRegistrarApprovalEmployee && $AttestationFormRegistrarApprovalEmployee->college_id != 1) {
                $data->where('employees.college_id', $AttestationFormRegistrarApprovalEmployee->college_id);
            }

            $data = $data->get();

        return view('attestation-form.approval.approved', compact('data'));
    }

    public function preview($employee_id)
	{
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

		$employee_attestation_form_data = DB::table('employee_attestation_form_data')->where('employee_id', $employee_id)->first();

		$residences = DB::table('employee_attestation_residence_data')->where('employee_id', $employee_id)->get();
		$familyMembers = DB::table('employee_attestation_family_data')->where('employee_id', $employee_id)->get();



		$employee_witnesses = DB::table('employee_witnesses')->where('employee_witnesses.employee_id', $employee_id)->get();

		$qualifications = DB::table('employee_qualificaitons')
			->join('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
			->where('employee_qualificaitons.employee_id', $employee_id)
			->where('employee_qualificaitons.approval_status', 1)
			->select('employee_qualificaitons.*', 'qualification_education_levels.name as education_level_name')
			->get();

		$employee_work_experience = DB::table('employee_work_experience')
			->where('employee_id', $employee_id)
			->where('employee_work_experience.approval_status', 1)
			->get();

		return view('attestation-form.preview', compact(
			'employee_id',
			'employee',
			'employee_witnesses', 
			'qualifications', 
			'employee_work_experience',
			'employee_attestation_form_data',
			'residences',
			'familyMembers'
			));
	}


}
