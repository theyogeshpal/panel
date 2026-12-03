<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttestationController extends Controller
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

			if($employee_attestation_form_data && $employee_attestation_form_data->is_agree == 1){
					return redirect()->route('attestation.form.preview', $employee_id);
			} else {
				return view('attestation-form.index', compact(
							'employee_id',
							'employee',
							'employee_witnesses', 
							'qualifications', 
							'employee_work_experience',
							'employee_attestation_form_data',
							'residences',
							'familyMembers',
							));
			}
		
	}

	public function store(Request $request)
	{

		// dd($request->all());

		$employee_id = $request->employee_id;
		$data = [
			'if_originally_a_regident_of_pakistan' => $request->if_originally_a_regident_of_pakistan,
			'particulars_of_places_with_periods_of_residence' => $request->particulars_of_places_with_periods_of_residence,
			'employee_wife_husband_name' => $request->employee_wife_husband_name,
			'nationality_of_father_name' => $request->nationality_of_father_name,
			'nationality_of_mother_name' => $request->nationality_of_mother_name,
			'nationality_of_wife_husband_name' => $request->nationality_of_wife_husband_name,
			'nationality_of_candidate' => $request->nationality_of_candidate,
			'nationality_of_place_of_birth_wife_husband' => $request->nationality_of_place_of_birth_wife_husband,
			'district_and_state_you_blong' => $request->district_and_state_you_blong,
			'district_and_state_your_father_blong' => $request->district_and_state_your_father_blong,
			'updated_at' => now(),
		];

		$exists = DB::table('employee_attestation_form_data')->where('employee_id', $employee_id)->exists();

		if ($exists) {

			DB::table('employee_attestation_form_data')->where('employee_id', $employee_id)->update($data);
		} else {

			$data['status'] = 2;
			$data['employee_id'] = $employee_id;
			$data['created_at'] = now();

			DB::table('employee_attestation_form_data')->insert($data);
		}



		// for employee_attestation_residence_data
		DB::table('employee_attestation_residence_data')->where('employee_id', $employee_id)->delete();

		foreach ($request->from_date as $key => $value) {

			DB::table('employee_attestation_residence_data')->insert([
				'employee_id' => $employee_id,
				'from_date' => $request->from_date[$key],
				'to_date' => $request->to_date[$key],
				'residential_address' => $request->residential_address[$key],
				'district_head_quarter' => $request->district_head_quarter[$key],
				'created_at' => now(),
				'updated_at' => now(),

			]);
		}


		// for employee_attestation_family_data
		DB::table('employee_attestation_family_data')->where('employee_id', $employee_id)->delete();

		foreach ($request->family_name as $key => $value) {

			DB::table('employee_attestation_family_data')->insert([
				'employee_id' => $employee_id,
				'name' => $request->family_name[$key],
				'nationality' => $request->nationality[$key],
				'birth_place' => $request->birth_place[$key],
				'occupation' => $request->occupation[$key],
				'present_address' => $request->present_address[$key],
				'permanent_address' => $request->permanent_address[$key],
				'created_at' => now(),
				'updated_at' => now(),

			]);
		}


		// if($request->action_type == 'preview'){

		// 	return redirect()->route('attestation.form.preview', $employee_id)->with('success', 'Data Saved successfully!');
		// 	} else {
				
		// 		return redirect()->back()->with('success', 'Data Saved successfully!');
		// 		}
		
		return redirect()->route('attestation.form.final_submit', $employee_id)->with('success', 'Data Saved successfully!');

	}

	public function final_submit($employee_id)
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

		return view('attestation-form.preview_final_submit', compact(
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

	public function final_submit_store(Request $request)
	{


		// dd($request->all());
		$employee_id = $request->employee_id;

		if($request->is_agree == 0){

			return redirect()->route('attestation.form.final_submit', $employee_id)->with('error', 'Accept I Agree ...!');
		} 

		$data = [
			'is_agree' => $request->is_agree,
			'updated_at' => now(),
		];

		DB::table('employee_attestation_form_data')->where('employee_id', $employee_id)->update($data);


		return redirect()->route('attestation.form.preview', $employee_id)->with('success', 'Data Saved successfully!');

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
