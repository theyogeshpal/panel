<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\QualificationLanguage;
use App\Models\QualificationSkill;
use App\Models\EmployeeQualificaiton;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EmployeeQualificationController extends Controller
{
	public function show(Employee $employee)
	{
		$logged_user = auth()->user();
		$employee_id = $employee->id;

		if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3) {

			if (request()->ajax()) {
				$qualQuery = EmployeeQualificaiton::with('EducationLevel', 'GeneralSkill', 'LanguageSkill')->where('employee_id', $employee->id);
				if (auth()->user()->role_users_id != 1 && auth()->user()->role_users_id != 3 && $logged_user->id != $employee_id) {
					$qualQuery = $qualQuery->where('approval_status', 1);
				}
				$qualifications = $qualQuery->get();

				return datatables()->of($qualifications)
					->setRowId(function ($qualification) {
						return $qualification->id;
					})
					->addColumn('education_level', function ($row) {
						return optional($row->EducationLevel)->name ?? 'N/A';
					})
					// Form me ye dono dropdown se save hote hain, isliye table me bhi
					// naam dikhana zaroori hai (raw *_skill_id se user ko kuch samajh nahi aata).
					->addColumn('general_skill', function ($row) {
						return optional($row->GeneralSkill)->name ?? 'N/A';
					})
					->addColumn('language_skill', function ($row) {
						return optional($row->LanguageSkill)->name ?? 'N/A';
					})
					->addColumn('action', function ($data) use ($logged_user, $employee_id) {
						if ($logged_user->can('store-details-employee') || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
							$button = '<button type="button" name="edit" id="' . $data->id . '" class="qualification_edit btn btn-primary btn-sm" title="Edit"><i class="dripicons-pencil"></i></button>';
							$button .= '&nbsp;&nbsp;';
							$button .= '<button type="button" name="delete" id="' . $data->id . '" class="qualification_delete btn btn-danger btn-sm" title="Delete"><i class="dripicons-trash"></i></button>';

							return $button;
						} else {
							return '';
						}
					})
					->rawColumns(['action'])
					->make(true);
			}
		}

		// The gate above can fail (wrong role, or someone else's record). Falling off the
		// end returned null => an EMPTY HTTP 200, which DataTables renders as
		// "No data available" with no reason shown. Return a real 403 instead.
		return response()->json(['error' => __('You are not authorized')], 403);
	}

	public function store(Request $request, $employee)
	{
		$logged_user = auth()->user();
		if ($logged_user->can('store-details-employee') || $logged_user->id == $employee || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3) {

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


			$data = [];

			$data['institution_name'] =  $request->institution_name;
			$data['employee_id'] = $employee;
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

			$data['degree_certificate_no'] = $request->degree_certificate_no;
			$data['date_of_registration'] = $request->date_of_registration;
			$data['date_of_submission'] = $request->date_of_submission;
			$data['date_of_award'] = $request->date_of_award;
			$data['title'] = $request->title;

			$data['qualification_document'] = $request->qualification_document;

			if ($request->hasFile('qualification_document')) {

				$destinationPath = public_path('uploads/qualifications');

				if (!file_exists($destinationPath)) {
					mkdir($destinationPath);
				}
				$fileName = time() . '_' . $request->qualification_document->getClientOriginalName();
				$request->qualification_document->move($destinationPath, $fileName);

				$data['qualification_document'] = $fileName;
			}
            $data['approval_status'] = 1;


			EmployeeQualificaiton::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return abort('403', __('You are not authorized'));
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
		if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3) {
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


			$data = [];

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

            $data['degree_certificate_no'] = $request->degree_certificate_no;
			$data['date_of_registration'] = $request->date_of_registration;
			$data['date_of_submission'] = $request->date_of_submission;
			$data['date_of_award'] = $request->date_of_award;
			$data['title'] = $request->title;

			$data['qualification_document'] = $request->qualification_document;

			if ($request->hasFile('qualification_document')) {
				$qualification = EmployeeQualificaiton::find($id);
				if ($qualification->qualification_document && file_exists(public_path('uploads/qualifications/' . $qualification->qualification_document))) {
					unlink(public_path('uploads/qualifications/' . $qualification->qualification_document));
				}
				$fileName = time() . '_' . $request->qualification_document->getClientOriginalName();
				$request->qualification_document->move(public_path('uploads/qualifications'), $fileName);
				$data['qualification_document'] = $fileName;
			}

            $data['approval_status'] = 1;

			EmployeeQualificaiton::find($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else {

			return abort('403', __('You are not authorized'));
		}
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

		if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3) {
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

		return response()->json(['error' => __('You are not authorized')], 403);
	}
}
