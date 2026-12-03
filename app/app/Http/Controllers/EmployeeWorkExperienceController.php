<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeWorkExperience;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EmployeeWorkExperienceController extends Controller
{
	public function show(Employee $employee)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('view-details-employee') || $logged_user->id == $employee->id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			if (request()->ajax())
			{
				$workExpQuery = EmployeeWorkExperience::where('employee_id', $employee->id);
				if (auth()->user()->role_users_id != 1 && auth()->user()->role_users_id != 3) {
					$workExpQuery = $workExpQuery->where('approval_status', 1);
				}
				$work_experience = $workExpQuery->get();
                // dd($work_experience);
				return datatables()->of($work_experience)
					->setRowId(function ($work_experience)
					{
						return $work_experience->id;
					})
					->addColumn('action', function ($data) use ($logged_user, $employee)
					{
						if ($logged_user->can('store-details-employee') || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3)
						{
							$button = '<button type="button" name="edit" id="' . $data->id . '" class="work_experience_edit btn btn-primary btn-sm" title="Edit"><i class="dripicons-pencil"></i></button>';
							$button .= '&nbsp;&nbsp;';
							$button .= '<button type="button" name="delete" id="' . $data->id . '" class="work_experience_delete btn btn-danger btn-sm" title="Delete"><i class="dripicons-trash"></i></button>';
							return $button;
						} else
						{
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

	public function store(Request $request,$employee)
	{
		$logged_user = auth()->user();
		if ($logged_user->can('store-details-employee') || $logged_user->id == $employee || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			$validator = Validator::make($request->only( 'institute_name','designation','status','post','emp_group','scalecat','current_pay_scale','mode_entry','promotion','promotion_date','basic_pay','from_date','to_date','description','place'),
				[
					'institute_name' => 'required',
					'designation' => 'required',
					'from_date' =>'required',
					'to_date' =>'nullable',
					'status' => 'required',
					'post' => 'required',
					'emp_group' =>'required',
					'scalecat' =>'required',
                    'current_pay_scale'=>'required',
                    'mode_entry'=>'required',
                    'promotion' => 'required',
					'promotion_date' => 'nullable',
					'basic_pay' =>'nullable',
                    'place'=>'nullable',
                    // 'description'=>'required'
				]
//				,
//				[
//					'company_name.required' => 'Company Name can not be empty',
//					'from_date.required' => 'From Date can not be empty',
//					'to_date.required' => 'To Date can not be empty',
//					'post.required' => 'Post can not be empty',
//				]
			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];

			$data['institute_name'] =  $request->institute_name;
			$data['employee_id'] = $employee;
			$data['designation'] = $request->designation;

			$data ['status'] = $request->status;
			$data ['post'] = $request->post;
			$data ['emp_group'] = $request->emp_group;
			$data ['scalecat'] = $request->scalecat;
			$data ['current_pay_scale'] = $request->current_pay_scale;

			$data ['from_year'] = $request->from_date;
			$data ['to_year'] = $request->to_date;

			$data ['mode_entry'] = $request->mode_entry;
			$data ['promotion'] = $request->promotion;
			$data ['promotion_date'] = $request->promotion_date;
			$data ['basic_pay'] = $request->basic_pay;

			$data ['description'] = $request->description;
			$data ['place'] = $request->place;
            $data['approval_status'] = 1;

			EmployeeWorkExperience::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return response()->json(['error' => __('You are not authorized')], 403);

	}

	public function edit($id)
	{
		if(request()->ajax())
		{
			$data = EmployeeWorkExperience::findOrFail($id);

			return response()->json(['data' => $data]);
		}
	}

	public function update(Request $request)
	{
		$id = $request->hidden_id;
		$logged_user = auth()->user();
		if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			$validator = Validator::make($request->only( 'institute_name','designation','status','post','emp_group','scalecat','current_pay_scale','mode_entry','promotion','promotion_date','basic_pay','from_date','to_date','description','place'),
            [
                'institute_name' => 'required',
				'designation' => 'required',
				'from_date' =>'required',
				'to_date' =>'nullable',
				'status' => 'required',
				'post' => 'required',
				'emp_group' =>'required',
				'scalecat' =>'required',
                'current_pay_scale'=>'required',
                'mode_entry'=>'required',
                'promotion' => 'required',
				'promotion_date' => 'nullable',
				'basic_pay' =>'nullable',
                'place'=>'nullable',
                // 'description'=>'required'
            ]
			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];
            $data['institute_name'] =  $request->institute_name;
			$data['designation'] = $request->designation;

			$data ['status'] = $request->status;
			$data ['post'] = $request->post;
			$data ['emp_group'] = $request->emp_group;
			$data ['scalecat'] = $request->scalecat;
			$data ['current_pay_scale'] = $request->current_pay_scale;

			$data ['from_year'] = $request->from_date;
			$data ['to_year'] = $request->to_date;

			$data ['mode_entry'] = $request->mode_entry;
			$data ['promotion'] = $request->promotion;
			$data ['promotion_date'] = $request->promotion_date;
			$data ['basic_pay'] = $request->basic_pay;

			$data ['description'] = $request->description;
			$data ['place'] = $request->place;
            $data['approval_status'] = 1;

			EmployeeWorkExperience::find($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else
		{
			return response()->json(['error' => __('You are not authorized')], 403);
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
		if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			EmployeeWorkExperience::whereId($id)->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);

		}
		return response()->json(['error' => __('You are not authorized')], 403);
	}

}
